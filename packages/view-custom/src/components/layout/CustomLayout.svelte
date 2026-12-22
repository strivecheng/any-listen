<script lang="ts">
  import { onMount } from 'svelte'
  import Main from '@/components/layout/Main.svelte'
  import PlayDetail from '@/components/layout/PlayDetail/index.svelte'
  import {
    ambientRgb,
    clearAmbientCover,
    location,
    musicInfo,
    push,
    setAmbientCover,
    startListeningTracker,
    togglePlay,
  } from '@custom/bridge'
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

  // 优先跟随当前「正在播放」歌曲的专辑封面变色（全页面生效）；
  // 仅在无播放封面且不在资料库歌单页时，回退为默认主题色浅渐变。
  $effect(() => {
    const path = $location
    if ($musicInfo.pic) {
      setAmbientCover($musicInfo.pic)
      return
    }
    if (path !== '/library') {
      clearAmbientCover()
    }
  })

  const ambientStyle = $derived.by(() => {
    const rgb = $ambientRgb
    if (!rgb) return ''
    return `--alp-ambient-rgb: ${rgb.r}, ${rgb.g}, ${rgb.b};`
  })

  onMount(() => {
    startListeningTracker()

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key === ',') {
        e.preventDefault()
        void push('/settings')
        return
      }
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

<div id="app-main" class="alp-shell" class:has-cover-tint={Boolean($ambientRgb)} style={ambientStyle}>
  <div class="alp-ambient-wash" aria-hidden="true"></div>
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
    background: var(--alp-surface-main);
  }

  /* 全窗口贯穿式柔和氛围渐变：优先跟随正在播放专辑封面，侧栏与主界面共享同一底层渐变 */
  .alp-ambient-wash {
    position: absolute;
    inset: 0 0 auto 0;
    height: 500px;
    z-index: 0;
    pointer-events: none;
    background: linear-gradient(
      180deg,
      color-mix(in srgb, var(--alp-accent) 15%, transparent) 0%,
      color-mix(in srgb, var(--alp-accent) 6.5%, transparent) 48%,
      transparent 100%
    );
    transition: background 420ms ease;
  }

  .alp-shell.has-cover-tint .alp-ambient-wash {
    background: linear-gradient(
      180deg,
      rgba(var(--alp-ambient-rgb), 0.21) 0%,
      rgba(var(--alp-ambient-rgb), 0.085) 48%,
      transparent 100%
    );
  }

  :global([data-alp-theme='dark']) .alp-ambient-wash {
    background: linear-gradient(
      180deg,
      color-mix(in srgb, var(--alp-accent) 22%, transparent) 0%,
      color-mix(in srgb, var(--alp-accent) 9%, transparent) 52%,
      transparent 100%
    );
  }

  :global([data-alp-theme='dark']) .alp-shell.has-cover-tint .alp-ambient-wash {
    background: linear-gradient(
      180deg,
      rgba(var(--alp-ambient-rgb), 0.32) 0%,
      rgba(var(--alp-ambient-rgb), 0.13) 52%,
      transparent 100%
    );
  }

  .alp-workspace {
    position: relative;
    z-index: 1;
    display: flex;
    flex: 1;
    flex-flow: column nowrap;
    min-width: 0;
    height: 100%;
    overflow: hidden;
    background: transparent;
    border-left: 1px solid rgba(0, 0, 0, 0.055);
  }

  :global([data-alp-theme='dark']) .alp-workspace {
    border-left-color: rgba(255, 255, 255, 0.07);
  }

  .alp-content {
    position: relative;
    z-index: 1;
    display: flex;
    flex: 1;
    min-height: 0;
    padding-bottom: calc(var(--alp-playbar-height) + 22px);
    overflow: hidden;
  }
</style>
