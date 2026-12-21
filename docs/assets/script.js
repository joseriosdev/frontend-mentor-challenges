const radioBtns = document.querySelectorAll('[name="categories"]');
const grid = document.querySelector('.grid');
const gridContent = {};

// Year of the repo's first commit (2021-05-25), shown in the report.
const PROJECTS_SINCE = 2021;

const REPO_FILE_URL = 'https://github.com/joseriosdev/frontend-mentor-challenges/blob/main/';

// The visitor clicked through from the CV site (also used by tour.js).
const CAME_FROM_CV = document.referrer.startsWith('https://joseriosdev.github.io/');

const explainModal = document.querySelector('.explain-modal');
const explainTitle = explainModal.querySelector('.explain-modal-title');
const explainBody = explainModal.querySelector('.explain-modal-body');
const explanationCache = {};
let markdownLibs = null;
let mermaidLib = null;
let diagramCount = 0;
let projectsData = [];
let techInfo = {};

const fillGridContentObj = (projectsTypeArray) => {
  projectsTypeArray.forEach(projectType => {
    let htmlText = '';

    projectType.projects.forEach(proj => {
      const explainBtn = proj.explanation
        ? `<button type="button" class="explain-btn" data-explanation="${proj.explanation}" data-name="${proj.name}" data-level="${projectType.level}" aria-label="How ${proj.name} works" title="How it works">?</button>`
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

  // Optional: without it, the tech modal just shows the project links.
  fetch('./assets/techInfo.json')
    .then(response => (response.ok ? response.json() : Promise.reject(new Error(`Status: ${response.status}`))))
    .then(info => { techInfo = info; })
    .catch(error => console.error('Error fetching the tech descriptions:', error));
});

function switchBetweenTabs(projectType) {
  grid.innerHTML = gridContent[projectType];
}

/* ---------- Link back to the CV ---------- */

// The HTML link opens a new tab. Visitors who came from the CV go back to it instead:
// if its tab is still open, this one closes; if not, the CV loads in this tab.
if (CAME_FROM_CV) {
  const cvLink = document.querySelector('nav a[rel~="me"]');
  cvLink.removeAttribute('target');

  cvLink.addEventListener('click', (event) => {
    const newTabClick = event.ctrlKey || event.metaKey || event.shiftKey;
    // `opener` is the CV tab, and only exists when the CV links here with rel="opener".
    if (newTabClick || !window.opener || window.opener.closed) return;

    event.preventDefault();
    window.close();
    // Still here? The browser refused to close the tab, so follow the link.
    setTimeout(() => { window.location.href = cvLink.href; }, 300);
  });
}

/* ---------- Explanation modal ---------- */

// One listener on the grid (event delegation): the cards are re-rendered on every tab change.
grid.addEventListener('click', (event) => {
  const btn = event.target.closest('.explain-btn');
  if (btn) openExplanation(btn.dataset.explanation, btn.dataset.name, btn.dataset.level);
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

async function openExplanation(path, name, level) {
  explainTitle.textContent = name;
  explainModal.dataset.level = level;
  explainModal.classList.remove('is-paged');
  explainBody.innerHTML = '<p class="explain-modal-status">Loading...</p>';
  explainModal.showModal();
  explainBody.scrollTop = 0;

  try {
    explanationCache[path] ??= await renderExplanation(path, name);
    explainBody.innerHTML = explanationCache[path].html;
    explainModal.classList.toggle('is-paged', explanationCache[path].paged);
  } catch (error) {
    console.error('Error loading explanation:', error);
    explainBody.innerHTML = '<p class="explain-modal-status">Sorry, the explanation could not be loaded.</p>';
  }
}

async function renderExplanation(path, name) {
  const [{ marked, DOMPurify }, response] = await Promise.all([loadMarkdownLibs(), fetch(path)]);
  if (!response.ok) {
    throw new Error(`Error getting explanation. Status: ${response.status}`);
  }

  const markdown = await response.text();
  const container = document.createElement('div');
  container.innerHTML = DOMPurify.sanitize(marked.parse(markdown));
  fixLinks(container);
  const flow = takeFlowSource(container);

  // A project built in several tickets has one H1 per page (Overview, T1 · ..., Wrap-up);
  // the others have one H1 (or none) and get one page per H2 section instead.
  const paged = container.querySelectorAll(':scope > h1').length > 1
    ? buildTicketPages(container, name)
    : buildSectionPages(container, name);
  if (flow) addFlowButton(container, path);
  return { html: container.innerHTML, paged, flow };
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

/* ---------- Flow diagram (the "Flow Diagram" ```mermaid block) ---------- */

const flowModal = document.querySelector('.flow-modal');
const flowTitle = flowModal.querySelector('.explain-modal-title');
const flowViewport = flowModal.querySelector('.flow-viewport');
const flowCanvas = flowModal.querySelector('.flow-canvas');
const flowStatus = flowModal.querySelector('.flow-status');
const FLOW_ZOOM = { min: 0.15, max: 4, step: 1.25 };
const flowView = { x: 0, y: 0, scale: 1 };
const flowPointers = new Map(); // pointerId -> last position; two of them = pinch

// Takes the diagram source out of the page: the Overview shows a button instead.
function takeFlowSource(container) {
  const code = container.querySelector('pre > code.language-mermaid');
  if (!code) return null;
  const heading = code.parentElement.previousElementSibling;
  if (/^flow diagram$/i.test(heading?.textContent.trim())) heading.remove();
  code.parentElement.remove();
  return code.textContent;
}

function addFlowButton(container, path) {
  const btn = el('button', 'flow-btn', 'View the whole flow');
  btn.type = 'button';
  btn.dataset.flow = path;
  (container.querySelector('.explain-hero') ?? container).append(btn);
}

// Mermaid is a heavy library: it is only downloaded when someone asks for a diagram.
function loadMermaid() {
  mermaidLib ??= import('https://cdn.jsdelivr.net/npm/mermaid@11/+esm')
    .then(({ default: mermaid }) => {
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'strict', // the SVG doesn't go through DOMPurify, so Mermaid must sanitize it
        suppressErrorRendering: true,
        theme: 'neutral',
      });
      return mermaid;
    })
    .catch(error => {
      mermaidLib = null; // so the next click tries again
      throw error;
    });
  return mermaidLib;
}

async function openFlow(path) {
  const explanation = explanationCache[path];
  flowTitle.textContent = `${explainTitle.textContent}: the whole flow`;
  flowModal.dataset.level = explainModal.dataset.level;
  flowModal.dataset.path = path;
  flowCanvas.replaceChildren();
  flowStatus.textContent = 'Drawing the diagram...';
  flowPointers.clear();
  flowModal.showModal();

  try {
    if (!explanation.flowSvg) {
      const mermaid = await loadMermaid();
      explanation.flowSvg = (await mermaid.render(`flow-diagram-${diagramCount++}`, explanation.flow)).svg;
    }
    // Closed, or another diagram opened, while this one was loading.
    if (!flowModal.open || flowModal.dataset.path !== path) return;
    flowCanvas.innerHTML = explanation.flowSvg;
    const svg = flowCanvas.querySelector('svg');
    const { width, height } = svg.viewBox.baseVal;
    Object.assign(svg.style, { width: `${width}px`, height: `${height}px`, maxWidth: 'none' });
    flowStatus.textContent = '';
    fitFlow();
  } catch (error) {
    console.error('Error drawing the flow diagram:', error);
    if (flowModal.dataset.path === path) flowStatus.textContent = 'Sorry, the diagram could not be loaded.';
  }
}

function applyFlowView() {
  flowCanvas.style.transform = `translate(${flowView.x}px, ${flowView.y}px) scale(${flowView.scale})`;
}

// The whole diagram, centered.
function fitFlow() {
  const svg = flowCanvas.querySelector('svg');
  if (!svg) return;
  const { width, height } = svg.viewBox.baseVal;
  const { clientWidth, clientHeight } = flowViewport;
  const margin = 32;
  const fit = Math.min((clientWidth - margin) / width, (clientHeight - margin) / height, 1.25);
  flowView.scale = Math.max(fit, FLOW_ZOOM.min);
  flowView.x = (clientWidth - width * flowView.scale) / 2;
  flowView.y = (clientHeight - height * flowView.scale) / 2;
  applyFlowView();
}

function panFlow(dx, dy) {
  flowView.x += dx;
  flowView.y += dy;
  applyFlowView();
}

// Zooms around a point of the viewport (its center by default), which stays in place.
function zoomFlow(factor, x = flowViewport.clientWidth / 2, y = flowViewport.clientHeight / 2) {
  const scale = Math.min(Math.max(flowView.scale * factor, FLOW_ZOOM.min), FLOW_ZOOM.max);
  const ratio = scale / flowView.scale;
  flowView.x = x - (x - flowView.x) * ratio;
  flowView.y = y - (y - flowView.y) * ratio;
  flowView.scale = scale;
  applyFlowView();
}

const flowActions = {
  in: () => zoomFlow(FLOW_ZOOM.step),
  out: () => zoomFlow(1 / FLOW_ZOOM.step),
  fit: fitFlow,
};

explainBody.addEventListener('click', (event) => {
  const btn = event.target.closest('.flow-btn');
  if (btn) openFlow(btn.dataset.flow);
});

// Head start: the download begins when the pointer or the focus reaches the button.
['pointerover', 'focusin'].forEach(type => explainBody.addEventListener(type, (event) => {
  if (event.target.closest('.flow-btn')) loadMermaid().catch(() => {});
}));

flowModal.addEventListener('click', (event) => {
  if (event.target === flowModal) flowModal.close();
  flowActions[event.target.closest('[data-zoom]')?.dataset.zoom]?.();
});

flowViewport.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return;
  flowViewport.setPointerCapture(event.pointerId);
  flowPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
});

flowViewport.addEventListener('pointermove', (event) => {
  const last = flowPointers.get(event.pointerId);
  if (!last) return;
  const now = { x: event.clientX, y: event.clientY };
  const other = [...flowPointers].find(([id]) => id !== event.pointerId)?.[1];
  flowPointers.set(event.pointerId, now);

  if (!other) {
    panFlow(now.x - last.x, now.y - last.y);
    return;
  }
  // Pinch: pan by the movement of the middle point, zoom by the change of distance.
  panFlow((now.x - last.x) / 2, (now.y - last.y) / 2);
  const distance = point => Math.hypot(point.x - other.x, point.y - other.y) || 1;
  const box = flowViewport.getBoundingClientRect();
  zoomFlow(distance(now) / distance(last), (now.x + other.x) / 2 - box.left, (now.y + other.y) / 2 - box.top);
});

['pointerup', 'pointercancel'].forEach(type => flowViewport.addEventListener(type, (event) => {
  flowPointers.delete(event.pointerId);
}));

flowViewport.addEventListener('wheel', (event) => {
  event.preventDefault();
  const box = flowViewport.getBoundingClientRect();
  zoomFlow(Math.exp(-event.deltaY * 0.0015), event.clientX - box.left, event.clientY - box.top);
}, { passive: false });

flowViewport.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const action = {
    ArrowUp: () => panFlow(0, 60),
    ArrowDown: () => panFlow(0, -60),
    ArrowLeft: () => panFlow(60, 0),
    ArrowRight: () => panFlow(-60, 0),
    '+': flowActions.in,
    '=': flowActions.in,
    '-': flowActions.out,
    0: flowActions.fit,
  }[event.key];
  if (!action) return;
  event.preventDefault();
  action();
});

