<script lang="ts">
  import Portal from '@/components/base/Portal.svelte'
  import { appState } from '@/modules/app/store/state'
  import { onDomSizeChanged } from '@any-listen/web'
  import { type Snippet, tick } from 'svelte'
  import type { MouseEventHandler, TransitionEventHandler } from 'svelte/elements'

  let {
    visible = $bindable(),
    height,
    maxheight,
    btnel,
    children,
    onmouseenter,
    onmouseleave,
    ontransitionend,
  }: {
    visible: boolean
    height?: string
    maxheight?: number
    btnel: HTMLElement | null
    children: Snippet
    onmouseenter: MouseEventHandler<HTMLDivElement>
    onmouseleave: MouseEventHandler<HTMLDivElement>
    ontransitionend?: TransitionEventHandler<HTMLDivElement>
  } = $props()

  let domContent = $state<HTMLDivElement | null>(null)
  let isShowTop = $state(false)
  let render = $state(false)
  let anim = $state(false)
  let popupStyle = $state('max-height: none; top: 0px; left: 0px; --arrow-left: 0px;')

  const arrowHeight = 9
  const arrowWidth = 8
  const sidePadding = 15
  const popupStyleObj = {
    maxHeight: 'none' as string | number,
    top: 0,
    left: 0,
    height: 'auto',
    '--arrow-left': 0,
  }
  const updateStyle = () => {
    const hVal = height ?? popupStyleObj.height
    popupStyle = `max-height: ${popupStyleObj.maxHeight}px; height: ${hVal}; top: ${popupStyleObj.top}px; left: ${popupStyleObj.left}px; --arrow-left: ${popupStyleObj['--arrow-left']}px;`
  }

  const cmpStyle = () => {
    if (!btnel || !domContent) return
    const rect = btnel.getBoundingClientRect()
    const maxHeight = document.body.clientHeight
    const elTop = rect.top - appState.rootOffsetY
    const bottomTopVal = elTop + rect.height
    const contentHeight = domContent.scrollHeight + arrowHeight + sidePadding
    if (bottomTopVal + contentHeight < maxHeight || (contentHeight > elTop && elTop <= maxHeight - bottomTopVal)) {
      isShowTop = false
      popupStyleObj.top = bottomTopVal + arrowHeight
      popupStyleObj.maxHeight = maxHeight - bottomTopVal - arrowHeight - sidePadding
    } else {
      isShowTop = true
      const maxContentHeight = elTop - arrowHeight - sidePadding
      popupStyleObj.top = elTop - (elTop < contentHeight ? elTop : contentHeight) + sidePadding
      popupStyleObj.maxHeight = maxContentHeight
    }
    if (maxheight && maxheight < popupStyleObj.maxHeight) {
      popupStyleObj.maxHeight = maxheight
    }
    if (height) popupStyleObj.height = height

    const maxWidth = document.body.clientWidth - 20
    let center = domContent.clientWidth / 2
    let left = rect.left + rect.width / 2 - appState.rootOffsetX - center
    if (left < sidePadding) {
      center -= sidePadding - left
      left = sidePadding
    } else if (left + domContent.clientWidth > maxWidth) {
      const newLeft = maxWidth - domContent.clientWidth
      center = center + left - newLeft
      left = newLeft
    }
    popupStyleObj.left = left
    popupStyleObj['--arrow-left'] = center - arrowWidth
    updateStyle()
  }

  const handleTransitionEnd: TransitionEventHandler<HTMLDivElement> = (event) => {
    if (!visible) render = false
    ontransitionend?.(event)
  }

  let prevFocusedNode: HTMLElement | null = null
  let isInited = false
  $effect(() => {
    if (visible) {
      render = true
      let unsub: (() => void) | null = null
      let cancelled = false
      void tick().then(() => {
        if (cancelled) return
        anim = true
        prevFocusedNode = document.activeElement as HTMLElement
        if (isInited) domContent?.focus()
        if (domContent) {
          unsub = onDomSizeChanged(domContent, () => {
            cmpStyle()
            if (!isInited) {
              setTimeout(() => {
                domContent?.focus()
              }, 100)
              isInited = true
            }
          })
        }
      })
      return () => {
        cancelled = true
        unsub?.()
        if (!anim) render = false
      }
    }
    anim = false
    prevFocusedNode?.focus()
  })
</script>

{#if render}
  <Portal to="#root">
    <div
      class={['popup alp-popup', { top: isShowTop, active: anim }]}
      style={popupStyle}
      inert={!anim}
      onclick={(e) => {
        e.stopPropagation()
      }}
      role="presentation"
      {onmouseenter}
      {onmouseleave}
      ontransitionend={handleTransitionEnd}
    >
      <div bind:this={domContent} class="popup-content alp-popup-content" tabindex="-1">
        {@render children()}
      </div>
    </div>
  </Portal>
{/if}

<style lang="less">
  .alp-popup {
    position: absolute;
    z-index: 40;
    display: flex;
    flex-direction: column;
    max-width: 98%;
    max-height: 250px;
    pointer-events: none;
    background: var(--alp-surface-popover);
    backdrop-filter: blur(28px) saturate(180%);
    -webkit-backdrop-filter: blur(28px) saturate(180%);
    border: 1px solid var(--alp-border-playbar);
    border-radius: 14px;
    box-shadow:
      0 18px 44px rgba(0, 0, 0, 0.16),
      0 2px 8px rgba(0, 0, 0, 0.06);
    opacity: 0;
    transform: scale(0.92);
    transform-origin: 50% 0 0;
    transition: 0.16s cubic-bezier(0.2, 0.8, 0.2, 1);
    transition-property: transform, opacity;

    &::before {
      position: absolute;
      top: -7px;
      left: var(--arrow-left);
      width: 0;
      height: 0;
      content: ' ';
      border-right: 7px solid transparent;
      border-bottom: 7px solid var(--alp-surface-popover);
      border-left: 7px solid transparent;
    }

    &.active {
      pointer-events: initial;
      opacity: 1;
      transform: scale(1);
    }

    &.top {
      transform-origin: 50% 100% 0;

      &::before {
        top: 100%;
        border-top: 7px solid var(--alp-surface-popover);
        border-bottom: none;
      }
    }
  }

  :global([data-alp-theme='dark']) .alp-popup {
    box-shadow:
      0 22px 52px rgba(0, 0, 0, 0.52),
      0 2px 10px rgba(0, 0, 0, 0.3);
  }

  .alp-popup-content {
    display: flex;
    flex: 1;
    flex-direction: column;
    width: 100%;
    height: 100%;
    min-width: 0;
    min-height: 0;
    padding: 10px;
    box-sizing: border-box;
    overflow: hidden;
    outline: none;
    background: transparent;
    border: none;
    border-radius: 0;
    box-shadow: none;
  }
</style>
