<script lang="ts">
  import Badge from '@/components/base/Badge.svelte'
  import Image from '@/components/base/Image.svelte'
  import { fade } from 'svelte/transition'
  import { buildSourceLabel } from '@any-listen/common/tools'
  import type { MouseEventHandler } from 'svelte/elements'
  import { t } from '@/plugins/i18n'
  import { scrollListTo } from '@/modules/app/store/action'
  import { onMount, tick } from 'svelte'
  import { getMusicPicDelay, playIndex } from '@/modules/player/store/actions'
  import { removeMusic } from '@/components/common/PlaylistBtn/shared'

  let {
    info,
    picstyle,
    index,
    playing,
    oncontextmenu,
    onclick,
  }: {
    info: AnyListen.Player.PlayMusicInfo
    index: number
    picstyle: string
    playing: boolean
    oncontextmenu?: MouseEventHandler<HTMLDivElement>
    onclick: (isKey: boolean) => void
  } = $props()

  let sourceLabel = $derived(buildSourceLabel(info.musicInfo))
  let picUrl = $state<null | string>(null)
  const badgeTypes = ['primary', 'secondary', 'tertiary'] as const

  const handleClick = (event: KeyboardEvent | Event) => {
    if ('key' in event) {
      if (event.repeat || event.key != 'Enter') return
      onclick(true)
    } else {
      onclick(false)
    }
  }

  let cancelLoadPic: (() => void) | undefined = undefined
  let retryedLoadPic = false
  const loadPic = () => {
    cancelLoadPic?.()
    cancelLoadPic = getMusicPicDelay(
      { musicInfo: info.musicInfo, listId: info.listId, source: info.source, isRefresh: retryedLoadPic },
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
  class="alp-q-item"
  class:playing
  class:played={info.played && !playing}
  role="button"
  tabindex="0"
  onkeydown={handleClick}
  onclick={handleClick}
  ontouchend={handleClick}
  {oncontextmenu}
>
  <div class="alp-q-pic" style={picstyle}>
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
      <div class="alp-q-playing-mask" transition:fade={{ duration: 150 }}>
        <span class="alp-eq">
          <i></i><i></i><i></i>
        </span>
      </div>
    {/if}
  </div>

  <div class="alp-q-info">
    <div class="alp-q-name" aria-label={info.musicInfo.name}>
      <h4>{info.musicInfo.name}</h4>
      {#if sourceLabel.length}
        {#each sourceLabel as label, idx (idx)}
          <Badge {label} opacity={0.75} type={badgeTypes[idx % badgeTypes.length]} />
        {/each}
      {/if}
    </div>
    <div class="alp-q-sub">
      {#if info.musicInfo.singer}
        <span>{info.musicInfo.singer}</span>
      {/if}
      {#if info.musicInfo.meta.albumName}
        <span>{info.musicInfo.meta.albumName}</span>
      {/if}
    </div>
  </div>

  {#if info.playLater}
    <span class="alp-q-later" aria-label={$t('user_list_music_menu__play_later')}>下一首</span>
  {/if}

  <div class="alp-q-actions">
    <button
      type="button"
      class="alp-q-act"
      aria-label="播放"
      onclick={(evt) => {
        evt.stopPropagation()
        playIndex(index)
      }}
    >
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M8 5.8v12.4L18.2 12 8 5.8Z" />
      </svg>
    </button>
    <button
      type="button"
      class="alp-q-act"
      aria-label="定位到原列表"
      onclick={(evt) => {
        evt.stopPropagation()
        scrollListTo(info.listId, info.source, info.musicInfo)
      }}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="7" />
        <circle cx="12" cy="12" r="2" fill="currentColor" stroke="none" />
      </svg>
    </button>
    <button
      type="button"
      class="alp-q-act danger"
      aria-label="从队列移除"
      onclick={async (evt) => {
        evt.stopPropagation()
        await removeMusic(info.itemId)
      }}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M18 6 6 18M6 6l12 12" />
      </svg>
    </button>
  </div>

  <div class="alp-q-time">
    <span class="no-select">{info.musicInfo.interval || '--/--'}</span>
  </div>
</div>

<style lang="less">
  .alp-q-item {
    position: relative;
    display: flex;
    flex-flow: row nowrap;
    gap: 10px;
    align-items: center;
    height: 100%;
    padding: 0 10px;
    margin: 0 4px;
    border-radius: 10px;
    font-size: 13px;
    background: transparent;
    cursor: pointer;
    transition:
      background-color 120ms ease,
      opacity 160ms ease;

    &.played {
      opacity: 0.48;
    }

    &:hover {
      background: var(--alp-sidebar-hover);

      .alp-q-actions {
        opacity: 1;
      }
    }

    &.playing {
      background: var(--alp-accent-soft);

      .alp-q-name h4 {
        color: var(--alp-accent);
        font-weight: 600;
      }
    }
  }

  .alp-q-pic {
    position: relative;
    flex: none;
    border-radius: 8px;
    overflow: hidden;
    background: var(--alp-surface-subtle);
    border: 1px solid var(--alp-border-subtle);

    :global(img) {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  .alp-q-playing-mask {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(0, 0, 0, 0.36);
    backdrop-filter: blur(2px);
  }

  .alp-eq {
    display: inline-flex;
    align-items: flex-end;
    gap: 2.5px;
    height: 14px;

    i {
      display: block;
      width: 2.5px;
      border-radius: 99px;
      background: #ffffff;
      animation: alp-eq-bounce 0.9s ease-in-out infinite;

      &:nth-child(1) {
        height: 60%;
        animation-delay: 0s;
      }
      &:nth-child(2) {
        height: 100%;
        animation-delay: 0.2s;
      }
      &:nth-child(3) {
        height: 45%;
        animation-delay: 0.4s;
      }
    }
  }

  @keyframes alp-eq-bounce {
    0%,
    100% {
      transform: scaleY(0.45);
    }
    50% {
      transform: scaleY(1);
    }
  }

  .alp-q-info {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .alp-q-name {
    display: flex;
    flex-flow: row nowrap;
    gap: 5px;
    align-items: center;
    min-width: 0;

    h4 {
      margin: 0;
      font-size: 13px;
      font-weight: 500;
      color: var(--alp-text-primary);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  .alp-q-sub {
    display: flex;
    flex-flow: row nowrap;
    font-size: 11.5px;
    color: var(--alp-text-secondary);
    min-width: 0;

    span {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;

      + span::before {
        content: '·';
        padding: 0 4px;
        opacity: 0.55;
      }
    }
  }

  .alp-q-later {
    flex: none;
    font-size: 10.5px;
    font-weight: 600;
    padding: 1px 6px;
    border-radius: 99px;
    background: var(--alp-accent-soft);
    color: var(--alp-accent);
  }

  .alp-q-actions {
    display: flex;
    flex: none;
    align-items: center;
    gap: 2px;
    opacity: 0;
    transition: opacity 120ms ease;
  }

  .alp-q-act {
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
      width: 13.5px;
      height: 13.5px;
    }

    &:hover {
      background: var(--alp-surface-card);
      color: var(--alp-text-primary);
    }

    &.danger:hover {
      color: #ff453a;
      background: rgba(255, 69, 58, 0.1);
    }
  }

  .alp-q-time {
    flex: none;
    min-width: 38px;
    text-align: right;
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    color: var(--alp-text-tertiary);
  }
</style>