/* ---------- Paged explanations (one page per H1) ---------- */

const TICKET_TITLE = /^T(\d+)\s*·\s*/;

// "T2 · Reading dashboard: list, filters" -> "2 · Reading dashboard"; "Tooling & Commands" stays.
function pageLabel(title) {
  const ticket = title.match(TICKET_TITLE);
  const text = title.replace(TICKET_TITLE, '').split(':')[0].trim();
  return ticket ? `${ticket[1]} · ${text}` : text;
}

// Groups the rendered markdown into pages, starting a new one at each `tag` heading.
function splitPages(container, tag) {
  const pages = [];
  [...container.children].forEach(node => {
    if (node.tagName === tag || !pages.length) {
      const title = node.tagName === tag ? node.textContent.trim() : '';
      pages.push({ title, ticket: title.match(TICKET_TITLE)?.[1], nodes: [] });
    }
    pages.at(-1).nodes.push(node);
  });
  return pages;
}

// Several tickets: one page per H1, the first one (Overview) laid out as a hero + ticket chain.
function buildTicketPages(container, name) {
  const pages = splitPages(container, 'H1');
  const tickets = pages.filter(page => page.ticket);
  const overview = pages[0].ticket ? null : buildOverview(pages[0].nodes, name, pages, tickets.length);
  renderPages(container, pages, overview);
  return true;
}

