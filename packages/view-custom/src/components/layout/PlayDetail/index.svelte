<script lang="ts">
  import { onMount, tick, untrack } from 'svelte'
  import { fly } from 'svelte/transition'
  import Image from '@/components/base/Image.svelte'
  import RightLyric from '@/components/layout/PlayDetail/RightLyric/index.svelte'
  import Footer from '@/components/layout/PlayDetail/Footer/index.svelte'
  import { useHidePlayDtail } from '@/components/layout/PlayDetail/shared/useHidePlayDtail'
  import { isShowPlayDetail } from '@/modules/playDetail/reactive.svelte'
  import { setShowPlayDetail } from '@/modules/playDetail/store/action'
  import { playDetailState } from '@/modules/playDetail/store/state'
  import { musicInfo, playing } from '@/modules/player/reactive.svelte'
  import { useSettingValue } from '@/modules/setting/reactive.svelte'
  import { settingState } from '@/modules/setting/store/state'
  import { appState } from '@/modules/app/store/state'
  import { useIsFullscreen } from '@/modules/app/reactive.svelte'
  import { setFullScreen } from '@/modules/app/store/action'
  import { MODAL_CLASSNAMES } from '@/shared/constants'
  import { buildUrl, checkPicUrl } from '@any-listen/web'

  let introend = $state(playDetailState.isShowPlayDetail)
  let bgSrc = $state<string>()
  let vinylMode = $state(true)
  let domContainer: HTMLElement | null = $state(null)

  const isDynamicBackground = useSettingValue('playDetail.isDynamicBackground')
  const fullscreenState = useIsFullscreen()
  const hidePlayDtail = useHidePlayDtail()

  const handlePic = (url?: string | null) => {
    if (url) {
      const resolved = buildUrl(url, settingState.setting['network.proxyAllResources'], appState.proxyServerHost)
      void checkPicUrl(resolved, settingState.setting['network.proxyAllResources'], appState.proxyServerHost).then(
        (valid) => {
          bgSrc = valid ? `url(${resolved})` : undefined
        }
      )
    } else {
      bgSrc = undefined
    }
  }

  $effect(() => {
    if (!isDynamicBackground.val) {
      bgSrc = undefined
      return
    }
    handlePic($musicInfo?.pic)
  })

  let parentNode: HTMLElement | null | undefined = null
  $effect(() => {
    if (!$isShowPlayDetail) {
      if (parentNode) {
        parentNode.classList.remove(MODAL_CLASSNAMES.fullscreenModal)
        parentNode = null
      }
      return
    }

    untrack(() => {
      void tick().then(() => {
        parentNode = domContainer?.parentElement
        if (!parentNode) return
        parentNode.classList.add(MODAL_CLASSNAMES.fullscreenModal)
      })
    })
  })

  onMount(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!$isShowPlayDetail) return
      if (e.key === 'Escape') {
        e.preventDefault()
        setShowPlayDetail(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
    }
  })
</script>

