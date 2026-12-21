<script lang="ts">
  import PopupBtn from '@/components/material/PopupBtn.svelte'
  import { t } from '@/plugins/i18n'
  import Checkbox from '@/components/base/Checkbox.svelte'
  import SliderBar from '@/components/base/SliderBar.svelte'
  import { useSettingValue } from '@/modules/setting/reactive.svelte'
  import { updateSetting } from '@/modules/setting/store/action'
  import { actions } from '@/shared/actions'
  import { usePlaybackRate } from '@/modules/player/reactive.svelte'
  import type { WheelEventHandler } from 'svelte/elements'

  const preservesPitch = useSettingValue('player.preservesPitch')
  const playbackRate = usePlaybackRate()
  const handleUpdatePlaybackRate = (val: number) => {
    actions.exec('player.setPlaybackRate', Math.round(val) / 100)
  }
  const handleWheel: WheelEventHandler<HTMLButtonElement> = (event) => {
    actions.exec('player.setPlaybackRate', Math.round(playbackRate.val * 100 + -event.deltaY / 100) / 100)
  }

  const updatePreservesPitch = (enabled: boolean) => {
    void updateSetting({ 'player.preservesPitch': enabled })
  }
</script>

<PopupBtn onwheel={handleWheel} aria-label={$t('player__playback_rate', { rate: playbackRate.val })}>
  <div class="alp-icon-btn" class:active={playbackRate.val != 1} title={$t('player__playback_rate', { rate: playbackRate.val })}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M4.5 16.5a8.5 8.5 0 1 1 15 0" />
      <path d="M12 13.5 16 9.5" />
      <circle cx="12" cy="14" r="1.4" fill="currentColor" stroke="none" />
    </svg>
  </div>
  {#snippet content()}
    <div class="setting">
      <div class="info">
        <span>{playbackRate.val.toFixed(2)}x</span>
        <Checkbox
          id="player__playback_preserves_pitch"
          checked={preservesPitch.val}
          label={$t('player__playback_preserves_pitch')}
          onchange={updatePreservesPitch}
        />
      </div>
      <SliderBar step={1} value={playbackRate.val * 100} min={50} max={180} onchange={handleUpdatePlaybackRate} />
    </div>
  {/snippet}
</PopupBtn>

<style lang="less">
  .alp-icon-btn {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    border-radius: 7px;
    color: var(--alp-text-secondary);
    cursor: pointer;
    transition: background 150ms ease, color 150ms ease, transform 120ms ease;

    svg {
      width: 17px;
      height: 17px;
    }

    &:hover {
      background: var(--alp-sidebar-hover);
      color: var(--alp-text-primary);
    }

    &:active {
      transform: scale(0.92);
    }

    &.active {
      color: var(--alp-accent);
    }
  }

  .setting {
    display: flex;
    flex-flow: column nowrap;
    gap: 10px;
    width: 280px;
    padding: 4px 6px;

    :global(.slider) {
      width: 100%;
    }
  }

  .info {
    display: flex;
    flex-flow: row nowrap;
    align-items: center;
    justify-content: space-between;
    font-size: 13px;
    font-variant-numeric: tabular-nums;
    span {
      font-weight: 600;
      line-height: 1.2;
    }
  }
</style>