// One ticket: "## Summary" becomes the Overview page and every other H2 section a page of its own,
// with its H2 promoted to the page title (H1), like the ticket pages.
function buildSectionPages(container, name) {
  const sections = splitPages(container, 'H2');
  // Anything before the first H2 (the "X: how it works" H1, a note) goes to the hero.
  const intro = sections[0]?.title ? [] : (sections.shift()?.nodes ?? []).filter(node => node.tagName !== 'H1');
  if (!sections.length) return false;

  const summaryIndex = sections.findIndex(section => /^summary$/i.test(section.title));
  const summary = summaryIndex >= 0 ? sections.splice(summaryIndex, 1)[0].nodes.slice(1) : [];

  sections.forEach(section => {
    const title = el('h1');
    title.append(...section.nodes[0].childNodes);
    section.nodes[0] = title;
  });

  const pages = [{ title: 'Overview', nodes: [] }, ...sections];
  renderPages(container, pages, buildSummaryOverview(name, intro, summary, pages));
  return true;
}

// Splits the pages into tab panels with a pill navigation (ARIA tabs).
// `overview`, when given, replaces the first page's nodes.
function renderPages(container, pages, overview) {
  const tabs = el('div', 'explain-tabs');
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', 'Explanation pages');

  const panels = pages.map((page, index) => {
    const tab = el('button', 'explain-tab', pageLabel(page.title) || 'Overview');
    tab.type = 'button';
    tab.id = `explain-tab-${index}`;
    tab.dataset.goto = index;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', `explain-page-${index}`);
    tab.setAttribute('aria-selected', index === 0);
    tab.tabIndex = index === 0 ? 0 : -1;
    tabs.append(tab);

    const panel = el('section', 'explain-page');
    panel.id = `explain-page-${index}`;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    panel.hidden = index !== 0;

    if (index === 0 && overview) {
      panel.classList.add('explain-page--overview');
      panel.append(...overview);
    } else {
      panel.append(...page.nodes);
    }
    panel.append(buildPager(pages, index));
    return panel;
  });

  container.replaceChildren(tabs, ...panels);
}

