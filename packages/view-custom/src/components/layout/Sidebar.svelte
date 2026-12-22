<script lang="ts">
  import { onMount, type ComponentExports } from 'svelte'
  import Menu from '@/components/layout/Aside/MyList/Menu.svelte'
  import type { Position } from '@/components/base/Menu.svelte'
  import { musicLibraryEvent } from '@/modules/musicLibrary/store/event'
  import {
    LIST_IDS,
    defaultLists,
    getAllList,
    getListMusics,
    location,
    push,
    query,
    toOnlineSearch,
    useExtensionError,
    useExtensionNewVersionNum,
    useOnlineResourceAvailable,
    useUserList,
  } from '@custom/bridge'

  let menu: ComponentExports<typeof Menu>
  let playlistsExpanded = $state(true)
  let contextActiveId = $state<string | null>(null)
  let loveCount = $state(0)

  const refreshLoveCount = async () => {
    try {
      const list = await getListMusics(LIST_IDS.LOVE)
      loveCount = list.length
    } catch {
      loveCount = 0
    }
  }

  onMount(() => {
    void refreshLoveCount()
    return musicLibraryEvent.on('listMusicChanged', (ids) => {
      if (ids.includes(LIST_IDS.LOVE)) void refreshLoveCount()
    })
  })

  const userLists = useUserList(null)
  const newExtVerNum = useExtensionNewVersionNum()
  const extensionError = useExtensionError()
  const onlineAvailable = useOnlineResourceAvailable()

  const allUserLists = $derived(userLists.val ?? [])
  const localLists = $derived(allUserLists.filter((l) => l.type === 'local'))
  const remoteLists = $derived(allUserLists.filter((l) => l.type === 'remote'))
  const generalLists = $derived(allUserLists.filter((l) => l.type === 'general' || l.type === 'online'))

  const isLibraryId = (id: string) => $location === '/library' && $query.id === id
  const isRoute = (path: string) => $location === path || ($location.startsWith(path + '/') && path !== '/')

  const openLibrary = (id: string) => {
    void push(`/library?id=${encodeURIComponent(id)}`)
  }

  const openOnline = () => {
    void toOnlineSearch()
  }

  const openListMenu = (item: AnyListen.List.MyListInfo | null, event: MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
    contextActiveId = item?.id ?? null
    const pos: Position = { x: event.pageX, y: event.pageY }
    menu?.show(item, pos)
  }

  const openCommandPalette = () => {
    window.dispatchEvent(new CustomEvent('alp:open-command-palette'))
  }

  const isHome = $derived($location === '/' || $location === '/home')
</script>

