<script lang="ts">
  import VirtualizedList from '@/components/base/VirtualizedList.svelte'
  import { useListItemHeight } from '@/modules/app/reactive.svelte'
  import { playInfo, playList } from '@/modules/player/reactive.svelte'
  import ListItem from './ListItem.svelte'
  import Empty from '@/components/material/Empty.svelte'
  import { playerState } from '@/modules/player/store/state'
  import { musicClick } from '@/components/common/PlaylistBtn/shared'
  import type { ComponentExports } from 'svelte'

  let listItemHeight = useListItemHeight(3.4)
  let picstyle = $derived(`height:${Math.round(listItemHeight.val * 0.78)}px; width:${Math.round(listItemHeight.val * 0.78)}px;`)
  let vlist = $state<ComponentExports<typeof VirtualizedList<AnyListen.Player.PlayMusicInfo>> | null>(null)

  const currentIndex = $derived.by(() => {
    if ($playInfo.index >= 0 && $playInfo.index < $playList.length) return $playInfo.index
    const curId = playerState.playMusicInfo?.itemId
    if (!curId) return -1
    return $playList.findIndex((item) => item.itemId === curId)
  })

  const scrollToCurrent = () => {
    const idx = currentIndex
    if (idx < 0 || !vlist) return
    const el = vlist.getListEl()
    const centerOffset = el ? -Math.max(80, Math.round((el.clientHeight - listItemHeight.val) / 2)) : -100
    vlist.scrollToIndex(idx, centerOffset, true)
  }
</script>

<div class="alp-queue">
  <header class="alp-queue-header">
    <div class="alp-queue-title-wrap">
      <h3 class="alp-queue-title">播放队列</h3>
      <span class="alp-queue-count">{$playList.length} 首</span>
    </div>
    {#if $playList.length > 0 && currentIndex >= 0}
      <button type="button" class="alp-queue-locate" onclick={scrollToCurrent} aria-label="定位到当前播放歌曲">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="7" />
          <circle cx="12" cy="12" r="2" fill="currentColor" stroke="none" />
          <path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5" />
        </svg>
        <span>定位当前</span>
      </button>
    {/if}
  </header>

  <div class="alp-queue-body">
    {#if $playList.length}
      <VirtualizedList
        bind:this={vlist}
        list={$playList}
        initialscrollindex={currentIndex >= 0 ? currentIndex : undefined}
        initialscrollindexoffset={-120}
        keyname="itemId"
        containerclass="list"
        itemheight={listItemHeight.val}
        contain="content"
        scrollbaroffset="0"
      >
        {#snippet row(item, index)}
          <ListItem
            info={item}
            {picstyle}
            {index}
            playing={currentIndex == index}
            onclick={(isKey) => {
              musicClick(index)
              if (isKey) musicClick(index)
            }}
          />
        {/snippet}
      </VirtualizedList>
    {:else}
      <Empty />
    {/if}
  </div>
</div>

<style lang="less">
  .alp-queue {
    display: flex;
    flex: 1;
    flex-direction: column;
    height: 100%;
    min-height: 0;
    overflow: hidden;
  }

  .alp-queue-header {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: space-between;
    padding: 4px 10px 10px;
    border-bottom: 1px solid var(--alp-border-subtle);
  }

  .alp-queue-title-wrap {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .alp-queue-title {
    margin: 0;
    font-size: 14px;
    font-weight: 650;
    color: var(--alp-text-primary);
    letter-spacing: -0.01em;
  }

  .alp-queue-count {
    font-size: 11.5px;
    font-weight: 550;
    font-variant-numeric: tabular-nums;
    padding: 1px 7px;
    border-radius: 6px;
    background: var(--alp-surface-subtle);
    color: var(--alp-text-secondary);
  }

  .alp-queue-locate {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 27px;
    padding: 0 10px;
    border: 1px solid var(--alp-border-card);
    border-radius: 7px;
    background: var(--alp-surface-card);
    color: var(--alp-text-secondary);
    font-family: inherit;
    font-size: 12px;
    font-weight: 550;
    cursor: pointer;
    transition:
      background-color 120ms ease,
      color 120ms ease,
      border-color 120ms ease;

    svg {
      width: 13px;
      height: 13px;
    }

    &:hover {
      background: var(--alp-accent-soft);
      border-color: color-mix(in srgb, var(--alp-accent) 30%, transparent);
      color: var(--alp-accent);
    }
  }

  .alp-queue-body {
    position: relative;
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
    padding: 6px 2px 2px;
    overflow: hidden;

    :global(.list) {
      flex: 1;
      height: 100%;
      min-height: 0;
    }
  }
</style>
