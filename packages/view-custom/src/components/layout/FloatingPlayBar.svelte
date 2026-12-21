<script lang="ts">
  import Image from '@/components/base/Image.svelte'
  import DesktopLyricBtn from '@/components/common/DesktopLyricBtn/index.svelte'
  import PlayerMusicHeartBtn from '@/components/common/PlayerMusicHeartBtn.svelte'
  import PlayerProgressBar from '@/components/common/PlayerProgressBar.svelte'
  import PlaylistBtn from '@/components/common/PlaylistBtn/index.svelte'
  import TogglePlayModeBtn from '@/components/common/TogglePlayModeBtn.svelte'
  import VolumeBtn from '@/components/common/VolumeBtn.svelte'
  import {
    duration,
    lyricLine,
    lyricLines,
    musicInfo,
    playerPlaying,
    playerState,
    playing,
    progress,
    scrollListTo,
    setShowPlayDetail,
    skipNext,
    skipPrev,
    statusText,
    togglePlay,
  } from '@custom/bridge'

  const coverPic = $derived($musicInfo.pic)
  const songTitle = $derived($musicInfo.name || '未在播放')
  const subText = $derived.by(() => {
    if ($playerPlaying && $lyricLines.length && $lyricLine.text) return $lyricLine.text
    if ($musicInfo.singer) return $musicInfo.singer
    return $statusText || '从左侧曲库双击任意歌曲开始播放'
  })

  const openDetail = () => {
    setShowPlayDetail(true)
  }

  const locateCurrentSong = (e: MouseEvent) => {
    e.preventDefault()
    const mInfo = playerState.playMusicInfo
    if (!mInfo) return
    scrollListTo(mInfo.listId, mInfo.source, mInfo.musicInfo)
  }
</script>

<div class="alp-playbar-anchor">
  <div class="alp-playbar no-drag" role="region" aria-label="播放控制栏">
    <!-- 左侧：封面 + 歌名/实时歌词 -->
    <div class="alp-pb-left">
      <button
        type="button"
        class="alp-cover-btn"
        title="打开播放详情（右键定位曲目）"
        onclick={openDetail}
        oncontextmenu={locateCurrentSong}
      >
        <Image decoding="auto" loading="eager" src={coverPic} />
      </button>
      <div class="alp-meta">
        <div class="alp-title" title={songTitle}>{songTitle}</div>
        <div class="alp-sub" title={subText}>{subText}</div>
      </div>
    </div>

    <!-- 中间：播放控制 + 进度条 -->
    <div class="alp-pb-center">
      <div class="alp-controls">
        <button type="button" class="alp-ctrl-btn" aria-label="上一首" onclick={() => void skipPrev()}>
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M6 6h2v12H6V6Zm3.5 6 8.5 6V6l-8.5 6Z" />
          </svg>
        </button>

        <button
          type="button"
          class="alp-play-btn"
          aria-label={$playing ? '暂停' : '播放'}
          onclick={togglePlay}
        >
          {#if $playing}
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M7 5h3.5v14H7V5Zm6.5 0H17v14h-3.5V5Z" />
            </svg>
          {:else}
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5.14v14l11-7-11-7Z" />
            </svg>
          {/if}
        </button>

        <button type="button" class="alp-ctrl-btn" aria-label="下一首" onclick={() => void skipNext()}>
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M16 6h2v12h-2V6ZM6 18l8.5-6L6 6v12Z" />
          </svg>
        </button>
      </div>

      <div class="alp-progress-row">
        <span class="alp-time">{$progress.nowPlayTimeStr}</span>
        <div class="alp-progress-track">
          <PlayerProgressBar />
        </div>
        <span class="alp-time">{$duration.label}</span>
      </div>
    </div>

    <!-- 右侧：复用官方红心、队列、音量、播放模式、桌面歌词按钮 -->
    <div class="alp-pb-right">
      <PlayerMusicHeartBtn />
      <PlaylistBtn />
      <VolumeBtn />
      <TogglePlayModeBtn />
      <DesktopLyricBtn />
    </div>
  </div>
</div>

<style lang="less">
  .alp-playbar-anchor {
    position: absolute;
    left: 16px;
    right: 16px;
    bottom: 14px;
    z-index: 20;
    pointer-events: none;
    display: flex;
    justify-content: center;
  }

  .alp-playbar {
    pointer-events: auto;
    width: 100%;
    max-width: 1080px;
    height: var(--alp-playbar-height);
    padding: 0 16px;
    display: grid;
    grid-template-columns: minmax(180px, 1fr) minmax(260px, 1.4fr) minmax(180px, 1fr);
    align-items: center;
    gap: 14px;
    background: var(--alp-surface-playbar);
    backdrop-filter: blur(28px) saturate(180%);
    border: 1px solid var(--alp-border-playbar);
    border-radius: var(--alp-radius-lg);
    box-shadow: var(--alp-shadow-playbar);
  }

  .alp-pb-left {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
  }

  .alp-cover-btn {
    flex: none;
    width: 44px;
    height: 44px;
    padding: 0;
    border: none;
    border-radius: 8px;
    overflow: hidden;
    background: var(--alp-surface-input);
    cursor: pointer;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.14);
    transition: transform 140ms ease;

    &:hover {
      transform: scale(1.04);
    }

    :global(img) {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  .alp-meta {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .alp-title {
    font-size: 13.5px;
    font-weight: 600;
    color: var(--alp-text-primary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .alp-sub {
    font-size: 12px;
    color: var(--alp-text-secondary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .alp-pb-center {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    min-width: 0;
  }

  .alp-controls {
    display: flex;
    align-items: center;
    gap: 14px;
  }

  .alp-ctrl-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    padding: 0;
    background: transparent;
    border: none;
    border-radius: 50%;
    color: var(--alp-text-primary);
    cursor: pointer;
    opacity: 0.82;
    transition:
      opacity 110ms ease,
      background-color 110ms ease;

    svg {
      width: 18px;
      height: 18px;
    }

    &:hover {
      opacity: 1;
      background: var(--alp-sidebar-hover);
    }
  }

  .alp-play-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    padding: 0;
    background: var(--alp-accent);
    color: #fff;
    border: none;
    border-radius: 50%;
    cursor: pointer;
    box-shadow: 0 3px 10px color-mix(in srgb, var(--alp-accent) 34%, transparent);
    transition:
      transform 110ms ease,
      background-color 110ms ease;

    svg {
      width: 18px;
      height: 18px;
    }

    &:hover {
      background: var(--alp-accent-hover);
      transform: scale(1.05);
    }

    &:active {
      transform: scale(0.96);
    }
  }

  .alp-progress-row {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .alp-time {
    flex: none;
    font-size: 11px;
    font-variant-numeric: tabular-nums;
    color: var(--alp-text-tertiary);
    min-width: 34px;
    text-align: center;
  }

  .alp-progress-track {
    flex: 1;
    min-width: 0;
    height: 14px;
    display: flex;
    align-items: center;
  }

  .alp-pb-right {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 12px;
  }
</style>