// Overview: a hero (eyebrow, project name, lead), the ticket chain as cards, then every other
// "## Heading + list" as a card in a grid.
function buildOverview(nodes, name, pages, ticketCount) {
  const [heading, ...rest] = nodes[0]?.tagName === 'H1' ? nodes : [null, ...nodes];
  const hero = el('header', 'explain-hero');
  const title = el('h1', 'explain-hero-title', name);
  hero.append(el('p', 'explain-eyebrow', `Overview · ${ticketCount} ticket${ticketCount === 1 ? '' : 's'}`), title);
  heading?.remove();

  const sections = [];
  rest.forEach(node => {
    if (node.tagName === 'H2') sections.push([node]);
    else if (sections.length) sections.at(-1).push(node);
    else hero.append(node);
  });

  const output = [hero];
  let cards = null;
  sections.forEach(([h2, ...content]) => {
    const list = content.find(node => node.tagName === 'OL');
    if (list) {
      list.classList.add('explain-flow');
      list.querySelectorAll(':scope > li').forEach(li => buildFlowCard(li, pages));
      const flow = el('div', 'explain-flow-section');
      flow.append(h2, ...content);
      output.push(flow);
      cards = null;
      return;
    }
    if (!cards) {
      cards = el('div', 'explain-cards');
      output.push(cards);
    }
    const card = el('section', 'explain-card');
    card.append(h2, ...content);
    cards.append(card);
  });
  return output;
}

// "**T1 · Foundation**: one line" -> a card button that opens the T1 page.
function buildFlowCard(li, pages) {
  li.querySelectorAll('p').forEach(p => p.replaceWith(...p.childNodes));
  const strong = li.querySelector('strong');
  const ticket = strong?.textContent.match(/^T(\d+)/)?.[1];
  const target = pages.findIndex(page => page.ticket === ticket);

  const card = el(target >= 0 ? 'button' : 'div', 'explain-flow-card');
  if (target >= 0) {
    card.type = 'button';
    card.dataset.goto = target;
  }
  const title = el('span', 'explain-flow-title');
  if (strong) {
    title.append(...strong.childNodes);
    strong.remove();
  }
  const desc = el('span', 'explain-flow-desc');
  desc.append(...li.childNodes);
  const first = desc.firstChild;
  if (first?.nodeType === Node.TEXT_NODE) first.textContent = first.textContent.replace(/^\s*[:—–-]\s*/, '');

  card.append(title, desc);
  li.append(card);
}

