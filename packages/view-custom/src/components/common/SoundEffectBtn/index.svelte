<script lang="ts">
  import Modal from '@/components/material/Modal.svelte'
  import { t } from '@/plugins/i18n'
  import AudioConvolution from '@/components/common/SoundEffectBtn/AudioConvolution.svelte'
  import BiquadFilter from '@/components/common/SoundEffectBtn/BiquadFilter.svelte'
  import PitchShifter from '@/components/common/SoundEffectBtn/PitchShifter.svelte'
  import AudioPanner from '@/components/common/SoundEffectBtn/AudioPanner.svelte'

  let { teleport }: { teleport?: 'string' } = $props()
  let visible = $state(false)
</script>

<button
  type="button"
  class="alp-icon-btn"
  aria-label={$t('player__sound_effect')}
  title={$t('player__sound_effect')}
  onclick={() => {
    visible = true
  }}
>
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <line x1="4" y1="6" x2="20" y2="6" />
    <circle cx="9" cy="6" r="2" fill="currentColor" stroke="none" />
    <line x1="4" y1="12" x2="20" y2="12" />
    <circle cx="15" cy="12" r="2" fill="currentColor" stroke="none" />
    <line x1="4" y1="18" x2="20" y2="18" />
    <circle cx="10" cy="18" r="2" fill="currentColor" stroke="none" />
  </svg>
</button>

<Modal bind:visible bgclose {teleport}>
  <div class="content">
    <div class="scroll row">
      <AudioConvolution />
      <PitchShifter />
      <AudioPanner />
    </div>
    <div class="scroll row">
      <BiquadFilter />
    </div>
  </div>
</Modal>

<style lang="less">
  .alp-icon-btn {
    position: relative;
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
  }

  .content {
    position: relative;
    display: flex;
    flex-flow: row nowrap;
    gap: 10px;
    min-height: 0;
    padding: 0 5px;
    margin: 15px 0;

    &::before {
      .mixin-after();

      position: absolute;
      left: 50%;
      height: 100%;
      border-left: 1px dashed var(--alp-border-subtle);
    }

    :global {
      .player-sound-effect-title {
        padding-bottom: 8px;
        font-size: 14px;
      }
    }
  }

  .row {
    display: flex;
    flex-flow: column nowrap;
    gap: 15px;
    width: 50%;
    padding: 0 10px;
  }
</style>
