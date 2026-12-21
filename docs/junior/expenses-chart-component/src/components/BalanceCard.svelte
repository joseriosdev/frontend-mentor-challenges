<script>
  import logo from '../assets/logo.svg';
  import { formatMoney } from '../lib/expenses.js';

  /** @type {{ balance: number }} */
  let { balance } = $props();
</script>

<section class="card" aria-label="Balance">
  <div>
    <p>My balance</p>
    <p class="amount">{formatMoney(balance)}</p>
  </div>
  <img src={logo} alt="" width="72" height="48" />
</section>

<style>
  .card {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 1.25rem;
    border-radius: 0.625rem;
    background-color: var(--red-500);
    color: var(--white);
  }

  .amount {
    margin-top: 0.375rem;
    font-size: 1.5rem;
    font-weight: 700;
  }

  img {
    width: 3.75rem;
    height: auto;
    margin-right: 0.25rem;
  }

  @media (min-width: 40rem) {
    .card {
      padding: 1.6875rem 2rem;
      border-radius: 1.25rem;
    }

    .amount {
      font-size: 2rem;
    }

    img {
      width: 4.5rem;
      margin-right: 0.4375rem;
    }
  }
</style>
