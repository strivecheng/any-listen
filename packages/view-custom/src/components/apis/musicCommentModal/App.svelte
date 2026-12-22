<script lang="ts">
  import MusicComment from '@/components/common/MusicComment/musicComment.svelte'
  import Modal from '@/components/material/Modal.svelte'
  import { nextTick } from '@any-listen/web/SimpleSingleEvent'
  import type { ComponentExports } from 'svelte'

  let {
    onafterleave,
  }: {
    onafterleave: () => void
  } = $props()

  let visible = $state(false)
  let musicComment = $state.raw<ComponentExports<typeof MusicComment> | null>(null)

  export const show = (_musicInfo: AnyListen.Music.MusicInfo, onrefresh: () => AnyListen.Music.MusicInfo | null) => {
    visible = true
    nextTick(() => {
      musicComment?.loadComment(_musicInfo, onrefresh)
    })
  }
</script>

<Modal bind:visible teleport="#root" bgclose width="72%" maxwidth="760px" height="82%" maxheight="82%" {onafterleave}>
  <main class="alp-comment-modal-main">
    <MusicComment bind:this={musicComment} />
  </main>
</Modal>

<style lang="less">
  .alp-comment-modal-main {
    display: flex;
    flex: auto;
    flex-flow: column nowrap;
    min-height: 0;
    padding: 4px 22px 16px;
  }
</style>
