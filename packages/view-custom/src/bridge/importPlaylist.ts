import { LIST_IDS } from '@any-listen/common/constants'
import { getSourceId } from '@any-listen/common/tools'
import { extensionState } from '@/modules/extension/store/state'
import { addListMusics, getListMusics } from '@/modules/musicLibrary/store/actions'
import { songlistDetailAll } from '@/modules/resource/songlist/detail/actions'

export interface SonglistSourceOption {
  extensionId: string
  id: string
  sId: string
  name: string
}

export interface PlaylistImportResult {
  playlistId: string
  sourceName: string
  totalFetched: number
  addedCount: number
  skippedDuplicateCount: number
}

const normalizeKey = (name?: string, singer?: string) =>
  `${(name ?? '').trim().toLowerCase().replace(/\s+/g, ' ')}::${(singer ?? '').trim().toLowerCase().replace(/\s+/g, ' ')}`

export const getAvailableSonglistSources = (): SonglistSourceOption[] => {
  const list = extensionState.resourceList.resources.songlist ?? []
  return list.map((item) => ({
    extensionId: item.extensionId,
    id: item.id,
    sId: getSourceId(item),
    name: item.name,
  }))
}

export const parsePlaylistInput = (
  rawInput: string
): { playlistId: string; platformHint: 'wy' | 'tx' | 'kg' | 'kw' | 'mg' | null } => {
  const text = rawInput.trim()
  if (!text) return { playlistId: '', platformHint: null }

  const lower = text.toLowerCase()
  let platformHint: 'wy' | 'tx' | 'kg' | 'kw' | 'mg' | null = null
  if (lower.includes('163') || lower.includes('netease')) platformHint = 'wy'
  else if (lower.includes('qq')) platformHint = 'tx'
  else if (lower.includes('kugou')) platformHint = 'kg'
  else if (lower.includes('kuwo')) platformHint = 'kw'
  else if (lower.includes('migu')) platformHint = 'mg'

  const idParam = text.match(/[?&#]id=([0-9a-zA-Z_-]+)/i)
  if (idParam?.[1]) {
    return { playlistId: idParam[1], platformHint }
  }

  const pathId = text.match(/\/(?:playlist|details|songlist)\/([0-9a-zA-Z_-]+)/i)
  if (pathId?.[1]) {
    return { playlistId: pathId[1], platformHint }
  }

  return { playlistId: text, platformHint }
}

export const pickPreferredSonglistSource = (
  sources: SonglistSourceOption[],
  platformHint: 'wy' | 'tx' | 'kg' | 'kw' | 'mg' | null
): SonglistSourceOption | null => {
  if (!sources.length) return null
  if (platformHint) {
    const exact = sources.find((s) => s.id.toLowerCase() === platformHint)
    if (exact) return exact
    if (platformHint === 'wy') {
      const byName = sources.find((s) => /网易|netease|163|wy/i.test(s.name) || /wy/i.test(s.id))
      if (byName) return byName
    }
    if (platformHint === 'tx') {
      const byName = sources.find((s) => /企鹅|qq|tx/i.test(s.name) || /tx/i.test(s.id))
      if (byName) return byName
    }
  }
  return sources[0]
}

export const importOnlinePlaylistToLove = async (
  rawInput: string,
  preferredSource?: SonglistSourceOption | null
): Promise<PlaylistImportResult> => {
  const { playlistId, platformHint } = parsePlaylistInput(rawInput)
  if (!playlistId) {
    throw new Error('请输入有效的歌单链接或歌单 ID')
  }

  const sources = getAvailableSonglistSources()
  if (!sources.length) {
    throw new Error('未检测到已启用的在线歌单扩展源，请先在「扩展管理」启用网易云等在线音源扩展')
  }

  const source = preferredSource ?? pickPreferredSonglistSource(sources, platformHint)
  if (!source) {
    throw new Error('未找到可用的在线歌单音源')
  }

  let fetched = await songlistDetailAll(source.extensionId, source.id, playlistId)
  if (!fetched.length && rawInput.trim() !== playlistId) {
    fetched = await songlistDetailAll(source.extensionId, source.id, rawInput.trim())
  }

  if (!fetched.length) {
    throw new Error(`未能从「${source.name}」解析到歌单曲目，请确认歌单为公开状态或尝试切换其他歌单源`)
  }

  const existingLove = await getListMusics(LIST_IDS.LOVE)
  const existingIds = new Set<string>(existingLove.map((m) => m.id))
  const existingKeys = new Set<string>(existingLove.map((m) => normalizeKey(m.name, m.singer)))

  const toAdd: AnyListen.Music.MusicInfoOnline[] = []
  let skipped = 0

  for (const track of fetched) {
    const key = normalizeKey(track.name, track.singer)
    if (existingIds.has(track.id) || existingKeys.has(key)) {
      skipped++
      continue
    }
    existingIds.add(track.id)
    existingKeys.add(key)
    toAdd.push(track)
  }

  if (toAdd.length > 0) {
    await addListMusics(LIST_IDS.LOVE, toAdd)
  }

  return {
    playlistId,
    sourceName: source.name,
    totalFetched: fetched.length,
    addedCount: toAdd.length,
    skippedDuplicateCount: skipped,
  }
}
