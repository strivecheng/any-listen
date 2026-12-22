<script lang="ts">
  import { t } from '@/plugins/i18n'
  import Selection from '@/components/base/Selection.svelte'
  import { useCommentSources } from '@/modules/resource/musicComment/reactive.svelte'
  import { extT } from '@/modules/extension/i18n'
  import { untrack } from 'svelte'

  let {
    onrefresh,
    onsourcechange,
  }: {
    onrefresh: () => void
    onsourcechange: (source: AnyListen.IPCResource.SourceItem | null) => void
  } = $props()

  let musicInfo = $state.raw<AnyListen.Music.MusicInfo | null>(null)
  let selectedSourceId = $state<string>('')
  let sourceList = useCommentSources()
  let currentSource: AnyListen.IPCResource.SourceItem | null = null

  let sources = $derived(
    sourceList.val.map((item) => {
      return {
        ...item,
        name: $extT(item.extensionId, item.name),
      }
    })
  )

  $effect(() => {
    if (!sourceList.val.length) {
      onsourcechange(null)
      return
    }
    untrack(() => {
      if (!musicInfo) return
      if (!sourceList.val.some((item) => item.sId === currentSource?.sId)) {
        const newSource =
          (currentSource ? sourceList.val.find((item) => item.id === currentSource?.id) : null) ?? sourceList.val[0]
        currentSource = newSource
        selectedSourceId = newSource.sId
        onsourcechange(newSource)
      }
    })
  })

  export const setMusicInfo = (_musicInfo: AnyListen.Music.MusicInfo, _onrefresh?: () => AnyListen.Music.MusicInfo) => {
    musicInfo = _musicInfo
    if (!sourceList.val.length) {
      onsourcechange(null)
      return
    }
    if (_musicInfo.isLocal) {
      if (!currentSource) {
        currentSource = sourceList.val[0]
        selectedSourceId = currentSource.sId
      }
    } else {
      const targetSource = sourceList.val.find((item) => item.id === _musicInfo?.meta.source)
      if (targetSource && currentSource?.id !== targetSource.id) {
        selectedSourceId = targetSource.sId
        currentSource = targetSource
      } else if (!currentSource) {
        currentSource = sourceList.val[0]
        selectedSourceId = currentSource.sId
      }
    }
    onsourcechange(currentSource ?? sourceList.val[0])
  }
</script>

<div class="comment-header">
  <div class="comment-title-wrap">
    <h3>{$t('music_comment.title', { name: musicInfo?.name ?? '' })}</h3>
    {#if musicInfo?.singer}
      <span class="comment-singer">{musicInfo.singer}</span>
    {/if}
  </div>
  <div class="comment-header-btns">
    <div class="select">
      {#if sources.length}
        <Selection
          bind:value={selectedSourceId}
          list={sources}
          itemkey="sId"
          itemname="name"
          onchange={(sId) => {
            const source = sources.find((item) => item.sId === sId)
            if (!source) return
            currentSource = source
            onsourcechange(source)
          }}
        />
      {/if}
    </div>
    <button
      type="button"
      class="alp-refresh-btn"
      aria-label={$t('music_comment.refresh')}
      title={$t('music_comment.refresh')}
      onclick={onrefresh}
    >
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M21 12a9 9 0 1 1-2.64-6.36" />
        <polyline points="21 3 21 9 15 9" />
      </svg>
    </button>
  </div>
</div>

<style lang="less">
  .comment-header {
    display: flex;
    flex: none;
    flex-flow: row nowrap;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    padding: 2px 0 14px;
    margin-bottom: 12px;
    border-bottom: 1px solid var(--alp-border-subtle);
  }

  .comment-title-wrap {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;

    h3 {
      margin: 0;
      font-size: 16px;
      font-weight: 700;
      letter-spacing: -0.01em;
      line-height: 1.3;
      color: var(--alp-text-primary);
      .mixin-ellipsis-1();
    }
  }

  .comment-singer {
    font-size: 12px;
    color: var(--alp-text-secondary);
    .mixin-ellipsis-1();
  }

  .comment-header-btns {
    display: flex;
    flex: none;
    flex-flow: row nowrap;
    gap: 8px;
    align-items: center;
  }

  .select {
    :global {
      --selection-width: 128px;
    }
  }

  .alp-refresh-btn {
    width: 32px;
    height: 32px;
    padding: 0;
    border: 1px solid var(--alp-border-card);
    border-radius: 8px;
    background: var(--alp-surface-subtle);
    color: var(--alp-text-secondary);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition:
      background-color 120ms ease,
      color 120ms ease,
      border-color 120ms ease;

    &:hover {
      background: var(--alp-accent-soft);
      border-color: color-mix(in srgb, var(--alp-accent) 28%, transparent);
      color: var(--alp-accent);
    }

    &:active {
      transform: scale(0.95);
    }
  }
</style>
