import { extensionState } from '@/modules/extension/store/state'
import { musicSearch } from '@/shared/ipc/resource'
import { getPlayLogs, type LibraryTrackRef, type TasteRecommendation } from './stats'

export type DiscoverOrigin = 'online' | 'local-unloved' | 'fallback-loved'

export interface OnlineDiscoverItem extends TasteRecommendation {
  isOnline?: boolean
}

export interface DiscoverResult {
  items: OnlineDiscoverItem[]
  origin: DiscoverOrigin
  topArtists: string[]
}

const PREFERRED_SOURCE_IDS = ['wy', 'tx', 'kg', 'kw', 'mg']

let cachedFresh: { seed: number; result: DiscoverResult } | null = null

export const getCachedFreshDiscover = (): { seed: number; result: DiscoverResult } | null => cachedFresh

const withTimeout = <T>(promise: Promise<T>, ms: number): Promise<T> =>
  new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms)
    promise.then(
      (val) => {
        clearTimeout(timer)
        resolve(val)
      },
      (err) => {
        clearTimeout(timer)
        reject(err)
      }
    )
  })

const primaryArtist = (singer?: string) =>
  (singer || '').split(/[、/&;,，]/)[0]?.trim() || ''

const normalizeTrackKey = (name?: string, singer?: string) => {
  const n = (name || '').trim().toLowerCase()
  const a = primaryArtist(singer).toLowerCase()
  return `${n}::${a}`
}

const seededHash = (str: string, seed: number) => {
  let h = 2166136261 ^ seed
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0) / 4294967295
}

const prioritizeSearchSources = <T extends { id: string; name?: string }>(sources: T[]): T[] => {
  const score = (s: T) => {
    const id = (s.id || '').toLowerCase()
    const name = (s.name || '').toLowerCase()
    const idx = PREFERRED_SOURCE_IDS.indexOf(id)
    if (idx !== -1) return idx
    // Put generic loaders (e.g. MusicFree Source Loader) last since they may have no sub-plugins configured
    if (name.includes('musicfree') || id.includes('musicfree')) return 100
    return 50
  }
  return [...sources].sort((a, b) => score(a) - score(b))
}

export const extractTopArtists = (
  lovedTracks: AnyListen.Music.MusicInfo[],
  recentTracks: AnyListen.Music.MusicInfo[]
): string[] => {
  const scoreMap = new Map<string, number>()

  for (const log of getPlayLogs()) {
    const a = primaryArtist(log.singer)
    if (!a || a === '未知歌手') continue
    const weight = Math.max(1, Math.round((Number(log.listenedSec) || 0) / 30)) * 2
    scoreMap.set(a, (scoreMap.get(a) ?? 0) + weight)
  }

  for (const m of recentTracks) {
    const a = primaryArtist(m.singer)
    if (!a || a === '未知歌手') continue
    scoreMap.set(a, (scoreMap.get(a) ?? 0) + 1.5)
  }

  for (const m of lovedTracks) {
    const a = primaryArtist(m.singer)
    if (!a || a === '未知歌手') continue
    scoreMap.set(a, (scoreMap.get(a) ?? 0) + 1)
  }

  return Array.from(scoreMap.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([artist]) => artist)
    .slice(0, 12)
}

/**
 * Recommends tracks NOT in the user's "我喜欢" (LOVE) list that match their listening taste.
 * 1. Prioritizes native online musicSearch extensions (wy/tx/kg/kw/mg) over generic loaders, with 5s timeout per query.
 * 2. Falls back to unloved tracks in other local/NAS/user playlists.
 * 3. Returns empty items with origin='fallback-loved' when neither pool has unloved candidates.
 */
