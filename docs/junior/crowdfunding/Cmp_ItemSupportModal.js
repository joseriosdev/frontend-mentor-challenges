import { defaultValues } from './db.js';

const template = document.createElement('template');
template.innerHTML = `
  <style>
    main {
      margin: 2rem 0;
      border: 1px solid lightgray;
      border-radius: 5px;
      color: var(--dark-grey);
      font-weight: 400;
      cursor: pointer;
      transition: all .3s ease;
    } main:hover {
      border: 1px solid var(--cyan);
      box-shadow: var(--cyan) 0px 0px 9px 1px;
    } main:hover h4 {
      color: var(--cyan);
    } main:hover .circle {
      border: 1px solid var(--cyan);
    } 
    
    .card-on {
      border: 1px solid var(--cyan);
      box-shadow: var(--cyan) 0px 0px 9px 1px;
    } .card-on h4 {
      color: var(--cyan);
    } .card-on .circle {
      border: 1px solid var(--cyan);
    } .card-on .circle div {
      margin: 3px auto 0;
      padding: 0;
      width: 14px;
      height: 14px;
      border-radius: 50%;
      background: var(--cyan);
    }



    h5, h4 {
      margin: 0;
      color: black;
    }

    h5 {
      color: var(--cyan);
      cursor: pointer;
    }

    header {
      width: 90%;
      display: flex;
      flex-direction: row;
      justify-content: flex-start;
      align-items: left;
    }
    header, article, footer {
      padding: 20px;
    } article {
      padding-top: 0;
    }

    button {
      padding: 1rem 2rem;
      border: none;
      border-radius: 25px;
      font-weight: 500;
      background-color: var(--cyan);
      color: white;
      border: none;
    } button:hover {
      background-color: var(--dark-cyan);
      cursor: pointer;
    }

    input {
      width: 2rem;
      padding: .8rem 1.9rem;
      border-radius: 25px;
      border: 1px solid lightgray;
      font-weight: 900;
      color: black;
      outline: none;
    } input:hover {
      border: 1px solid var(--cyan);
    } .input-wrap::before {
      content: '$';
      position: relative;
      left: 20%;
      font-size: 1rem;
      font-weight: 700;
      color: var(--dark-grey);
    }

    .circle {
      width: 20px;
      height: 20px;
      margin-right: 1rem;
      border: 1px solid lightgray;
      border-radius: 50%;
    }

    footer {
      border-top: 1px solid lightgray;
      text-align: center;
    }
    footer div {
      display: flex;
      flex-direction: row;
      justify-content: space-around;
      align-items: center;
    }

    .left {
      color: black;
      font-weight: bold;
      font-size: 19px;
    }

    .d-none {
      display: none;
    }

    .deactivated {
      opacity: .5;
    }

    @media (min-width: 500px) {
      .input-wrap { margin-right: 1rem }
      footer {
        display: flex;
        flex-direction: row;
        justify-content: space-between;
        align-items: center;
      }
    }

    .card-on:hover {
      cursor: default;
    }

    header:focus-visible {
      outline: 2px solid var(--cyan);
      outline-offset: 4px;
      border-radius: 5px;
    }

    main.deactivated {
      cursor: not-allowed;
    } main.deactivated:hover {
      border: 1px solid lightgray;
      box-shadow: none;
    } main.deactivated:hover h4 {
      color: black;
    } main.deactivated:hover .circle {
      border: 1px solid lightgray;
    }

    input.invalid {
      border: 1px solid hsl(0, 70%, 55%);
    }
  </style>

  <main>
    <header role="radio" aria-checked="false" tabindex="0">
      <div class="circle"><div></div></div>
      <div>
        <h4><slot name="title"></slot></h4>
        <h5>Pledge <span class="price"></span> or more</h5>
      </div>
    </header>

    <article>
      <p><slot name="description"></slot></p>
      <p class="left-info"><span class="left"></span> left</p>
    </article>

    <footer class="d-none">
      <p>Enter your pledge</p>
      <div>
        <span class="input-wrap"><input type="number" step="1" aria-label="Pledge amount in dollars" /></span>
        <button type="button">Continue</button>
      </div>
    </footer>
  </main>
`;

const currencyFormatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const numberFormatter = new Intl.NumberFormat('en-US');
const MIN_PLEDGE_NO_REWARD = 1;

/**
 * One selectable pledge option inside the "Back this project" modal.
 *
 * Attributes (keys of defaultValues in db.js):
 *  - cost: minimum pledge for the reward, e.g. "bamboo_cost"
 *  - left: stock counter for the reward, e.g. "item_bamboo_left"
 *  Without both attributes the card is the "Pledge with no reward" option.
 *
 * Events (bubbles + composed, so they cross the Shadow DOM):
 *  - selected-card: { card } the user picked this option
 *  - pledge:        { leftKey, amount } the user confirmed a valid pledge
 */
class Cmp_ItemSupportModal extends HTMLElement
{
  constructor()
  {
    super();

    this._cost = MIN_PLEDGE_NO_REWARD;
    this._selected = false;
    this._initialized = false;
    this.attachShadow({mode: 'open'});
    this.shadowRoot.appendChild(template.content.cloneNode(true));

    this.mainElmt = this.shadowRoot.querySelector('main');
    this.headerElmt = this.shadowRoot.querySelector('header');
    this.footerElmt = this.shadowRoot.querySelector('footer');
    this.inputElmt = this.shadowRoot.querySelector('input');
    this.continueBtn = this.shadowRoot.querySelector('footer button');
  }

