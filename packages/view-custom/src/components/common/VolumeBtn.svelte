<script lang="ts">
  import PopupBtn from '@/components/material/PopupBtn.svelte'
  import { t } from '@/plugins/i18n'
  import Checkbox from '@/components/base/Checkbox.svelte'
  import SliderBar from '@/components/base/SliderBar.svelte'
  import type { WheelEventHandler } from 'svelte/elements'
  import { actions } from '@/shared/actions'
  import { volume, volumeMute } from '@/modules/player/reactive.svelte'

  const label = $derived(
    $volumeMute ? $t('player__volume_muted') : `${$t('player__volume')}${Math.trunc($volume * 100)}%`
  )

  const handleWheel: WheelEventHandler<HTMLButtonElement> = (event) => {
    actions.exec('player.setVolume', Math.round($volume * 100 + (-event.deltaY / 100) * 2) / 100)
  }

  const handleUpdateVolume = (val: number) => {
    actions.exec('player.setVolume', Math.round(val * 100) / 100)
  }

  const handleUpdateVolumeMute = (val: boolean) => {
    actions.exec('player.setVolumeMute', val)
  }

  const level = $derived($volumeMute || $volume === 0 ? 'mute' : $volume < 0.45 ? 'low' : 'high')
</script>

<PopupBtn onwheel={handleWheel} aria-label={label}>
  <span class="alp-pb-icon" class:muted={level === 'mute'}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M11.2 6.4 7.4 9.5H4.8a1 1 0 0 0-1 1v3a1 1 0 0 0 1 1h2.6l3.8 3.1V6.4Z" />
      {#if level === 'mute'}
        <path d="m15.2 9.8 4.4 4.4M19.6 9.8l-4.4 4.4" />
      {:else if level === 'low'}
        <path d="M14.8 9.6a3.5 3.5 0 0 1 0 4.8" />
      {:else}
        <path d="M14.8 9.6a3.5 3.5 0 0 1 0 4.8M17.4 7.4a6.6 6.6 0 0 1 0 9.2" />
      {/if}
    </svg>
  </span>
  {#snippet content()}
    <div class="setting">
      <div class="info">
        <span class="vol-num">{Math.trunc($volume * 100)}%</span>
        <Checkbox
          id="player__volume_mute"
          checked={$volumeMute}
          label={$t('player__volume_mute_label')}
          onchange={handleUpdateVolumeMute}
        />
      </div>
      <SliderBar step={0.01} deltaStep={0.02} value={$volume} min={0} max={1} onchange={handleUpdateVolume} />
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
      width: 20px;
      height: 20px;
    }

    &:hover {
      background: var(--alp-sidebar-hover);
      color: var(--alp-text-primary);
    }

    &.muted {
      color: var(--alp-text-tertiary);
    }
  }

  .setting {
    display: flex;
    flex-flow: column nowrap;
    gap: 10px;
    width: 152px;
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
    font-size: 12.5px;

    .vol-num {
      font-variant-numeric: tabular-nums;
      font-weight: 600;
      color: var(--alp-text-primary);
    }
  }
</style>
