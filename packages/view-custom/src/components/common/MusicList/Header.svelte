<script lang="ts">
  import { t } from '@/plugins/i18n'
  import type { ListInfo } from '@/components/common/MusicList/type'
  import Image from '@/components/base/Image.svelte'
  import Dropdown from '@/components/material/Dropdown.svelte'
  import { LIST_IDS, musicInfo, setAmbientCover } from '@custom/bridge'
  import ImportPlaylistModal from '@custom/components/ui/ImportPlaylistModal.svelte'

  let {
    source,
    disabled,
    listinfo,
    firstCover = '',
    musiccount,
    multimode,
    finding,
    saveable,
    onplay,
    onplayrandom,
    onsave,
    onsaveasgeneral,
    onmulti,
    onfind,
    onduplicate,
    onsort,
  }: {
    source: AnyListen.Player.SourceType
    disabled: boolean
    listinfo: ListInfo
    firstCover?: string
    musiccount: number
    multimode: boolean
    finding: boolean
    saveable?: boolean
    onplay: () => void
    onplayrandom: () => void
    onsave: () => void
    onsaveasgeneral: () => void
    onmulti: () => void
    onfind: () => void
    onduplicate: () => void
    onsort: () => void
  } = $props()

  let showImportModal = $state(false)

  const typeBadge = $derived.by(() => {
    if (listinfo.type === 'local') return '本地曲库'
    if (listinfo.type === 'remote') return 'NAS / 远程曲库'
    if (listinfo.type === 'online') return '在线歌单'
    if (listinfo.type === 'default') return '智能资料库'
    return '个人歌单'
  })

  const heroCover = $derived(listinfo.pic || firstCover || undefined)
  const isLoveList = $derived(listinfo.id === LIST_IDS.LOVE)

  // 优先跟随当前正在播放的歌曲封面；仅在没有正在播放封面时，回退取歌单主图封面
  $effect(() => {
    if ($musicInfo.pic) return
    setAmbientCover(heroCover ?? null)
  })
</script>

