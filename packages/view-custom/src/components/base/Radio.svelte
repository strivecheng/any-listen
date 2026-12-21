<script lang="ts" generics="T">
  import type { Snippet } from 'svelte'

  let {
    value,
    checked,
    id,
    name,
    arialabel,
    label,
    disabled = false,
    onselect,
    children,
  }: {
    value: T
    checked?: boolean
    id: string
    name?: string
    arialabel?: string
    label?: string
    disabled?: boolean
    onselect: (value: T) => void
    children?: Snippet
  } = $props()
</script>

<div class="radio">
  <input
    {id}
    type="radio"
    aria-hidden="true"
    class="input"
    {checked}
    {disabled}
    {value}
    {name}
    oninput={() => {
      onselect(value)
    }}
  />
  <label for={id} class="content">
    <div
      class="container"
      class:checked
      role="radio"
      tabindex="0"
      aria-label={arialabel ?? label}
      aria-checked={checked}
      aria-disabled={disabled}
      onkeydown={(event) => {
        if (disabled) return
        switch (event.key) {
          case 'Enter':
          case ' ':
            event.preventDefault()
            event.stopPropagation()
            onselect(value)
            break
        }
      }}
    >
      <span class="dot"></span>
    </div>
    {#if children}
      {@render children()}
    {:else if label}
      <span class="label">
        {label}
      </span>
    {/if}
  </label>
</div>

<style lang="less">
  .radio {
    display: inline-block;
    font-size: 13.5px;
  }

  .input {
    display: none;

    &[disabled] {
      + .content {
        opacity: 0.48;
        .container,
        .label {
          cursor: default;
        }
      }
    }
  }

  .content {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    user-select: none;
  }

  .container {
    position: relative;
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: var(--alp-surface-card);
    border: 1.25px solid rgba(128, 128, 128, 0.36);
    cursor: pointer;
    outline: none;
    transition:
      background-color 140ms ease,
      border-color 140ms ease,
      box-shadow 140ms ease,
      transform 110ms ease;

    &:hover {
      border-color: color-mix(in srgb, var(--alp-accent) 60%, transparent);
    }

    &:focus-visible {
      box-shadow: 0 0 0 3px var(--alp-accent-ring);
    }

    &:active {
      transform: scale(0.92);
    }

    &.checked {
      background: var(--alp-accent);
      border-color: var(--alp-accent);

      .dot {
        opacity: 1;
        transform: scale(1);
      }
    }
  }

  .dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #ffffff;
    opacity: 0;
    transform: scale(0.4);
    transition:
      opacity 130ms ease,
      transform 160ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .label {
    flex: auto;
    font-size: 1em;
    line-height: 1.45;
    color: var(--alp-text-primary);
    cursor: pointer;
  }
</style>
