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

<PopupBtn bind:this={popup} aria-label={nextTogglePlay.name}>
  <span class="alp-pb-icon" title={nextTogglePlay.name}>
    {#if togglePlayMethod.val == 'listLoop'}
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
        <path d="M17 2.5 20.5 6 17 9.5" stroke-linecap="round" stroke-linejoin="round" />
        <path d="M3.5 11.5V9a3 3 0 0 1 3-3h14" stroke-linecap="round" />
        <path d="M7 21.5 3.5 18 7 14.5" stroke-linecap="round" stroke-linejoin="round" />
        <path d="M20.5 12.5V15a3 3 0 0 1-3 3h-14" stroke-linecap="round" />
      </svg>
    {:else if togglePlayMethod.val == 'random'}
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
        <path d="M17 3h4v4M3 18l5.5-5.5M14 9l7-6M17 21h4v-4M3 6l18 15" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    {:else if togglePlayMethod.val == 'singleLoop'}
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
        <path d="M17 2.5 20.5 6 17 9.5" stroke-linecap="round" stroke-linejoin="round" />
        <path d="M3.5 11.5V9a3 3 0 0 1 3-3h14" stroke-linecap="round" />
        <path d="M7 21.5 3.5 18 7 14.5" stroke-linecap="round" stroke-linejoin="round" />
        <path d="M20.5 12.5V15a3 3 0 0 1-3 3h-14" stroke-linecap="round" />
        <path d="M12.2 14.5v-5l-1.5 1" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    {:else if togglePlayMethod.val == 'list'}
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
        <path d="M4 7h12M4 12h12M4 17h8M17 15l3 2-3 2" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    {:else}
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
        <circle cx="12" cy="12" r="8" />
        <path d="M9.5 9.5h5v5h-5z" fill="currentColor" stroke="none" />
      </svg>
    {/if}
  </span>

  {#snippet content()}
    <div class="setting">
      <button
        type="button"
        class="alp-mode-btn"
        class:active={togglePlayMethod.val == 'listLoop'}
        aria-label={$t('player__play_toggle_mode_list_loop')}
        title={$t('player__play_toggle_mode_list_loop')}
        onclick={() => toggleMode('listLoop')}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
          <path d="M17 2.5 20.5 6 17 9.5" stroke-linecap="round" stroke-linejoin="round" />
          <path d="M3.5 11.5V9a3 3 0 0 1 3-3h14" stroke-linecap="round" />
          <path d="M7 21.5 3.5 18 7 14.5" stroke-linecap="round" stroke-linejoin="round" />
          <path d="M20.5 12.5V15a3 3 0 0 1-3 3h-14" stroke-linecap="round" />
        </svg>
      </button>
      <button
        type="button"
        class="alp-mode-btn"
        class:active={togglePlayMethod.val == 'random'}
        aria-label={$t('player__play_toggle_mode_random')}
        title={$t('player__play_toggle_mode_random')}
        onclick={() => toggleMode('random')}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
          <path d="M17 3h4v4M3 18l5.5-5.5M14 9l7-6M17 21h4v-4M3 6l18 15" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
      <button
        type="button"
        class="alp-mode-btn"
        class:active={togglePlayMethod.val == 'list'}
        aria-label={$t('player__play_toggle_mode_list')}
        title={$t('player__play_toggle_mode_list')}
        onclick={() => toggleMode('list')}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
          <path d="M4 7h12M4 12h12M4 17h8M17 15l3 2-3 2" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
      <button
        type="button"
        class="alp-mode-btn"
        class:active={togglePlayMethod.val == 'singleLoop'}
        aria-label={$t('player__play_toggle_mode_single_loop')}
        title={$t('player__play_toggle_mode_single_loop')}
        onclick={() => toggleMode('singleLoop')}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
          <path d="M17 2.5 20.5 6 17 9.5" stroke-linecap="round" stroke-linejoin="round" />
          <path d="M3.5 11.5V9a3 3 0 0 1 3-3h14" stroke-linecap="round" />
          <path d="M7 21.5 3.5 18 7 14.5" stroke-linecap="round" stroke-linejoin="round" />
          <path d="M20.5 12.5V15a3 3 0 0 1-3 3h-14" stroke-linecap="round" />
          <path d="M12.2 14.5v-5l-1.5 1" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
      <button
        type="button"
        class="alp-mode-btn"
        class:active={togglePlayMethod.val == 'none'}
        aria-label={$t('player__play_toggle_mode_none')}
        title={$t('player__play_toggle_mode_none')}
        onclick={() => toggleMode('none')}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
          <circle cx="12" cy="12" r="8" />
          <path d="M9.5 9.5h5v5h-5z" fill="currentColor" stroke="none" />
        </svg>
      </button>
    </div>
  {/snippet}
</PopupBtn>

<style lang="less">
  .alp-pb-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border-radius: 7px;
    color: var(--alp-text-secondary);
    cursor: pointer;
    transition:
      background-color 120ms ease,
      color 120ms ease;

    svg {
      width: 17px;
      height: 17px;
    }

    &:hover {
      background: var(--alp-sidebar-hover);
      color: var(--alp-text-primary);
    }
  }

  .setting {
    display: flex;
    flex-flow: row nowrap;
    gap: 6px;
    padding: 2px;
  }

  .alp-mode-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    padding: 0;
    border: none;
    border-radius: 7px;
    background: transparent;
    color: var(--alp-text-secondary);
    cursor: pointer;
    transition:
      background-color 110ms ease,
      color 110ms ease;

    svg {
      width: 16px;
      height: 16px;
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
