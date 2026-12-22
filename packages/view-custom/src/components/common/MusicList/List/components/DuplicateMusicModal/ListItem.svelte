<script lang="ts">
  import { settingState } from '@/modules/setting/store/state'
  import { buildMusicName, buildSourceLabel } from '@any-listen/common/tools'

  let {
    info,
    groupStart = false,
    onplay,
    onremove,
  }: {
    info: {
      id: string
      index: number
      musicInfo: AnyListen.Music.MusicInfo
    }
    groupStart?: boolean
    onplay: () => void
    onremove?: () => Promise<void>
  } = $props()

  const nameLabel = $derived(
    buildMusicName(settingState.setting['download.fileName'], info.musicInfo.name, info.musicInfo.singer)
  )
  const sourceLabels = $derived(buildSourceLabel(info.musicInfo))
</script>

<div class="alp-dup-row" class:group-start={groupStart}>
  <span class="alp-dup-num">#{info.index + 1}</span>

  <div class="alp-dup-meta">
    <div class="alp-dup-name" title={nameLabel}>{nameLabel}</div>
    {#if info.musicInfo.meta.albumName}
      <div class="alp-dup-album" title={info.musicInfo.meta.albumName}>
        {info.musicInfo.meta.albumName}
      </div>
    {/if}
  </div>

  <div class="alp-dup-tags">
    {#each sourceLabels as tag, i (i)}
      <span class="alp-dup-tag" class:primary={i === 0}>{tag}</span>
    {/each}
  </div>

  <span class="alp-dup-time">{info.musicInfo.interval || '--:--'}</span>

  <div class="alp-dup-actions">
    <button type="button" class="alp-dup-btn play" title="试听" aria-label="试听" onclick={onplay}>
      <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
        <path d="M8 5.5v13l10.5-6.5L8 5.5Z" />
      </svg>
    </button>
    {#if onremove}
      <button type="button" class="alp-dup-btn remove" title="从歌单移除" aria-label="从歌单移除" onclick={onremove}>
        <svg
          viewBox="0 0 24 24"
          width="15"
          height="15"
          fill="none"
          stroke="currentColor"
          stroke-width="1.85"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M3 6h18" />
          <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
          <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
          <path d="M10 11v6M14 11v6" />
        </svg>
      </button>
    {/if}
  </div>
</div>

<style lang="less">
  .alp-dup-row {
    display: flex;
    flex-flow: row nowrap;
    align-items: center;
    gap: 10px;
    height: 100%;
    padding: 0 10px;
    border-radius: 9px;
    box-sizing: border-box;
    transition: background-color 120ms ease;

    &.group-start {
      border-top: 1px solid var(--alp-border-subtle);
      border-top-left-radius: 0;
      border-top-right-radius: 0;
    }

    &:hover {
      background: var(--alp-sidebar-hover);
      border-radius: 9px;
    }
  }

  .alp-dup-num {
    flex: none;
    width: 40px;
    font-size: 11.5px;
    font-weight: 550;
    font-variant-numeric: tabular-nums;
    color: var(--alp-text-tertiary);
    text-align: center;
  }

  .alp-dup-meta {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .alp-dup-name {
    font-size: 13.5px;
    font-weight: 550;
    color: var(--alp-text-primary);
    line-height: 1.3;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .alp-dup-album {
    font-size: 11.5px;
    color: var(--alp-text-secondary);
    line-height: 1.25;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .alp-dup-tags {
    display: flex;
    flex: none;
    align-items: center;
    gap: 4px;
  }

  .alp-dup-tag {
    font-size: 10.5px;
    font-weight: 600;
    padding: 2px 6px;
    border-radius: 5px;
    color: var(--alp-text-secondary);
    background: var(--alp-surface-subtle);
    border: 1px solid var(--alp-border-subtle);
    text-transform: uppercase;

    &.primary {
      color: var(--alp-accent);
      background: var(--alp-accent-soft);
      border-color: transparent;
    }
  }

  .alp-dup-time {
    flex: none;
    width: 44px;
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    color: var(--alp-text-tertiary);
    text-align: right;
  }

  .alp-dup-actions {
    display: flex;
    flex: none;
    align-items: center;
    gap: 6px;
    margin-left: 4px;
  }

  .alp-dup-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    padding: 0;
    border: 1px solid var(--alp-border-card);
    border-radius: 8px;
    background: var(--alp-surface-card);
    color: var(--alp-text-secondary);
    cursor: pointer;
    transition:
      background-color 120ms ease,
      color 120ms ease,
      border-color 120ms ease,
      transform 100ms ease;

    &:active {
      transform: scale(0.95);
    }

    &.play:hover {
      background: var(--alp-accent-soft);
      border-color: color-mix(in srgb, var(--alp-accent) 30%, transparent);
      color: var(--alp-accent);
    }

    &.remove:hover {
      background: rgba(255, 59, 48, 0.12);
      border-color: rgba(255, 59, 48, 0.3);
      color: #ff3b30;
    }
  }
</style>
