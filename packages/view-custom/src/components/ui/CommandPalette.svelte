<script lang="ts">
  import { onMount, tick } from 'svelte'
  import {
    LIST_IDS,
    getListMusics,
    playList,
    push,
    toOnlineSearch,
    useOnlineResourceAvailable,
    userListsAll,
  } from '@custom/bridge'

  interface SearchItem {
    id: string
    kind: 'nav' | 'playlist' | 'track' | 'online'
    title: string
    subtitle: string
    action: () => void
  }

  let open = $state(false)
  let keyword = $state('')
  let activeIndex = $state(0)
  let inputEl = $state<HTMLInputElement | null>(null)
  let indexedTracks = $state.raw<Array<{ listId: string; listName: string; list: AnyListen.Music.MusicInfo[]; index: number; music: AnyListen.Music.MusicInfo }>>([])
  let indexing = $state(false)

  const onlineAvailable = useOnlineResourceAvailable()

  const loadTrackIndex = async () => {
    if (indexing) return
    indexing = true
    try {
      const lists = $userListsAll
      const results: typeof indexedTracks = []
      const seen = new Set<string>()
      for (const l of lists.slice(0, 20)) {
        try {
          const musics = await getListMusics(l.id)
          for (let i = 0; i < musics.length; i++) {
            const m = musics[i]
            const key = `${m.id}`
            if (seen.has(key)) continue
            seen.add(key)
            results.push({ listId: l.id, listName: l.name, list: musics, index: i, music: m })
            if (results.length >= 1500) break
          }
        } catch {
          // ignore individual list read errors
        }
        if (results.length >= 1500) break
      }
      indexedTracks = results
    } finally {
      indexing = false
    }
  }

  const openPalette = async (initialQuery = '') => {
    open = true
    keyword = initialQuery
    activeIndex = 0
    void loadTrackIndex()
    await tick()
    inputEl?.focus()
  }

  const closePalette = () => {
    open = false
  }

  const results = $derived.by<SearchItem[]>(() => {
    const q = keyword.trim().toLowerCase()
    const items: SearchItem[] = []

    const navEntries: Array<{ id: string; title: string; subtitle: string; run: () => void }> = [
      { id: 'nav-home', title: '首页', subtitle: '黑胶舞台 · 为你推荐 · 听歌脉搏', run: () => void push('/home') },
      { id: 'nav-stats', title: '听歌统计', subtitle: '听歌时长 · 歌手排行 · 单曲循环榜', run: () => void push('/stats') },
      {
        id: 'nav-recent',
        title: '最近播放',
        subtitle: '资料库',
        run: () => void push(`/library?id=${LIST_IDS.LAST_PLAYED}`),
      },
      { id: 'nav-love', title: '我喜欢的', subtitle: '资料库', run: () => void push(`/library?id=${LIST_IDS.LOVE}`) },
      { id: 'nav-ext', title: '扩展管理', subtitle: '系统', run: () => void push('/extenstion') },
      { id: 'nav-settings', title: '偏好设置', subtitle: '系统', run: () => void push('/settings') },
    ]
    if (onlineAvailable.val) {
      navEntries.push({
        id: 'nav-online',
        title: '在线资源',
        subtitle: '扩展在线搜索',
        run: () => void toOnlineSearch(),
      })
    }

    // 1. Matching tracks first when user types a query
    if (q) {
      for (const t of indexedTracks) {
        const hay = `${t.music.name} ${t.music.singer} ${t.music.meta?.albumName || ''}`.toLowerCase()
        if (hay.includes(q)) {
          items.push({
            id: `track-${t.music.id}`,
            kind: 'track',
            title: t.music.name,
            subtitle: `${t.music.singer || '未知歌手'} · ${t.listName}`,
            action: () => {
              void playList(t.listId, $state.snapshot(t.list), t.index)
            },
          })
          if (items.length >= 8) break
        }
      }
    }

    // 2. Playlists
    for (const pl of $userListsAll) {
      if (!q || pl.name.toLowerCase().includes(q)) {
        items.push({
          id: `pl-${pl.id}`,
          kind: 'playlist',
          title: pl.name,
          subtitle: pl.type === 'local' ? '本地列表' : pl.type === 'remote' ? 'NAS / 远程曲库' : '歌单',
          action: () => void push(`/library?id=${encodeURIComponent(pl.id)}`),
        })
        if (items.length >= 14) break
      }
    }

    // 3. Quick navigation
    for (const n of navEntries) {
      if (!q || n.title.toLowerCase().includes(q) || n.subtitle.toLowerCase().includes(q)) {
        items.push({
          id: n.id,
          kind: 'nav',
          title: n.title,
          subtitle: n.subtitle,
          action: n.run,
        })
      }
    }

    // 4. Online search fallback when query is non-empty and online extension exists
    if (q && onlineAvailable.val) {
      items.push({
        id: 'online-query',
        kind: 'online',
        title: `在在线资源中搜索「${keyword.trim()}」`,
        subtitle: '跳转在线搜索页',
        action: () => void toOnlineSearch(keyword.trim()),
      })
    }

    return items.slice(0, 12)
  })

  $effect(() => {
    if (activeIndex >= results.length) activeIndex = Math.max(0, results.length - 1)
  })

  const runItem = (item?: SearchItem) => {
    if (!item) return
    closePalette()
    item.action()
  }

  const handleKeyDown = (e: KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault()
      if (open) closePalette()
      else void openPalette()
      return
    }
    if (!open) return
    if (e.key === 'Escape') {
      e.preventDefault()
      closePalette()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      activeIndex = results.length ? (activeIndex + 1) % results.length : 0
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      activeIndex = results.length ? (activeIndex - 1 + results.length) % results.length : 0
    } else if (e.key === 'Enter') {
      e.preventDefault()
      runItem(results[activeIndex])
    }
  }

  onMount(() => {
    const onOpenEvent = (e: Event) => {
      const query = (e as CustomEvent<{ query?: string }>)?.detail?.query || ''
      void openPalette(query)
    }
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('alp:open-command-palette', onOpenEvent)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('alp:open-command-palette', onOpenEvent)
    }
  })
