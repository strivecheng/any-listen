<script lang="ts">
  import { onMount } from 'svelte'
  import Main from '@/components/layout/Main.svelte'
  import PlayDetail from '@/components/layout/PlayDetail/index.svelte'
  import { push, startListeningTracker, togglePlay } from '@custom/bridge'
  import CommandPalette from '@custom/components/ui/CommandPalette.svelte'
  import FloatingPlayBar from './FloatingPlayBar.svelte'
  import Sidebar from './Sidebar.svelte'
  import StickyHeader from './StickyHeader.svelte'

  const isEditableTarget = (target: EventTarget | null) => {
    if (!(target instanceof HTMLElement)) return false
    const tag = target.tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
    return target.isContentEditable
  }

  onMount(() => {
    startListeningTracker()

    const onKeyDown = (e: KeyboardEvent) => {
      // macOS 偏好设置快捷键 ⌘,
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key === ',') {
        e.preventDefault()
        void push('/settings')
        return
      }
      // 快速导航 ⌘1 首页 / ⌘2 听歌统计
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key === '1') {
        e.preventDefault()
        void push('/')
        return
      }
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key === '2') {
        e.preventDefault()
        void push('/stats')
        return
      }
      // 空格播放/暂停（输入态与按钮聚焦态不拦截）
      if (e.code === 'Space' && !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey) {
        if (isEditableTarget(e.target)) return
        if (e.target instanceof HTMLElement && e.target.tagName === 'BUTTON') return
        e.preventDefault()
        togglePlay()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
    }
  })
</script>

<div id="app-main" class="alp-shell">
  <Sidebar />
  <div id="app-right" class="alp-workspace">
    <StickyHeader />
    <div class="alp-content">
      <Main />
    </div>
    <FloatingPlayBar />
  </div>
</div>
<PlayDetail />
<CommandPalette />

<style lang="less">
  .alp-shell {
    position: relative;
    z-index: 1;
    display: flex;
    flex: 1;
    flex-flow: row nowrap;
    width: 100%;
    height: 100%;
    overflow: hidden;
  }

  .alp-workspace {
    position: relative;
    display: flex;
    flex: 1;
    flex-flow: column nowrap;
    min-width: 0;
    height: 100%;
    overflow: hidden;
    background: var(--alp-surface-main);
    border-left: 1px solid var(--alp-border-subtle);
  }

  .alp-content {
    position: relative;
    display: flex;
    flex: 1;
    min-height: 0;
    /* 给底部悬浮播放条留出呼吸空间，避免列表最后几行被遮挡 */
    padding-bottom: calc(var(--alp-playbar-height) + 22px);
    overflow: hidden;
  }
</style>
