<script lang="ts" generics="T, K extends keyof T = keyof T">
  import { link } from '@/plugins/routes'
  import SvgIcon from '@/components/base/SvgIcon.svelte'

  let {
    list,
    tagname = 'button',
    align = 'left',
    disabled,
    itemkey,
    itemlabel,
    itemicon,
    min,
    value = $bindable(),
    onchange,
    href,
  }: {
    list: readonly T[]
    tagname?: 'a' | 'button'
    align?: 'left' | 'center' | 'right'
    min?: boolean
    disabled?: boolean
    itemkey: K
    itemlabel: keyof T
    itemicon?: keyof T
    value?: T[keyof T]
    href?: keyof T
    onchange?: (val: T) => void
  } = $props()

  const handleToggle = (item: T) => {
    if (item[itemkey] == value) return
    value = item[itemkey]
    onchange?.(item)
  }
</script>

<div class={['list', align]} class:disabled class:min role="tablist">
  {#if tagname == 'a' && href}
    {#each list as item (item[itemkey])}
      <a
        href={item[href] as string}
        class="list-item link"
        class:active={value == item[itemkey]}
        tabindex="0"
        role="tab"
        {@attach link()}
        aria-label={item[itemlabel] as string}
        data-ignore-tip
        aria-selected={value == item[itemkey]}
        onclick={() => {
          handleToggle(item)
        }}
      >
        <span class="label">
          {#if itemicon}
            <SvgIcon name={item[itemicon] as string} />
          {/if}
          {item[itemlabel]}
        </span>
      </a>
    {/each}
  {:else}
    {#each list as item (item[itemkey])}
      <button
        type="button"
        class="list-item"
        class:active={value == item[itemkey]}
        tabindex="0"
        role="tab"
        aria-label={item[itemlabel] as string}
        data-ignore-tip
        aria-selected={value == item[itemkey]}
        onclick={() => {
          handleToggle(item)
        }}
      >
        <span class="label">
          {#if itemicon}
            <SvgIcon name={item[itemicon] as string} />
          {/if}
          {item[itemlabel]}
        </span>
      </button>
    {/each}
  {/if}
</div>

<style lang="less">
  .list {
    display: inline-flex;
    flex-flow: row nowrap;
    align-items: center;
    gap: 4px;
    padding: 3px;
    border-radius: 10px;
    background: var(--alp-surface-subtle);
    border: 1px solid var(--alp-border-subtle);
    font-size: 13px;

    &:global(.left) {
      justify-content: flex-start;
    }
    &:global(.center) {
      justify-content: center;
    }
    &:global(.right) {
      justify-content: flex-end;
    }

    &.min {
      gap: 2px;
      padding: 2px;
      font-size: 12px;
    }
    &.disabled {
      pointer-events: none;
      opacity: 0.5;
    }
  }

  .list-item {
    display: inline-flex;
    align-items: center;
    padding: 0;
    cursor: pointer;
    background: transparent;
    border: none;
    border-radius: 7px;
    color: var(--alp-text-secondary);
    font-family: inherit;
    font-weight: 500;
    transition:
      background-color 120ms ease,
      color 120ms ease,
      box-shadow 120ms ease;

    &.link {
      text-decoration: none;
    }

    &:hover:not(.active) {
      color: var(--alp-text-primary);
      background: var(--alp-sidebar-hover);
    }

    &.active {
      background: var(--alp-surface-card);
      color: var(--alp-accent);
      font-weight: 600;
      box-shadow: var(--alp-shadow-card);
      cursor: default;
    }
  }

  .label {
    position: relative;
    display: inline-flex;
    flex-flow: row nowrap;
    gap: 5px;
    align-items: center;
    padding: 5px 12px;
    line-height: 1.25;

    :global(svg) {
      width: 14px;
      height: 14px;
      opacity: 0.85;
    }
  }
</style>
