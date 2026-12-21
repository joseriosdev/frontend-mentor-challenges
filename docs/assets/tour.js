/* ---------- Guided tour (first visit from the CV site) ---------- */

// Its own block scope: nothing here leaks to script.js (it only borrows the el() helper).
{
  const CV_SITE = 'https://joseriosdev.github.io/';
  const TOUR_SEEN_KEY = 'tour-seen';
  const GAP = 18; // between the highlighted element and the card
  const MARGIN = 12; // between the card and the screen edges
  const HALO = 8; // extra room around the highlighted element

  // `target` is a selector read when the step opens, because the cards are rendered after a fetch.
  // A step without a target (or whose target is missing) is centred on the screen.
  const STEPS = [
    {
      title: 'Welcome!',
      wave: true,
      text: 'Thanks for coming over from my CV. This is where I keep my Frontend Mentor challenges. Let me show you two things worth trying.',
    },
    {
      target: '.report-btn',
      title: 'The projects report',
      text: 'The whole collection in numbers: projects per level and every technology I used. Click it to take a look.',
    },
    {
      target: '.explain-btn',
      title: 'How each project works',
      text: 'Every card has a “?” button. It opens a walkthrough of the project: its code, concepts and patterns. Click it to read this one.',
    },
    {
      target: 'nav a[rel~="me"]',
      title: 'Back to my CV',
      text: 'One last thing: whenever you want to return to my CV, click on my name up here. Enjoy!',
    },
  ];

  // Storage can be blocked (private mode, strict settings): the tour still works, it just isn't remembered.
  const wasSeen = () => {
    try { return localStorage.getItem(TOUR_SEEN_KEY) !== null; } catch { return false; }
  };
  const markSeen = () => {
    try { localStorage.setItem(TOUR_SEEN_KEY, '1'); } catch { /* nothing to do */ }
  };

  const button = (className, text, onClick) => {
    const node = el('button', className, text);
    node.type = 'button';
    node.addEventListener('click', onClick);
    return node;
  };
  const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

  function startTour() {
    let current = 0;
    let target = null;

    // A modal <dialog> gives the focus trap, Esc to skip and the top layer for free.
    const tour = el('dialog', 'tour');
    tour.setAttribute('aria-labelledby', 'tour-title');
    tour.setAttribute('aria-describedby', 'tour-text');

    // The page behind is inert, so the hole forwards its click to the real element.
    // The report and the explanations open on top, and closing them returns to the tour.
    const spotlight = button('tour-spotlight', '', () => target?.click());

    const card = el('div', 'tour-card');
    const content = el('div', 'tour-content');
    content.setAttribute('aria-live', 'polite');
    const title = el('h2', 'tour-title');
    title.id = 'tour-title';
    const text = el('p', 'tour-text');
    text.id = 'tour-text';
    content.append(title, text);

    const dots = el('div', 'tour-dots');
    dots.setAttribute('aria-hidden', 'true');
    dots.append(...STEPS.map(() => el('span')));

    const skip = button('tour-btn', 'Skip', () => tour.close());
    const back = button('tour-btn', 'Back', () => showStep(current - 1));
    const next = button('tour-btn is-main', 'Next', () => (STEPS[current + 1] ? showStep(current + 1) : tour.close()));
    next.autofocus = true;
    const actions = el('div', 'tour-actions');
    actions.append(skip, dots, back, next);

    card.append(content, actions);
    tour.append(spotlight, card);

    function showStep(index) {
      current = index;
      const step = STEPS[index];
      target?.classList.remove('is-tour-target');
      target = step.target ? document.querySelector(step.target) : null;
      target?.classList.add('is-tour-target');

      title.textContent = step.title;
      if (step.wave) {
        const wave = el('span', 'tour-wave', '👋');
        wave.setAttribute('aria-hidden', 'true');
        title.append(' ', wave);
      }
      text.textContent = step.text;
      [...dots.children].forEach((dot, i) => dot.classList.toggle('is-active', i === index));
      skip.hidden = index === STEPS.length - 1;
      back.hidden = index === 0;
      next.textContent = index === STEPS.length - 1 ? 'Got it' : 'Next';
      spotlight.disabled = !target;
      spotlight.setAttribute('aria-label', `Try it: ${step.title}`);

      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      target?.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
      place();
    }

    // Moves the spotlight over the target and the card next to it; CSS transitions animate both.
    function place() {
      const { clientWidth: width, clientHeight: height } = tour;
      const cardWidth = card.offsetWidth;
      const cardHeight = card.offsetHeight;
      let hole = { left: width / 2, top: height / 2, width: 0, height: 0 };
      let left = (width - cardWidth) / 2;
      let top = (height - cardHeight) / 2;

      if (target) {
        const box = target.getBoundingClientRect();
        hole = { left: box.left - HALO, top: box.top - HALO, width: box.width + HALO * 2, height: box.height + HALO * 2 };
        const middle = box.left + box.width / 2;
        const below = hole.top + hole.height + GAP;
        const fitsBelow = below + cardHeight + MARGIN <= height;
        left = clamp(middle - cardWidth / 2, MARGIN, width - cardWidth - MARGIN);
        top = clamp(fitsBelow ? below : hole.top - GAP - cardHeight, MARGIN, height - cardHeight - MARGIN);
        card.dataset.side = fitsBelow ? 'below' : 'above';
        card.style.setProperty('--arrow-x', `${clamp(middle - left, 20, cardWidth - 20)}px`);
      } else {
        delete card.dataset.side;
      }

      Object.entries(hole).forEach(([name, value]) => { spotlight.style[name] = `${value}px`; });
      card.style.left = `${left}px`;
      card.style.top = `${top}px`;
    }

    // Re-place when the page scrolls or anything changes size (window, late fonts, cards loading).
    const resizing = new ResizeObserver(place);
    [tour, card, document.body].forEach(node => resizing.observe(node));
    window.addEventListener('scroll', place, { passive: true });

    // Runs for "Skip", "Got it" and Esc alike.
    tour.addEventListener('close', () => {
      resizing.disconnect();
      window.removeEventListener('scroll', place);
      target?.classList.remove('is-tour-target');
    });

    document.body.append(tour);
    tour.showModal();
    showStep(0);
    markSeen();
  }

  if (document.referrer.startsWith(CV_SITE) && !wasSeen()) startTour();
}
