<script lang="ts">
  import Badge from '@/components/base/Badge.svelte'
  import Image from '@/components/base/Image.svelte'
  import type { MouseEventHandler } from 'svelte/elements'
  import { fade } from 'svelte/transition'
  import { buildSourceLabel } from '@any-listen/common/tools'
  import { onMount, tick } from 'svelte'
  import { getMusicPicDelay } from '@/modules/player/store/actions'
  import { t } from '@/plugins/i18n'
  import { useSettingValue } from '@/modules/setting/reactive.svelte'
  import MusicHeartBtn from '@/components/common/MusicHeartBtn.svelte'
  import { LIST_IDS } from '@any-listen/common/constants'
  import { toOnlineSearch } from '@/modules/resource/actions'
  import { useOnlineResourceAvailable } from '@/views/Online/shared.svelte'

  let {
    musicinfo,
    listid,
    index,
    source,
    picStyle,
    selected,
    selectedactive,
    playing,
    active,
    oncontextmenu,
    onclick,
    onplay,
  }: {
    musicinfo: AnyListen.Music.MusicInfo
    listid: string
    source: AnyListen.Player.SourceType
    index: number
    picStyle: string
    playing?: boolean
    selected?: boolean
    active?: boolean
    selectedactive?: boolean
    oncontextmenu?: MouseEventHandler<HTMLDivElement>
    onclick: (isKey: boolean) => void
    onplay?: () => void
  } = $props()

  const sourceLabel = $derived(buildSourceLabel(musicinfo))
  let picUrl = $state<null | string>(null)
  let hovered = $state(false)
  const isShowActionBtn = useSettingValue('list.isShowActionBtn')
  const onlineAvailable = useOnlineResourceAvailable()
  const badgeTypes = ['primary', 'secondary', 'tertiary'] as const

  const handleClick = (event: KeyboardEvent | Event) => {
    if ('key' in event) {
      if (event.repeat || event.key != 'Enter') return
      onclick(true)
    } else {
      onclick(false)
    }
  }

  const handleMetaSearch = (evt: MouseEvent, keyword?: string) => {
    evt.stopPropagation()
    const clean = keyword?.trim()
    if (!clean) return
    if (onlineAvailable.val) {
      void toOnlineSearch(clean)
    } else {
      window.dispatchEvent(new CustomEvent('alp:open-command-palette', { detail: { query: clean } }))
    }
  }

  let cancelLoadPic: (() => void) | undefined = undefined
  let retryedLoadPic = false
  const loadPic = () => {
    cancelLoadPic?.()
    cancelLoadPic = getMusicPicDelay(
      { musicInfo: musicinfo, listId: listid, source, isRefresh: retryedLoadPic },
      (url) => {
        cancelLoadPic = undefined
        void tick().then(() => {
          picUrl = url
        })
      }
    )
  }

  onMount(() => {
    retryedLoadPic = false
    loadPic()
    return () => {
      cancelLoadPic?.()
    }
  })
</script>

<div
  class="container"
  class:selected
  class:active
  class:selectedactive
  role="button"
  tabindex="0"
  onkeydown={handleClick}
  onclick={handleClick}
  {oncontextmenu}
  onmouseenter={() => (hovered = true)}
  onmouseleave={() => (hovered = false)}
