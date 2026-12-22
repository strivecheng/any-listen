<script lang="ts">
  import PopupBtn from '@/components/material/PopupBtn.svelte'
  import { t } from '@/plugins/i18n'
  import QueueList from '@/components/common/PlaylistBtn/QueueList.svelte'
  import { tick } from 'svelte'

  let render = $state(false)
</script>

<PopupBtn
  height="32rem"
  aria-label={$t('player__list')}
  onvisible={(visible) => {
    void tick().then(() => {
      render = visible
    })
  }}
>
  <span class="alp-pb-icon">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <line x1="4" y1="6.5" x2="20" y2="6.5" />
      <line x1="4" y1="12" x2="14.5" y2="12" />
      <line x1="4" y1="17.5" x2="11.5" y2="17.5" />
      <path d="M16.5 13.5 20 15.75 16.5 18Z" fill="currentColor" stroke="none" />
    </svg>
  </span>
  {#snippet content()}
    <div class="container">
      {#if render}
        <QueueList />
      {/if}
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
  }

  .container {
    display: flex;
    flex: 1;
    flex-flow: column nowrap;
    width: 500px;
    height: 100%;
    min-height: 300px;
    max-height: 100%;
    overflow: hidden;
  }
</style>
