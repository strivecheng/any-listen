<script lang="ts">
  import { addListMusics, removeListMusics } from '@/modules/musicLibrary/actions'
  import { musicLibraryEvent } from '@/modules/musicLibrary/store/event'
  import { checkCollectMusic } from '@/modules/player/store/actions'
  import { t } from '@/plugins/i18n'
  import { LIST_IDS } from '@any-listen/common/constants'
  import { onMount } from 'svelte'

  let {
    musicinfo,
    min = false,
  }: {
    musicinfo?: AnyListen.Music.MusicInfo | null
    min?: boolean
    link?: boolean
  } = $props()

  let loved = $state(false)
  const handleLoveListChange = async (id?: string) => {
    loved = await checkCollectMusic(id)
  }

  $effect(() => {
    void handleLoveListChange(musicinfo?.id)
  })

  onMount(() => {
    return musicLibraryEvent.on('listMusicChanged', (ids) => {
      if (!ids.includes(LIST_IDS.LOVE)) return
      void handleLoveListChange(musicinfo?.id)
    })
  })

  const handleToggle = async (evt: MouseEvent) => {
    evt.stopPropagation()
    if (!musicinfo) return
    if (loved) {
      await removeListMusics(LIST_IDS.LOVE, [musicinfo.id])
    } else {
      await addListMusics(LIST_IDS.LOVE, [musicinfo])
    }
  }
</script>

<button
  type="button"
  class="alp-heart-btn"
  class:loved
  class:min
  aria-label={loved ? $t('music_unlove') : $t('music_love')}
  title={loved ? $t('music_unlove') : $t('music_love')}
  onclick={handleToggle}
>
  <svg viewBox="0 0 24 24" fill={loved ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="1.75">
    <path
      d="M12 20.25s-7.5-4.35-9.2-8.7C1.55 8.35 3.6 5 6.85 5c1.9 0 3.55.98 5.15 2.7C13.6 5.98 15.25 5 17.15 5 20.4 5 22.45 8.35 21.2 11.55c-1.7 4.35-9.2 8.7-9.2 8.7Z"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
</button>

<style lang="less">
  .alp-heart-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    padding: 0;
    border: none;
    border-radius: 7px;
    background: transparent;
    color: var(--alp-text-secondary);
    cursor: pointer;
    transition:
      color 140ms ease,
      background-color 120ms ease,
      transform 140ms cubic-bezier(0.22, 1, 0.36, 1);

    svg {
      width: 17px;
      height: 17px;
    }

    &:hover {
      background: var(--alp-sidebar-hover);
      color: var(--alp-text-primary);
    }

    &:active {
      transform: scale(0.88);
    }

    /* 始终保持已收藏为实心红心、未收藏为空心线框心 */
    &.loved {
      color: #fa2d48;

      &:hover {
        color: #ff4560;
      }
    }

    &.min {
      width: 24px;
      height: 24px;

      svg {
        width: 15px;
        height: 15px;
      }
    }
  }
</style>
