<script lang="ts">
  import { settings } from '@/views/Setting/AppSetting/settings'
  import type { SettingListSection } from '@/views/Setting/AppSetting/settings'
  import { verticalScrollbar } from '@/shared/compositions/verticalScrollbar.svelte'
  import { t } from '@/plugins/i18n'

  let {
    active,
    onchange,
  }: {
    active?: SettingListSection['id']
    onchange: (id: string) => void
  } = $props()

  let domList: HTMLDivElement
</script>

<div class="settings-app-list">
  <div bind:this={domList} class="list" {@attach verticalScrollbar({ offset: '0', scrollbarWidth: '0.4rem' })}>
    {#each settings as item (item.id)}
      <div
        role="button"
        tabindex="0"
        class="list-item"
        class:active={item.id == active}
        aria-label={$t(item.name)}
        onkeydown={(e) => {
          if (e.key === 'Enter') {
            onchange(item.id)
          }
        }}
        onclick={() => {
          onchange(item.id)
        }}
      >
        <span class="alp-nav-dot" aria-hidden="true"></span>
        <span class="alp-nav-label">{$t(item.name)}</span>
      </div>
    {/each}
  </div>
</div>

<style lang="less">
  .settings-app-list {
    flex: none;
    width: 192px;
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

        .alp-nav-dot {
          opacity: 1;
          transform: scale(1);
        }
      }
    }
  }

  .alp-nav-dot {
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

  .alp-nav-label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>
