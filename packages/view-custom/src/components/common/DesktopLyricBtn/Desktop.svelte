<script lang="ts">
  import { t } from '@/plugins/i18n'
  import { useSettingValue } from '@/modules/setting/reactive.svelte'
  import { updateSetting } from '@/modules/setting/store/action'
  import { settingState } from '@/modules/setting/store/state'

  const desktopLyricEnable = useSettingValue('desktopLyric.enable')
  const toggleDesktopLyricBtnTitle = $derived(
    `${desktopLyricEnable.val ? $t('player.desktop_lyric_off') : $t('player.desktop_lyric_on')}\n(${
      desktopLyricEnable.val ? $t('player.desktop_lyric_unlock') : $t('player.desktop_lyric_lock')
    })`
  )
</script>

<button
  type="button"
  class="alp-lyric-btn"
  class:active={desktopLyricEnable.val}
  aria-label={toggleDesktopLyricBtnTitle}
  title={toggleDesktopLyricBtnTitle}
  onclick={async () => {
    await updateSetting({ 'desktopLyric.enable': !settingState.setting['desktopLyric.enable'] })
  }}
  oncontextmenu={async (e) => {
    e.preventDefault()
    await updateSetting({ 'desktopLyric.isLock': !settingState.setting['desktopLyric.isLock'] })
  }}
>
  <span class="alp-lyric-badge">词</span>
</button>

<style lang="less">
  .alp-lyric-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    padding: 0;
    border: none;
    border-radius: 7px;
    background: transparent;
    color: var(--alp-text-secondary);
    cursor: pointer;
    transition:
      background-color 120ms ease,
      color 120ms ease;

    &:hover {
      background: var(--alp-sidebar-hover);
      color: var(--alp-text-primary);
    }

    &.active {
      color: var(--alp-accent);

      .alp-lyric-badge {
        background: var(--alp-accent-soft);
        border-color: color-mix(in srgb, var(--alp-accent) 42%, transparent);
        color: var(--alp-accent);
      }
    }
  }

  .alp-lyric-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 18px;
    border-radius: 5px;
    border: 1.4px solid currentColor;
    font-size: 11px;
    font-weight: 600;
    line-height: 1;
    transition:
      background-color 120ms ease,
      border-color 120ms ease,
      color 120ms ease;
  }
</style>
