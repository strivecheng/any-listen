import { musicInfo, playerPlaying } from '@/modules/player/reactive.svelte'
import { playerState } from '@/modules/player/store/state'

export interface PlayLogEntry {
  trackId: string
  name: string
  singer: string
  album: string
  pic: string
  listId: string
  listenedSec: number
  playedAt: number
}

export interface LibraryTrackRef {
  listId: string
  listName: string
  index: number
  music: AnyListen.Music.MusicInfo
}

export type RecommendationMode = 'balanced' | 'favorites' | 'discover'

export interface TasteRecommendation extends LibraryTrackRef {
  reason: string
}

export interface MonthlyPulseSummary {
  totalMinutes: number
  playCount: number
  streakDays: number
  topArtist: string
  topArtistPlays: number
  topTrackName: string
  topTrackPlays: number
  uniqueTracks: number
}

export type StatsTimeRange = '7d' | '30d' | 'year' | 'all'

export interface ArtistRankItem {
  artist: string
  plays: number
  seconds: number
  minutes: number
  sharePct: number
}

export interface TrackRankItem {
  trackId: string
  name: string
  singer: string
  album: string
  pic: string
  listId: string
  plays: number
  seconds: number
  minutes: number
}

export interface DailyTrendPoint {
  dateKey: string
  label: string
  seconds: number
  minutes: number
  plays: number
}

export interface HourlyBucket {
  hour: number
  seconds: number
  plays: number
}

export interface StatsOverview {
  range: StatsTimeRange
  totalSeconds: number
  totalMinutes: number
  playCount: number
  uniqueTracks: number
  uniqueArtists: number
  activeDays: number
  consecutiveStreakDays: number
  avgMinutesPerDay: number
  peakPeriodLabel: string
  topArtists: ArtistRankItem[]
  topTracks: TrackRankItem[]
  dailyTrend: DailyTrendPoint[]
  hourlyBuckets: HourlyBucket[]
  recentLogs: PlayLogEntry[]
}

const STORAGE_KEY = 'anylisten_plus_play_logs_v1'
const MAX_LOGS = 2000

const readLogs = (): PlayLogEntry[] => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    return Array.isArray(parsed) ? (parsed as PlayLogEntry[]) : []
  } catch {
    return []
  }
}

const writeLogs = (logs: PlayLogEntry[]) => {
  try {
    const trimmed = logs.length > MAX_LOGS ? logs.slice(logs.length - MAX_LOGS) : logs
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed))
  } catch {
    // ignore quota errors
  }
}

let trackerStarted = false
const listeners = new Set<() => void>()

const notifyStatsChanged = () => {
  for (const fn of listeners) fn()
}

export const subscribeStats = (fn: () => void) => {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

/**
 * Lightweight listening-history collector (local storage only, zero upstream SQLite changes).
 * Ticks every 5 seconds while audio is actively playing and merges into the current play session.
 */
export const startListeningTracker = () => {
  if (trackerStarted) return
  trackerStarted = true

  let isPlaying = false
  let currentTrack: { id: string; name: string; singer: string; album: string; pic: string } = {
    id: '',
    name: '',
    singer: '',
    album: '',
    pic: '',
  }
  let sessionId = ''
  let sessionStartTs = 0

  playerPlaying.subscribe((val) => {
    isPlaying = Boolean(val)
  })

  musicInfo.subscribe((info) => {
    const nextId = info?.id ? String(info.id) : ''
    if (nextId !== currentTrack.id) {
      currentTrack = {
        id: nextId,
        name: info?.name || '',
        singer: info?.singer || '',
        album: info?.album || '',
        pic: info?.pic || '',
      }
      sessionId = nextId ? `${nextId}_${Date.now()}` : ''
      sessionStartTs = Date.now()
    }
  })

  window.setInterval(() => {
    if (!isPlaying || !currentTrack.id) return
    const logs = readLogs()
    const listId = playerState.playMusicInfo?.listId || ''
    const last = logs[logs.length - 1]
    if (last && last.trackId === currentTrack.id && Date.now() - sessionStartTs < 15 * 60 * 1000 && sessionId) {
      last.listenedSec += 5
      last.playedAt = Date.now()
      if (!last.pic && currentTrack.pic) last.pic = currentTrack.pic
    } else {
      logs.push({
        trackId: currentTrack.id,
        name: currentTrack.name,
        singer: currentTrack.singer,
        album: currentTrack.album,
        pic: currentTrack.pic,
        listId,
        listenedSec: 5,
        playedAt: Date.now(),
      })
    }
    writeLogs(logs)
    notifyStatsChanged()
  }, 5000)
}

export const getPlayLogs = (): PlayLogEntry[] => readLogs()

export const exportPlayLogsJson = (): string => {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      version: 1,
      entries: readLogs(),
    },
    null,
    2
  )
}

