<script lang="ts">
  import { onMount } from 'svelte'
  import Image from '@/components/base/Image.svelte'
  import MusicHeartBtn from '@/components/common/MusicHeartBtn.svelte'
  import TrackCover from '@custom/components/ui/TrackCover.svelte'
  import {
    LIST_IDS,
    computeTasteRecommendations,
    fetchUnlovedRecommendations,
    getAllList,
    getCachedFreshDiscover,
    getListMusics,
    getMonthlyPulse,
    lyricLine,
    lyricLines,
    musicInfo,
    playList,
    playerPlaying,
    playing,
    push,
    setShowPlayDetail,
    subscribeStats,
    togglePlay,
    useOnlineResourceAvailable,
    userListsAll,
    type DiscoverOrigin,
    type LibraryTrackRef,
    type MonthlyPulseSummary,
    type OnlineDiscoverItem,
  } from '@custom/bridge'

  type HomeRecTab = 'fresh' | 'discover' | 'favorites'

  const initialCached = getCachedFreshDiscover()
  let loading = $state(true)
  let loadingFresh = $state(!initialCached)
  let recentTracks = $state.raw<AnyListen.Music.MusicInfo[]>([])
  let lovedTracks = $state.raw<AnyListen.Music.MusicInfo[]>([])
  let allLibraryTracks = $state.raw<LibraryTrackRef[]>([])
  let otherLibraryTracks = $state.raw<LibraryTrackRef[]>([])
  let listTrackMap = $state.raw<Map<string, AnyListen.Music.MusicInfo[]>>(new Map())
  let freshItems = $state.raw<OnlineDiscoverItem[]>(initialCached?.result.items ?? [])
  let freshOrigin = $state<DiscoverOrigin>(initialCached?.result.origin ?? 'fallback-loved')
  let recSeed = $state(initialCached?.seed ?? 1)
  let recMode = $state<HomeRecTab>('fresh')
  let pulse = $state<MonthlyPulseSummary>(getMonthlyPulse())
  const onlineAvailable = useOnlineResourceAvailable()

  // 冷启动时在线扩展可能晚于首页挂载，就绪后自动重试一次在线发现新歌
  $effect(() => {
    if (onlineAvailable.val && !loading && !loadingFresh && freshOrigin === 'fallback-loved' && lovedTracks.length > 0) {
      void loadFreshDiscover(recSeed, true)
    }
  })

  const recommendations = $derived.by<OnlineDiscoverItem[]>(() => {
    if (recMode === 'fresh') {
      if (freshItems.length > 0) return freshItems
      if (loading || loadingFresh) return []
      return computeTasteRecommendations(allLibraryTracks, recSeed, 6, 'discover')
    }
    return computeTasteRecommendations(allLibraryTracks, recSeed, 6, recMode)
  })

  const recSubtitle = $derived.by(() => {
    if (recMode === 'fresh') {
      if (loading || (loadingFresh && freshItems.length === 0)) {
        return '正在根据你的听歌喜好，从在线音源为你发现尚未收藏的新歌...'
      }
      if (freshOrigin === 'online' && freshItems.length > 0) {
        return '根据你的听歌喜好，从在线音源为你发现尚未收藏的新歌（已自动排除「我喜欢的」）'
      }
      if (freshOrigin === 'local-unloved' && freshItems.length > 0) {
        return '从你的其他歌单与曲库中挑选尚未收藏的新鲜曲目（已自动排除「我喜欢的」）'
      }
      return '当前暂无可用在线新歌池，已为你切换为曲库遗珠重温（安装在线音源扩展即可开启全网新歌发现）'
    }
    if (recMode === 'discover') return '从你的曲库中发掘尚未听过或久未重温的宝藏单曲'
    return '基于你的听歌记录，挑选最常循环的心头好'
  })

  const heroTrack = $derived.by(() => {
    if ($musicInfo.id) {
      return {
        name: $musicInfo.name,
        singer: $musicInfo.singer,
        pic: $musicInfo.pic,
        sub: $playerPlaying && $lyricLines.length && $lyricLine.text ? $lyricLine.text : $musicInfo.singer || '正在播放',
      }
    }
    const first = recentTracks[0] || allLibraryTracks[0]?.music
    if (first) {
      return {
        name: first.name,
        singer: first.singer,
        pic: first.meta?.picUrl || '',
        sub: first.singer || '点击立即开始播放',
      }
    }
    return {
      name: '开始你的音乐之旅',
      singer: '从左侧「+ 新建本地列表」导入你的曲库',
      pic: '',
      sub: '支持 FLAC / MP3 / WAV / M4A 与 NAS 曲库',
    }
  })

  const loadHomeData = async () => {
    loading = true
    try {
      await getAllList()
      const lists = $userListsAll
      const map = new Map<string, AnyListen.Music.MusicInfo[]>()
      const refs: LibraryTrackRef[] = []

      // 1. Recent played
      try {
        const recent = await getListMusics(LIST_IDS.LAST_PLAYED)
        recentTracks = recent.slice(0, 6)
        map.set(LIST_IDS.LAST_PLAYED, recent)
      } catch {
        recentTracks = []
      }

      // 2. Load loved tracks explicitly for exclusion & taste profile
      let loved: AnyListen.Music.MusicInfo[] = []
      try {
        loved = await getListMusics(LIST_IDS.LOVE)
        map.set(LIST_IDS.LOVE, loved)
      } catch {
        loved = []
      }
      lovedTracks = loved

      // 3. Scan up to 12 playlists/libraries for recommendations & cover wall
      const otherRefs: LibraryTrackRef[] = []
      for (const l of lists.slice(0, 12)) {
        try {
          const musics = map.get(l.id) ?? (await getListMusics(l.id))
          map.set(l.id, musics)
          if (l.id !== LIST_IDS.LAST_PLAYED) {
            for (let i = 0; i < Math.min(musics.length, 150); i++) {
              const ref: LibraryTrackRef = { listId: l.id, listName: l.name, index: i, music: musics[i] }
              refs.push(ref)
              if (l.id !== LIST_IDS.LOVE) otherRefs.push(ref)
            }
          }
        } catch {
          // skip unreadable list
        }
      }

      // Fallback if user only has recent tracks
      if (refs.length === 0 && recentTracks.length > 0) {
        recentTracks.forEach((m, i) => {
          refs.push({ listId: LIST_IDS.LAST_PLAYED, listName: '最近播放', index: i, music: m })
        })
      }

      listTrackMap = map
      allLibraryTracks = refs
      otherLibraryTracks = otherRefs
      void loadFreshDiscover(recSeed, false)
    } finally {
      loading = false
    }
  }

  const loadFreshDiscover = async (seedVal: number, forceRefresh = false) => {
    loadingFresh = true
    try {
      const res = await fetchUnlovedRecommendations({
        lovedTracks,
        recentTracks,
        otherLibraryTracks,
        seed: seedVal,
        limit: 6,
        forceRefresh,
      })
      freshItems = res.items
      freshOrigin = res.origin
    } catch {
      freshItems = []
      freshOrigin = 'fallback-loved'
    } finally {
      loadingFresh = false
    }
  }

  const playHero = () => {
    if ($musicInfo.id) {
      togglePlay()
      return
    }
    if (recentTracks.length > 0) {
      const fullRecent = listTrackMap.get(LIST_IDS.LAST_PLAYED) || recentTracks
      void playList(LIST_IDS.LAST_PLAYED, $state.snapshot(fullRecent), 0)
      return
    }
    const firstRef = allLibraryTracks[0]
    if (firstRef) {
      const full = listTrackMap.get(firstRef.listId) || [firstRef.music]
      void playList(firstRef.listId, $state.snapshot(full), firstRef.index)
    }
  }

  const playRecentAt = (idx: number) => {
    const fullRecent = listTrackMap.get(LIST_IDS.LAST_PLAYED) || recentTracks
    void playList(LIST_IDS.LAST_PLAYED, $state.snapshot(fullRecent), idx)
  }

  const playRecommended = (rec: OnlineDiscoverItem, idx: number) => {
    if (rec.isOnline) {
      const list = recommendations.map((item) => $state.snapshot(item.music))
      void playList('alp_home_discover', list, idx)
      return
    }
    const full = listTrackMap.get(rec.listId) || [rec.music]
    void playList(rec.listId, $state.snapshot(full), rec.index)
  }

  const shuffleRecommendations = () => {
    recSeed += 1
    if (recMode === 'fresh') {
      void loadFreshDiscover(recSeed, true)
    }
  }

  const greeting = $derived.by(() => {
    const h = new Date().getHours()
    if (h < 6) return '夜深了，听首慢歌'
    if (h < 12) return '早上好'
    if (h < 18) return '下午好'
    return '晚上好'
  })

  onMount(() => {
    void loadHomeData()
    pulse = getMonthlyPulse()
    return subscribeStats(() => {
      pulse = getMonthlyPulse()
    })
  })
