<script lang="ts">
  import Dropdown from '@/components/material/Dropdown.svelte'
  import { t } from '@/plugins/i18n'

  let {
    source,
    disabled,
    musiccount,
    multimode,
    finding,
    saveable,
    onplay,
    onplayrandom,
    onsave,
    onsaveasgeneral,
    onmulti,
    onfind,
    onduplicate,
    onsort,
  }: {
    source: AnyListen.Player.SourceType
    disabled: boolean
    musiccount: number
    multimode: boolean
    finding: boolean
    saveable?: boolean
    onplay: () => void
    onplayrandom: () => void
    onsave: () => void
    onsaveasgeneral: () => void
    onmulti: () => void
    onfind: () => void
    onduplicate: () => void
    onsort: () => void
  } = $props()
</script>

<div class="alp-mini-header">
  <div class="alp-mini-group">
    <button type="button" class="alp-mini-primary" disabled={!musiccount || disabled} onclick={onplay}>
      <svg viewBox="0 0 24 24" fill="currentColor">
        <path d="M7.5 5.2v13.6L18.5 12 7.5 5.2Z" />
      </svg>
      <span>{$t('play_all')}</span>
    </button>
    <button type="button" class="alp-mini-secondary" disabled={!musiccount || disabled} onclick={onplayrandom}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">
        <path d="M17.2 5.6 19.6 8 17.2 10.4" />
        <path d="M17.2 13.6 19.6 16 17.2 18.4" />
        <path d="M4.5 8h2.6c1.5 0 2.6.8 3.6 2.1l2.6 3.8c1 1.3 2.1 2.1 3.6 2.1h2.5" />
        <path d="M4.5 16h2.6c1.1 0 2-.4 2.8-1.2M13.5 9.8c.9-1.1 2-1.8 3.4-1.8h2.5" />
      </svg>
      <span>{$t('play_random')}</span>
    </button>

    {#if source !== 'local' && saveable}
      <button type="button" class="alp-mini-secondary" {disabled} onclick={onsave}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
          <path d="M12 5v14M5 12h14" stroke-linecap="round" />
        </svg>
        <span>{$t('save_list')}</span>
      </button>
      <Dropdown
        aria-label={$t('btn_more')}
        menu={[
          {
            key: 'save_as_local',
            disabled,
            label: $t('save_as_local_list'),
            icon: 'favorite_folder',
            onclick: onsaveasgeneral,
          },
        ]}
      >
        {#snippet trigger()}
          <span class="alp-mini-tool" title={$t('btn_more')}>
            <svg viewBox="0 0 24 24" fill="currentColor">
              <circle cx="6" cy="12" r="1.5" />
              <circle cx="12" cy="12" r="1.5" />
              <circle cx="18" cy="12" r="1.5" />
            </svg>
          </span>
        {/snippet}
      </Dropdown>
    {/if}
  </div>

  <div class="alp-mini-group">
    <button
      type="button"
      class="alp-mini-tool"
      class:active={multimode}
      onclick={onmulti}
      title={multimode ? $t('batch_select_exit') : $t('batch_select')}
      aria-label={multimode ? $t('batch_select_exit') : $t('batch_select')}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
        <path d="M9 6h11M9 12h11M9 18h11" stroke-linecap="round" />
        <path d="m4 6 1.5 1.5L7 5M4 12l1.5 1.5L7 11M4 18l1.5 1.5L7 17" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </button>
    <button
      type="button"
      class="alp-mini-tool"
      class:active={finding}
      onclick={onfind}
      title={finding ? $t('find_music_exit') : $t('find_music')}
      aria-label={finding ? $t('find_music_exit') : $t('find_music')}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" stroke-linecap="round" />
      </svg>
    </button>
    {#if source === 'local'}
      <button
        type="button"
        class="alp-mini-tool"
        disabled={!musiccount}
        onclick={onduplicate}
        title={$t('duplicate_music')}
        aria-label={$t('duplicate_music')}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
          <rect x="8" y="8" width="12" height="12" rx="2.5" />
          <path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8" stroke-linecap="round" />
        </svg>
      </button>
      <button
        type="button"
        class="alp-mini-tool"
        disabled={!musiccount}
        onclick={onsort}
        title={$t('sort_music')}
        aria-label={$t('sort_music')}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
          <path d="M8 6v12m0 0-3-3m3 3 3-3M16 18V6m0 0-3 3m3-3 3 3" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
    {/if}
  </div>
</div>

<style lang="less">
  .alp-mini-header {
    display: flex;
    flex: none;
    flex-flow: row nowrap;
    align-items: center;
    justify-content: space-between;
    padding: 6px 16px 8px 12px;
    gap: 10px;
  }

  .alp-mini-group {
    display: flex;
    flex: none;
    flex-flow: row nowrap;
    align-items: center;
    gap: 8px;
  }

  .alp-mini-primary,
  .alp-mini-secondary {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 30px;
    padding: 0 13px;
    border-radius: 99px;
    font-family: inherit;
    font-size: 12.5px;
    font-weight: 600;
    cursor: pointer;
    transition:
      background-color 120ms ease,
      box-shadow 120ms ease,
      opacity 120ms ease;

    svg {
      width: 14px;
      height: 14px;
      flex: none;
    }

    &:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }
  }

  .alp-mini-primary {
    border: none;
    background: var(--alp-accent);
    color: #fff;

    &:hover:not(:disabled) {
      background: var(--alp-accent-hover);
    }
  }

  .alp-mini-secondary {
    border: 1px solid var(--alp-border-card);
    background: var(--alp-surface-card);
    box-shadow: var(--alp-shadow-card);
    color: var(--alp-text-primary);

    &:hover:not(:disabled) {
      background: var(--alp-surface-card-hover);
      box-shadow: var(--alp-shadow-card-hover);
    }
  }

  .alp-mini-tool {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    padding: 0;
    border-radius: 8px;
    border: 1px solid var(--alp-border-card);
    background: var(--alp-surface-card);
    box-shadow: var(--alp-shadow-card);
    color: var(--alp-text-secondary);
    cursor: pointer;
    transition:
      background-color 120ms ease,
      color 120ms ease,
      box-shadow 120ms ease;

    svg {
      width: 15px;
      height: 15px;
    }

    &:hover:not(:disabled) {
      background: var(--alp-surface-card-hover);
      color: var(--alp-text-primary);
      box-shadow: var(--alp-shadow-card-hover);
    }

    &.active {
      background: var(--alp-accent-soft);
      border-color: transparent;
      color: var(--alp-accent);
      box-shadow: none;
    }

    &:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }
  }
</style>