>
  <div class="pic" style={picStyle}>
    <Image
      src={picUrl}
      onerror={() => {
        picUrl = null
        if (retryedLoadPic) return
        retryedLoadPic = true
        loadPic()
      }}
    />
    {#if playing}
      <div class="alp-playing-badge" transition:fade={{ duration: 150 }}>
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M7.5 5.2v13.6L18.5 12 7.5 5.2Z" />
        </svg>
      </div>
    {:else if hovered}
      <div class="num" transition:fade={{ duration: 150 }}>
        {index + 1}
      </div>
    {/if}
  </div>

  <div class="list-item-cell auto name-cell">
    <div class="name-left">
      <div class="select name" aria-label={musicinfo.name}>{musicinfo.name}</div>
      <div class="label">
        {#each sourceLabel as label, idx (idx)}
          <Badge {label} opacity={0.75} type={badgeTypes[idx % badgeTypes.length]} />
        {/each}
      </div>
    </div>
    {#if isShowActionBtn.val}
      <div class="name-right">
        {#if hovered}
          <div class="auto-hide-btns" transition:fade={{ duration: 140 }}>
            <button
              type="button"
              class="alp-row-play-btn"
              aria-label={$t('player__play')}
              title={$t('player__play')}
              onclick={(evt) => {
                evt.stopPropagation()
                onplay?.()
              }}
            >
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M7.5 5.2v13.6L18.5 12 7.5 5.2Z" />
              </svg>
            </button>
          </div>
        {/if}
        {#if listid !== LIST_IDS.LOVE}
          <MusicHeartBtn {musicinfo} min />
        {/if}
      </div>
    {/if}
  </div>

  <div class="list-item-cell" style="flex: 0 0 22%;">
    {#if musicinfo.singer}
      <button
        type="button"
        class="alp-meta-link"
        title={`搜索歌手：${musicinfo.singer}`}
        onclick={(evt) => handleMetaSearch(evt, musicinfo.singer)}
      >
        {musicinfo.singer}
      </button>
    {/if}
  </div>

  <div class="list-item-cell" style="flex: 0 0 22%;">
    {#if musicinfo.meta.albumName}
      <button
        type="button"
        class="alp-meta-link"
        title={`搜索专辑：${musicinfo.meta.albumName}`}
        onclick={(evt) => handleMetaSearch(evt, musicinfo.meta.albumName)}
      >
        {musicinfo.meta.albumName}
      </button>
    {/if}
  </div>

  <div class="list-item-cell" style="flex: 0 0 9%;">
    <span class="no-select alp-dur-text">{musicinfo.interval || '--/--'}</span>
  </div>
</div>

<style lang="less">
  .container {
    position: relative;
    display: flex;
    flex-flow: row nowrap;
    gap: 10px;
    align-items: center;
    height: 100%;
    padding: 5px 8px;
    font-size: 13px;
    background-color: transparent;
    border: 1px dashed transparent;
    border-radius: 10px;
    transition:
      color 140ms ease,
      background-color 140ms ease,
      border-color 140ms ease;

    &:not(.active, .selected):hover {
      background-color: var(--alp-sidebar-hover);
    }

    &.selected {
      background-color: var(--alp-accent-soft);
    }

    &.active {
      background-color: var(--alp-accent-soft);

      .name {
        color: var(--alp-accent);
        font-weight: 600;
      }
    }

    &.selectedactive {
      border-color: color-mix(in srgb, var(--alp-accent) 45%, transparent);
    }
  }

  .pic {
    position: relative;
    flex: none;
    overflow: hidden;
    border-radius: 8px;

    :global(.pic) {
      transition: transform 160ms ease;
    }
  }

  .alp-playing-badge {
    position: absolute;
    inset: 0;
    z-index: 2;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(0, 0, 0, 0.44);
    backdrop-filter: blur(4px);
    color: #ffffff;

    svg {
      width: 18px;
      height: 18px;
      filter: drop-shadow(0 1px 3px rgba(0, 0, 0, 0.4));
    }
  }

  .num {
    position: absolute;
    right: 0;
    bottom: 0;
    max-width: 100%;
    padding: 1px 4px;
    font-size: 10.5px;
    line-height: 1.2;
    color: #ffffff;
    user-select: none;
    background: rgba(0, 0, 0, 0.56);
    border-top-left-radius: 6px;
  }

  .list-item-cell {
    position: relative;
    flex: none;
    line-height: 16px;
    vertical-align: middle;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;

    &.auto {
      flex: auto;
    }
  }

  .name-cell {
    display: flex;
    flex-flow: row nowrap;
    align-items: center;
    justify-content: space-between;
  }

  .name-left {
    display: flex;
    flex: auto;
    flex-flow: column nowrap;
    align-items: flex-start;
    justify-content: center;
    min-width: 0;
    overflow: hidden;

    > .name {
      max-width: 100%;
      padding: 2px 0;
      color: var(--alp-text-primary);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .label {
      display: flex;
      flex-flow: row nowrap;
      gap: 6px;
      padding: 1px 0;
      :global(.badge) {
        padding: 0;
      }
    }
  }

  .name-right {
    display: flex;
    flex: none;
    flex-flow: row nowrap;
    gap: 4px;
    align-items: center;
    margin: 0 8px;
  }

  .auto-hide-btns {
    display: flex;
    flex: none;
    align-items: center;
  }

  .alp-row-play-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    padding: 0;
    border: none;
    border-radius: 6px;
    background: transparent;
    color: var(--alp-text-secondary);
    cursor: pointer;
    transition:
      background-color 110ms ease,
      color 110ms ease;

    svg {
      width: 14px;
      height: 14px;
    }

    &:hover {
      background: var(--alp-accent-soft);
      color: var(--alp-accent);
    }
  }

  .alp-meta-link {
    display: inline-block;
    max-width: 100%;
    padding: 2px 0;
    border: none;
    background: transparent;
    color: var(--alp-text-secondary);
    font-family: inherit;
    font-size: 13px;
    text-align: left;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    cursor: pointer;
    transition: color 120ms ease;

    &:hover {
      color: var(--alp-accent);
      text-decoration: underline;
      text-underline-offset: 2px;
    }
  }

  .alp-dur-text {
    color: var(--alp-text-tertiary);
    font-variant-numeric: tabular-nums;
  }
</style>