export const clearPlayLogs = () => {
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
  notifyStatsChanged()
}

const formatDayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

const extractPrimaryArtist = (singer: string) =>
  (singer || '').split(/[、/&;,，]/)[0]?.trim() || '未知歌手'

const computeConsecutiveStreak = (allLogs: PlayLogEntry[]): number => {
  if (!allLogs.length) return 0
  const days = new Set(allLogs.map((l) => formatDayKey(new Date(l.playedAt))))
  const today = new Date()
  let cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  if (!days.has(formatDayKey(cursor))) {
    // Allow streak to continue if user listened yesterday and hasn't listened yet today
    cursor.setDate(cursor.getDate() - 1)
    if (!days.has(formatDayKey(cursor))) return 0
  }
  let streak = 0
  while (days.has(formatDayKey(cursor))) {
    streak += 1
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

export const getMonthlyPulse = (): MonthlyPulseSummary => {
  const logs = readLogs()
  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime()
  const monthLogs = logs.filter((l) => l.playedAt >= monthStart)

  let totalSec = 0
  const artistCounts = new Map<string, number>()
  const trackCounts = new Map<string, { name: string; count: number }>()
  const daySet = new Set<string>()

  for (const log of monthLogs) {
    totalSec += log.listenedSec
    daySet.add(formatDayKey(new Date(log.playedAt)))

    const artist = (log.singer || '').split(/[、/&;,，]/)[0]?.trim()
    if (artist) artistCounts.set(artist, (artistCounts.get(artist) ?? 0) + 1)

    if (log.trackId) {
      const prev = trackCounts.get(log.trackId)
      trackCounts.set(log.trackId, { name: log.name, count: (prev?.count ?? 0) + 1 })
    }
  }

  let topArtist = '等待积累'
  let topArtistPlays = 0
  for (const [artist, count] of artistCounts.entries()) {
    if (count > topArtistPlays) {
      topArtist = artist
      topArtistPlays = count
    }
  }

  let topTrackName = '暂无常听单曲'
  let topTrackPlays = 0
  for (const item of trackCounts.values()) {
    if (item.count > topTrackPlays) {
      topTrackName = item.name
      topTrackPlays = item.count
    }
  }

  return {
    totalMinutes: Math.max(0, Math.round(totalSec / 60)),
    playCount: monthLogs.length,
    streakDays: daySet.size,
    topArtist,
    topArtistPlays,
    topTrackName,
    topTrackPlays,
    uniqueTracks: trackCounts.size,
  }
}

export const getStatsOverview = (range: StatsTimeRange = '30d'): StatsOverview => {
  const allLogs = readLogs()
  const nowDate = new Date()
  const now = nowDate.getTime()
  const cutoff =
    range === '7d'
      ? now - 7 * 24 * 60 * 60 * 1000
      : range === '30d'
        ? now - 30 * 24 * 60 * 60 * 1000
        : range === 'year'
          ? new Date(nowDate.getFullYear(), 0, 1).getTime()
          : 0

  const logs = cutoff > 0 ? allLogs.filter((l) => l.playedAt >= cutoff) : allLogs

  let totalSeconds = 0
  const daySet = new Set<string>()
  const dayMap = new Map<string, { seconds: number; plays: number }>()
  const artistMap = new Map<string, { plays: number; seconds: number }>()
  const trackMap = new Map<string, TrackRankItem>()
  const hourlyBuckets: HourlyBucket[] = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    seconds: 0,
    plays: 0,
  }))

  for (const log of logs) {
    const sec = Math.max(0, Number(log.listenedSec) || 0)
    totalSeconds += sec

    const d = new Date(log.playedAt)
    const dKey = formatDayKey(d)
    daySet.add(dKey)
    const prevDay = dayMap.get(dKey) ?? { seconds: 0, plays: 0 }
    dayMap.set(dKey, { seconds: prevDay.seconds + sec, plays: prevDay.plays + 1 })

    const hour = d.getHours()
    hourlyBuckets[hour].seconds += sec
    hourlyBuckets[hour].plays += 1

    const artist = extractPrimaryArtist(log.singer)
    const prevArtist = artistMap.get(artist) ?? { plays: 0, seconds: 0 }
    artistMap.set(artist, { plays: prevArtist.plays + 1, seconds: prevArtist.seconds + sec })

    if (log.trackId) {
      const prevTrack = trackMap.get(log.trackId)
      if (prevTrack) {
        prevTrack.plays += 1
        prevTrack.seconds += sec
        prevTrack.minutes = Math.round((prevTrack.seconds / 60) * 10) / 10
        if (!prevTrack.pic && log.pic) prevTrack.pic = log.pic
      } else {
        trackMap.set(log.trackId, {
          trackId: log.trackId,
          name: log.name || '未知曲目',
          singer: log.singer || '未知歌手',
          album: log.album || '',
          pic: log.pic || '',
          listId: log.listId || '',
          plays: 1,
          seconds: sec,
          minutes: Math.round((sec / 60) * 10) / 10,
        })
      }
    }
  }

  const maxArtistSec = Math.max(1, ...Array.from(artistMap.values()).map((a) => a.seconds))
  const topArtists: ArtistRankItem[] = Array.from(artistMap.entries())
    .map(([artist, stat]) => ({
      artist,
      plays: stat.plays,
      seconds: stat.seconds,
      minutes: Math.round((stat.seconds / 60) * 10) / 10,
      sharePct: Math.max(6, Math.round((stat.seconds / maxArtistSec) * 100)),
    }))
    .sort((a, b) => b.seconds - a.seconds || b.plays - a.plays)
    .slice(0, 8)

  const topTracks: TrackRankItem[] = Array.from(trackMap.values())
    .sort((a, b) => b.plays - a.plays || b.seconds - a.seconds)
    .slice(0, 10)

  const trendDays = range === '7d' ? 7 : 14
  const dailyTrend: DailyTrendPoint[] = []
  const today = new Date()
  for (let i = trendDays - 1; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i)
    const key = formatDayKey(d)
    const stat = dayMap.get(key) ?? { seconds: 0, plays: 0 }
    dailyTrend.push({
      dateKey: key,
      label: `${d.getMonth() + 1}/${d.getDate()}`,
      seconds: stat.seconds,
      minutes: Math.round((stat.seconds / 60) * 10) / 10,
      plays: stat.plays,
    })
  }

  const periods = [
    { label: '深夜沉浸（00:00–05:59）', sec: hourlyBuckets.slice(0, 6).reduce((s, b) => s + b.seconds, 0) },
    { label: '晨间唤醒（06:00–11:59）', sec: hourlyBuckets.slice(6, 12).reduce((s, b) => s + b.seconds, 0) },
    { label: '午后专注（12:00–17:59）', sec: hourlyBuckets.slice(12, 18).reduce((s, b) => s + b.seconds, 0) },
    { label: '晚间放松（18:00–23:59）', sec: hourlyBuckets.slice(18, 24).reduce((s, b) => s + b.seconds, 0) },
  ]
  periods.sort((a, b) => b.sec - a.sec)
  const peakPeriodLabel = periods[0].sec > 0 ? periods[0].label : '暂无活跃时段'

  const activeDays = daySet.size
  const totalMinutes = Math.round((totalSeconds / 60) * 10) / 10
  const avgMinutesPerDay = activeDays > 0 ? Math.round((totalSeconds / 60 / activeDays) * 10) / 10 : 0

  return {
    range,
    totalSeconds,
    totalMinutes,
    playCount: logs.length,
    uniqueTracks: trackMap.size,
    uniqueArtists: artistMap.size,
    activeDays,
    consecutiveStreakDays: computeConsecutiveStreak(allLogs),
    avgMinutesPerDay,
    peakPeriodLabel,
    topArtists,
    topTracks,
    dailyTrend,
    hourlyBuckets,
    recentLogs: [...logs].reverse().slice(0, 20),
  }
}

