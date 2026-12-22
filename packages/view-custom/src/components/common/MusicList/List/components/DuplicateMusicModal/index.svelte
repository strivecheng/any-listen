<script lang="ts">
  import VirtualizedList from '@/components/base/VirtualizedList.svelte'
  import Modal from '@/components/material/Modal.svelte'
  import { useListItemHeight } from '@/modules/app/reactive.svelte'
  import ListItem from './ListItem.svelte'
  import type { ListInfo } from '@/components/common/MusicList/type'
  import { workers } from '@/worker'
  import { getListMusics } from '@/modules/musicLibrary/actions'
  import { playLocalListMusic, removeMusic } from '@/components/common/MusicList/List/action'
  import Empty from '@/components/material/Empty.svelte'
  import type { DuplicateMusicItem } from '@/worker/main/list'
  import { appState } from '@/modules/app/store/state'
  import { showNotify } from '@/components/apis/notify'
  import { i18n } from '@/plugins/i18n'

  let {
    visible = $bindable(),
    listinfo,
  }: {
    visible: boolean
    listinfo: ListInfo
  } = $props()

  let duplicateList = $state.raw<DuplicateMusicItem[]>([])
  let listItemHeight = useListItemHeight(3.6)

  const notLocalList = $derived(listinfo.type === 'local' && listinfo.listMeta.deviceId != appState.machineId)

  const groupCount = $derived.by(() => {
    const groups = new Set<string>()
    for (const item of duplicateList) {
      groups.add(item.group)
    }
    return groups.size
  })

  const handleFilterList = async () => {
    duplicateList = await workers.main.filterDuplicateMusic(await getListMusics(listinfo.id))
  }

  const handleRemoveList = (list: DuplicateMusicItem[], index: number) => {
    const prev = list[index - 1]
    const cur = list[index]
    const next = list[index + 1]
    let count = 1
    if (prev?.group != cur.group) {
      if (next?.group == cur.group && list[index + 2]?.group != cur.group) {
        count = 2
      }
    } else if (next?.group != cur.group) {
      if (prev?.group == cur.group && list[index - 2]?.group != cur.group) {
        index -= 1
        count = 2
      }
    }
    return list.splice(index, count)
  }

  const handleRemove = async (index: number) => {
    const curItem = duplicateList[index]
    try {
      await removeMusic(listinfo.id, curItem.musicInfo, [])
    } catch (error) {
      showNotify(i18n.t('remove_duplicate_module.remove_music_failed', { msg: (error as Error).message }))
      console.error('remove duplicate music failed:', error)
      return
    }
    handleRemoveList(duplicateList, index)
    duplicateList = [...duplicateList]
  }

  const handlePlay = (index: number) => {
    const { musicInfo } = duplicateList[index]
    void playLocalListMusic(listinfo.id, musicInfo)
  }

  $effect(() => {
    if (visible) {
      void handleFilterList()
    } else {
      duplicateList = []
    }
  })
</script>

<Modal bind:visible bgclose teleport="#root" width="70%" maxwidth="740px" height="78%" maxheight="82%">
  <div class="alp-dup-modal">
    <header class="alp-dup-header">
      <div class="alp-dup-title-row">
        <h2 class="alp-dup-title">「{listinfo.name}」重复歌曲</h2>
        {#if duplicateList.length > 0}
          <span class="alp-dup-badge">{groupCount} 组 · 共 {duplicateList.length} 首</span>
        {/if}
      </div>
      <p class="alp-dup-sub">按歌名自动归组，可试听对比音质与版本后移除多余曲目</p>
    </header>

    <div class="alp-dup-body">
      {#if duplicateList.length}
        <VirtualizedList
          list={duplicateList}
          keyname="id"
          containerclass="alp-dup-list"
          itemheight={listItemHeight.val}
          contain="content"
          scrollbaroffset="0"
        >
          {#snippet row(item, index)}
            <ListItem
              info={item}
              groupStart={index > 0 && duplicateList[index - 1]?.group !== item.group}
              onplay={() => {
                handlePlay(index)
              }}
              onremove={notLocalList
                ? undefined
                : async () => {
                    await handleRemove(index)
                  }}
            />
          {/snippet}
        </VirtualizedList>
      {:else}
        <div class="alp-dup-empty">
          <Empty />
        </div>
      {/if}
    </div>
  </div>
</Modal>

<style lang="less">
  .alp-dup-modal {
    display: flex;
    flex: 1;
    flex-direction: column;
    height: 100%;
    min-height: 0;
    padding: 4px 22px 18px;
    box-sizing: border-box;
    color: var(--alp-text-primary);
  }

  .alp-dup-header {
    flex: none;
    padding-bottom: 14px;
    margin-bottom: 10px;
    border-bottom: 1px solid var(--alp-border-subtle);
  }

  .alp-dup-title-row {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
  }

  .alp-dup-title {
    margin: 0;
    font-size: 17px;
    font-weight: 700;
    letter-spacing: -0.015em;
    color: var(--alp-text-primary);
    word-break: break-all;
  }

  .alp-dup-badge {
    font-size: 11.5px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    padding: 2px 8px;
    border-radius: 6px;
    color: var(--alp-accent);
    background: var(--alp-accent-soft);
  }

  .alp-dup-sub {
    margin: 5px 0 0;
    font-size: 12.5px;
    color: var(--alp-text-secondary);
  }

  .alp-dup-body {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
    overflow: hidden;

    :global(.alp-dup-list) {
      flex: 1;
      height: 100%;
      min-height: 200px;
      padding-right: 4px;
    }
  }

  .alp-dup-empty {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
  }
</style>
