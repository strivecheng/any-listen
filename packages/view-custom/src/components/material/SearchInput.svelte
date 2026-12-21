<script lang="ts">
  import { type Snippet, tick } from 'svelte'
  import type { MouseEventHandler } from 'svelte/elements'
  import { clipboardReadText } from '@/shared/ipc/app'
  import { t } from '@/plugins/i18n'

  let {
    placeholder = 'Search for something...',
    oninput,
    onsubmit,
    onbackbtnclick,
    onlistclick,
    small,
    big,
    autopaste = true,
    disabled,
    searchicon,
  }: {
    placeholder?: string
    onbackbtnclick?: () => void
    oninput?: (text: string) => void
    onsubmit: (text: string) => void
    onlistclick?: (index: number, id: string) => void
    oncontextmenu?: MouseEventHandler<HTMLInputElement>
    small?: boolean
    big?: boolean
    readonly?: boolean
    disabled?: boolean
    autopaste?: boolean
    searchicon?: Snippet
  } = $props()

  interface ListItem {
    id: string
    title: string
    label?: string
    desc?: string
  }

  let domInput = $state<HTMLInputElement | null>(null)
  let domList = $state<HTMLDivElement | null>(null)
  let text = $state('')
  let isActive = $state(false)
  let selectIndex = $state(-1)
  let list = $state<ListItem[]>([])
  let listStyle = $state('height: 0')
  let isFocus = false
  let isShowList = false
  let maxHeight = '0'
  let delayHideTimeout: ReturnType<typeof setTimeout> | null = null

  const showList = () => {
    if (delayHideTimeout) {
      clearTimeout(delayHideTimeout)
      delayHideTimeout = null
    }
    isFocus = true
    isShowList = true
    isActive = true
    maxHeight = `${document.body.clientHeight * 0.6}px`
    listStyle = `height: ${domList?.scrollHeight ?? 0}px; max-height: ${maxHeight};`
  }

  const hideList = () => {
    isShowList = false
    listStyle = `height: 0; max-height: ${maxHeight};`
    void tick().then(() => {
      selectIndex = -1
      isActive = false
    })
  }

  const delayHideList = () => {
    isFocus = false
    if (delayHideTimeout) clearTimeout(delayHideTimeout)
    delayHideTimeout = setTimeout(() => {
      delayHideTimeout = null
      hideList()
    }, 60)
  }

  const handleListClick = (index: number) => {
    hideList()
    onlistclick?.(index, list[index]?.id ?? '')
  }

  const handleSearch = () => {
    if (selectIndex < 0) {
      hideList()
      onsubmit(text.trim())
      return
    }
    handleListClick(selectIndex)
  }

  const handleKeyDown = () => {
    if (list.length) {
      selectIndex = selectIndex + 1 < list.length ? selectIndex + 1 : 0
    } else if (selectIndex > -1) {
      selectIndex = -1
    }
  }

  const handleKeyUp = () => {
    if (list.length) {
      selectIndex = selectIndex - 1 < -1 ? list.length - 1 : selectIndex - 1
    } else if (selectIndex > -1) {
      selectIndex = -1
    }
  }

  const handleContextMenu = async () => {
    if (!domInput || !autopaste || disabled) return
    if (domInput.selectionStart === null) return
    let str = await clipboardReadText()
    str = str.trim().replace(/\t|\n|\r/g, ' ').replace(/\s+/g, ' ')
    const newValue =
      domInput.value.substring(0, domInput.selectionStart) +
      str +
      domInput.value.substring(domInput.selectionEnd ?? domInput.selectionStart, domInput.value.length)
    domInput.value = newValue
    text = newValue
    oninput?.(newValue)
  }

  const handleClearList = () => {
    text = ''
    onsubmit(text)
    domInput?.focus()
  }

  export const focus = () => {
    domInput?.focus()
  }

  export const setText = (_text: string) => {
    text = _text
  }

  export const setList = (_list: ListItem[]) => {
    list = _list
    if (!isFocus) return
    if (selectIndex > -1) selectIndex = -1
    void tick().then(() => {
      if (isShowList) {
        listStyle = `height: ${domList?.scrollHeight ?? 0}px; max-height: ${document.body.clientHeight * 0.6}px;`
      } else if (list.length) {
        showList()
      }
    })
  }
</script>

