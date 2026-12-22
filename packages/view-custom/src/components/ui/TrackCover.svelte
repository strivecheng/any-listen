<script lang="ts">
  import { tick } from 'svelte'
  import Image from '@/components/base/Image.svelte'
  import { getMusicPicDelay } from '@/modules/player/store/actions'

  let {
    music,
    listId = 'alp_home_discover',
    source = 'search',
    size = 'sm',
  }: {
    music: AnyListen.Music.MusicInfo
    listId?: string
    source?: AnyListen.Player.SourceType
    size?: 'sm' | 'xs'
  } = $props()

  let picUrl = $state<string | null>(null)
  let retried = false
  let cancelLoadPic: (() => void) | undefined = undefined

  const triggerLoad = (m: AnyListen.Music.MusicInfo, lId: string, srcType: AnyListen.Player.SourceType, isRefresh: boolean) => {
    cancelLoadPic?.()
    cancelLoadPic = getMusicPicDelay({ musicInfo: m, listId: lId, source: srcType, isRefresh }, (url) => {
      cancelLoadPic = undefined
      void tick().then(() => {
        if (url) picUrl = url
      })
    })
  }

  $effect(() => {
    const m = music
    const lId = listId
    const srcType: AnyListen.Player.SourceType = m.isLocal ? 'local' : source
    retried = false
    const direct = m.meta?.picUrl || null
    picUrl = direct
    if (!direct) {
      triggerLoad(m, lId, srcType, false)
    }
    return () => {
      cancelLoadPic?.()
      cancelLoadPic = undefined
    }
  })

  const handleError = () => {
    picUrl = null
    if (retried) return
    retried = true
    const srcType: AnyListen.Player.SourceType = music.isLocal ? 'local' : source
    triggerLoad(music, listId, srcType, true)
  }
</script>

{#if picUrl}
  <Image decoding="async" loading="lazy" src={picUrl} onerror={handleError} />
{:else}
  <div class="alp-cover-fallback" class:sm={size === 'sm'} class:xs={size === 'xs'}>♪</div>
{/if}

<style lang="less">
  .alp-cover-fallback {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 36px;
    color: var(--alp-accent);
    background: linear-gradient(135deg, var(--alp-accent-soft), rgba(128, 128, 128, 0.14));

    &.sm {
      font-size: 24px;
    }

    &.xs {
      font-size: 18px;
    }
  }
</style>