</script>

{#if open}
  <div
    class="alp-cmd-backdrop"
    role="dialog"
    aria-modal="true"
    aria-label="快速搜索"
    tabindex="-1"
    onclick={(e) => {
      if (e.target === e.currentTarget) closePalette()
    }}
    onkeydown={(e) => {
      if (e.key === 'Escape') closePalette()
    }}
  >
    <div class="alp-cmd-panel">
      <div class="alp-cmd-input-row">
        <svg class="alp-cmd-search-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" stroke-linecap="round" />
        </svg>
        <input
          bind:this={inputEl}
          bind:value={keyword}
          type="text"
          class="alp-cmd-input"
          placeholder="搜索曲库歌曲、歌手、歌单或页面..."
        />
        <kbd class="alp-cmd-esc">ESC</kbd>
      </div>

      <div class="alp-cmd-list">
        {#if results.length === 0}
          <div class="alp-cmd-empty">没有找到匹配的歌曲或页面</div>
        {:else}
          {#each results as item, i (item.id)}
            <button
              type="button"
              class="alp-cmd-item"
              class:active={i === activeIndex}
              onmouseenter={() => {
                activeIndex = i
              }}
              onclick={() => runItem(item)}
            >
              <span class="alp-cmd-badge" class:track={item.kind === 'track'} class:pl={item.kind === 'playlist'}>
                {#if item.kind === 'track'}
                  曲目
                {:else if item.kind === 'playlist'}
                  歌单
                {:else if item.kind === 'online'}
                  在线
                {:else}
                  前往
                {/if}
              </span>
              <span class="alp-cmd-texts">
                <span class="alp-cmd-title">{item.title}</span>
                <span class="alp-cmd-sub">{item.subtitle}</span>
              </span>
              <span class="alp-cmd-hint">{item.kind === 'track' ? '播放 ↵' : '打开 ↵'}</span>
            </button>
          {/each}
        {/if}
      </div>
    </div>
  </div>
{/if}

<style lang="less">
  .alp-cmd-backdrop {
    position: fixed;
    inset: 0;
    z-index: 999;
    background: rgba(0, 0, 0, 0.36);
    backdrop-filter: blur(4px);
    display: flex;
    align-items: flex-start;
    justify-content: center;
    padding-top: 14vh;
  }

  .alp-cmd-panel {
    width: 100%;
    max-width: 560px;
    margin: 0 20px;
    border-radius: 16px;
    overflow: hidden;
    background: var(--alp-surface-playbar);
    backdrop-filter: blur(32px) saturate(180%);
    border: 1px solid var(--alp-border-playbar);
    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
  }

  .alp-cmd-input-row {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 14px 16px;
    border-bottom: 1px solid var(--alp-border-subtle);
  }

  .alp-cmd-search-ic {
    width: 18px;
    height: 18px;
    flex: none;
    color: var(--alp-text-secondary);
  }

  .alp-cmd-input {
    flex: 1;
    border: none;
    outline: none;
    background: transparent;
    font-family: inherit;
    font-size: 15px;
    color: var(--alp-text-primary);

    &::placeholder {
      color: var(--alp-text-tertiary);
    }
  }

  .alp-cmd-esc {
    font-family: inherit;
    font-size: 11px;
    padding: 2px 6px;
    border-radius: 5px;
    color: var(--alp-text-tertiary);
    background: var(--alp-surface-input);
  }

  .alp-cmd-list {
    max-height: 360px;
    overflow-y: auto;
    padding: 6px;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .alp-cmd-item {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    padding: 9px 10px;
    border: none;
    border-radius: 10px;
    background: transparent;
    color: var(--alp-text-primary);
    font-family: inherit;
    text-align: left;
    cursor: pointer;

    &.active {
      background: var(--alp-sidebar-active);
    }
  }

  .alp-cmd-badge {
    flex: none;
    font-size: 11px;
    font-weight: 600;
    padding: 2px 6px;
    border-radius: 5px;
    background: var(--alp-surface-input);
    color: var(--alp-text-secondary);

    &.track {
      background: var(--alp-accent-soft);
      color: var(--alp-accent);
    }

    &.pl {
      background: rgba(10, 132, 255, 0.14);
      color: #0a84ff;
    }
  }

  .alp-cmd-texts {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 1px;
  }

  .alp-cmd-title {
    font-size: 13.5px;
    font-weight: 550;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .alp-cmd-sub {
    font-size: 12px;
    color: var(--alp-text-secondary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .alp-cmd-hint {
    flex: none;
    font-size: 11px;
    color: var(--alp-text-tertiary);
  }

  .alp-cmd-empty {
    padding: 28px 12px;
    text-align: center;
    font-size: 13px;
    color: var(--alp-text-tertiary);
  }
</style>
