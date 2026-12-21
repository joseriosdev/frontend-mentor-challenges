<script lang="ts">
  type Props = {
    label: string;
    value: string;
    /** Marks a money field: shows '$' and asks phones for the number keyboard. */
    prefix?: '$';
    placeholder?: string;
    maxlength?: number;
    error?: string;
    hint?: string;
  };
  let { label, value = $bindable(), prefix, placeholder, maxlength, error, hint }: Props = $props();

  const id = $props.id();
  let input: HTMLInputElement;

  export function focus() {
    input.focus();
  }
</script>

<div class="flex flex-col gap-1">
  <label for={id} class="type-5 font-bold text-grey-500">{label}</label>
  <div class="relative">
    {#if prefix}
      <span aria-hidden="true" class="absolute inset-y-0 left-5 flex items-center text-grey-500">{prefix}</span>
    {/if}
    <input
      bind:this={input}
      bind:value
      {id}
      type="text"
      inputmode={prefix ? 'decimal' : undefined}
      {placeholder}
      {maxlength}
      autocomplete="off"
      aria-invalid={error ? 'true' : undefined}
      aria-describedby={error || hint ? `${id}-note` : undefined}
      class={[
        'h-11.25 w-full rounded-lg border bg-white pr-5 placeholder:text-grey-500 motion-safe:transition-colors',
        prefix ? 'pl-10.5' : 'pl-5',
        error ? 'border-red' : 'border-beige-500 hover:border-grey-900 focus:border-grey-900',
      ]}
    />
  </div>
  {#if error || hint}
    <p id={`${id}-note`} class={['type-5', error ? 'text-red' : 'text-right text-grey-500']}>{error || hint}</p>
  {/if}
</div>
