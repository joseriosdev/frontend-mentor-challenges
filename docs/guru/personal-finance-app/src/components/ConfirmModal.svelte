<script lang="ts">
  import Button from './Button.svelte';
  import Modal from './Modal.svelte';

  type Props = {
    title: string;
    description: string;
    confirmLabel: string;
    onconfirm: () => void;
    onclose: () => void;
  };
  let { title, description, confirmLabel, onconfirm, onclose }: Props = $props();

  let modal: Modal;

  function confirm() {
    onconfirm();
    modal.close();
  }
</script>

<Modal bind:this={modal} {title} {description} {onclose}>
  <div class="flex flex-col gap-5">
    <Button variant="destructive" onclick={confirm}>{confirmLabel}</Button>
    <button
      type="button"
      onclick={() => modal.close()}
      class="self-center text-grey-500 hover:text-grey-900 motion-safe:transition-colors"
    >
      No, Go Back
    </button>
  </div>
</Modal>