const TAKEAWAYS_LEAD = /\s*(The )?main things to take away:\s*$/i;

// One-ticket Overview: a hero with the summary's first paragraph, the rest of the summary
// (the "main things to take away" list) as a card, then one card button per page.
function buildSummaryOverview(name, intro, summary, pages) {
  const hero = el('header', 'explain-hero');
  hero.append(el('p', 'explain-eyebrow', 'Overview · How it works'), el('h1', 'explain-hero-title', name), ...intro);

  const rest = [...summary];
  if (rest[0]?.tagName === 'P') {
    const lead = rest.shift();
    const last = lead.lastChild;
    if (last?.nodeType === Node.TEXT_NODE) last.textContent = last.textContent.replace(TAKEAWAYS_LEAD, '');
    hero.append(lead);
  }
  if (rest[0]?.tagName === 'P' && !rest[0].textContent.replace(TAKEAWAYS_LEAD, '')) rest.shift();

  const output = [hero];
  if (rest.length) {
    const cards = el('div', 'explain-cards');
    let card = el('section', 'explain-card');
    card.append(el('h2', '', 'Key takeaways'));
    cards.append(card);
    // A "### Heading" in the summary (e.g. Stack) starts a card of its own.
    rest.forEach(node => {
      if (node.tagName === 'H3') {
        card = el('section', 'explain-card');
        card.append(el('h2', '', node.textContent));
        cards.append(card);
      } else {
        card.append(node);
      }
    });
    output.push(cards);
  }

  const toc = el('div', 'explain-flow-section');
  const grid = el('div', 'explain-toc');
  pages.slice(1).forEach((page, i) => {
    const card = el('button', 'explain-flow-card');
    card.type = 'button';
    card.dataset.goto = i + 1;
    card.append(el('span', 'explain-flow-title', pageLabel(page.title)));
    const text = pageSummary(page.nodes);
    if (text) card.append(el('span', 'explain-flow-desc', text));
    grid.append(card);
  });
  toc.append(el('h2', '', 'In this explanation'), grid);
  output.push(toc);
  return output;
}

// A line for a page's card: its sub-headings ("Native radios, State selectors, …"),
// or else the first sentence of its first paragraph or list.
function pageSummary(nodes, max = 110) {
  const headings = nodes.filter(node => node.tagName === 'H3')
    .map(node => node.textContent.trim().replace(/^\d+\.\s*/, ''));
  const first = nodes.find(node => ['P', 'UL', 'OL'].includes(node.tagName))?.textContent.trim() ?? '';
  const text = headings.length ? headings.join(', ') : (first.match(/^.*?[.!?:](\s|$)/)?.[0].trim() ?? first);
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}

function buildPager(pages, index) {
  const pager = el('div', 'explain-pager');
  [[index - 1, '← '], [index + 1, '']].forEach(([target, arrow]) => {
    if (!pages[target]) return;
    const label = pageLabel(pages[target].title) || 'Overview';
    const btn = el('button', `explain-pager-btn${arrow ? '' : ' is-next'}`, arrow ? arrow + label : label + ' →');
    btn.type = 'button';
    btn.dataset.goto = target;
    pager.append(btn);
  });
  return pager;
}

function showPage(index) {
  const tabs = explainBody.querySelectorAll('[role="tab"]');
  if (!tabs[index]) return;
  tabs.forEach((tab, i) => {
    tab.setAttribute('aria-selected', i === index);
    tab.tabIndex = i === index ? 0 : -1;
  });
  explainBody.querySelectorAll('[role="tabpanel"]').forEach((panel, i) => { panel.hidden = i !== index; });
  tabs[index].focus({ preventScroll: true });
  tabs[index].scrollIntoView({ block: 'nearest', inline: 'nearest' });
  explainBody.scrollTop = 0;
}

// The pages are re-rendered from the cache on every open, so listen on the body (event delegation).
explainBody.addEventListener('click', (event) => {
  const target = event.target.closest('[data-goto]');
  if (target) showPage(Number(target.dataset.goto));
});