</script>

<div class="view-container alp-home-scroll">
  <div class="alp-home-inner">
    <div class="alp-greeting-row">
      <h2 class="alp-greeting">{greeting}</h2>
      <span class="alp-greeting-sub">你的 macOS 原生音乐空间</span>
    </div>

    <!-- 顶部双栏：动态氛围黑胶舞台 + 本月听歌脉搏 -->
    <section class="alp-hero-grid">
      <div class="alp-stage-card">
        <div class="alp-stage-glow"></div>
        <div class="alp-vinyl-wrap">
          <div class="alp-vinyl-disc" class:spinning={$playing}>
            <div class="alp-vinyl-grooves"></div>
            <div class="alp-vinyl-label"></div>
          </div>
          <div class="alp-stage-cover">
            {#if heroTrack.pic}
              <Image decoding="auto" loading="eager" src={heroTrack.pic} />
            {:else}
              <div class="alp-cover-fallback">♪</div>
            {/if}
          </div>
        </div>

        <div class="alp-stage-info">
          <span class="alp-stage-kicker">{$playing ? '正在播放' : '随刻开听'}</span>
          <h3 class="alp-stage-title" title={heroTrack.name}>{heroTrack.name}</h3>
          <p class="alp-stage-sub" title={heroTrack.sub}>{heroTrack.sub}</p>
          <div class="alp-stage-actions">
            <button type="button" class="alp-btn-primary" onclick={playHero}>
              {#if $playing}
                暂停播放
              {:else}
                立即播放
              {/if}
            </button>
            {#if $musicInfo.id}
              <button type="button" class="alp-btn-ghost" onclick={() => setShowPlayDetail(true)}>
                沉浸歌词
              </button>
            {/if}
          </div>
        </div>
      </div>

      <!-- 右侧：本月听歌脉搏 -->
      <div class="alp-pulse-card">
        <div class="alp-pulse-head">
          <span class="alp-pulse-label">本月听歌脉搏</span>
          <button type="button" class="alp-pulse-link" onclick={() => void push('/stats')}>查看详情 →</button>
        </div>
        <div class="alp-pulse-main">
          <div class="alp-pulse-num">
            {pulse.totalMinutes}
            <span class="alp-pulse-unit">分钟</span>
          </div>
          <div class="alp-pulse-desc">
            已累计播放 <strong>{pulse.playCount}</strong> 次 · 活跃 <strong>{pulse.streakDays}</strong> 天
          </div>
        </div>
        <div class="alp-pulse-stats">
          <div class="alp-pulse-stat">
            <span class="alp-stat-k">最常听歌手</span>
            <span class="alp-stat-v">{pulse.topArtist}</span>
          </div>
          <div class="alp-pulse-stat">
            <span class="alp-stat-k">单曲循环王</span>
            <span class="alp-stat-v">{pulse.topTrackName}</span>
          </div>
        </div>
      </div>
    </section>

    <!-- 为你推荐（基于个人听歌偏好，默认自动排除「我喜欢的」） -->
    <section class="alp-section">
      <div class="alp-section-head">
        <div>
          <h3 class="alp-section-title">为你推荐</h3>
          <p class="alp-section-sub">{recSubtitle}</p>
        </div>
        {#if recommendations.length > 0 || loadingFresh}
          <div class="alp-rec-tools">
            <div class="alp-rec-modes" role="tablist" aria-label="推荐偏好">
              <button
                type="button"
                class="alp-rec-mode-btn"
                class:active={recMode === 'fresh'}
                onclick={() => {
                  recMode = 'fresh'
                }}
              >
                发现新歌
              </button>
              <button
                type="button"
                class="alp-rec-mode-btn"
                class:active={recMode === 'discover'}
                onclick={() => {
                  recMode = 'discover'
                }}
              >
                曲库遗珠
              </button>
              <button
                type="button"
                class="alp-rec-mode-btn"
                class:active={recMode === 'favorites'}
                onclick={() => {
                  recMode = 'favorites'
                }}
              >
                心头回味
              </button>
            </div>
            <button type="button" class="alp-link-btn" disabled={loadingFresh} onclick={shuffleRecommendations}>
              {loadingFresh ? '发现中...' : '换一批'}
            </button>
          </div>
        {/if}
      </div>

      {#if loading || (recMode === 'fresh' && loadingFresh && recommendations.length === 0)}
        <div class="alp-empty-box">正在根据你的听歌偏好挑选未收藏新歌...</div>
      {:else if recommendations.length === 0}
        <div class="alp-empty-box">曲库里还没有歌曲，点击左侧「我的歌单」旁的 + 新建本地列表即可开始。</div>
      {:else}
        <div class="alp-rec-grid">
          {#each recommendations as rec, idx (rec.music.id)}
            <div
              class="alp-rec-card"
              role="button"
              tabindex="0"
              onclick={() => playRecommended(rec, idx)}
              onkeydown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  playRecommended(rec, idx)
                }
              }}
            >
              <div class="alp-rec-cover">
                <TrackCover
                  music={rec.music}
                  listId={rec.listId}
                  source={rec.isOnline ? 'search' : 'local'}
                  size="sm"
                />
                <span class="alp-hover-play">▶</span>
              </div>
              <div class="alp-rec-body">
                <span class="alp-rec-reason">{rec.reason}</span>
                <div class="alp-rec-name">{rec.music.name}</div>
                <div class="alp-rec-singer">{rec.music.singer || '未知歌手'}</div>
              </div>
              <div class="alp-rec-heart">
                <MusicHeartBtn musicinfo={rec.music} min />
              </div>
            </div>
          {/each}
        </div>
      {/if}
    </section>

    <!-- 继续收听（2x3 紧凑横向卡片） -->
    {#if recentTracks.length > 0}
      <section class="alp-section">
        <div class="alp-section-head">
          <h3 class="alp-section-title">继续收听</h3>
          <button type="button" class="alp-link-btn" onclick={() => void push(`/library?id=${LIST_IDS.LAST_PLAYED}`)}>
            查看全部
          </button>
        </div>
        <div class="alp-quick-grid">
          {#each recentTracks as track, i (track.id)}
            <button type="button" class="alp-quick-card" onclick={() => playRecentAt(i)}>
              <div class="alp-quick-cover">
                <TrackCover
                  music={track}
                  listId={LIST_IDS.LAST_PLAYED}
                  source={track.isLocal ? 'local' : 'search'}
                  size="xs"
                />
              </div>
              <div class="alp-quick-meta">
                <div class="alp-quick-name">{track.name}</div>
                <div class="alp-quick-singer">{track.singer || '未知歌手'}</div>
              </div>
              <span class="alp-quick-play">▶</span>
            </button>
          {/each}
        </div>
      </section>
    {/if}

    <!-- 我的曲库与歌单（横向大圆角封面墙） -->
    {#if $userListsAll.length > 0}
      <section class="alp-section">
        <div class="alp-section-head">
          <h3 class="alp-section-title">我的曲库与歌单</h3>
        </div>
        <div class="alp-wall-row">
          {#each $userListsAll as pl (pl.id)}
            {@const count = listTrackMap.get(pl.id)?.length ?? 0}
            {@const firstPic = listTrackMap.get(pl.id)?.[0]?.meta?.picUrl || pl.meta?.pic || ''}
            <button
              type="button"
              class="alp-wall-card"
              onclick={() => void push(`/library?id=${encodeURIComponent(pl.id)}`)}
            >
              <div class="alp-wall-cover">
                {#if firstPic}
                  <Image decoding="async" loading="lazy" src={firstPic} />
                {:else}
                  <div class="alp-wall-placeholder">{pl.name.slice(0, 1)}</div>
                {/if}
              </div>
              <div class="alp-wall-name">{pl.name}</div>
              <div class="alp-wall-meta">
                {pl.type === 'local' ? '本地列表' : pl.type === 'remote' ? 'NAS 曲库' : '歌单'}
                {#if count > 0}· {count} 首{/if}
              </div>
            </button>
          {/each}
        </div>
      </section>
    {/if}
  </div>
</div>

<style lang="less">
  .alp-home-scroll {
    width: 100%;
    height: 100%;
    overflow-y: auto;
    padding: 24px 28px 112px;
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

  .alp-home-inner {
    max-width: 1120px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 28px;
  }

  .alp-greeting-row {
    display: flex;
    align-items: baseline;
    gap: 12px;
  }

  .alp-greeting {
    margin: 0;
    font-size: 26px;
    font-weight: 700;
    letter-spacing: -0.02em;
  }

  .alp-greeting-sub {
    font-size: 13px;
    color: var(--alp-text-tertiary);
  }

  .alp-hero-grid {
    display: grid;
    grid-template-columns: minmax(0, 1.55fr) minmax(260px, 1fr);
    gap: 18px;
  }

  .alp-stage-card {
    position: relative;
    overflow: hidden;
    display: flex;
    align-items: center;
    gap: 24px;
    padding: 22px 24px;
    border-radius: 18px;
    background: rgba(255, 255, 255, 0.72);
    backdrop-filter: blur(18px) saturate(150%);
    -webkit-backdrop-filter: blur(18px) saturate(150%);
    border: 1px solid rgba(255, 255, 255, 0.78);
    box-shadow: var(--alp-shadow-card);
  }

  :global([data-alp-theme='dark']) .alp-stage-card {
    background: rgba(34, 36, 42, 0.68);
    border-color: rgba(255, 255, 255, 0.09);
  }

  .alp-stage-glow {
    position: absolute;
    inset: -40%;
    background: radial-gradient(
      circle at 22% 50%,
      rgba(var(--alp-ambient-rgb, 128, 128, 128), 0.16),
      transparent 60%
    );
    pointer-events: none;
  }

  .alp-vinyl-wrap {
    position: relative;
    flex: none;
    width: 152px;
    height: 122px;
    display: flex;
    align-items: center;
  }

  .alp-vinyl-disc {
    position: absolute;
    right: 0;
    width: 114px;
    height: 114px;
    border-radius: 50%;
    background: radial-gradient(circle at center, #262629 0 22%, #111113 23% 100%);
    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.32);
    display: flex;
    align-items: center;
    justify-content: center;

    &.spinning {
      animation: alp-spin 12s linear infinite;
    }
  }

  .alp-vinyl-grooves {
    position: absolute;
    inset: 10px;
    border-radius: 50%;
    border: 1px solid rgba(255, 255, 255, 0.08);
  }

  .alp-vinyl-label {
    width: 30px;
    height: 30px;
    border-radius: 50%;
    background: var(--alp-accent);
    box-shadow: inset 0 0 0 6px rgba(0, 0, 0, 0.25);
  }

  @keyframes alp-spin {
    from {
      transform: rotate(0deg);
    }
    to {
      transform: rotate(360deg);
    }
  }

  .alp-stage-cover {
    position: relative;
    z-index: 2;
    width: 120px;
    height: 120px;
    border-radius: 14px;
    overflow: hidden;
    background: var(--alp-surface-input);
    box-shadow: 0 12px 26px rgba(0, 0, 0, 0.26);

    :global(img) {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  .alp-cover-fallback {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 36px;
    color: var(--alp-accent);
    background: linear-gradient(135deg, var(--alp-accent-soft), rgba(128, 128, 128, 0.14));
  }

  .alp-stage-info {
    position: relative;
    z-index: 2;
    min-width: 0;
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .alp-stage-kicker {
    font-size: 11px;
    font-weight: 650;
    letter-spacing: 0.04em;
    color: var(--alp-accent);
  }

  .alp-stage-title {
    margin: 0;
    font-size: 21px;
    font-weight: 700;
    letter-spacing: -0.02em;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .alp-stage-sub {
    margin: 0;
    font-size: 13px;
    color: var(--alp-text-secondary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .alp-stage-actions {
    margin-top: 8px;
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .alp-btn-primary {
    padding: 8px 18px;
    border-radius: 9px;
    border: none;
    background: var(--alp-accent);
    color: #fff;
    font-family: inherit;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    transition: background-color 120ms ease;

    &:hover {
      background: var(--alp-accent-hover);
    }
  }

  .alp-btn-ghost {
    padding: 8px 15px;
    border-radius: 9px;
    border: 1px solid var(--alp-border-card);
    background: var(--alp-surface-card);
    color: var(--alp-text-primary);
    font-family: inherit;
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    transition: background-color 120ms ease;

    &:hover {
      background: var(--alp-sidebar-hover);
    }
  }

  .alp-pulse-card {
    padding: 20px 22px;
    border-radius: 18px;
    background: var(--alp-surface-card);
    border: 1px solid var(--alp-border-card);
    box-shadow: var(--alp-shadow-card);
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 14px;
  }

  .alp-pulse-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .alp-pulse-label {
    font-size: 12.5px;
    font-weight: 600;
    color: var(--alp-text-secondary);
  }

  .alp-pulse-link {
    border: none;
    font-family: inherit;
    font-size: 11px;
    font-weight: 600;
    padding: 4px 10px;
    border-radius: 7px;
    color: var(--alp-accent);
    background: var(--alp-accent-soft);
    cursor: pointer;
    transition: background-color 120ms ease;

    &:hover {
      background: var(--alp-accent-soft-hover);
    }
  }

  .alp-pulse-num {
    font-size: 32px;
    font-weight: 750;
    letter-spacing: -0.03em;
    line-height: 1.1;
  }

  .alp-pulse-unit {
    font-size: 13px;
    font-weight: 500;
    color: var(--alp-text-secondary);
    margin-left: 4px;
  }

  .alp-pulse-desc {
    margin-top: 4px;
    font-size: 12px;
    color: var(--alp-text-secondary);
  }

  .alp-pulse-stats {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    padding-top: 10px;
    border-top: 1px solid var(--alp-border-subtle);
  }

  .alp-pulse-stat {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .alp-stat-k {
    font-size: 11px;
    color: var(--alp-text-tertiary);
  }

  .alp-stat-v {
    font-size: 13px;
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .alp-section {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .alp-section-head {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 12px;
  }

  .alp-section-title {
    margin: 0;
    font-size: 17px;
    font-weight: 700;
    letter-spacing: -0.01em;
  }

  .alp-section-sub {
    margin: 2px 0 0;
    font-size: 12px;
    color: var(--alp-text-tertiary);
  }

  .alp-rec-tools {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .alp-rec-modes {
    display: inline-flex;
    padding: 2px;
    border-radius: 8px;
    background: var(--alp-surface-subtle);
    border: 1px solid var(--alp-border-subtle);
    gap: 2px;
  }

  .alp-rec-mode-btn {
    border: none;
    background: transparent;
    color: var(--alp-text-secondary);
    font-family: inherit;
    font-size: 11.5px;
    font-weight: 550;
    padding: 3px 8px;
    border-radius: 6px;
    cursor: pointer;

    &.active {
      background: var(--alp-accent-soft);
      color: var(--alp-accent);
    }
  }

  .alp-link-btn {
    border: none;
    background: transparent;
    color: var(--alp-accent);
    font-family: inherit;
    font-size: 12.5px;
    font-weight: 550;
    cursor: pointer;

    &:hover {
      text-decoration: underline;
    }
  }

  .alp-empty-box {
    padding: 24px;
    border-radius: 14px;
    background: var(--alp-surface-card);
    border: 1px solid var(--alp-border-card);
    color: var(--alp-text-secondary);
    font-size: 13px;
    text-align: center;
  }

  .alp-rec-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    gap: 12px;
  }

  .alp-rec-card {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px;
    border-radius: 14px;
    border: 1px solid var(--alp-border-card);
    background: var(--alp-surface-card);
    box-shadow: var(--alp-shadow-card);
    color: var(--alp-text-primary);
    font-family: inherit;
    text-align: left;
    cursor: pointer;
    transition:
      background-color 120ms ease,
      box-shadow 140ms ease,
      transform 140ms ease;

    &:hover {
      background: var(--alp-surface-card-hover);
      box-shadow: var(--alp-shadow-card-hover);
      transform: translateY(-1px);

      .alp-hover-play {
        opacity: 1;
      }
    }
  }

  .alp-rec-cover {
    position: relative;
    flex: none;
    width: 60px;
    height: 60px;
    border-radius: 10px;
    overflow: hidden;
    background: var(--alp-sidebar-hover);

    :global(img) {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  .alp-hover-play {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(0, 0, 0, 0.36);
    color: #fff;
    font-size: 16px;
    opacity: 0;
    transition: opacity 120ms ease;
  }

  .alp-rec-body {
    min-width: 0;
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  .alp-rec-reason {
    display: inline-block;
    align-self: flex-start;
    font-size: 10.5px;
    font-weight: 600;
    padding: 1px 6px;
    border-radius: 4px;
    color: var(--alp-accent);
    background: var(--alp-accent-soft);
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .alp-rec-name {
    font-size: 13.5px;
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .alp-rec-singer {
    font-size: 12px;
    color: var(--alp-text-secondary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .alp-rec-heart {
    flex: none;
    display: inline-flex;
    align-items: center;
    margin-left: 2px;
  }

  .alp-quick-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px;
  }

  .alp-quick-card {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 10px 8px 8px;
    border-radius: 12px;
    border: 1px solid var(--alp-border-card);
    background: var(--alp-surface-card);
    box-shadow: var(--alp-shadow-card);
    color: var(--alp-text-primary);
    font-family: inherit;
    text-align: left;
    cursor: pointer;
    transition:
      background-color 110ms ease,
      box-shadow 130ms ease;

    &:hover {
      background: var(--alp-surface-card-hover);
      box-shadow: var(--alp-shadow-card-hover);
      .alp-quick-play {
        opacity: 1;
      }
    }
  }

  .alp-quick-cover {
    flex: none;
    width: 44px;
    height: 44px;
    border-radius: 8px;
    overflow: hidden;

    :global(img) {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  .alp-quick-meta {
    min-width: 0;
    flex: 1;
  }

  .alp-quick-name {
    font-size: 13px;
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .alp-quick-singer {
    font-size: 11.5px;
    color: var(--alp-text-secondary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .alp-quick-play {
    flex: none;
    font-size: 12px;
    color: var(--alp-accent);
    opacity: 0;
    transition: opacity 110ms ease;
  }

  .alp-wall-row {
    display: flex;
    gap: 14px;
    overflow-x: auto;
    padding-bottom: 6px;

    &::-webkit-scrollbar {
      height: 5px;
    }
    &::-webkit-scrollbar-thumb {
      background: rgba(128, 128, 128, 0.22);
      border-radius: 99px;
    }
  }

  .alp-wall-card {
    flex: none;
    width: 148px;
    padding: 0;
    border: none;
    background: transparent;
    color: var(--alp-text-primary);
    font-family: inherit;
    text-align: left;
    cursor: pointer;

    &:hover .alp-wall-cover {
      transform: translateY(-2px);
    }
  }

  .alp-wall-cover {
    width: 148px;
    height: 148px;
    border-radius: 14px;
    overflow: hidden;
    border: 1px solid var(--alp-border-subtle);
    background: var(--alp-surface-input);
    box-shadow: 0 6px 16px rgba(0, 0, 0, 0.12);
    transition: transform 150ms ease;

    :global(img) {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  .alp-wall-placeholder {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 38px;
    font-weight: 700;
    color: var(--alp-accent);
    background: linear-gradient(135deg, var(--alp-accent-soft), rgba(10, 132, 255, 0.12));
  }

  .alp-wall-name {
    margin-top: 8px;
    font-size: 13px;
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .alp-wall-meta {
    margin-top: 2px;
    font-size: 11.5px;
    color: var(--alp-text-secondary);
  }
</style>
