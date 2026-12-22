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
  onclick={handleToggle}
>
  <svg viewBox="0 0 24 24" fill={loved ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="1.65" aria-hidden="true">
    <path
      d="M12 19.2s-6.75-4.1-8.2-7.8C2.7 8.55 4.55 5.6 7.45 5.6c1.75 0 3.25.92 4.55 2.42 1.3-1.5 2.8-2.42 4.55-2.42 2.9 0 4.75 2.95 3.65 5.8-1.45 3.7-8.2 7.8-8.2 7.8Z"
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
    width: 30px;
    height: 30px;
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
      width: 20px;
      height: 20px;
    }

    &:hover {
      background: var(--alp-sidebar-hover);
      color: var(--alp-text-primary);
    }

    &:active {
      transform: scale(0.88);
    }

    /* 柔和珊瑚红实心爱心（已收藏）/ 细线空心爱心（未收藏） */
    &.loved {
      color: #ff6b78;

      &:hover {
        color: #ff5464;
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
