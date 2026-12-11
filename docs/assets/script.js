const radioBtns = document.querySelectorAll('[name="categories"]');
const grid = document.querySelector('.grid');
const gridContent = {};

// Year of the repo's first commit (2021-05-25), shown in the report.
const PROJECTS_SINCE = 2021;

const REPO_FILE_URL = 'https://github.com/joseriosdev/frontend-mentor-challenges/blob/main/';

const explainModal = document.querySelector('.explain-modal');
const explainTitle = explainModal.querySelector('.explain-modal-title');
const explainBody = explainModal.querySelector('.explain-modal-body');
const explanationCache = {};
let markdownLibs = null;
let projectsData = [];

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
              <img src="${proj.img}" class="card-img" alt="${proj.name} challenge preview" loading="lazy" decoding="async" />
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
      projectsData = jsonData;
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

/* ---------- Projects report modal ---------- */

const reportModal = document.querySelector('.report-modal');
const reportBody = reportModal.querySelector('.report-body');

// Card titles use short tags ("HTML - CSS - JS"); show them with their usual names.
const TECH_NAMES = {
  JS: 'JavaScript',
  TS: 'TypeScript',
  REACT: 'React',
  ANGULAR: 'Angular',
  VUE: 'Vue',
  SVELTE: 'Svelte',
  SOLIDJS: 'SolidJS',
};

document.querySelector('.report-btn').addEventListener('click', () => {
  renderReport(projectsData);
  reportModal.showModal();
  reportBody.scrollTop = 0;
});

reportModal.addEventListener('click', (event) => {
  if (event.target === reportModal) reportModal.close();
});

// Pure: turns the showcase JSON into the numbers the report shows.
function buildReport(levels) {
  const projects = levels.flatMap(level => level.projects);
  const techs = new Map();

  projects.forEach(proj => {
    proj.title.split(' - ').forEach(tag => {
      const key = tag.trim().toUpperCase();
      const name = TECH_NAMES[key] ?? tag.trim();
      if (!techs.has(key)) techs.set(key, { name, projects: [] });
      techs.get(key).projects.push(proj.name);
    });
  });

  return {
    total: projects.length,
    explained: projects.filter(proj => proj.explanation).length,
    collaborative: projects.filter(proj => /collaborative/i.test(proj.subtitle)).length,
    knowledgeSharing: projects.filter(proj => /knowledge sharing/i.test(proj.subtitle)).length,
    levels: levels.map(level => ({ level: level.level, count: level.projects.length })),
    techs: [...techs.values()].sort((a, b) => b.projects.length - a.projects.length || a.name.localeCompare(b.name)),
  };
}

// Small helper: creates an element with a class and text, never parsing HTML.
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function renderReport(levels) {
  reportBody.replaceChildren();
  if (!levels.length) {
    reportBody.append(el('p', 'explain-modal-status', 'The projects are still loading, try again in a moment.'));
    return;
  }

  const report = buildReport(levels);

  const years = new Date().getFullYear() - PROJECTS_SINCE;
  const since = el('p', 'report-since');
  since.append('Building Frontend Mentor challenges since ', el('strong', '', PROJECTS_SINCE),
    years > 0 ? ` (${years} year${years === 1 ? '' : 's'}).` : '.');

  // Stat tiles
  const tiles = el('div', 'report-tiles');
  [
    [report.total, 'Projects'],
    [report.explained, 'With explanation'],
    [report.collaborative, 'Collaborative'],
    [report.knowledgeSharing, 'Knowledge sharing'],
  ].forEach(([value, label]) => {
    const tile = el('div', 'report-tile');
    tile.append(el('strong', 'report-tile-value', value), el('span', 'report-tile-label', label));
    tiles.append(tile);
  });

  // Chart: projects by technology (horizontal bars, one series)
  const max = Math.max(...report.techs.map(tech => tech.projects.length));
  const chart = el('figure', 'report-chart');
  const chartTitle = el('h3', 'report-heading', 'Projects by technology');
  chartTitle.id = 'report-chart-title';
  const bars = el('ul', 'report-bars');
  bars.setAttribute('aria-labelledby', chartTitle.id);

  report.techs.forEach(tech => {
    const count = tech.projects.length;
    const row = el('li', 'report-bar-row');
    row.tabIndex = 0;
    row.setAttribute('aria-label', `${tech.name}: ${count} project${count === 1 ? '' : 's'} (${tech.projects.join(', ')})`);

    const track = el('span', 'report-bar-track');
    const bar = el('span', 'report-bar');
    bar.style.width = `${(count / max) * 100}%`;
    track.append(bar);

    const tip = el('span', 'report-tip');
    tip.setAttribute('aria-hidden', 'true');
    tip.append(el('strong', '', `${tech.name} · ${count}`));
    const tipList = el('ul');
    tech.projects.forEach(name => tipList.append(el('li', '', name)));
    tip.append(tipList);

    row.append(el('span', 'report-bar-label', tech.name), track, el('span', 'report-bar-value', count), tip);
    bars.append(row);
  });

  chart.append(
    chartTitle,
    bars,
    el('figcaption', 'report-caption', 'A project counts once for each technology in its stack, so the bars add up to more than the total. Hover or focus a bar to see its projects.'),
  );

  // Pie chart: projects per level, with a legend that doubles as the data table
  const levelsTitle = el('h3', 'report-heading', 'Projects per level');
  const levelsChart = el('div', 'report-pie');
  levelsChart.append(buildPie(report.levels, report.total), buildPieLegend(report.levels, report.total));
  linkPieHover(levelsChart);

  reportBody.append(since, tiles, chart, levelsTitle, levelsChart);
}

