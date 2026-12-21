<script lang="ts" module>
  // eslint-disable-next-line svelte/prefer-svelte-reactivity
  const modalCounts = new Map<Element, number>()
</script>

<script lang="ts">
  import { fly } from 'svelte/transition'
  import Portal from '@/components/base/Portal.svelte'
  import { t } from '@/plugins/i18n'
  import { type Snippet, onMount, tick } from 'svelte'
  import { MODAL_CLASSNAMES } from '@/shared/constants'
  import { domClick } from '@/shared/compositions/click.svelte'
  import { windowDarg } from '@/shared/browser/widnow.svelte'

  let {
    visible = $bindable(),
    closebtn = true,
    bgclose = true,
    keyclose = true,
    teleport = '#root',
    maxwidth = '78%',
    minwidth = '320px',
    maxheight = '82%',
    minheight,
    width = 'auto',
    height = 'auto',
    title,
    onafterleave,
    onclose,
    children,
  }: {
    visible: boolean
    closebtn?: boolean
    bgclose?: boolean
    keyclose?: boolean
    teleport?: string | HTMLElement
    maxwidth?: string
    minwidth?: string
    maxheight?: string
    width?: string
    height?: string
    title?: string
    minheight?: string
    onclose?: (() => void) | (() => boolean | undefined | Promise<boolean | undefined>)
    onafterleave?: () => void
    children: Snippet
  } = $props()

  let domContainer: HTMLElement | null = $state(null)
  let headerEl: HTMLElement | null = $state(null)

  let contentStyle = $derived(
    `max-width: ${maxwidth}; min-width: ${minwidth}; max-height: ${maxheight}; width: ${width}; height: ${height};`
  )

  const close = async () => {
    const result = onclose?.()
    if (result === false || (result instanceof Promise && (await result) === false)) return
    visible = false
  }
  let parentNode: HTMLElement | null = null
  let prevFocusedNode: HTMLElement | null = null
  const handleShowChange = async (val: boolean) => {
    if (val) {
      await tick()
      if (!domContainer) return
      parentNode = domContainer.parentNode as HTMLElement
      let modalCount = (modalCounts.get(parentNode) || 0) + 1
      modalCounts.set(parentNode, modalCount)
      if (modalCount == 1) parentNode.classList.add(MODAL_CLASSNAMES.modal)
      prevFocusedNode = document.activeElement as HTMLElement
      ;(domContainer.querySelector('.content') as HTMLDivElement)?.focus()
    } else {
      let modalCount = (modalCounts.get(parentNode!) || 0) - 1
      if (modalCount <= 0) {
        parentNode?.classList.remove(MODAL_CLASSNAMES.modal)
        modalCounts.delete(parentNode!)
      } else modalCounts.set(parentNode!, modalCount)
      prevFocusedNode?.focus()
    }
  }
  const handleAfterLeave = () => {
    onafterleave?.()
  }

  let preVisible = visible
  $effect(() => {
    if (preVisible == visible) return
    preVisible = visible
    void handleShowChange(preVisible)
  })
  onMount(() => {
    return () => {
      if (preVisible) {
        void handleShowChange(false)
      }
    }
  })
</script>

{#snippet header()}
  {#if title}
    <h3>{title}</h3>
  {/if}
  <span class="space"></span>
  {#if closebtn}
    <button class="no-drag close-btn" type="button" onclick={close} aria-label={$t('btn_close')}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M18 6 6 18M6 6l12 12" />
      </svg>
    </button>
  {/if}
{/snippet}

<Portal to={teleport}>
  {#if visible}
    <div
      role="presentation"
      bind:this={domContainer}
      class="modal"
      transition:fly={{ y: 14, duration: 180 }}
      class:filter={teleport == '#root'}
      {@attach domClick(() => {
        if (bgclose) void close()
      })}
      onoutroend={handleAfterLeave}
      onoutrostart={import.meta.env.VITE_IS_DESKTOP
        ? () => {
            headerEl?.classList.remove('drag')
          }
        : undefined}
      onintroend={import.meta.env.VITE_IS_DESKTOP
        ? () => {
            headerEl?.classList.add('drag')
          }
        : undefined}
    >
      <div
        role="presentation"
        class="content"
        tabindex="-1"
        style={contentStyle}
        style:min-height={minheight}
        onclick={(e) => {
          e.stopPropagation()
        }}
        onkeydown={(e) => {
          if (e.key == 'Escape' && (e.target as HTMLElement)?.tagName != 'INPUT' && keyclose) {
            void close()
          }
        }}
      >
        {#if import.meta.env.VITE_IS_DESKTOP}
          <header class="header" class:has-title={Boolean(title)} bind:this={headerEl}>
            {@render header()}
          </header>
        {/if}
        {#if import.meta.env.VITE_IS_WEB}
          <header class="header" class:has-title={Boolean(title)} {@attach windowDarg}>
            {@render header()}
          </header>
        {/if}
        {@render children()}
      </div>
    </div>
  {/if}
</Portal>

<style lang="less">
  .modal {
    position: absolute;
    inset: 0;
    z-index: 99;
    display: grid;
    place-items: center center;
    width: 100%;
    height: 100%;
    contain: strict;
    background: rgba(0, 0, 0, 0.24);

    &.filter {
      backdrop-filter: blur(4px);
    }
  }

  .content {
    position: relative;
    z-index: 100;
    display: flex;
    flex-flow: column nowrap;
    min-height: 220px;
    overflow: hidden;
    outline: none;
    background-color: var(--alp-surface-popover);
    backdrop-filter: blur(32px) saturate(180%);
    border: 1px solid var(--alp-border-playbar);
    border-radius: 16px;
    box-shadow:
      0 24px 64px rgba(0, 0, 0, 0.22),
      0 4px 16px rgba(0, 0, 0, 0.08);
  }

  .header {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: space-between;
    height: 36px;
    padding: 8px 12px 0 18px;
    background: transparent;

    &.has-title {
      height: 44px;
      padding: 0 12px 0 18px;
      border-bottom: 1px solid var(--alp-border-subtle);
    }

    h3 {
      margin: 0;
      font-size: 14px;
      font-weight: 600;
      color: var(--alp-text-primary);
      letter-spacing: -0.01em;
    }

    .space {
      flex: auto;
    }

    .close-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 26px;
      height: 26px;
      padding: 0;
      border: none;
      border-radius: 50%;
      background: transparent;
      color: var(--alp-text-tertiary);
      cursor: pointer;
      transition:
        background-color 140ms ease,
        color 140ms ease;

      svg {
        width: 14px;
        height: 14px;
      }

      &:hover {
        background: var(--alp-sidebar-hover);
        color: var(--alp-text-primary);
      }

      &:active {
        transform: scale(0.92);
      }
    }
  }
</style>
