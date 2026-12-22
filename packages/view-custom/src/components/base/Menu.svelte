<script lang="ts" module>
  export type MenuItem<T extends string> = Readonly<{ action: T; label: string; disabled?: boolean }>
  export type MenuList<T extends string> = Readonly<Array<MenuItem<T> | null>>
  export interface Position {
    x: number
    y: number
  }
</script>

<script lang="ts" generics="T extends string = string">
  import { menuLocaltion } from '@/shared/compositions/menuLocaltion.svelte'
  import Portal from '@/components/base/Portal.svelte'
  import { tick } from 'svelte'

  type _Menus = MenuList<T>
  let render = $state(false)
  let anim = $state(false)

  let {
    visible = $bindable(false),
    location = { x: 0, y: 0 },
    menus = [],
    onhide,
    onclick,
  }: {
    visible: boolean
    location: Position
    menus: _Menus
    onhide?: () => void
    onclick?: (val: NonNullable<_Menus[number]>) => void
  } = $props()

  const onHide = () => {
    visible = false
    onhide?.()
  }
  const menuClick = (item: NonNullable<_Menus[number]>) => {
    if (item.disabled) return
    onclick?.(item)
  }

  $effect(() => {
    if (visible) {
      render = true
      void tick().then(() => {
        anim = true
      })
      return
    }
    anim = false
  })
</script>

{#if render}
  <Portal to="#root">
    <div
      {@attach menuLocaltion({
        reactives: {
          get visible() {
            return anim
          },
          get location() {
            return location
          },
        },
        onHide,
      })}
      class="menu alp-context-menu"
      role="toolbar"
      tabindex="-1"
      inert={!anim}
      onclick={onHide}
      onkeydown={(event) => {
        if (event.key === 'Escape') {
          onHide()
        }
      }}
      ontransitionend={() => {
        if (!visible) render = false
      }}
    >
      {#each menus as item, idx (item?.action ?? idx)}
        {#if item}
          <button
            type="button"
            class="menu-item"
            disabled={item.disabled}
            tabindex="0"
            aria-label={item.label}
            data-ignore-tip
            onclick={() => {
              menuClick(item)
            }}
          >
            {item.label}
          </button>
        {:else}
          <span class="hr" role="separator"></span>
        {/if}
      {/each}
    </div>
  </Portal>
{/if}

<style lang="less">
  .alp-context-menu {
    position: absolute;
    z-index: 60;
    display: flex;
    flex-flow: column nowrap;
    min-width: 172px;
    padding: 6px;
    overflow: hidden;
    font-family: var(--alp-font-sans, -apple-system, BlinkMacSystemFont, sans-serif);
    font-size: 13px;
    color: var(--alp-text-primary);
    outline: none;
    background: rgba(252, 252, 254, 0.88);
    backdrop-filter: blur(28px) saturate(180%);
    -webkit-backdrop-filter: blur(28px) saturate(180%);
    border: 1px solid rgba(0, 0, 0, 0.09);
    border-radius: 12px;
    box-shadow:
      0 14px 36px rgba(0, 0, 0, 0.16),
      0 2px 8px rgba(0, 0, 0, 0.06);
    opacity: 0;
    transform: scale(0);
    transform-origin: 0 0 0;
    transition: 0.14s cubic-bezier(0.2, 0.8, 0.2, 1) !important;
    transition-property: transform, opacity;
  }

  :global([data-alp-theme='dark']) .alp-context-menu {
    background: rgba(38, 40, 46, 0.88);
    border-color: rgba(255, 255, 255, 0.14);
    box-shadow:
      0 18px 44px rgba(0, 0, 0, 0.48),
      0 2px 10px rgba(0, 0, 0, 0.28);
  }

  .menu-item {
    display: flex;
    align-items: center;
    width: 100%;
    height: 32px;
    padding: 0 11px;
    font-family: inherit;
    font-size: 13px;
    font-weight: 450;
    color: var(--alp-text-primary);
    text-align: left;
    cursor: pointer;
    background-color: transparent;
    border: none;
    border-radius: 7px;
    transition:
      background-color 110ms ease,
      color 110ms ease,
      opacity 110ms ease;
    .mixin-ellipsis-1();

    &:hover {
      color: #ffffff;
      background-color: var(--alp-accent);
    }

    &:active {
      color: #ffffff;
      background-color: var(--alp-accent-hover);
    }

    &[disabled] {
      cursor: default;
      opacity: 0.38;

      &:hover,
      &:active {
        color: var(--alp-text-primary);
        background: transparent !important;
      }
    }
  }

  .hr {
    display: block;
    height: 1px;
    margin: 5px 8px;
    border: none;
    background-color: var(--alp-border-subtle);
  }
</style>
