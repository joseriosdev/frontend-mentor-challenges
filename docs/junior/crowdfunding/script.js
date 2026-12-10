import { defaultValues, defaultValType } from './db.js';
const bookmarkElmt = document.querySelector('.bookmark-container');
//--
const burgerElmt = document.querySelector('.burger');
const burgerMenuElmt = document.querySelector('.burger-menu');
//--
const supportModalElmt = document.getElementById('support-modal');
const successModalElmt = document.getElementById('success-modal');
const getSupportCards = () => [...supportModalElmt.querySelectorAll('item-support-modal')];
//--
let isBookmarked = false;

const numberFormatter = new Intl.NumberFormat('en-US');
const moneyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0
});

/** -------- EVENTS -------- **/
const handleContentLoaded = () =>
{
  renderValues();
  handleBookmark(bookmarkElmt, false);
};

document.addEventListener('DOMContentLoaded', handleContentLoaded);

bookmarkElmt.addEventListener('click', (e) =>
{
  e.preventDefault();
  handleBookmark(bookmarkElmt, true);
});
bookmarkElmt.addEventListener('mouseenter', () => handleBookmarkHover(true));
bookmarkElmt.addEventListener('mouseleave', () => handleBookmarkHover(false));

burgerElmt.addEventListener('click', () =>
{
  burgerMenuElmt.classList.toggle('open');
  burgerElmt.classList.toggle('ex');
  document.body.classList.toggle('overflow-hidden');
});

// "Back this project": open the modal with nothing selected
document.querySelector('.main-btn').addEventListener('click', () => openSupportModal(null));

// "Select Reward" on a main page card: open the modal with that reward selected
document.querySelectorAll('.item-card button[data-reward]').forEach(btn =>
{
  btn.addEventListener('click', () => openSupportModal(btn.dataset.reward));
});

document.getElementById('close-support-modal-x').addEventListener('click', () => closeModal(supportModalElmt));
document.getElementById('got-it-btn').addEventListener('click', () => closeModal(successModalElmt));

// Clicking the dark backdrop closes the modal
[supportModalElmt, successModalElmt].forEach(modal =>
{
  modal.addEventListener('click', (e) => { if(e.target === modal) closeModal(modal); });
});

document.addEventListener('keydown', (e) =>
{
  if(e.key !== 'Escape') return;
  [supportModalElmt, successModalElmt].forEach(modal =>
  {
    if(!modal.classList.contains('d-none')) closeModal(modal);
  });
});

// Only one card can be selected at a time (radio behaviour)
supportModalElmt.addEventListener('selected-card', (e) => selectSupportCard(e.detail.card));

supportModalElmt.addEventListener('pledge', (e) => handlePledge(e.detail));
/** -------- END EVENTS -------- **/


/////////////////////////////////////////////////////////////////////////////
function openModal(modal)
{
  modal.classList.remove('d-none');
  document.body.classList.add('overflow-hidden');
}

function closeModal(modal)
{
  modal.classList.add('d-none');
  document.body.classList.remove('overflow-hidden');
}

function openSupportModal(leftKey)
{
  openModal(supportModalElmt);

  const card = getSupportCards().find(c => leftKey && c.leftKey === leftKey) ?? null;
  selectSupportCard(card);
  card?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function selectSupportCard(selectedCard)
{
  getSupportCards().forEach(card => card.selected = card === selectedCard);
}

function handlePledge({ leftKey, amount })
{
  if(leftKey)
  {
    const stock = defaultValues[leftKey];
    if(stock.value <= 0) return;
    stock.value--;
  }

  defaultValues.money_raised.value += amount;
  defaultValues.total_backers.value++;

  renderValues();
  selectSupportCard(null);
  closeModal(supportModalElmt);
  openModal(successModalElmt);
}

/** Paints every value from db.js on the page and syncs the modal cards. */
function renderValues()
{
  Object.keys(defaultValues).forEach(key =>
  {
    const val = defaultValues[key];

    updateNum(val);
    confirmPledgeAvailability(key, val);
  });

  getSupportCards().forEach(card => card.refresh());
}

function handleBookmark(element, toggle)
{
  const rootedStyles = window.getComputedStyle(document.documentElement);
  const circle = element.querySelector('circle');
  const path = element.querySelector('path');
  const button = element.querySelector('.bookmark-btn');

  if(toggle)
  {
    isBookmarked = !isBookmarked;
  }

  if(isBookmarked)
  {
    circle.style.fill = rootedStyles.getPropertyValue('--cyan').trim();
    path.style.fill = 'white';
    button.textContent = 'Bookmarked';
    button.style.color = rootedStyles.getPropertyValue('--cyan').trim();
  }
  else
  {
    circle.style.fill = rootedStyles.getPropertyValue('--bookmark-circle').trim();
    path.style.fill = rootedStyles.getPropertyValue('--bookmark-path').trim();
    button.textContent = 'Bookmark';
    button.style.color = rootedStyles.getPropertyValue('--dark-grey').trim();
  }
}

function handleBookmarkHover(isEntered)
{
  const rootedStyles = window.getComputedStyle(document.documentElement);
  const circle = bookmarkElmt.querySelector('circle');
  const button = bookmarkElmt.querySelector('.bookmark-btn');

  if(isBookmarked)
  {
    circle.style.fill = rootedStyles.getPropertyValue(isEntered ? '--dark-cyan' : '--cyan').trim();
    button.style.color = rootedStyles.getPropertyValue('--cyan').trim();
  }
  else
  {
    circle.style.fill = rootedStyles.getPropertyValue(isEntered ? '--dark-grey' : '--bookmark-circle').trim();
    button.style.color = rootedStyles.getPropertyValue('--dark-grey').trim();
  }
}

function updateNum(obj)
{
  if(obj.type === defaultValType.MONEY)
  {
    obj.element.textContent = moneyFormatter.format(obj.value);
  }
  else if(obj.type === defaultValType.NUMBER)
  {
    obj.element.textContent = numberFormatter.format(obj.value);
  }
  else
  {
    obj.element.style.setProperty('--before-progress-w', `${obj.value}%`);
  }
}

function confirmPledgeAvailability(key, val)
{
  if(!key.startsWith('item_')) return;

  const cardElmt = document.querySelector(`.item-card:has(#${val.element.id})`);
  const btn = cardElmt.querySelector('button');
  const available = val.value > 0;

  cardElmt.classList.toggle('inactive-pledge', !available);
  btn.disabled = !available;
  btn.textContent = available ? 'Select Reward' : 'Out of Stock';
}
