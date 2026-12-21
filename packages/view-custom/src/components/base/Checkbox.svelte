<script lang="ts">
  import type { Snippet } from 'svelte'

  let {
    checked,
    id,
    name,
    arialabel,
    label,
    disabled = false,
    onchange,
    children,
  }: {
    checked: boolean
    id: string
    name?: string
    arialabel?: string
    label?: string
    disabled?: boolean
    onchange: (checked: boolean) => void
    children?: Snippet
  } = $props()
</script>

<div class="checkbox">
  <input
    {id}
    type="checkbox"
    aria-hidden="true"
    class="input"
    {checked}
    {disabled}
    {name}
    oninput={(event) => {
      onchange((event.target as HTMLInputElement).checked)
    }}
  />
  <label for={id} class="content">
    <div
      class="container"
      class:checked
      role="checkbox"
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
            onchange(!checked)
            break
        }
      }}
    >
      <svg class="icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M3.6 8.3 6.5 11.2 12.4 4.8" />
      </svg>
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
  .checkbox {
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
    border-radius: 5px;
    background: var(--alp-surface-card);
    border: 1.25px solid rgba(128, 128, 128, 0.36);
    color: #ffffff;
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

      .icon {
        opacity: 1;
        transform: scale(1);
      }
    }
  }

  .icon {
    width: 12px;
    height: 12px;
    opacity: 0;
    transform: scale(0.65);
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