  get cost() { return this._cost; }
  set cost(value) { this._cost = value; }

  get leftKey() { return this.getAttribute('left'); }
  get costKey() { return this.getAttribute('cost'); }
  get hasReward() { return Boolean(this.leftKey && this.costKey); }
  get isAvailable() { return !this.hasReward || defaultValues[this.leftKey].value > 0; }

  get selected() { return this._selected; }
  set selected(on)
  {
    const wasSelected = this._selected;
    this._selected = Boolean(on) && this.isAvailable;

    this.mainElmt.classList.toggle('card-on', this._selected);
    this.footerElmt.classList.toggle('d-none', !this._selected);
    this.headerElmt.setAttribute('aria-checked', String(this._selected));

    // Freshly selected: start the input at the minimum pledge
    if(this._selected && !wasSelected)
    {
      this.inputElmt.value = this.cost;
      this.inputElmt.classList.remove('invalid');
    }
  }

  connectedCallback()
  {
    this.refresh();

    // connectedCallback runs again if the element is moved: add listeners only once
    if(this._initialized) return;
    this._initialized = true;

    this.mainElmt.addEventListener('click', () => this.requestSelect());
    this.headerElmt.addEventListener('keydown', (e) =>
    {
      if(e.key === 'Enter' || e.key === ' ')
      {
        e.preventDefault();
        this.requestSelect();
      }
    });

    this.inputElmt.addEventListener('input', () => this.inputElmt.classList.remove('invalid'));
    this.inputElmt.addEventListener('keydown', (e) => { if(e.key === 'Enter') this.handleContinue(); });
    this.continueBtn.addEventListener('click', (e) =>
    {
      e.stopPropagation();
      this.handleContinue();
    });
  }

  /** Re-reads price and stock from db.js. Call it after the data changes. */
  refresh()
  {
    if(this.hasReward)
    {
      this.cost = defaultValues[this.costKey].value;
      this.shadowRoot.querySelector('.price').textContent = currencyFormatter.format(this.cost);
      this.shadowRoot.querySelector('.left').textContent = numberFormatter.format(defaultValues[this.leftKey].value);
    }
    else
    {
      this.shadowRoot.querySelector('h5').classList.add('d-none');
      this.shadowRoot.querySelector('.left-info').classList.add('d-none');
    }

    this.inputElmt.min = this.cost;

    const available = this.isAvailable;
    this.mainElmt.classList.toggle('deactivated', !available);
    this.headerElmt.setAttribute('aria-disabled', String(!available));
    this.headerElmt.tabIndex = available ? 0 : -1;
    if(!available) this.selected = false;
  }

  requestSelect()
  {
    if(!this.isAvailable || this.selected) return;

    this.dispatchEvent(new CustomEvent('selected-card', {
      detail: { card: this },
      bubbles: true, // Allows the event to bubble up through the DOM
      composed: true // Allows the event to cross Shadow DOM boundaries
    }));
  }

  handleContinue()
  {
    const amount = Number(this.inputElmt.value);

    if(!Number.isFinite(amount) || amount < this.cost)
    {
      this.inputElmt.classList.add('invalid');
      this.inputElmt.focus();
      return;
    }

    this.dispatchEvent(new CustomEvent('pledge', {
      detail: { leftKey: this.hasReward ? this.leftKey : null, amount },
      bubbles: true,
      composed: true
    }));
  }
}

window.customElements.define('item-support-modal', Cmp_ItemSupportModal);

/*1. The "Vanilla" JS Approach (Using connectedCallback) 
class DatabaseText extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.shadowRoot.innerHTML = `<p>Loading...</p>`;
    this.data = "Loading...";
  }

  // Triggered when element is added to DOM
  async connectedCallback() {
    await this.fetchData();
    this.render();
  }

  async fetchData() {
    try {
      const response = await fetch('/api/get-text');
      const json = await response.json();
      this.data = json.content; // Assume API returns { content: "..." }
    } catch (error) {
      this.data = "Error loading text";
      console.error(error);
    }
  }

  render() {
    this.shadowRoot.innerHTML = `<p>${this.data}</p>`;
  }
}

customElements.define('database-text', DatabaseText);
---------

2. Using Reactive Properties (Best for updates)
class ReactiveDatabaseText extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._text = "Loading...";
  }

  // Define a setter to trigger re-render
  set text(value) {
    this._text = value;
    this.render();
  }

  get text() {
    return this._text;
  }

  async connectedCallback() {
    // Initial fetch
    const response = await fetch('/api/get-text');
    const json = await response.json();
    this.text = json.content; // Setter updates view
  }

  render() {
    this.shadowRoot.innerHTML = `<p>${this._text}</p>`;
  }
}
customElements.define('reactive-database-text', ReactiveDatabaseText);
-----



3. Using Attributes and attributeChangedCallback
static get observedAttributes() {
  return ['data-id'];
}

attributeChangedCallback(name, oldValue, newValue) {
  if (name === 'data-id' && oldValue !== newValue) {
    this.fetchData(newValue); // Re-fetch on ID change
  }
}

 */