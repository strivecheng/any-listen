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
  <span class="alp-pb-icon" title={$t('player__list')}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
      <path d="M4 6h11M4 12h11M4 18h7" stroke-linecap="round" />
      <path d="M18 11v6.2a1.8 1.8 0 1 1-1.2-1.7V11l4-1v2.2" stroke-linecap="round" stroke-linejoin="round" />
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

  .container {
    display: flex;
    flex-flow: column nowrap;
    gap: 10px;
    width: 500px;
    min-height: 300px;
    max-height: 100%;
  }
</style>