{#if $isShowPlayDetail}
  <div
    in:fly={{ y: 40, opacity: 0, duration: 240 }}
    out:fly={{ y: 40, opacity: 0, duration: 200 }}
    class="play-detail alp-playdetail"
    class:dybg={Boolean(bgSrc)}
    role="dialog"
    aria-modal="true"
    aria-label="沉浸播放详情"
    tabindex="-1"
    bind:this={domContainer}
    oncontextmenu={hidePlayDtail}
    onintroend={() => {
      introend = true
    }}
    onoutroend={() => {
      introend = false
    }}
  >
    <!-- 动态氛围流体背景 -->
    <div class="alp-pd-backdrop">
      {#if bgSrc}
        <div class="alp-pd-ambient-img" style:background-image={bgSrc}></div>
      {/if}
      <div class="alp-pd-ambient-glow"></div>
      <div class="alp-pd-scrim"></div>
    </div>

    <!-- 顶栏（保留 macOS 红绿灯安全区） -->
    <header class="alp-pd-header drag-no-modal">
      <div class="alp-pd-header-left no-drag"></div>

      <div class="alp-pd-header-right no-drag">
        <div class="alp-pd-mode-switch" role="group" aria-label="唱片视觉模式">
          <button
            type="button"
            class="alp-pd-mode-btn"
            class:active={vinylMode}
            onclick={() => {
              vinylMode = true
            }}
          >
            黑胶
          </button>
          <button
            type="button"
            class="alp-pd-mode-btn"
            class:active={!vinylMode}
            onclick={() => {
              vinylMode = false
            }}
          >
            封面
          </button>
        </div>

        {#if import.meta.env.VITE_IS_DESKTOP && fullscreenState.isFullscreen}
          <button
            type="button"
            class="alp-pd-circle-btn"
            title="退出全屏"
            aria-label="退出全屏"
            onclick={() => setFullScreen(false)}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M9 3v6H3M15 3v6h6M9 21v-6H3M15 21v-6h6" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
        {/if}

        <button
          type="button"
          class="alp-pd-circle-btn"
          title="收起播放页 (Esc)"
          aria-label="收起播放页"
          onclick={() => setShowPlayDetail(false)}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
            <path d="m6 9 6 6 6-6" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>
      </div>
    </header>

    <!-- 中央双栏舞台：左黑胶/封面 + 右逐行歌词 -->
    <main class="alp-pd-stage">
      <section class="alp-pd-left">
        <div class="alp-pd-artwork-stage" class:vinyl-active={vinylMode}>
          {#if vinylMode}
            <div class="alp-pd-vinyl" class:spinning={$playing}>
              <div class="alp-pd-vinyl-grooves"></div>
              <div class="alp-pd-vinyl-center"></div>
            </div>
          {/if}
          <div class="alp-pd-cover" class:playing={$playing}>
            {#if $musicInfo.pic}
              <Image decoding="auto" loading="eager" src={$musicInfo.pic} />
            {:else}
              <div class="alp-pd-cover-fallback">♪</div>
            {/if}
          </div>
        </div>

        <div class="alp-pd-meta">
          <h2 class="alp-pd-title" title={$musicInfo.name}>{$musicInfo.name || '未在播放'}</h2>
          <p class="alp-pd-subtitle" title={`${$musicInfo.singer || ''}${$musicInfo.album ? ` · ${$musicInfo.album}` : ''}`}>
            <span>{$musicInfo.singer || '未知歌手'}</span>
            {#if $musicInfo.album}
              <span class="alp-pd-dot">·</span>
              <span>{$musicInfo.album}</span>
            {/if}
          </p>
        </div>
      </section>

      <section class="alp-pd-right">
        <RightLyric {introend} />
      </section>
    </main>

    <!-- 底部悬浮毛玻璃控制甲板（100% 复用上游 Footer 控制与进度条） -->
    <div class="alp-pd-footer-wrap">
      <div class="alp-pd-footer-glass">
        <Footer {introend} />
      </div>
    </div>
  </div>
{/if}

<style lang="less">
  .alp-playdetail {
    position: absolute;
    inset: 0;
    z-index: 30;
    display: flex;
    flex-flow: column nowrap;
    width: 100%;
    height: 100%;
    contain: strict;
    overflow: hidden;
    background: #101014;
    color: rgba(255, 255, 255, 0.94);

    /* 在沉浸深色画布内同时覆写 --alp-* 与上游 --color-* 变量，确保浅色系统下左右控制按钮均清晰明亮 */
    --alp-text-primary: rgba(255, 255, 255, 0.94);
    --alp-text-secondary: rgba(255, 255, 255, 0.78);
    --alp-text-tertiary: rgba(255, 255, 255, 0.52);
    --alp-sidebar-hover: rgba(255, 255, 255, 0.14);
    --alp-border-subtle: rgba(255, 255, 255, 0.18);
    --alp-surface-popover: rgba(34, 34, 38, 0.94);

    --color-font: rgba(255, 255, 255, 0.94);
    --color-font-label: rgba(255, 255, 255, 0.68);
    --color-250: rgba(255, 255, 255, 0.56);
    --color-300: rgba(255, 255, 255, 0.58);
    --color-primary-dark-100: #ffffff;
    --color-button-font: rgba(255, 255, 255, 0.92);
    --color-button-font-selected: #ffffff;
    --color-button-background-hover: rgba(255, 255, 255, 0.14);
    --color-button-background-active: rgba(255, 255, 255, 0.2);
    --color-primary: var(--alp-accent);
    --color-primary-font: #ffffff;
    --color-primary-font-hover: #ffffff;
    --color-primary-font-active: #ffffff;
    --color-primary-alpha-100: color-mix(in srgb, var(--alp-accent) 92%, transparent);
    --color-primary-alpha-300: color-mix(in srgb, var(--alp-accent) 65%, transparent);
    --color-primary-alpha-500: color-mix(in srgb, var(--alp-accent) 45%, transparent);
    --color-primary-alpha-700: color-mix(in srgb, var(--alp-accent) 28%, transparent);
    --color-primary-alpha-900: color-mix(in srgb, var(--alp-accent) 14%, transparent);
    --color-primary-light-100-alpha-700: rgba(255, 255, 255, 0.18);
    --color-primary-light-100-alpha-800: rgba(255, 255, 255, 0.12);
    --color-primary-light-200-alpha-700: rgba(255, 255, 255, 0.22);
    --color-primary-light-600-alpha-900: rgba(255, 255, 255, 0.12);
    --color-content-background: #141418;
    --color-main-background: rgba(16, 16, 20, 0.72);
    --color-app-background: #101014;
  }

  .alp-pd-backdrop {
    position: absolute;
    inset: 0;
    z-index: 0;
    pointer-events: none;
    overflow: hidden;
  }

  .alp-pd-ambient-img {
    position: absolute;
    inset: -12%;
    background-position: center;
    background-size: cover;
    filter: blur(68px) saturate(185%) brightness(0.5);
    transform: scale(1.12);
    opacity: 0.92;
    transition: background-image 500ms ease;
  }

  .alp-pd-ambient-glow {
    position: absolute;
    inset: 0;
    background:
      radial-gradient(circle at 24% 42%, rgba(250, 45, 72, 0.22), transparent 55%),
      radial-gradient(circle at 78% 68%, rgba(10, 132, 255, 0.16), transparent 58%);
  }

  .alp-pd-scrim {
    position: absolute;
    inset: 0;
    background: linear-gradient(180deg, rgba(12, 12, 16, 0.42) 0%, rgba(12, 12, 16, 0.28) 45%, rgba(10, 10, 14, 0.72) 100%);
  }

  .alp-pd-header {
    position: relative;
    z-index: 3;
    flex: none;
    height: 56px;
    padding: 0 22px 0 92px;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .alp-pd-header-right {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .alp-pd-mode-switch {
    display: inline-flex;
    padding: 3px;
    border-radius: 99px;
    background: rgba(255, 255, 255, 0.1);
    border: 1px solid rgba(255, 255, 255, 0.14);
    backdrop-filter: blur(18px);
    gap: 2px;
  }

  .alp-pd-mode-btn {
    border: none;
    background: transparent;
    color: rgba(255, 255, 255, 0.68);
    font-family: inherit;
    font-size: 12px;
    font-weight: 550;
    padding: 4px 12px;
    border-radius: 99px;
    cursor: pointer;
    transition:
      background-color 140ms ease,
      color 140ms ease;

    &.active {
      background: rgba(255, 255, 255, 0.22);
      color: #fff;
    }
  }

  .alp-pd-circle-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    padding: 0;
    border-radius: 50%;
    border: 1px solid rgba(255, 255, 255, 0.14);
    background: rgba(255, 255, 255, 0.1);
    color: rgba(255, 255, 255, 0.9);
    backdrop-filter: blur(18px);
    cursor: pointer;
    transition: background-color 140ms ease;

    svg {
      width: 16px;
      height: 16px;
    }

    &:hover {
      background: rgba(255, 255, 255, 0.22);
    }
  }

  .alp-pd-stage {
    position: relative;
    z-index: 2;
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-columns: minmax(320px, 0.95fr) minmax(360px, 1.15fr);
    gap: 24px;
    padding: 8px 44px 12px;
    align-items: center;
  }

  .alp-pd-left {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 24px;
    min-width: 0;
  }

  .alp-pd-artwork-stage {
    position: relative;
    width: 288px;
    height: 288px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: width 260ms ease;

    &.vinyl-active {
      width: 356px;
      justify-content: flex-start;
    }
  }

  .alp-pd-vinyl {
    position: absolute;
    right: 0;
    width: 266px;
    height: 266px;
    border-radius: 50%;
    background: radial-gradient(circle at center, #252529 0 22%, #111114 23% 100%);
    box-shadow:
      0 20px 44px rgba(0, 0, 0, 0.55),
      inset 0 0 0 1px rgba(255, 255, 255, 0.08);
    display: flex;
    align-items: center;
    justify-content: center;

    &.spinning {
      animation: alp-pd-spin 16s linear infinite;
    }
  }

  .alp-pd-vinyl-grooves {
    position: absolute;
    inset: 18px;
    border-radius: 50%;
    border: 1px solid rgba(255, 255, 255, 0.08);
    box-shadow: inset 0 0 0 18px rgba(255, 255, 255, 0.02);
  }

  .alp-pd-vinyl-center {
    width: 68px;
    height: 68px;
    border-radius: 50%;
    background: linear-gradient(135deg, #fa2d48, #d61f38);
    box-shadow: inset 0 0 0 14px rgba(0, 0, 0, 0.25);
  }

  @keyframes alp-pd-spin {
    from {
      transform: rotate(0deg);
    }
    to {
      transform: rotate(360deg);
    }
  }

  .alp-pd-cover {
    position: relative;
    z-index: 2;
    width: 288px;
    height: 288px;
    border-radius: 20px;
    overflow: hidden;
    background: rgba(255, 255, 255, 0.08);
    border: 1px solid rgba(255, 255, 255, 0.16);
    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.52);
    transform: scale(0.97);
    transition:
      transform 320ms cubic-bezier(0.22, 1, 0.36, 1),
      box-shadow 320ms ease;

    &.playing {
      transform: scale(1);
      box-shadow: 0 28px 68px rgba(0, 0, 0, 0.62);
    }

    :global(img) {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  .alp-pd-cover-fallback {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 72px;
    color: rgba(255, 255, 255, 0.72);
    background: linear-gradient(135deg, rgba(250, 45, 72, 0.35), rgba(10, 132, 255, 0.2));
  }

  .alp-pd-meta {
    max-width: 360px;
    text-align: center;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .alp-pd-title {
    margin: 0;
    font-size: 22px;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: #fff;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .alp-pd-subtitle {
    margin: 0;
    font-size: 13.5px;
    color: rgba(255, 255, 255, 0.68);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .alp-pd-dot {
    margin: 0 6px;
    opacity: 0.6;
  }

  .alp-pd-right {
    height: 100%;
    min-height: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;

    :global(.right) {
      width: 100% !important;
      height: 100%;
    }

    :global(.lyric) {
      mask-image: linear-gradient(180deg, transparent 0%, #000 11%, #000 89%, transparent 100%);
      -webkit-mask-image: linear-gradient(180deg, transparent 0%, #000 11%, #000 89%, transparent 100%);
    }

    :global(.lrc-content) {
      color: rgba(255, 255, 255, 0.44);
    }

    :global(.lrc-content .active),
    :global(.lrc-content .active span) {
      color: #ffffff !important;
      text-shadow: 0 2px 18px rgba(250, 45, 72, 0.45);
    }
  }

  .alp-pd-footer-wrap {
    position: relative;
    z-index: 3;
    flex: none;
    padding: 0 28px 18px;
  }

  .alp-pd-footer-glass {
    max-width: 980px;
    margin: 0 auto;
    border-radius: 18px;
    background: rgba(24, 24, 28, 0.56);
    backdrop-filter: blur(28px) saturate(180%);
    border: 1px solid rgba(255, 255, 255, 0.14);
    box-shadow: 0 12px 34px rgba(0, 0, 0, 0.35);
    overflow: hidden;

    :global(.footer) {
      height: 96px;
    }

    :global(.footer-content) {
      padding: 0 24px 12px;
    }
  }
</style>