const seededHash = (str: string, seed: number) => {
  let h = 2166136261 ^ seed
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0) / 4294967295
}

/**
 * Taste-based recommendations from the user's real library with mode bias.
 */
export const computeTasteRecommendations = (
  allTracks: LibraryTrackRef[],
  seed = 1,
  limit = 6,
  mode: RecommendationMode = 'balanced'
): TasteRecommendation[] => {
  if (!allTracks.length) return []

  const deduped: LibraryTrackRef[] = []
  const seenIds = new Set<string>()
  for (const item of allTracks) {
    const id = String(item.music.id)
    if (seenIds.has(id)) continue
    seenIds.add(id)
    deduped.push(item)
  }

  const logs = readLogs()
  const artistScore = new Map<string, number>()
  const albumScore = new Map<string, number>()
  const playedTrackCounts = new Map<string, number>()

  for (const log of logs) {
    const weight = Math.max(1, Math.round(log.listenedSec / 30))
    const primaryArtist = (log.singer || '').split(/[、/&;,，]/)[0]?.trim()
    if (primaryArtist) artistScore.set(primaryArtist, (artistScore.get(primaryArtist) ?? 0) + weight)
    if (log.album) albumScore.set(log.album, (albumScore.get(log.album) ?? 0) + weight)
    playedTrackCounts.set(log.trackId, (playedTrackCounts.get(log.trackId) ?? 0) + 1)
  }

  const scored = deduped.map((item) => {
    const primaryArtist = (item.music.singer || '').split(/[、/&;,，]/)[0]?.trim() || ''
    const album = item.music.meta?.albumName || ''
    const aScore = artistScore.get(primaryArtist) ?? 0
    const alScore = albumScore.get(album) ?? 0
    const plays = playedTrackCounts.get(String(item.music.id)) ?? 0

    let score = seededHash(String(item.music.id), seed) * 2.5
    let reason = `来自「${item.listName}」精选`

    if (mode === 'favorites') {
      if (plays > 0) {
        score += 12 + Math.min(plays * 2, 10)
        reason = `${primaryArtist || '心头好'} · 已听 ${plays} 次`
      } else if (aScore > 0) {
        score += 8 + Math.min(aScore, 8)
        reason = `因为你偏爱 ${primaryArtist}`
      } else if (alScore > 0) {
        score += 5
        reason = `同专辑「${album}」`
      }
    } else if (mode === 'discover') {
      if (plays === 0) {
        score += 12
        reason = aScore > 0 ? `${primaryArtist} · 尚未听过` : '曲库遗珠 · 换个口味'
      } else {
        score -= Math.min(plays, 6)
        reason = `来自「${item.listName}」重温`
      }
    } else {
      if (aScore > 0 && plays === 0) {
        score += 10 + Math.min(aScore, 10)
        reason = `因为你常听 ${primaryArtist}`
      } else if (alScore > 0 && plays === 0) {
        score += 8
        reason = `同专辑「${album}」精选`
      } else if (aScore > 0) {
        score += 6 + Math.min(aScore, 6)
        reason = `${primaryArtist} · 心头好回味`
      } else if (plays === 0) {
        score += 3
        reason = '曲库遗珠 · 换个口味'
      }
    }

    return { ...item, reason, _score: score }
  })

  scored.sort((a, b) => b._score - a._score)
  return scored.slice(0, limit).map(({ _score: _, ...rest }) => rest)
}