<div class="search-input no-drag">
  <div class={['content', { active: isActive, small, big, 'has-list': isActive && list.length > 0 }]}>
    <div class="form">
      {#if onbackbtnclick}
        <button type="button" class="alp-si-btn" aria-label={$t('btn_back')} onclick={onbackbtnclick}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
            <path d="m15 18-6-6 6-6" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>
      {:else}
        <span class="alp-si-lead-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" stroke-linecap="round" />
          </svg>
        </span>
      {/if}

      <input
        bind:this={domInput}
        bind:value={text}
        {placeholder}
        {disabled}
        onfocus={showList}
        onblur={delayHideList}
        oninput={(evt) => {
          text = (evt.target as HTMLInputElement).value
          oninput?.(text)
        }}
        onkeydown={(event) => {
          switch (event.key) {
            case 'Enter':
              handleSearch()
              break
            case 'Escape':
              hideList()
              domInput?.blur()
              break
            case 'ArrowDown':
              event.preventDefault()
              handleKeyDown()
              break
            case 'ArrowUp':
              event.preventDefault()
              handleKeyUp()
              break
          }
        }}
        oncontextmenu={handleContextMenu}
      />

      {#if text}
        <button type="button" class="alp-si-btn alp-si-clear" aria-label={$t('btn_clear')} onclick={handleClearList}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M18 6 6 18M6 6l12 12" stroke-linecap="round" />
          </svg>
        </button>
      {/if}

      <button type="button" class="alp-si-btn alp-si-submit" aria-label={$t('btn_submit')} onclick={handleSearch}>
        {#if searchicon}
          {@render searchicon()}
        {:else}
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" stroke-linecap="round" />
          </svg>
        {/if}
      </button>
    </div>

    <div class="list-content scroll" style={listStyle}>
      <div
        bind:this={domList}
        role="list"
        class="list"
        onmouseleave={() => {
          selectIndex = -1
        }}
      >
        {#each list as item, index (index)}
          <div
            role="button"
            class="list-item"
            tabindex="0"
            aria-label={item.title}
            onkeydown={(evt) => {
              if (evt.key === 'Enter') handleListClick(index)
            }}
            onfocus={showList}
            onblur={delayHideList}
            class:select={selectIndex === index}
            onmouseenter={() => {
              selectIndex = index
            }}
            onclick={(evt) => {
              evt.stopPropagation()
              handleListClick(index)
            }}
          >
            {#if item.label}
              <div class="list-item-label-title">
                <p class="list-item-title">{item.title}</p>
                <p class="list-item-label">{item.label}</p>
              </div>
            {:else}
              <p class="list-item-title">{item.title}</p>
            {/if}
            {#if item.desc}
              <p class="list-item-desc">{item.desc}</p>
            {/if}
          </div>
        {/each}
      </div>
    </div>
  </div>
</div>

<style lang="less">
  @input-height: 30px;

  .search-input {
    position: relative;
    width: var(--width, 236px);
    min-width: var(--min-width, 196px);
    max-width: var(--max-width, 280px);
    height: @input-height;
  }

  .content {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    z-index: 30;
    display: flex;
    flex-flow: column nowrap;
    background: var(--alp-surface-input);
    border: 1px solid var(--alp-border-subtle);
    border-radius: 9px;
    transition:
      background-color 140ms ease,
      border-color 140ms ease,
      box-shadow 160ms ease;

    &:hover:not(.active) {
      border-color: color-mix(in srgb, var(--alp-text-primary) 14%, transparent);
    }

    &.active {
      background: var(--alp-surface-popover);
      backdrop-filter: blur(24px) saturate(180%);
      border-color: color-mix(in srgb, var(--alp-accent) 45%, transparent);
      box-shadow:
        0 0 0 3px var(--alp-accent-ring),
        0 10px 28px rgba(0, 0, 0, 0.12);
    }

    &.has-list {
      border-radius: 10px;
    }

    .form {
      position: relative;
      display: flex;
      align-items: center;
      height: @input-height;
      padding: 0 4px;
      gap: 2px;

      input {
        flex: 1;
        min-width: 0;
        height: 100%;
        padding: 0 4px;
        font-size: 13px;
        color: var(--alp-text-primary);
        background: transparent;
        border: none;
        outline: none;

        &::placeholder {
          color: var(--alp-text-tertiary);
        }
      }
    }
  }

  .alp-si-lead-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 22px;
    color: var(--alp-text-tertiary);
    flex: none;

    svg {
      width: 14px;
      height: 14px;
    }
  }

  .alp-si-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    padding: 0;
    flex: none;
    color: var(--alp-text-secondary);
    background: transparent;
    border: none;
    border-radius: 6px;
    cursor: pointer;
    transition:
      background-color 110ms ease,
      color 110ms ease;

    svg {
      width: 14px;
      height: 14px;
    }

    &:hover {
      background: var(--alp-sidebar-hover);
      color: var(--alp-text-primary);
    }

    &.alp-si-clear svg {
      width: 12px;
      height: 12px;
    }
  }

  .list-content {
    height: 0;
    max-height: 300px;
    overflow: hidden;
    font-size: 12.5px;
    transition: height 180ms ease;

    .list {
      padding: 4px;
      border-top: 1px solid var(--alp-border-subtle);
    }

    .list-item {
      max-width: 100%;
      padding: 7px 10px;
      border-radius: 7px;
      line-height: 1.35;
      color: var(--alp-text-primary);
      cursor: pointer;
      transition: background-color 100ms ease;

      .list-item-title {
        margin: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .list-item-label-title {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
      }

      .list-item-label {
        margin: 0;
        flex: none;
        font-size: 11px;
        color: var(--alp-text-tertiary);
      }

      .list-item-desc {
        margin: 2px 0 0;
        font-size: 11.5px;
        color: var(--alp-text-secondary);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      &.select {
        background: var(--alp-accent-soft);
        color: var(--alp-accent);
      }
    }
  }

  .big {
    .form {
      height: 34px;
    }
  }
</style>
