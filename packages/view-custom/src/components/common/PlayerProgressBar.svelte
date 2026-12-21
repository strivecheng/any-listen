<script lang="ts">
  import { progress } from '@/modules/player/reactive.svelte'
  import { onActivePlayProgressTransition } from '@/modules/player/shared'
  import { playerState } from '@/modules/player/store/state'
  import { actions } from '@/shared/actions'
  import { onMount } from 'svelte'

  const msEvent = {
    isMsDown: false,
    msDownX: 0,
    msDownProgress: 0,
  }
  let domProgress: HTMLDivElement
  let dragging = $state(false)
  let isActiveTransition = $state(false)
  let dragProgress = $state(0)

  const handleDown = (clientX: number, offsetX: number) => {
    msEvent.isMsDown = true
    msEvent.msDownX = clientX

    let val = offsetX / domProgress.clientWidth
    if (val < 0) val = 0
    if (val > 1) val = 1

    dragProgress = msEvent.msDownProgress = val
  }

  const handleMsUp = () => {
    if (msEvent.isMsDown) setProgress(dragProgress * playerState.progress.maxPlayTime)
    msEvent.isMsDown = false
    dragging = false
  }

  const handleMove = (clientX: number) => {
    dragging ||= true

    let next = msEvent.msDownProgress + (clientX - msEvent.msDownX) / domProgress.clientWidth
    if (next > 1) next = 1
    else if (next < 0) next = 0
    dragProgress = next
  }

  const handleMsMove = (event: MouseEvent) => {
    if (!msEvent.isMsDown) return
    handleMove(event.clientX)
  }

  const handleTouchMove = (event: TouchEvent) => {
    if (event.changedTouches.length) {
      if (!msEvent.isMsDown) return
      event.preventDefault()
      handleMove(event.changedTouches[0].clientX)
    }
  }

  const handleMsDown = (event: MouseEvent) => {
    handleDown(event.clientX, event.offsetX)
  }

  const handleTouchDown = (event: TouchEvent) => {
    if (event.changedTouches.length) {
      event.preventDefault()
      const touch = event.changedTouches[0]
      const offsetX = touch.clientX - (event.currentTarget as HTMLDivElement).getBoundingClientRect().left
      handleDown(touch.clientX, offsetX)
    }
  }

  const handleTransitionend = () => {
    isActiveTransition = false
  }

  onMount(() => {
    document.addEventListener('mousemove', handleMsMove)
    document.addEventListener('touchmove', handleTouchMove)
    document.addEventListener('mouseup', handleMsUp)
    document.addEventListener('touchend', handleMsUp)
    const unsub = onActivePlayProgressTransition(() => {
      isActiveTransition = true
    })
    return () => {
      document.removeEventListener('mousemove', handleMsMove)
      document.removeEventListener('touchmove', handleTouchMove)
      document.removeEventListener('mouseup', handleMsUp)
      document.removeEventListener('touchend', handleMsUp)
      unsub()
    }
  })

  const setProgress = (num: number) => {
    actions.exec('player.seekTo', num)
  }

  const activeRatio = $derived(dragging ? dragProgress : $progress.progress || 0)
</script>

<div class="alp-progress-wrap" class:dragging>
  <div class="progress">
    <div
      class="progress-bar progress-bar2"
      class:bar-transition={isActiveTransition && !dragging}
      style={`transform: scaleX(${activeRatio})`}
      ontransitionend={handleTransitionend}
    ></div>
  </div>
  <div
    role="slider"
    tabindex="0"
    aria-valuenow={$progress.progress}
    bind:this={domProgress}
    class="progress-mask"
    onmousedown={handleMsDown}
    ontouchstart={handleTouchDown}
  ></div>
</div>

<style lang="less">
  .alp-progress-wrap {
    position: relative;
    width: 100%;
    height: 14px;
    display: flex;
    align-items: center;
    cursor: pointer;

    &:hover .progress,
    &.dragging .progress {
      height: 6px;
    }
  }

  .progress {
    position: relative;
    width: 100%;
    height: 4px;
    overflow: hidden;
    background: var(--alp-border-subtle);
    border-radius: 99px;
    transition: height 130ms ease;
  }

  .progress-mask {
    position: absolute;
    inset: 0;
    cursor: pointer;
  }

  .progress-bar {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    transform-origin: left center;
  }

  .progress-bar2 {
    background: var(--alp-accent);
    border-radius: 99px;
    will-change: transform;
  }

  .bar-transition {
    transition: transform 200ms ease-out;
  }
</style>
