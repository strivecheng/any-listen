<script lang="ts">
  import { verticalScrollbar } from '@/shared/compositions/verticalScrollbar.svelte'
  import { extT } from '@/modules/extension/i18n'
  import type { SourceType } from '@/views/Online/shared.svelte'

  let {
    list,
    active,
    onchange,
  }: {
    list: SourceType[]
    active?: string
    onchange: (source: SourceType) => void
  } = $props()
</script>

<div class="source-list">
  <div class="list" {@attach verticalScrollbar({ offset: '0', scrollbarWidth: '0.4rem' })}>
    {#each list as source (source.sId)}
      <div
        role="button"
        tabindex="0"
        class="list-item"
        class:active={source.sId == active}
        aria-label={$extT(source.extensionId, source.name)}
        onkeydown={(e) => {
          if (e.key === 'Enter') {
            onchange(source)
          }
        }}
        onclick={() => {
          if (source.sId == active) return
          onchange(source)
        }}
      >
        <span class="alp-src-dot" aria-hidden="true"></span>
        <span class="alp-src-label">{$extT(source.extensionId, source.name)}</span>
      </div>
    {/each}
  </div>
</div>

<style lang="less">
  .source-list {
    flex: none;
    width: 176px;
    padding: 8px 10px 96px 16px;
    overflow: hidden;
    background: transparent;
    border-right: 1px solid var(--alp-border-subtle);

    .list {
      height: 100%;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .list-item {
      position: relative;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 7px 12px;
      font-size: 13px;
      font-weight: 500;
      line-height: 1.35;
      color: var(--alp-text-secondary);
      background: transparent;
      border-radius: 8px;
      cursor: pointer;
      transition:
        color 120ms ease,
        background-color 120ms ease;

      &:hover:not(.active) {
        background: var(--alp-sidebar-hover);
        color: var(--alp-text-primary);
      }

      &.active {
        background: var(--alp-accent-soft);
        color: var(--alp-accent);
        font-weight: 600;

        .alp-src-dot {
          opacity: 1;
          transform: scale(1);
        }
      }
    }
  }

  .alp-src-dot {
    flex: none;
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: var(--alp-accent);
    opacity: 0;
    transform: scale(0.4);
    transition:
      opacity 120ms ease,
      transform 120ms ease;
  }

  .alp-src-label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>