// Tabs pattern: arrows move between tabs, Home/End jump to the first/last one.
explainBody.addEventListener('keydown', (event) => {
  const tab = event.target.closest('[role="tab"]');
  if (!tab) return;
  const count = explainBody.querySelectorAll('[role="tab"]').length;
  const current = Number(tab.dataset.goto);
  const next = {
    ArrowRight: (current + 1) % count,
    ArrowLeft: (current - 1 + count) % count,
    Home: 0,
    End: count - 1,
  }[event.key];
  if (next === undefined) return;
  event.preventDefault();
  showPage(next);
});

/* ---------- Projects report modal ---------- */

const reportModal = document.querySelector('.report-modal');
const reportBody = reportModal.querySelector('.report-body');

// Card titles use short tags ("HTML/CSS - JS"); show them with their usual names.
const TECH_NAMES = {
  JS: 'JavaScript',
  TS: 'TypeScript',
  REACT: 'React',
  ANGULAR: 'Angular',
  VUE: 'Vue',
  SVELTE: 'Svelte',
  SOLIDJS: 'SolidJS',
  TAILWIND: 'Tailwind',
};

// The base of every web project, so the report only shows them after "Show all".
const BASE_TECHS = new Set(['HTML/CSS', 'JS']);
const MAIN_TECHS_LIMIT = 10;

// Most used first, then by name.
const byUse = (a, b) => b.projects.length - a.projects.length || a.name.localeCompare(b.name);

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
  const projects = levels.flatMap(level => level.projects.map(proj => ({ ...proj, level: level.level })));
  const techs = new Map();
  const base = new Map();
  const tools = new Map();
  const count = (map, key, name, proj) => {
    if (!map.has(key)) map.set(key, { name, projects: [] });
    map.get(key).projects.push(proj);
  };

  projects.forEach(proj => {
    proj.title.split(' - ').forEach(tag => {
      const key = tag.trim().toUpperCase();
      count(BASE_TECHS.has(key) ? base : techs, key, TECH_NAMES[key] ?? tag.trim(), proj);
    });
    proj.tools?.forEach(tool => count(tools, tool, tool, proj));
  });

  const sortedTechs = [...techs.values()].sort(byUse);

  return {
    total: projects.length,
    explained: projects.filter(proj => proj.explanation).length,
    fullstack: projects.filter(proj => /full-?\s?stack/i.test(proj.subtitle)).length,
    collaborative: projects.filter(proj => /collaborative/i.test(proj.subtitle)).length,
    knowledgeSharing: projects.filter(proj => /knowledge sharing/i.test(proj.subtitle)).length,
    levels: levels.map(level => ({ level: level.level, count: level.projects.length })),
    // One sorted list; `extra` marks the bars behind "Show all": techs past the limit, base techs, tools and libraries.
    techs: [
      ...sortedTechs.map((tech, i) => ({ ...tech, extra: i >= MAIN_TECHS_LIMIT })),
      ...[...base.values(), ...tools.values()].map(tech => ({ ...tech, extra: true })),
    ].sort(byUse),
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
    [report.total, 'Projects', `${report.explained} with explanation`],
    [report.fullstack, 'Fullstack'],
    [report.collaborative, 'Collaborative'],
    [report.knowledgeSharing, 'Knowledge sharing'],
  ].forEach(([value, label, note]) => {
    const tile = el('div', 'report-tile');
    tile.append(el('strong', 'report-tile-value', value), el('span', 'report-tile-label', label));
    if (note) tile.append(el('span', 'report-tile-note', note));
    tiles.append(tile);
  });

  const chart = buildTechChart(report.techs);

  // Pie chart: projects per level, with a legend that doubles as the data table
  const levelsTitle = el('h3', 'report-heading', 'Projects per level');
  const levelsChart = el('div', 'report-pie');
  levelsChart.append(buildPie(report.levels, report.total), buildPieLegend(report.levels, report.total));
  linkPieHover(levelsChart);

  reportBody.append(since, tiles, levelsTitle, levelsChart, chart);
}