export const fetchUnlovedRecommendations = async ({
  lovedTracks,
  recentTracks,
  otherLibraryTracks,
  seed = 1,
  limit = 6,
  forceRefresh = false,
}: {
  lovedTracks: AnyListen.Music.MusicInfo[]
  recentTracks: AnyListen.Music.MusicInfo[]
  otherLibraryTracks: LibraryTrackRef[]
  seed?: number
  limit?: number
  forceRefresh?: boolean
}): Promise<DiscoverResult> => {
  if (!forceRefresh && cachedFresh && cachedFresh.seed === seed && cachedFresh.result.origin === 'online' && cachedFresh.result.items.length > 0) {
    return cachedFresh.result
  }

  const lovedIds = new Set<string>()
  const lovedKeys = new Set<string>()
  for (const m of lovedTracks) {
    lovedIds.add(String(m.id))
    lovedKeys.add(normalizeTrackKey(m.name, m.singer))
  }

  const topArtists = extractTopArtists(lovedTracks, recentTracks)
  const seenKeys = new Set<string>()
  const collected: OnlineDiscoverItem[] = []

  // 1. Try prioritized online musicSearch extensions first (up to 3 sources)
  const rawSources = extensionState.resourceList.resources.musicSearch ?? []
  const searchSources = prioritizeSearchSources(rawSources)
  if (searchSources.length > 0 && topArtists.length > 0) {
    const maxAttempts = Math.min(3, searchSources.length)
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const src = searchSources[(seed - 1 + attempt) % searchSources.length]
      const artistCount = Math.min(3, topArtists.length)
      const offset = ((seed - 1) * 2) % topArtists.length
      const chosenArtists: string[] = []
      for (let i = 0; i < artistCount; i++) {
        chosenArtists.push(topArtists[(offset + i) % topArtists.length])
      }
      const page = 1 + (Math.floor((seed - 1) / Math.max(1, topArtists.length)) % 3)

      const settled = await Promise.allSettled(
        chosenArtists.map(async (artist) => {
          const res = await withTimeout(
            musicSearch({
              extensionId: src.extensionId,
              source: src.id,
              name: artist,
              artist: '',
              limit: 15,
              page,
            }),
            5000
          )
          return { artist, list: res?.list ?? [] }
        })
      )

      const candidates: Array<{ artist: string; music: AnyListen.Music.MusicInfo; rank: number }> = []
      for (const r of settled) {
        if (r.status !== 'fulfilled') continue
        const { artist, list } = r.value
        for (const m of list) {
          if (!m?.id || !m?.name) continue
          const idStr = String(m.id)
          const key = normalizeTrackKey(m.name, m.singer)
          if (lovedIds.has(idStr) || lovedKeys.has(key) || seenKeys.has(key)) continue
          seenKeys.add(key)
          candidates.push({
            artist,
            music: m,
            rank: seededHash(idStr, seed),
          })
        }
      }

      candidates.sort((a, b) => b.rank - a.rank)
      const picked = candidates.slice(0, limit)
      picked.forEach((c, idx) => {
        collected.push({
          listId: 'alp_home_discover',
          listName: src.name || '在线发现',
          index: idx,
          music: c.music,
          reason: `因为你喜欢 ${c.artist} · 发现新歌`,
          isOnline: true,
        })
      })

      if (collected.length > 0) {
        const result: DiscoverResult = {
          items: collected,
          origin: 'online',
          topArtists,
        }
        cachedFresh = { seed, result }
        return result
      }
    }
  }

  // 2. Fallback: unloved tracks in other local / NAS / user playlists
  if (otherLibraryTracks.length > 0) {
    const artistSet = new Set(topArtists)
    const localCandidates: Array<OnlineDiscoverItem & { _score: number }> = []

    for (const ref of otherLibraryTracks) {
      const idStr = String(ref.music.id)
      const key = normalizeTrackKey(ref.music.name, ref.music.singer)
      if (lovedIds.has(idStr) || lovedKeys.has(key) || seenKeys.has(key)) continue
      seenKeys.add(key)

      const a = primaryArtist(ref.music.singer)
      const isFavArtist = a && artistSet.has(a)
      const score = (isFavArtist ? 10 : 2) + seededHash(idStr, seed) * 3
      localCandidates.push({
        ...ref,
        reason: isFavArtist ? `因为你喜欢 ${a} · 尚未收藏` : `来自「${ref.listName}」· 尚未收藏`,
        isOnline: false,
        _score: score,
      })
    }

    localCandidates.sort((a, b) => b._score - a._score)
    const picked = localCandidates.slice(0, limit).map(({ _score: _, ...rest }) => rest)
    if (picked.length > 0) {
      return {
        items: picked,
        origin: 'local-unloved',
        topArtists,
      }
    }
  }

  return {
    items: [],
    origin: 'fallback-loved',
    topArtists,
  }
}
