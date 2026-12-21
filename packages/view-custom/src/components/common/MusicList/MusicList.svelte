<script lang="ts">
  import { settingState } from '@/modules/setting/store/state'
  import Header from './Header.svelte'
  import { playMusic } from '@/components/common/MusicList/List/action'
  import List from '@/components/common/MusicList/List/index.svelte'
  import type { ListInfo } from '@/components/common/MusicList/type'
  import { updateSetting } from '@/modules/setting/store/action'
  import { getRandom } from '@/shared'
  import type { ComponentExports } from 'svelte'
  import MiniHeader from '@/components/common/MusicList/MiniHeader.svelte'
  import Loading from '@/components/base/Loading.svelte'
  import { getListMetaInfo } from '@/components/common/MusicList/shared'

  let {
    loading = false,
    error = false,
    source = 'local',
    showheader = true,
    miniheader = false,
    list,
    listinfo,
    onscroll,
    onsave,
    onsaveasgeneral,
    onreload,
  }: {
    loading?: boolean
    error?: boolean
    source?: AnyListen.Player.SourceType
    showheader?: boolean
    miniheader?: boolean
    list: AnyListen.Music.MusicInfo[]
    listinfo: ListInfo
    onscroll?: (pos: number) => void
    onsave?: () => Promise<void>
    onsaveasgeneral?: () => Promise<void>
    onreload?: () => void
  } = $props()

  let multimode = $state(false)
  let finding = $state(false)
  let duplicate = $state(false)
  let listsort = $state(false)
  let musicList = $state<ComponentExports<typeof List> | null>(null)
  const firstCover = $derived(list.find((m) => m.meta?.picUrl)?.meta?.picUrl || '')

  export const setScrollPosition = (number: number, animate?: boolean) => {
    musicList?.setScrollPosition(number, animate)
  }
  export const setScrollIndex = (number: number, animate?: boolean) => {
    musicList?.setScrollIndex(number, animate)
  }
  export const getScrollPosition = () => {
    return musicList?.getScrollPosition() ?? 0
  }
</script>

<div class="view-container alp-music-list-wrap" class:loading>
  {#if showheader}
    {#if miniheader}
      <MiniHeader
        disabled={loading || error}
        musiccount={listinfo.count ?? list.length}
        {source}
        saveable={listinfo.saveable}
        {multimode}
        {finding}
        onfind={() => {
          finding = !finding
        }}
        onduplicate={() => {
          duplicate = true
        }}
        onmulti={() => {
          multimode = !multimode
        }}
        onplay={async () => {
          const method = settingState.setting['player.togglePlayMethod']
          if (method != 'listLoop' && method != 'random' && method != 'list') {
            await updateSetting({ 'player.togglePlayMethod': 'listLoop' })
          }
          void playMusic(listinfo.id, $state.snapshot(list), $state.snapshot(list[0]), source, getListMetaInfo(listinfo), true)
        }}
        onplayrandom={async () => {
          if (settingState.setting['player.togglePlayMethod'] != 'random') {
            await updateSetting({ 'player.togglePlayMethod': 'random' })
          }
          const idx = getRandom(0, list.length)
          void playMusic(listinfo.id, $state.snapshot(list), $state.snapshot(list[idx]), source, getListMetaInfo(listinfo), true)
        }}
        onsort={() => {
          listsort = true
        }}
        onsave={async () => {
          await onsave?.()
        }}
        onsaveasgeneral={async () => {
          await onsaveasgeneral?.()
        }}
      />
    {:else}
      <Header
        disabled={loading || error}
        {listinfo}
        {firstCover}
        musiccount={listinfo.count ?? list.length}
        {source}
        saveable={listinfo.saveable}
        {multimode}
        {finding}
        onfind={() => {
          finding = !finding
        }}
        onduplicate={() => {
          duplicate = true
        }}
        onmulti={() => {
          multimode = !multimode
        }}
        onplay={async () => {
          const method = settingState.setting['player.togglePlayMethod']
          if (method != 'listLoop' && method != 'random' && method != 'list') {
            await updateSetting({ 'player.togglePlayMethod': 'listLoop' })
          }
          void playMusic(listinfo.id, $state.snapshot(list), $state.snapshot(list[0]), source, getListMetaInfo(listinfo), true)
        }}
        onplayrandom={async () => {
          if (settingState.setting['player.togglePlayMethod'] != 'random') {
            await updateSetting({ 'player.togglePlayMethod': 'random' })
          }
          const idx = getRandom(0, list.length)
          void playMusic(listinfo.id, $state.snapshot(list), $state.snapshot(list[idx]), source, getListMetaInfo(listinfo), true)
        }}
        onsort={() => {
          listsort = true
        }}
        onsave={async () => {
          await onsave?.()
        }}
        onsaveasgeneral={async () => {
          await onsaveasgeneral?.()
        }}
      />
    {/if}
  {/if}
  <div class="alp-list-body">
    <List
      bind:this={musicList}
      {listinfo}
      {list}
      {source}
      {onscroll}
      bind:finding
      bind:multimode
      bind:duplicate
      bind:listsort
      loaded={!loading && !error}
    />
  </div>
  <Loading {loading} {error} {onreload} />
</div>

<style lang="less">
  .alp-music-list-wrap {
    position: relative;
    display: flex;
    flex: auto;
    flex-flow: column nowrap;

    .alp-list-body {
      position: relative;
      flex: 1;
      min-height: 0;
      display: flex;
      flex-flow: column nowrap;
    }

    /* macOS HIG 曲目行精修：圆角悬停、轻盈分隔线与等宽数字 */
    :global(.list-item) {
      border-radius: 8px;
      margin: 0 10px;
      transition: background-color 110ms ease;
    }

    :global(.list-item:hover) {
      background-color: var(--alp-sidebar-hover);
    }

    :global(.list-item.active) {
      background-color: var(--alp-accent-soft);
      color: var(--alp-accent);
    }

    :global(.list-head) {
      padding-left: 10px;
      padding-right: 10px;
      border-bottom: 1px solid var(--alp-border-subtle);
      color: var(--alp-text-tertiary);
      font-size: 11.5px;
      font-weight: 600;
    }
  }
</style>
