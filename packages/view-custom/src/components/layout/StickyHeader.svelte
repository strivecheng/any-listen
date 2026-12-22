<script lang="ts">
  import SearchInput from '@/components/layout/Header/SearchInput.svelte'
  import { LIST_IDS, location, push, query, userListsAll } from '@custom/bridge'

  const pageTitle = $derived.by(() => {
    if ($location === '/' || $location === '/home') return '首页'
    if ($location === '/stats') return '听歌统计'
    if ($location === '/settings') return '偏好设置'
    if ($location === '/extenstion') return '扩展管理'
    if ($location.startsWith('/online')) return '在线资源'
    if ($location === '/library') {
      if ($query.id === LIST_IDS.LOVE) return '我喜欢的'
      if ($query.id === LIST_IDS.LAST_PLAYED) return '最近播放'
      const matched = $userListsAll.find((l) => l.id === $query.id)
      return matched?.name || '资料库'
    }
    if ($location === '/list' || $location === '/search') return '搜索'
    return 'Any-Listen Plus'
  })

  const goBack = () => window.history.back()
  const goForward = () => window.history.forward()
</script>

<header class="alp-topbar drag-no-any-modal">
  <div class="alp-topbar-left no-drag">
    <div class="alp-nav-arrows">
      <button type="button" class="alp-icon-btn" aria-label="后退" onclick={goBack}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
          <path d="m15 18-6-6 6-6" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
      <button type="button" class="alp-icon-btn" aria-label="前进" onclick={goForward}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
          <path d="m9 18 6-6-6-6" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
    </div>
    <h1 class="alp-page-title">{pageTitle}</h1>
  </div>

  <div class="alp-topbar-right no-drag">
    <div class="alp-search-slot">
      <SearchInput />
    </div>
    <button
      type="button"
      class="alp-icon-btn"
      class:active={$location === '/stats'}
      aria-label="听歌统计 (⌘2)"
      onclick={() => void push('/stats')}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
        <path d="M4 20V12M10 20V6M16 20v-9M22 20V9" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </button>
    <button
      type="button"
      class="alp-icon-btn"
      class:active={$location === '/extenstion'}
      aria-label="扩展管理"
      onclick={() => void push('/extenstion')}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
        <path
          d="M14 3a2 2 0 0 1 2 2v2h3a2 2 0 0 1 2 2v3h-2a2 2 0 1 0 0 4h2v3a2 2 0 0 1-2 2h-3v-2a2 2 0 1 0-4 0v2H9a2 2 0 0 1-2-2v-3H5a2 2 0 1 1 0-4h2V9a2 2 0 0 1 2-2h3V5a2 2 0 0 1 2-2Z"
          stroke-linejoin="round"
        />
      </svg>
    </button>
    <button
      type="button"
      class="alp-icon-btn"
      class:active={$location === '/settings'}
      aria-label="偏好设置 (⌘,)"
      onclick={() => void push('/settings')}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
        <circle cx="12" cy="12" r="3" />
        <path
          d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h.1a1.6 1.6 0 0 0 .9-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v.1a1.6 1.6 0 0 0 1.5.9H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1Z"
        />
      </svg>
    </button>
  </div>
</header>

<style lang="less">
  .alp-topbar {
    position: relative;
    z-index: 10;
    flex: none;
    height: var(--alp-topbar-height);
    padding: 0 20px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    background: transparent;
    border-bottom: 1px solid color-mix(in srgb, var(--alp-border-subtle) 65%, transparent);
  }

  .alp-topbar-left {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
  }

  .alp-nav-arrows {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .alp-page-title {
    margin: 0;
    font-size: 15.5px;
    font-weight: 650;
    letter-spacing: -0.01em;
    color: var(--alp-text-primary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .alp-topbar-right {
    display: flex;
    align-items: center;
    gap: 8px;
    flex: none;
  }

  .alp-search-slot {
    display: flex;
    align-items: center;
    max-width: 280px;

    /* 网易云风格透明底搜索框 */
    :global(.search-input) {
      height: 34px !important;
    }

    :global(.search-input .content) {
      background-color: rgba(255, 255, 255, 0.52) !important;
      border: 1px solid rgba(0, 0, 0, 0.06) !important;
      border-radius: 9px !important;
      backdrop-filter: blur(12px);
      box-shadow: none !important;
    }

    :global(.search-input .content.active) {
      background-color: var(--alp-surface-popover) !important;
      border-color: color-mix(in srgb, var(--alp-accent) 45%, transparent) !important;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.1) !important;
    }

    :global(.search-input .form) {
      height: 32px !important;
    }

    /* 顶栏左侧已有前进/后退导航，隐藏搜索框内多余的左侧 < 返回按钮 */
    :global(.search-input .form > button:first-child) {
      display: none !important;
    }

    :global(.search-input .form input) {
      color: var(--alp-text-primary) !important;
      font-size: 13px !important;
      padding-left: 11px !important;
    }

    :global(.search-input .form input::placeholder) {
      color: var(--alp-text-tertiary) !important;
    }

    :global(.search-input .form button svg) {
      width: 17px;
      height: 17px;
    }
  }

  :global([data-alp-theme='dark']) .alp-search-slot :global(.search-input .content) {
    background-color: rgba(255, 255, 255, 0.06) !important;
    border-color: rgba(255, 255, 255, 0.11) !important;
  }

  .alp-icon-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    padding: 0;
    background: transparent;
    border: none;
    border-radius: 9px;
    color: var(--alp-text-secondary);
    cursor: pointer;
    transition:
      background-color 110ms ease,
      color 110ms ease;

    svg {
      width: 19px;
      height: 19px;
    }

    &:hover {
      background: var(--alp-sidebar-hover);
      color: var(--alp-text-primary);
    }

    &.active {
      background: var(--alp-accent);
      color: #ffffff;
    }
  }
</style>
