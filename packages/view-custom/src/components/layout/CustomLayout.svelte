<script lang="ts">
  import Main from '@/components/layout/Main.svelte'
  import PlayDetail from '@/components/layout/PlayDetail/index.svelte'
  import FloatingPlayBar from './FloatingPlayBar.svelte'
  import Sidebar from './Sidebar.svelte'
  import StickyHeader from './StickyHeader.svelte'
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