const SVG_NS = 'http://www.w3.org/2000/svg';
const capitalize = (text) => text[0].toUpperCase() + text.slice(1);
const percent = (count, total) => (total ? Math.round((count / total) * 100) : 0);

function svgEl(tag, attrs) {
  const node = document.createElementNS(SVG_NS, tag);
  Object.entries(attrs).forEach(([name, value]) => node.setAttribute(name, value));
  return node;
}

// Point on the circle at `angle` (radians, 0 = 12 o'clock, clockwise).
function polar(cx, cy, r, angle) {
  return [cx + r * Math.sin(angle), cy - r * Math.cos(angle)];
}

// SVG pie: one <path> per level with projects, each named outside its slice.
function buildPie(levels, total) {
  const cx = 160, cy = 110, r = 80;
  const svg = svgEl('svg', { viewBox: '0 0 320 220', class: 'report-pie-svg', role: 'img' });
  svg.setAttribute('aria-label', 'Projects per level: ' +
    levels.map(({ level, count }) => `${capitalize(level)} ${count}`).join(', '));

  const slices = levels.filter(({ count }) => count > 0);
  let start = 0;

  slices.forEach(({ level, count }) => {
    const angle = (count / total) * Math.PI * 2;
    const end = start + angle;
    let shape;

    if (slices.length === 1) {
      shape = svgEl('circle', { cx, cy, r });
    } else {
      const [x1, y1] = polar(cx, cy, r, start);
      const [x2, y2] = polar(cx, cy, r, end);
      const largeArc = angle > Math.PI ? 1 : 0;
      shape = svgEl('path', { d: `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z` });
    }
    shape.setAttribute('class', `report-slice ${level}-slice`);
    shape.dataset.level = level;
    const tooltip = svgEl('title', {});
    tooltip.textContent = `${capitalize(level)}: ${count} project${count === 1 ? '' : 's'} (${percent(count, total)}%)`;
    shape.append(tooltip);
    svg.append(shape);

    // Direct label just outside the slice, anchored away from the centre.
    const mid = start + angle / 2;
    const [lx, ly] = polar(cx, cy, r + 14, mid);
    const anchor = Math.abs(Math.sin(mid)) < 0.2 ? 'middle' : (Math.sin(mid) > 0 ? 'start' : 'end');
    const label = svgEl('text', { x: lx, y: ly, 'text-anchor': anchor, 'dominant-baseline': 'middle', class: 'report-slice-label' });
    label.textContent = `${capitalize(level)} ${percent(count, total)}%`;
    svg.append(label);

    start = end;
  });

  return svg;
}

function buildPieLegend(levels, total) {
  const legend = el('ul', 'report-legend');
  legend.setAttribute('aria-label', 'Projects per level');
  levels.forEach(({ level, count }) => {
    const item = el('li', 'report-legend-item');
    item.dataset.level = level;
    item.append(
      el('span', `report-swatch ${level}-swatch`),
      el('span', 'report-legend-name', capitalize(level)),
      el('span', 'report-legend-value', count),
      el('span', 'report-legend-value', `${percent(count, total)}%`),
    );
    legend.append(item);
  });
  return legend;
}

// Hovering a slice highlights its legend row, and the other way round.
function linkPieHover(container) {
  const setActive = (level) => {
    container.querySelectorAll('[data-level]').forEach(node => {
      node.classList.toggle('is-active', node.dataset.level === level);
    });
    container.classList.toggle('has-active', Boolean(level));
  };
  container.addEventListener('pointerover', (event) => setActive(event.target.closest('[data-level]')?.dataset.level));
  container.addEventListener('pointerleave', () => setActive(null));
}