// Projects by technology: the main techs, with the rest hidden until "Show all" is pressed.
// The scale covers every bar, so the visible ones don't resize when the chart expands.
function buildTechChart(techs) {
  const chart = el('figure', 'report-chart');
  const title = el('h3', 'report-heading', 'Projects by technology');
  title.id = 'report-chart-title';
  const bars = buildBars(techs, title.id);
  chart.append(title, bars);

  if (techs.some(tech => tech.extra)) {
    const label = el('span', '', 'Show all');
    const icon = el('i', 'fa fa-angle-down');
    icon.setAttribute('aria-hidden', 'true');
    const toggle = el('button', 'report-toggle');
    toggle.type = 'button';
    toggle.setAttribute('aria-controls', bars.id);
    toggle.setAttribute('aria-expanded', 'false');
    toggle.append(label, icon);
    toggle.addEventListener('click', async () => {
      const expanded = bars.classList.toggle('is-expanded');
      toggle.setAttribute('aria-expanded', String(expanded));
      label.textContent = expanded ? 'Show less' : 'Show all';
      // No tooltips while the rows slide under the pointer.
      bars.classList.add('is-animating');
      await Promise.allSettled(bars.getAnimations({ subtree: true }).map(animation => animation.finished));
      bars.classList.remove('is-animating');
      // Collapsing removes a lot of height above the button: keep it in view.
      if (!expanded) toggle.scrollIntoView({ block: 'nearest' });
    });
    chart.append(toggle);
  }

  chart.append(el('figcaption', 'report-caption', 'A project counts once for each technology it uses, so the bars add up to more than the total. Select a bar to see what the technology is for and open its projects.'));
  return chart;
}

function buildBars(techs, labelId) {
  const max = Math.max(...techs.map(tech => tech.projects.length));
  const bars = el('ul', 'report-bars');
  bars.id = 'report-bars';
  let extras = 0;
  bars.setAttribute('aria-labelledby', labelId);

  techs.forEach(tech => {
    const count = tech.projects.length;
    const row = el('li', tech.extra ? 'report-bar-row is-extra' : 'report-bar-row');
    if (tech.extra) row.style.setProperty('--order', extras++); // staggers the animation

    // A real button stretched over the row: click, Enter and Space open the tech modal.
    const open = el('button', 'report-bar-btn');
    open.type = 'button';
    open.setAttribute('aria-haspopup', 'dialog');
    open.setAttribute('aria-label', `${tech.name}: ${projectCount(count)}, see details`);
    open.addEventListener('click', () => showTech(tech));

    const track = el('span', 'report-bar-track');
    const bar = el('span', 'report-bar');
    bar.style.width = `${(count / max) * 100}%`;
    track.append(bar);

    const tip = el('span', 'report-tip');
    tip.setAttribute('aria-hidden', 'true');
    tip.append(el('strong', '', `${tech.name} · ${count}`));
    const tipList = el('ul');
    tech.projects.forEach(proj => tipList.append(el('li', '', proj.name)));
    tip.append(tipList);

    const label = el('span', 'report-bar-label', tech.name);
    const value = el('span', 'report-bar-value', count);
    [label, value].forEach(node => node.setAttribute('aria-hidden', 'true')); // the button already says it
    row.append(open, label, track, value, tip);
    bars.append(row);
  });
  return bars;
}

/* ---------- Tech modal (opens on top of the report) ---------- */

const techModal = document.querySelector('.tech-modal');
const techTitle = techModal.querySelector('.explain-modal-title');
const techBody = techModal.querySelector('.tech-body');
const projectCount = (count) => `${count} project${count === 1 ? '' : 's'}`;

techModal.addEventListener('click', (event) => {
  if (event.target === techModal) techModal.close();
});

function showTech(tech) {
  techTitle.textContent = tech.name;
  techBody.replaceChildren();
  if (techInfo[tech.name]) techBody.append(el('p', 'tech-about', techInfo[tech.name]));

  const list = el('ul', 'tech-projects');
  tech.projects.forEach(proj => {
    const link = el('a', 'tech-project');
    link.href = proj.url;
    link.target = '_blank'; // keeps the report open
    link.rel = 'noopener';
    const icon = el('i', 'fa fa-external-link');
    icon.setAttribute('aria-hidden', 'true');
    link.append(el('span', `report-swatch ${proj.level}-swatch`), el('span', 'tech-project-name', proj.name),
      el('span', 'tech-project-level', capitalize(proj.level)), icon);
    const item = el('li');
    item.append(link);
    list.append(item);
  });

  techBody.append(el('h3', 'tech-heading', `Used in ${projectCount(tech.projects.length)}`), list);
  techModal.showModal();
  techBody.scrollTop = 0;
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
    const [lx, ly] = polar(cx, cy, r + 8, mid);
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
