<script lang="ts">
  import { onMount } from 'svelte'
  import Image from '@/components/base/Image.svelte'
  import {
    LIST_IDS,
    clearPlayLogs,
    exportPlayLogsJson,
    getListMusics,
    getStatsOverview,
    playList,
    push,
    subscribeStats,
    type StatsOverview,
    type StatsTimeRange,
    type TrackRankItem,
  } from '@custom/bridge'

  let range = $state<StatsTimeRange>('30d')
  let overview = $state<StatsOverview>(getStatsOverview('30d'))
  let confirmClear = $state(false)

  const refresh = () => {
    overview = getStatsOverview(range)
  }

  const selectRange = (next: StatsTimeRange) => {
    range = next
    overview = getStatsOverview(next)
  }

  const maxDailySec = $derived(Math.max(1, ...overview.dailyTrend.map((d) => d.seconds)))
  const maxHourSec = $derived(Math.max(1, ...overview.hourlyBuckets.map((b) => b.seconds)))

  const formatDurationText = (sec: number) => {
    if (sec < 60) return `${sec} 秒`
    const mins = Math.floor(sec / 60)
    if (mins < 60) return `${mins} 分钟`
    const hrs = Math.floor(mins / 60)
    const rem = mins % 60
    return rem > 0 ? `${hrs} 小时 ${rem} 分` : `${hrs} 小时`
  }

  const formatPlayedTime = (ts: number) => {
    const d = new Date(ts)
    const mm = String(d.getMonth() + 1).padStart(2, '0')
    const dd = String(d.getDate()).padStart(2, '0')
    const hh = String(d.getHours()).padStart(2, '0')
    const mi = String(d.getMinutes()).padStart(2, '0')
    return `${mm}-${dd} ${hh}:${mi}`
  }

  const playRankedTrack = async (item: TrackRankItem) => {
    const targetListId = item.listId || LIST_IDS.LAST_PLAYED
    try {
      const musics = await getListMusics(targetListId)
      const idx = musics.findIndex((m) => String(m.id) === item.trackId)
      if (idx >= 0) {
        await playList(targetListId, $state.snapshot(musics), idx)
        return
      }
      // Fallback: search in recent list
      const recent = await getListMusics(LIST_IDS.LAST_PLAYED)
      const rIdx = recent.findIndex((m) => String(m.id) === item.trackId)
      if (rIdx >= 0) {
        await playList(LIST_IDS.LAST_PLAYED, $state.snapshot(recent), rIdx)
      }
    } catch {
      // ignore unavailable track
    }
  }

  const handleExport = () => {
    const json = exportPlayLogsJson()
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `any-listen-plus-stats-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleClear = () => {
    if (!confirmClear) {
      confirmClear = true
      return
    }
    clearPlayLogs()
    confirmClear = false
  }

  onMount(() => {
    refresh()
    return subscribeStats(refresh)
  })
</script>

<div class="view-container alp-stats-scroll">
  <div class="alp-stats-inner">
    <header class="alp-stats-header">
      <div>
        <h2 class="alp-stats-title">听歌统计</h2>
        <p class="alp-stats-sub">基于本地播放记录实时统计，仅保存在本机浏览器存储中</p>
      </div>
      <div class="alp-stats-controls">
        <div class="alp-segmented" role="tablist" aria-label="统计周期">
          <button type="button" class="alp-seg-btn" class:active={range === '7d'} onclick={() => selectRange('7d')}>
            近 7 天
          </button>
          <button type="button" class="alp-seg-btn" class:active={range === '30d'} onclick={() => selectRange('30d')}>
            近 30 天
          </button>
          <button type="button" class="alp-seg-btn" class:active={range === 'year'} onclick={() => selectRange('year')}>
            今年
          </button>
          <button type="button" class="alp-seg-btn" class:active={range === 'all'} onclick={() => selectRange('all')}>
            全部
          </button>
        </div>
        {#if overview.playCount > 0}
          <button type="button" class="alp-mini-action" onclick={handleExport}>导出 JSON</button>
          <button
            type="button"
            class="alp-mini-action"
            class:danger={confirmClear}
            onclick={handleClear}
            onblur={() => {
              confirmClear = false
            }}
          >
            {confirmClear ? '确认清空？' : '清空记录'}
          </button>
        {/if}
      </div>
    </header>

    {#if overview.playCount === 0}
      <section class="alp-empty-card">
        <div class="alp-empty-icon">♪</div>
        <h3>这个时间段还没有听歌记录</h3>
        <p>开始播放几首歌曲后，这里会自动呈现你的听歌时长趋势、时段分布、最爱歌手与单曲循环榜。</p>
        <div class="alp-empty-actions">
          <button type="button" class="alp-btn-primary" onclick={() => void push('/')}>返回首页开听</button>
          <button type="button" class="alp-btn-ghost" onclick={() => void push(`/library?id=${LIST_IDS.LAST_PLAYED}`)}>
            查看最近播放
          </button>
        </div>
      </section>
    {:else}
      <!-- 顶部 4 个核心指标卡 -->
      <section class="alp-kpi-grid">
        <div class="alp-kpi-card accent">
          <span class="alp-kpi-label">累计听歌时长</span>
          <div class="alp-kpi-value">{formatDurationText(overview.totalSeconds)}</div>
          <span class="alp-kpi-foot">活跃日均 {overview.avgMinutesPerDay} 分钟</span>
        </div>
        <div class="alp-kpi-card">
          <span class="alp-kpi-label">累计播放次数</span>
          <div class="alp-kpi-value">{overview.playCount}</div>
          <span class="alp-kpi-foot">已自动去重连续会话</span>
        </div>
        <div class="alp-kpi-card">
          <span class="alp-kpi-label">听过不同曲目</span>
          <div class="alp-kpi-value">{overview.uniqueTracks}</div>
          <span class="alp-kpi-foot">涵盖 {overview.uniqueArtists} 位歌手</span>
        </div>
        <div class="alp-kpi-card">
          <span class="alp-kpi-label">活跃与连续听歌</span>
          <div class="alp-kpi-value">{overview.activeDays} 天</div>
          <span class="alp-kpi-foot">连续 {overview.consecutiveStreakDays} 天 · {overview.peakPeriodLabel}</span>
        </div>
      </section>

      <!-- 中部双栏图表：每日趋势 + 24 小时分布 -->
      <section class="alp-chart-grid">
        <div class="alp-panel">
          <div class="alp-panel-head">
            <h3>每日听歌趋势</h3>
            <span class="alp-panel-note">近 {overview.dailyTrend.length} 天</span>
          </div>
          <div class="alp-bar-chart">
            {#each overview.dailyTrend as day (day.dateKey)}
              {@const pct = day.seconds > 0 ? Math.max(8, Math.round((day.seconds / maxDailySec) * 100)) : 2}
              <div class="alp-bar-col" title={`${day.label} · ${formatDurationText(day.seconds)} · ${day.plays} 次`}>
                <div class="alp-bar-track">
                  <div class="alp-bar-fill" class:empty={day.seconds === 0} style={`height: ${pct}%`}></div>
                </div>
                <span class="alp-bar-label">{day.label}</span>
              </div>
            {/each}
          </div>
        </div>

        <div class="alp-panel">
          <div class="alp-panel-head">
            <h3>24 小时听歌分布</h3>
            <span class="alp-panel-pill">{overview.peakPeriodLabel}</span>
          </div>
          <div class="alp-hour-chart">
            {#each overview.hourlyBuckets as bucket (bucket.hour)}
              {@const pct = bucket.seconds > 0 ? Math.max(10, Math.round((bucket.seconds / maxHourSec) * 100)) : 3}
              <div
                class="alp-hour-col"
                title={`${String(bucket.hour).padStart(2, '0')}:00 · ${formatDurationText(bucket.seconds)}`}
              >
                <div class="alp-bar-track">
                  <div class="alp-bar-fill secondary" class:empty={bucket.seconds === 0} style={`height: ${pct}%`}></div>
                </div>
                {#if bucket.hour % 6 === 0}
                  <span class="alp-bar-label">{String(bucket.hour).padStart(2, '0')}时</span>
                {:else}
                  <span class="alp-bar-label"></span>
                {/if}
              </div>
            {/each}
          </div>
        </div>
      </section>

      <!-- 排行榜双栏：最常听歌手 + 单曲循环榜 -->
      <section class="alp-rank-grid">
        <div class="alp-panel">
          <div class="alp-panel-head">
            <h3>最常听歌手</h3>
            <span class="alp-panel-note">Top {overview.topArtists.length}</span>
          </div>
          <div class="alp-artist-list">
            {#each overview.topArtists as artist, i (artist.artist)}
              <div class="alp-artist-row">
                <span class="alp-rank-idx" class:top={i < 3}>{i + 1}</span>
                <div class="alp-artist-body">
                  <div class="alp-artist-meta">
                    <span class="alp-artist-name">{artist.artist}</span>
                    <span class="alp-artist-stat">{artist.plays} 次 · {formatDurationText(artist.seconds)}</span>
                  </div>
                  <div class="alp-progress-track">
                    <div class="alp-progress-bar" style={`width: ${artist.sharePct}%`}></div>
                  </div>
                </div>
              </div>
            {/each}
          </div>
        </div>

        <div class="alp-panel">
          <div class="alp-panel-head">
            <h3>单曲循环榜</h3>
            <span class="alp-panel-note">点击即可播放</span>
          </div>
          <div class="alp-track-list">
            {#each overview.topTracks as track, i (track.trackId)}
              <button type="button" class="alp-track-row" onclick={() => void playRankedTrack(track)}>
                <span class="alp-rank-idx" class:top={i < 3}>{i + 1}</span>
                <div class="alp-track-cover">
                  {#if track.pic}
                    <Image decoding="async" loading="lazy" src={track.pic} />
                  {:else}
                    <div class="alp-track-fallback">♪</div>
                  {/if}
                </div>
                <div class="alp-track-info">
                  <div class="alp-track-name">{track.name}</div>
                  <div class="alp-track-singer">{track.singer}</div>
                </div>
                <div class="alp-track-count">
                  <span class="alp-count-num">{track.plays} 次</span>
                  <span class="alp-count-dur">{formatDurationText(track.seconds)}</span>
                </div>
              </button>
            {/each}
          </div>
        </div>
      </section>

      <!-- 最近听歌流水 -->
      <section class="alp-panel">
        <div class="alp-panel-head">
          <h3>最近听歌记录</h3>
          <span class="alp-panel-note">最近 {overview.recentLogs.length} 条会话</span>
        </div>
        <div class="alp-log-table">
          {#each overview.recentLogs as log, idx (`${log.trackId}_${log.playedAt}_${idx}`)}
            <div class="alp-log-row">
              <span class="alp-log-time">{formatPlayedTime(log.playedAt)}</span>
              <span class="alp-log-name">{log.name}</span>
              <span class="alp-log-singer">{log.singer || '未知歌手'}</span>
              <span class="alp-log-dur">{formatDurationText(log.listenedSec)}</span>
            </div>
          {/each}
        </div>
      </section>
    {/if}
  </div>
</div>

<style lang="less">
  .alp-stats-scroll {
    width: 100%;
    height: 100%;
    overflow-y: auto;
    padding: 24px 28px 36px;
    box-sizing: border-box;
    color: var(--alp-text-primary);

    &::-webkit-scrollbar {
      width: 6px;
    }
    &::-webkit-scrollbar-thumb {
      background: rgba(128, 128, 128, 0.24);
      border-radius: 99px;
    }
  }

  .alp-stats-inner {
    max-width: 1120px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 20px;
  }

  .alp-stats-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    flex-wrap: wrap;
  }

  .alp-stats-title {
    margin: 0;
    font-size: 24px;
    font-weight: 700;
    letter-spacing: -0.02em;
  }

  .alp-stats-sub {
    margin: 4px 0 0;
    font-size: 12.5px;
    color: var(--alp-text-tertiary);
  }

  .alp-stats-controls {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  .alp-mini-action {
    border: 1px solid var(--alp-border-card);
    background: var(--alp-surface-card);
    box-shadow: var(--alp-shadow-card);
    color: var(--alp-text-secondary);
    font-family: inherit;
    font-size: 12px;
    font-weight: 500;
    padding: 6px 10px;
    border-radius: 8px;
    cursor: pointer;
    transition: background-color 120ms ease, color 120ms ease;

    &:hover {
      background: var(--alp-surface-card-hover);
      color: var(--alp-text-primary);
    }

    &.danger {
      border-color: rgba(255, 59, 48, 0.45);
      background: rgba(255, 59, 48, 0.12);
      color: #ff3b30;
    }
  }

  .alp-segmented {
    display: inline-flex;
    padding: 3px;
    border-radius: 10px;
    background: var(--alp-surface-subtle);
    border: 1px solid var(--alp-border-subtle);
    gap: 2px;
  }

  .alp-seg-btn {
    border: none;
    background: transparent;
    color: var(--alp-text-secondary);
    font-family: inherit;
    font-size: 12.5px;
    font-weight: 550;
    padding: 5px 12px;
    border-radius: 7px;
    cursor: pointer;
    transition:
      background-color 120ms ease,
      color 120ms ease;

    &.active {
      background: var(--alp-accent);
      color: #fff;
    }
  }

  .alp-empty-card {
    padding: 48px 24px;
    border-radius: 18px;
    background: var(--alp-surface-card);
    border: 1px solid var(--alp-border-card);
    box-shadow: var(--alp-shadow-card);
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;

    h3 {
      margin: 0;
      font-size: 17px;
      font-weight: 650;
    }

    p {
      margin: 0;
      max-width: 440px;
      font-size: 13px;
      color: var(--alp-text-secondary);
      line-height: 1.5;
    }
  }

  .alp-empty-icon {
    width: 48px;
    height: 48px;
    border-radius: 14px;
    background: var(--alp-accent-soft);
    color: var(--alp-accent);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 22px;
  }

  .alp-empty-actions {
    margin-top: 8px;
    display: flex;
    gap: 10px;
  }

  .alp-btn-primary {
    padding: 8px 18px;
    border-radius: 99px;
    border: none;
    background: var(--alp-accent);
    color: #fff;
    font-family: inherit;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
  }

  .alp-btn-ghost {
    padding: 8px 16px;
    border-radius: 99px;
    border: 1px solid var(--alp-border-subtle);
    background: transparent;
    color: var(--alp-text-primary);
    font-family: inherit;
    font-size: 13px;
    cursor: pointer;
  }

  .alp-kpi-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 14px;
  }

  .alp-kpi-card {
    padding: 16px 18px;
    border-radius: 16px;
    background: var(--alp-surface-card);
    border: 1px solid var(--alp-border-card);
    box-shadow: var(--alp-shadow-card);
    display: flex;
    flex-direction: column;
    gap: 6px;

    &.accent {
      background: linear-gradient(
        135deg,
        color-mix(in srgb, var(--alp-accent) 10%, var(--alp-surface-card)),
        color-mix(in srgb, var(--alp-accent) 3%, var(--alp-surface-card))
      );
    }
  }

  .alp-kpi-label {
    font-size: 12px;
    font-weight: 550;
    color: var(--alp-text-secondary);
  }

  .alp-kpi-value {
    font-size: 24px;
    font-weight: 750;
    letter-spacing: -0.02em;
    font-variant-numeric: tabular-nums;
  }

  .alp-kpi-foot {
    font-size: 11.5px;
    color: var(--alp-text-tertiary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .alp-chart-grid,
  .alp-rank-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }

  .alp-panel {
    padding: 18px 20px;
    border-radius: 16px;
    background: var(--alp-surface-card);
    border: 1px solid var(--alp-border-card);
    box-shadow: var(--alp-shadow-card);
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .alp-panel-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;

    h3 {
      margin: 0;
      font-size: 15px;
      font-weight: 650;
    }
  }

  .alp-panel-note {
    font-size: 12px;
    color: var(--alp-text-tertiary);
  }

  .alp-panel-pill {
    font-size: 11px;
    font-weight: 600;
    padding: 2px 8px;
    border-radius: 99px;
    color: var(--alp-accent);
    background: var(--alp-accent-soft);
  }

  .alp-bar-chart,
  .alp-hour-chart {
    height: 144px;
    display: flex;
    align-items: flex-end;
    gap: 6px;
    padding-top: 8px;
  }

  .alp-hour-chart {
    gap: 3px;
  }

  .alp-bar-col,
  .alp-hour-col {
    flex: 1;
    min-width: 0;
    height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
  }

  .alp-bar-track {
    flex: 1;
    width: 100%;
    display: flex;
    align-items: flex-end;
    justify-content: center;
  }

  .alp-bar-fill {
    width: 72%;
    max-width: 24px;
    border-radius: 6px 6px 2px 2px;
    background: linear-gradient(180deg, var(--alp-accent), color-mix(in srgb, var(--alp-accent) 52%, transparent));
    transition: height 220ms ease;

    &.secondary {
      width: 85%;
      background: linear-gradient(180deg, color-mix(in srgb, var(--alp-accent) 78%, #0a84ff), color-mix(in srgb, var(--alp-accent) 32%, transparent));
    }

    &.empty {
      background: rgba(128, 128, 128, 0.14);
    }
  }

  .alp-bar-label {
    font-size: 10.5px;
    color: var(--alp-text-tertiary);
    height: 14px;
    line-height: 14px;
    white-space: nowrap;
  }

  .alp-artist-list,
  .alp-track-list {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .alp-artist-row {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .alp-rank-idx {
    flex: none;
    width: 20px;
    text-align: center;
    font-size: 12px;
    font-weight: 700;
    color: var(--alp-text-tertiary);
    font-variant-numeric: tabular-nums;

    &.top {
      color: var(--alp-accent);
    }
  }

  .alp-artist-body {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  .alp-artist-meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .alp-artist-name {
    font-size: 13px;
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .alp-artist-stat {
    flex: none;
    font-size: 11.5px;
    color: var(--alp-text-secondary);
    font-variant-numeric: tabular-nums;
  }

  .alp-progress-track {
    height: 6px;
    border-radius: 99px;
    background: rgba(128, 128, 128, 0.14);
    overflow: hidden;
  }

  .alp-progress-bar {
    height: 100%;
    border-radius: 99px;
    background: var(--alp-accent);
  }

  .alp-track-row {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 6px 8px;
    border-radius: 10px;
    border: none;
    background: transparent;
    color: var(--alp-text-primary);
    font-family: inherit;
    text-align: left;
    cursor: pointer;
    transition: background-color 110ms ease;

    &:hover {
      background: var(--alp-sidebar-hover);
    }
  }

  .alp-track-cover {
    flex: none;
    width: 36px;
    height: 36px;
    border-radius: 8px;
    overflow: hidden;
    background: var(--alp-sidebar-hover);

    :global(img) {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  .alp-track-fallback {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--alp-accent);
    background: var(--alp-accent-soft);
    font-size: 14px;
  }

  .alp-track-info {
    flex: 1;
    min-width: 0;
  }

  .alp-track-name {
    font-size: 13px;
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .alp-track-singer {
    font-size: 11.5px;
    color: var(--alp-text-secondary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .alp-track-count {
    flex: none;
    text-align: right;
    display: flex;
    flex-direction: column;
    gap: 1px;
    font-variant-numeric: tabular-nums;
  }

  .alp-count-num {
    font-size: 12.5px;
    font-weight: 650;
    color: var(--alp-accent);
  }

  .alp-count-dur {
    font-size: 11px;
    color: var(--alp-text-tertiary);
  }

  .alp-log-table {
    display: flex;
    flex-direction: column;
  }

  .alp-log-row {
    display: grid;
    grid-template-columns: 92px minmax(0, 1.4fr) minmax(0, 1fr) 76px;
    align-items: center;
    gap: 12px;
    padding: 8px 6px;
    font-size: 12.5px;
    border-bottom: 1px solid var(--alp-border-subtle);

    &:last-child {
      border-bottom: none;
    }
  }

  .alp-log-time,
  .alp-log-dur {
    color: var(--alp-text-tertiary);
    font-variant-numeric: tabular-nums;
  }

  .alp-log-dur {
    text-align: right;
  }

  .alp-log-name {
    font-weight: 550;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .alp-log-singer {
    color: var(--alp-text-secondary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>