<aside class="alp-sidebar">
  <!-- macOS 红绿灯安全区 & 窗口拖拽区 -->
  <div class="alp-traffic-safe drag-no-any-modal"></div>

  <!-- 紧凑搜索入口（⌘K 全局命令面板） -->
  <div class="alp-search-wrap no-drag">
    <button type="button" class="alp-search-btn" onclick={openCommandPalette}>
      <svg class="alp-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" stroke-linecap="round" />
      </svg>
      <span class="alp-search-placeholder">搜索</span>
      <kbd class="alp-kbd">⌘K</kbd>
    </button>
  </div>

  <!-- 侧栏滚动导航区（第一版纯净 macOS 样式） -->
  <nav class="alp-nav-scroll no-drag" aria-label="主导航">
    <!-- 精选（主题色图标） -->
    <div class="alp-group">
      <div class="alp-group-title">精选</div>
      <button type="button" class="alp-item" class:active={isHome} onclick={() => void push('/')}>
        <svg class="alp-icon accent" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
          <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1v-9.5Z" stroke-linejoin="round" />
        </svg>
        <span class="alp-label">首页</span>
      </button>
      <button type="button" class="alp-item" class:active={isRoute('/stats')} onclick={() => void push('/stats')}>
        <svg class="alp-icon accent" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
          <path d="M4 20V12M10 20V6M16 20v-9M22 20V9" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        <span class="alp-label">听歌统计</span>
      </button>
    </div>

    <!-- 资料库（主题色图标） -->
    <div class="alp-group">
      <div class="alp-group-title">资料库</div>
      <button
        type="button"
        class="alp-item"
        class:active={isLibraryId(LIST_IDS.LAST_PLAYED)}
        onclick={() => openLibrary(LIST_IDS.LAST_PLAYED)}
      >
        <svg class="alp-icon accent" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        <span class="alp-label">最近播放</span>
      </button>

      <button
        type="button"
        class="alp-item"
        class:active={isLibraryId(LIST_IDS.LOVE)}
        onclick={() => openLibrary(LIST_IDS.LOVE)}
      >
        <svg class="alp-icon accent" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
          <path
            d="M12 20.5s-7-4.5-9-8.8C1.5 8.5 3.6 5 7 5c2 0 3.6 1.1 5 2.7C13.4 6.1 15 5 17 5c3.4 0 5.5 3.5 4 6.7-2 4.3-9 8.8-9 8.8Z"
            stroke-linejoin="round"
          />
        </svg>
        <span class="alp-label">我喜欢的</span>
        {#if loveCount > 0}
          <span class="alp-count">{loveCount}</span>
        {/if}
      </button>

      {#each $defaultLists.filter((l) => l.id !== LIST_IDS.LOVE && l.id !== LIST_IDS.LAST_PLAYED) as dlist (dlist.id)}
        <button
          type="button"
          class="alp-item"
          class:active={isLibraryId(dlist.id)}
          onclick={() => openLibrary(dlist.id)}
          oncontextmenu={(e) => openListMenu(dlist, e)}
        >
          <svg class="alp-icon accent" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
            <path d="M9 18V5l12-2v13" stroke-linecap="round" stroke-linejoin="round" />
            <circle cx="6" cy="18" r="3" />
            <circle cx="18" cy="16" r="3" />
          </svg>
          <span class="alp-label">{dlist.name}</span>
        </button>
      {/each}

      {#each localLists as llist (llist.id)}
        <button
          type="button"
          class="alp-item"
          class:active={isLibraryId(llist.id)}
          class:ctx={contextActiveId === llist.id}
          onclick={() => openLibrary(llist.id)}
          oncontextmenu={(e) => openListMenu(llist, e)}
        >
          <svg class="alp-icon accent" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
            <path d="M9 18V5l12-2v13" stroke-linecap="round" stroke-linejoin="round" />
            <circle cx="6" cy="18" r="3" />
            <circle cx="18" cy="16" r="3" />
          </svg>
          <span class="alp-label">{llist.name}</span>
        </button>
      {/each}

      {#each remoteLists as rlist (rlist.id)}
        <button
          type="button"
          class="alp-item"
          class:active={isLibraryId(rlist.id)}
          class:ctx={contextActiveId === rlist.id}
          onclick={() => openLibrary(rlist.id)}
          oncontextmenu={(e) => openListMenu(rlist, e)}
        >
          <svg class="alp-icon accent" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
            <path
              d="M6.5 19h11a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.6 9.5 3.5 3.5 0 0 0 6.5 19Z"
              stroke-linejoin="round"
            />
          </svg>
          <span class="alp-label">{rlist.name}</span>
          <span class="alp-tag">NAS</span>
        </button>
      {/each}
    </div>

    <!-- 在线与系统（中性色图标） -->
    <div class="alp-group">
      <div class="alp-group-title">在线与系统</div>
      {#if onlineAvailable.val}
        <button type="button" class="alp-item" class:active={isRoute('/online')} onclick={openOnline}>
          <svg class="alp-icon muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
            <circle cx="12" cy="12" r="9" />
            <path d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 0 0 0 18M12 3a14 14 0 0 1 0 18" />
          </svg>
          <span class="alp-label">在线资源</span>
        </button>
      {/if}

      <button
        type="button"
        class="alp-item"
        class:active={isRoute('/extenstion')}
        onclick={() => void push('/extenstion')}
      >
        <svg class="alp-icon muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
          <path
            d="M14 3a2 2 0 0 1 2 2v2h3a2 2 0 0 1 2 2v3h-2a2 2 0 1 0 0 4h2v3a2 2 0 0 1-2 2h-3v-2a2 2 0 1 0-4 0v2H9a2 2 0 0 1-2-2v-3H5a2 2 0 1 1 0-4h2V9a2 2 0 0 1 2-2h3V5a2 2 0 0 1 2-2Z"
            stroke-linejoin="round"
          />
        </svg>
        <span class="alp-label">扩展管理</span>
        {#if extensionError.val}
          <span class="alp-dot error" title="扩展异常"></span>
        {:else if newExtVerNum.val > 0}
          <span class="alp-badge">{newExtVerNum.val}</span>
        {/if}
      </button>

      <button type="button" class="alp-item" class:active={isRoute('/settings')} onclick={() => void push('/settings')}>
        <svg class="alp-icon muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
          <circle cx="12" cy="12" r="3" />
          <path
            d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h.1a1.6 1.6 0 0 0 .9-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v.1a1.6 1.6 0 0 0 1.5.9H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1Z"
          />
        </svg>
        <span class="alp-label">偏好设置</span>
      </button>
    </div>

    <!-- 我的歌单（含 + 新建/导入入口与完整右键菜单） -->
    <div class="alp-group" role="group" aria-label="我的歌单" oncontextmenu={(e) => openListMenu(null, e)}>
      <div class="alp-group-header">
        <button
          type="button"
          class="alp-group-toggle"
          onclick={() => {
            playlistsExpanded = !playlistsExpanded
          }}
        >
          <span>我的歌单</span>
          <svg
            class="alp-chevron"
            class:collapsed={!playlistsExpanded}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <path d="m6 9 6 6 6-6" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>
        <button
          type="button"
          class="alp-add-btn"
          title="新建歌单或本地列表"
          onclick={(e) => openListMenu(null, e)}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M12 5v14M5 12h14" stroke-linecap="round" />
          </svg>
        </button>
      </div>

      {#await getAllList()}
        <div class="alp-empty-tip">加载歌单中...</div>
      {:then _}
        {#if playlistsExpanded}
          {#if generalLists.length === 0}
            <button type="button" class="alp-empty-action" onclick={(e) => openListMenu(null, e)}>
              + 新建歌单 / 本地列表
            </button>
          {:else}
            {#each generalLists as plist (plist.id)}
              <button
                type="button"
                class="alp-item"
                class:active={isLibraryId(plist.id)}
                class:ctx={contextActiveId === plist.id}
                onclick={() => openLibrary(plist.id)}
                oncontextmenu={(e) => openListMenu(plist, e)}
              >
                <svg class="alp-icon muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                  <path d="M4 7h12M4 12h12M4 17h8" stroke-linecap="round" />
                  <path d="M19 11v6M19 11l2.5 1.5" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
                <span class="alp-label">{plist.name}</span>
              </button>
            {/each}
          {/if}
        {/if}
      {/await}
    </div>
  </nav>
</aside>

<Menu
  bind:this={menu}
  onhide={() => {
    contextActiveId = null
  }}
/>

<style lang="less">
  .alp-sidebar {
    position: relative;
    z-index: 2;
    display: flex;
    flex: none;
    flex-flow: column nowrap;
    width: var(--alp-sidebar-width);
    height: 100%;
    background: rgba(255, 255, 255, 0.28);
    backdrop-filter: blur(22px) saturate(145%);
    -webkit-backdrop-filter: blur(22px) saturate(145%);
    user-select: none;
    overflow: hidden;
  }

  :global([data-alp-theme='dark']) .alp-sidebar {
    background: rgba(18, 19, 24, 0.38);
  }

  .alp-traffic-safe {
    flex: none;
    height: 52px;
  }

  .alp-search-wrap {
    flex: none;
    padding: 0 12px 10px;
  }

  .alp-search-btn {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    height: 34px;
    padding: 0 11px;
    color: var(--alp-text-secondary);
    background: rgba(255, 255, 255, 0.52);
    border: 1px solid rgba(0, 0, 0, 0.06);
    border-radius: 9px;
    font-family: inherit;
    font-size: 13px;
    cursor: pointer;
    transition:
      background-color 140ms ease,
      border-color 140ms ease,
      color 140ms ease;

    &:hover {
      background: rgba(255, 255, 255, 0.78);
      border-color: rgba(0, 0, 0, 0.1);
      color: var(--alp-text-primary);
    }
  }

  :global([data-alp-theme='dark']) .alp-search-btn {
    background: rgba(255, 255, 255, 0.06);
    border-color: rgba(255, 255, 255, 0.1);

    &:hover {
      background: rgba(255, 255, 255, 0.11);
      border-color: rgba(255, 255, 255, 0.16);
    }
  }

  .alp-search-icon {
    width: 16px;
    height: 16px;
    flex: none;
    opacity: 0.75;
  }

  .alp-search-placeholder {
    flex: 1;
    text-align: left;
    font-size: 12.5px;
  }

  .alp-kbd {
    font-family: inherit;
    font-size: 11px;
    padding: 1px 6px;
    border-radius: 5px;
    color: var(--alp-text-tertiary);
    background: rgba(0, 0, 0, 0.045);
  }

  :global([data-alp-theme='dark']) .alp-kbd {
    background: rgba(255, 255, 255, 0.08);
  }

  .alp-nav-scroll {
    flex: 1;
    overflow-y: auto;
    padding: 2px 10px 18px;
    display: flex;
    flex-direction: column;
    gap: 14px;

    &::-webkit-scrollbar {
      width: 5px;
    }
    &::-webkit-scrollbar-thumb {
      background: rgba(128, 128, 128, 0.22);
      border-radius: 99px;
    }
  }

  .alp-group {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .alp-group-title {
    padding: 4px 10px 4px;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.02em;
    color: var(--alp-text-tertiary);
  }

  .alp-group-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 2px 6px 2px 10px;
  }

  .alp-group-toggle {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 0;
    background: transparent;
    border: none;
    color: var(--alp-text-tertiary);
    font-family: inherit;
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;

    &:hover {
      color: var(--alp-text-secondary);
    }
  }

  .alp-chevron {
    width: 12px;
    height: 12px;
    transition: transform 160ms ease;

    &.collapsed {
      transform: rotate(-90deg);
    }
  }

  .alp-add-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 22px;
    padding: 0;
    background: transparent;
    border: none;
    border-radius: 6px;
    color: var(--alp-text-secondary);
    cursor: pointer;

    svg {
      width: 14px;
      height: 14px;
    }

    &:hover {
      background: var(--alp-sidebar-hover);
      color: var(--alp-text-primary);
    }
  }

  .alp-item {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    height: 36px;
    padding: 0 12px;
    background: transparent;
    border: none;
    border-radius: 9px;
    color: var(--alp-text-primary);
    font-family: inherit;
    font-size: 13.5px;
    font-weight: 450;
    text-align: left;
    cursor: pointer;
    transition:
      background-color 130ms ease,
      color 130ms ease,
      box-shadow 130ms ease;

    &:hover {
      background: var(--alp-sidebar-hover);
    }

    &.ctx {
      background: var(--alp-sidebar-active);
      font-weight: 550;
    }

    &.active {
      background: var(--alp-accent);
      color: #ffffff;
      font-weight: 600;
      box-shadow: 0 4px 12px color-mix(in srgb, var(--alp-accent) 28%, transparent);

      .alp-icon,
      .alp-icon.accent,
      .alp-icon.muted {
        color: #ffffff;
      }

      .alp-count {
        color: rgba(255, 255, 255, 0.88);
      }

      .alp-tag {
        color: #ffffff;
        background: rgba(255, 255, 255, 0.2);
      }

      .alp-badge {
        color: var(--alp-accent);
        background: #ffffff;
      }
    }
  }

  .alp-icon {
    width: 19px;
    height: 19px;
    flex: none;
    transition: color 130ms ease;

    &.accent {
      color: var(--alp-accent);
    }
    &.muted {
      color: var(--alp-text-secondary);
    }
  }

  .alp-label {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .alp-count {
    flex: none;
    font-size: 12px;
    font-weight: 550;
    font-variant-numeric: tabular-nums;
    color: var(--alp-text-tertiary);
  }

  .alp-tag {
    flex: none;
    font-size: 10px;
    font-weight: 600;
    padding: 1px 5px;
    border-radius: 4px;
    color: var(--alp-text-secondary);
    background: var(--alp-surface-input);
  }

  .alp-badge {
    flex: none;
    min-width: 17px;
    height: 17px;
    padding: 0 5px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 99px;
    font-size: 10.5px;
    font-weight: 600;
    color: #fff;
    background: var(--alp-accent);
  }

  .alp-dot.error {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #ff3b30;
  }

  .alp-empty-tip {
    padding: 6px 10px;
    font-size: 12px;
    color: var(--alp-text-tertiary);
  }

  .alp-empty-action {
    margin: 2px 4px;
    padding: 8px 11px;
    border-radius: 9px;
    border: 1px dashed rgba(128, 128, 128, 0.24);
    background: rgba(255, 255, 255, 0.26);
    color: var(--alp-text-secondary);
    font-family: inherit;
    font-size: 12px;
    cursor: pointer;
    text-align: left;
    transition:
      background-color 120ms ease,
      border-color 120ms ease,
      color 120ms ease;

    &:hover {
      background: rgba(255, 255, 255, 0.56);
      border-color: color-mix(in srgb, var(--alp-accent) 40%, transparent);
      color: var(--alp-text-primary);
    }
  }

  :global([data-alp-theme='dark']) .alp-empty-action {
    background: rgba(255, 255, 255, 0.03);
    border-color: rgba(255, 255, 255, 0.12);

    &:hover {
      background: rgba(255, 255, 255, 0.08);
    }
  }
</style>
