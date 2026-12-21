<script lang="ts">
  import PopupBtn from '@/components/material/PopupBtn.svelte'
  import { useNextTogglePlay } from '@/shared/compositions/useNextTogglePlay.svelte'
  import { t } from '@/plugins/i18n'
  import { useSettingValue } from '@/modules/setting/reactive.svelte'

  const togglePlayMethod = useSettingValue('player.togglePlayMethod')
  let popup: PopupBtn

  const nextTogglePlay = useNextTogglePlay()

  const toggleMode = (mode: AnyListen.AppSetting['player.togglePlayMethod']) => {
    popup.hide()
    nextTogglePlay.toggleMode(mode)
  }
</script>

{#snippet modeIcon(mode: AnyListen.AppSetting['player.togglePlayMethod'])}
  {#if mode == 'listLoop'}
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M16.8 5.2 19.5 7.8 16.8 10.4" />
      <path d="M4.5 11.5V10a2.2 2.2 0 0 1 2.2-2.2h12.6" />
      <path d="M7.2 18.8 4.5 16.2 7.2 13.6" />
      <path d="M19.5 12.5V14a2.2 2.2 0 0 1-2.2 2.2H4.7" />
    </svg>
  {:else if mode == 'random'}
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M17.2 5.6 19.6 8 17.2 10.4" />
      <path d="M17.2 13.6 19.6 16 17.2 18.4" />
      <path d="M4.5 8h2.6c1.5 0 2.6.8 3.6 2.1l2.6 3.8c1 1.3 2.1 2.1 3.6 2.1h2.5" />
      <path d="M4.5 16h2.6c1.1 0 2-.4 2.8-1.2M13.5 9.8c.9-1.1 2-1.8 3.4-1.8h2.5" />
    </svg>
  {:else if mode == 'singleLoop'}
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M16.8 5.2 19.5 7.8 16.8 10.4" />
      <path d="M4.5 11.5V10a2.2 2.2 0 0 1 2.2-2.2h12.6" />
      <path d="M7.2 18.8 4.5 16.2 7.2 13.6" />
      <path d="M19.5 12.5V14a2.2 2.2 0 0 1-2.2 2.2H4.7" />
      <path d="M12.2 14.2V9.8l-1.3.9" />
    </svg>
  {:else if mode == 'list'}
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <line x1="4.5" y1="7" x2="19.5" y2="7" />
      <line x1="4.5" y1="12" x2="19.5" y2="12" />
      <line x1="4.5" y1="17" x2="13.5" y2="17" />
      <path d="m16.8 14.8 2.4 2.2-2.4 2.2" />
    </svg>
  {:else}
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="7.2" />
      <rect x="9.3" y="9.3" width="5.4" height="5.4" rx="1.2" fill="currentColor" stroke="none" />
    </svg>
  {/if}
{/snippet}

<PopupBtn bind:this={popup} aria-label={nextTogglePlay.name}>
  <span class="alp-pb-icon">
    {@render modeIcon(togglePlayMethod.val)}
  </span>

  {#snippet content()}
    <div class="setting">
      <button
        type="button"
        class="alp-mode-btn"
        class:active={togglePlayMethod.val == 'listLoop'}
        aria-label={$t('player__play_toggle_mode_list_loop')}
        onclick={() => toggleMode('listLoop')}
      >
        {@render modeIcon('listLoop')}
      </button>
      <button
        type="button"
        class="alp-mode-btn"
        class:active={togglePlayMethod.val == 'random'}
        aria-label={$t('player__play_toggle_mode_random')}
        onclick={() => toggleMode('random')}
      >
        {@render modeIcon('random')}
      </button>
      <button
        type="button"
        class="alp-mode-btn"
        class:active={togglePlayMethod.val == 'list'}
        aria-label={$t('player__play_toggle_mode_list')}
        onclick={() => toggleMode('list')}
      >
        {@render modeIcon('list')}
      </button>
      <button
        type="button"
        class="alp-mode-btn"
        class:active={togglePlayMethod.val == 'singleLoop'}
        aria-label={$t('player__play_toggle_mode_single_loop')}
        onclick={() => toggleMode('singleLoop')}
      >
        {@render modeIcon('singleLoop')}
      </button>
      <button
        type="button"
        class="alp-mode-btn"
        class:active={togglePlayMethod.val == 'none'}
        aria-label={$t('player__play_toggle_mode_none')}
        onclick={() => toggleMode('none')}
      >
        {@render modeIcon('none')}
      </button>
    </div>
  {/snippet}
</PopupBtn>

<style lang="less">
  .alp-pb-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    border-radius: 7px;
    color: var(--alp-text-secondary);
    cursor: pointer;
    transition:
      background-color 120ms ease,
      color 120ms ease;

    svg {
      width: 18px;
      height: 18px;
    }

    &:hover {
      background: var(--alp-sidebar-hover);
      color: var(--alp-text-primary);
    }
  }

  .setting {
    display: flex;
    flex-flow: row nowrap;
    gap: 4px;
    padding: 2px;
  }

  .alp-mode-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    padding: 0;
    border: none;
    border-radius: 8px;
    background: transparent;
    color: var(--alp-text-secondary);
    cursor: pointer;
    transition:
      background-color 110ms ease,
      color 110ms ease;

    svg {
      width: 17px;
      height: 17px;
    }

    &:hover {
      background: var(--alp-sidebar-hover);
      color: var(--alp-text-primary);
    }

    &.active {
      background: var(--alp-accent-soft);
      color: var(--alp-accent);
    }
  }
</style>
