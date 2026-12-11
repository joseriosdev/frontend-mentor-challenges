const radioBtns = document.querySelectorAll('[name="categories"]');
const grid = document.querySelector('.grid');
const gridContent = {};

const REPO_FILE_URL = 'https://github.com/joseriosdev/frontend-mentor-challenges/blob/main/';

const explainModal = document.querySelector('.explain-modal');
const explainTitle = explainModal.querySelector('.explain-modal-title');
const explainBody = explainModal.querySelector('.explain-modal-body');
const explanationCache = {};
let markdownLibs = null;

const fillGridContentObj = (projectsTypeArray) => {
  projectsTypeArray.forEach(projectType => {
    let htmlText = '';

    projectType.projects.forEach(proj => {
      const explainBtn = proj.explanation
        ? `<button type="button" class="explain-btn" data-explanation="${proj.explanation}" data-name="${proj.name}" aria-label="How ${proj.name} works" title="How it works">?</button>`
        : '';

      htmlText +=  `
        <div class="card-item">
          <a href="${proj.url}" class="card" data-title="${proj.name}">
            <figure>
              <img src="${proj.img}" class="card-img" alt="project image preview" />
              <figcaption>
                <h3 class="card-title">
                  ${proj.title}
                  <br/>
                  <em>${proj.subtitle}</em>
                </h3>
              </figcaption>
            </figure>
          </a>
          ${explainBtn}
        </div>
      `;
    });
    gridContent[projectType.level] = !htmlText ? 'Under construction...🧰🐞👾⚠️' : htmlText;
  });
};

radioBtns.forEach(input => input.addEventListener('change', () => switchBetweenTabs(input.value)));

document.addEventListener('DOMContentLoaded', () => {
  fetch('./assets/rawProjectsData.json')
    .then(response => {
      if (!response.ok) {
        throw new Error(`Error getting Projects data. Status: ${response.status}`);
      }
      return response.json();
    })
    .then(jsonData => {
      fillGridContentObj(jsonData);
      const checkedBtn = document.querySelector('input[type="radio"]:checked');
      switchBetweenTabs(checkedBtn.id);
    })
    .catch(error => console.error('Error fetching JSON:', error));
});

function switchBetweenTabs(projectType) {
  grid.innerHTML = gridContent[projectType];
}

/* ---------- Explanation modal ---------- */

// One listener on the grid (event delegation): the cards are re-rendered on every tab change.
grid.addEventListener('click', (event) => {
  const btn = event.target.closest('.explain-btn');
  if (btn) openExplanation(btn.dataset.explanation, btn.dataset.name);
});

// Clicking the backdrop (the <dialog> itself, outside its content box) closes it.
explainModal.addEventListener('click', (event) => {
  if (event.target === explainModal) explainModal.close();
});

// The markdown parser and the sanitizer are only downloaded the first time a modal opens.
function loadMarkdownLibs() {
  markdownLibs ??= Promise.all([
    import('https://cdn.jsdelivr.net/npm/marked@15/+esm'),
    import('https://cdn.jsdelivr.net/npm/dompurify@3/+esm'),
  ]).then(([markedModule, purifyModule]) => ({
    marked: markedModule.marked,
    DOMPurify: purifyModule.default,
  }));
  return markdownLibs;
}

async function openExplanation(path, name) {
  explainTitle.textContent = name;
  explainBody.innerHTML = '<p class="explain-modal-status">Loading...</p>';
  explainModal.showModal();
  explainBody.scrollTop = 0;

  try {
    explanationCache[path] ??= await renderExplanation(path);
    explainBody.innerHTML = explanationCache[path];
  } catch (error) {
    console.error('Error loading explanation:', error);
    explainBody.innerHTML = '<p class="explain-modal-status">Sorry, the explanation could not be loaded.</p>';
  }
}

async function renderExplanation(path) {
  const [{ marked, DOMPurify }, response] = await Promise.all([loadMarkdownLibs(), fetch(path)]);
  if (!response.ok) {
    throw new Error(`Error getting explanation. Status: ${response.status}`);
  }

  const markdown = await response.text();
  const container = document.createElement('div');
  container.innerHTML = DOMPurify.sanitize(marked.parse(markdown));
  fixLinks(container);
  return container.innerHTML;
}

// The explanations link files relative to the repo root (e.g. docs/newbie/x/main.css#L12),
// so point those to GitHub, where the line anchors work, and open every link in a new tab.
function fixLinks(container) {
  container.querySelectorAll('a[href]').forEach(link => {
    const href = link.getAttribute('href');
    if (href.startsWith('#')) return;

    if (!/^[a-z][a-z0-9+.-]*:/i.test(href)) {
      link.href = REPO_FILE_URL + href.replace(/^\.?\//, '');
    }
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  });
}