<div class="alp-list-hero">
  <div class="alp-hero-cover">
    <Image src={heroCover} icon={listinfo.picIcon} />
  </div>

  <div class="alp-hero-body">
    <div class="alp-hero-meta-top">
      <span class="alp-hero-type">{typeBadge}</span>
      {#if listinfo.createTime}
        <span class="alp-hero-date">创建于 {listinfo.createTime}</span>
      {/if}
    </div>

    <h2 class="alp-hero-title" title={listinfo.name}>{listinfo.name}</h2>

    <div class="alp-hero-stats">
      <span class="alp-hero-stat">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
          <path d="M9 18V6l11-2v12" stroke-linecap="round" stroke-linejoin="round" />
          <circle cx="6.5" cy="18" r="2.5" />
          <circle cx="17.5" cy="16" r="2.5" />
        </svg>
        {musiccount} 首歌曲
      </span>
      {#if listinfo.playCount}
        <span class="alp-hero-stat">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
            <path d="M4 14v-2a8 8 0 0 1 16 0v2" stroke-linecap="round" />
            <rect x="3" y="13" width="4" height="6" rx="1.5" />
            <rect x="17" y="13" width="4" height="6" rx="1.5" />
          </svg>
          {listinfo.playCount} 次播放
        </span>
      {/if}
    </div>

    <div class="alp-hero-actions">
      <div class="alp-hero-primary">
        <button type="button" class="alp-btn-primary" disabled={!musiccount || disabled} onclick={onplay}>
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M7.5 5.2v13.6L18.5 12 7.5 5.2Z" />
          </svg>
          <span>{$t('play_all')}</span>
        </button>
        <button type="button" class="alp-btn-secondary" disabled={!musiccount || disabled} onclick={onplayrandom}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
            <path d="M17.2 5.6 19.6 8 17.2 10.4" />
            <path d="M17.2 13.6 19.6 16 17.2 18.4" />
            <path d="M4.5 8h2.6c1.5 0 2.6.8 3.6 2.1l2.6 3.8c1 1.3 2.1 2.1 3.6 2.1h2.5" />
            <path d="M4.5 16h2.6c1.1 0 2-.4 2.8-1.2M13.5 9.8c.9-1.1 2-1.8 3.4-1.8h2.5" />
          </svg>
          <span>{$t('play_random')}</span>
        </button>

        {#if isLoveList}
          <button
            type="button"
            class="alp-btn-secondary"
            onclick={() => {
              showImportModal = true
            }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 4v11m0 0-4-4m4 4 4-4" />
              <path d="M4 17v1.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V17" />
            </svg>
            <span>导入歌单</span>
          </button>
        {/if}

        {#if source !== 'local' && saveable}
          <button type="button" class="alp-btn-secondary" {disabled} onclick={onsave}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <path d="M12 5v14M5 12h14" stroke-linecap="round" />
            </svg>
            <span>{$t('save_list')}</span>
          </button>
          <Dropdown
            aria-label={$t('btn_more')}
            menu={[
              {
                key: 'save_as_local',
                disabled,
                label: $t('save_as_local_list'),
                icon: 'favorite_folder',
                onclick: onsaveasgeneral,
              },
            ]}
          >
            {#snippet trigger()}
              <span class="alp-tool-btn" title={$t('btn_more')}>
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <circle cx="6" cy="12" r="1.6" />
                  <circle cx="12" cy="12" r="1.6" />
                  <circle cx="18" cy="12" r="1.6" />
                </svg>
              </span>
            {/snippet}
          </Dropdown>
        {/if}
      </div>

      <div class="alp-hero-tools">
        <button
          type="button"
          class="alp-tool-btn"
          class:active={finding}
          onclick={onfind}
          title={finding ? $t('find_music_exit') : $t('find_music')}
          aria-label={finding ? $t('find_music_exit') : $t('find_music')}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" stroke-linecap="round" />
          </svg>
        </button>
        <button
          type="button"
          class="alp-tool-btn"
          class:active={multimode}
          onclick={onmulti}
          title={multimode ? $t('batch_select_exit') : $t('batch_select')}
          aria-label={multimode ? $t('batch_select_exit') : $t('batch_select')}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85">
            <path d="M9 6h11M9 12h11M9 18h11" stroke-linecap="round" />
            <path d="m4 6 1.5 1.5L7 5M4 12l1.5 1.5L7 11M4 18l1.5 1.5L7 17" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>
        {#if source === 'local'}
          <button
            type="button"
            class="alp-tool-btn"
            disabled={!musiccount}
            onclick={onduplicate}
            title={$t('duplicate_music')}
            aria-label={$t('duplicate_music')}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <rect x="8" y="8" width="12" height="12" rx="2.5" />
              <path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8" stroke-linecap="round" />
            </svg>
          </button>
          <button
            type="button"
            class="alp-tool-btn"
            disabled={!musiccount}
            onclick={onsort}
            title={$t('sort_music')}
            aria-label={$t('sort_music')}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85">
              <path d="M8 6v12m0 0-3-3m3 3 3-3M16 18V6m0 0-3 3m3-3 3 3" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
        {/if}
      </div>
    </div>
  </div>
</div>

{#if isLoveList}
  <ImportPlaylistModal bind:visible={showImportModal} />
{/if}

<style lang="less">
  .alp-list-hero {
    display: flex;
    flex: none;
    align-items: flex-end;
    gap: 22px;
    padding: 20px 26px 18px;
    border-bottom: 1px solid var(--alp-border-subtle);
    background: transparent;
  }

  .alp-hero-cover {
    flex: none;
    width: 148px;
    height: 148px;
    border-radius: 14px;
    overflow: hidden;
    background: var(--alp-surface-card);
    border: 1px solid var(--alp-border-card);
    box-shadow: 0 10px 26px rgba(0, 0, 0, 0.12);

    :global(img) {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  .alp-hero-body {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .alp-hero-meta-top {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .alp-hero-type {
    font-size: 11px;
    font-weight: 650;
    padding: 2px 8px;
    border-radius: 6px;
    color: var(--alp-accent);
    background: var(--alp-accent-soft);
  }

  .alp-hero-date {
    font-size: 12px;
    color: var(--alp-text-tertiary);
  }

  .alp-hero-title {
    margin: 0;
    font-size: 26px;
    font-weight: 750;
    letter-spacing: -0.02em;
    color: var(--alp-text-primary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .alp-hero-stats {
    display: flex;
    align-items: center;
    gap: 14px;
    font-size: 12.5px;
    color: var(--alp-text-secondary);
  }

  .alp-hero-stat {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-variant-numeric: tabular-nums;

    svg {
      width: 15px;
      height: 15px;
      opacity: 0.8;
    }
  }

  .alp-hero-actions {
    margin-top: 10px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
  }

  .alp-hero-primary,
  .alp-hero-tools {
    display: flex;
    align-items: center;
    gap: 9px;
  }

  .alp-btn-primary,
  .alp-btn-secondary {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    height: 36px;
    padding: 0 16px;
    border-radius: 9px;
    font-family: inherit;
    font-size: 13.5px;
    font-weight: 600;
    cursor: pointer;
    transition:
      background-color 120ms ease,
      box-shadow 120ms ease,
      opacity 120ms ease;

    svg {
      width: 18px;
      height: 18px;
      flex: none;
    }

    &:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }
  }

  .alp-btn-primary {
    border: none;
    background: var(--alp-accent);
    color: #fff;
    box-shadow: 0 4px 12px color-mix(in srgb, var(--alp-accent) 26%, transparent);

    &:hover:not(:disabled) {
      background: var(--alp-accent-hover);
    }
  }

  .alp-btn-secondary {
    border: 1px solid var(--alp-border-card);
    background: var(--alp-surface-card);
    box-shadow: var(--alp-shadow-card);
    color: var(--alp-text-primary);

    &:hover:not(:disabled) {
      background: var(--alp-surface-card-hover);
      box-shadow: var(--alp-shadow-card-hover);
    }
  }

  .alp-tool-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    padding: 0;
    border-radius: 9px;
    border: 1px solid var(--alp-border-card);
    background: var(--alp-surface-card);
    box-shadow: var(--alp-shadow-card);
    color: var(--alp-text-secondary);
    cursor: pointer;
    transition:
      background-color 120ms ease,
      color 120ms ease,
      box-shadow 120ms ease;

    svg {
      width: 18px;
      height: 18px;
    }

    &:hover:not(:disabled) {
      background: var(--alp-surface-card-hover);
      color: var(--alp-text-primary);
      box-shadow: var(--alp-shadow-card-hover);
    }

    &.active {
      background: var(--alp-accent);
      border-color: transparent;
      color: #ffffff;
      box-shadow: none;
    }

    &:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }
  }
</style>
