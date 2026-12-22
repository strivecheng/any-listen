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

    <!-- 中央双栏舞台：左黑胶唱机/封面 + 右歌曲信息与逐行歌词 -->
    <main class="alp-pd-stage">
      <section class="alp-pd-left">
        {#if vinylMode}
          <!-- 网易云风格黑胶唱机：唱针 + 纹理唱片 + 居中圆形专辑封面 -->
          <div class="alp-turntable">
            <div class="alp-tonearm" class:engaged={$playing} aria-hidden="true">
              <svg viewBox="0 0 180 120" fill="none">
                <!-- Pivot outer ring & hub -->
                <circle cx="24" cy="24" r="15" fill="rgba(255,255,255,0.14)" />
                <circle cx="24" cy="24" r="9.5" fill="#f2f2f5" />
                <circle cx="24" cy="24" r="4.5" fill="#9a9aa4" />
                <!-- Curved arm shaft -->
                <path
                  d="M27 28 L88 86 Q95 92 104 94 L142 100"
                  stroke="#f4f4f7"
                  stroke-width="5.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
                <!-- Cartridge head -->
                <rect x="136" y="93" width="24" height="14" rx="3.5" transform="rotate(9 148 100)" fill="#ffffff" />
                <rect x="155" y="96" width="8" height="10" rx="2" transform="rotate(9 159 101)" fill="#d4d4dc" />
              </svg>
            </div>

            <div class="alp-platter-halo">
              <div class="alp-platter-disc" class:spinning={$playing}>
                <div class="alp-platter-grooves"></div>
                <div class="alp-platter-sheen"></div>
                <div class="alp-platter-art">
                  {#if $musicInfo.pic}
                    <Image decoding="auto" loading="eager" src={$musicInfo.pic} />
                  {:else}
                    <div class="alp-pd-cover-fallback">♪</div>
                  {/if}
                </div>
              </div>
            </div>
          </div>
        {:else}
          <div class="alp-pd-cover" class:playing={$playing}>
            {#if $musicInfo.pic}
              <Image decoding="auto" loading="eager" src={$musicInfo.pic} />
            {:else}
              <div class="alp-pd-cover-fallback">♪</div>
            {/if}
          </div>
        {/if}
      </section>

      <section class="alp-pd-right">
        <div class="alp-pd-song-head">
          <h2 class="alp-pd-title" title={$musicInfo.name}>{$musicInfo.name || '未在播放'}</h2>
          <p class="alp-pd-subtitle" title={`${$musicInfo.album || ''} ${$musicInfo.singer || ''}`}>
            {#if $musicInfo.album}
              <span>专辑：{$musicInfo.album}</span>
              <span class="alp-pd-sep">·</span>
            {/if}
            <span>歌手：{$musicInfo.singer || '未知歌手'}</span>
          </p>
        </div>
        <div class="alp-pd-lyric-wrap">
          <RightLyric {introend} />
        </div>
      </section>
    </main>

    <!-- 底部悬浮毛玻璃控制甲板 -->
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
    background: #121218;
    color: rgba(255, 255, 255, 0.94);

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
    filter: blur(72px) saturate(175%) brightness(0.42);
    transform: scale(1.12);
    opacity: 0.92;
    transition: background-image 500ms ease;
  }

  .alp-pd-ambient-glow {
    position: absolute;
    inset: 0;
    background:
      radial-gradient(circle at 26% 48%, color-mix(in srgb, var(--alp-accent) 18%, transparent), transparent 56%),
      radial-gradient(circle at 76% 66%, rgba(80, 90, 220, 0.14), transparent 58%);
  }

  .alp-pd-scrim {
    position: absolute;
    inset: 0;
    background: linear-gradient(180deg, rgba(14, 14, 20, 0.48) 0%, rgba(14, 14, 20, 0.32) 48%, rgba(10, 10, 16, 0.78) 100%);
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
    border-radius: 9px;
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
    font-size: 12.5px;
    font-weight: 550;
    padding: 4px 12px;
    border-radius: 7px;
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
    width: 34px;
    height: 34px;
    padding: 0;
    border-radius: 9px;
    border: 1px solid rgba(255, 255, 255, 0.14);
    background: rgba(255, 255, 255, 0.1);
    color: rgba(255, 255, 255, 0.9);
    backdrop-filter: blur(18px);
    cursor: pointer;
    transition: background-color 140ms ease;

    svg {
      width: 18px;
      height: 18px;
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
    grid-template-columns: minmax(340px, 0.96fr) minmax(380px, 1.14fr);
    gap: 32px;
    padding: 6px 48px 12px;
    align-items: center;
  }

  .alp-pd-left {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-width: 0;
  }

  /* 网易云风格黑胶唱机 */
  .alp-turntable {
    position: relative;
    width: 344px;
    height: 396px;
    display: flex;
    align-items: flex-end;
    justify-content: center;
  }

  .alp-tonearm {
    position: absolute;
    top: 4px;
    left: 148px;
    width: 168px;
    height: 112px;
    z-index: 4;
    transform-origin: 22px 22px;
    transform: rotate(-28deg);
    transition: transform 420ms cubic-bezier(0.22, 1, 0.36, 1);
    filter: drop-shadow(0 6px 12px rgba(0, 0, 0, 0.45));
    pointer-events: none;

    &.engaged {
      transform: rotate(0deg);
    }

    svg {
      width: 100%;
      height: 100%;
    }
  }

  .alp-platter-halo {
    width: 326px;
    height: 326px;
    border-radius: 50%;
    padding: 13px;
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.09);
    box-shadow: 0 24px 64px rgba(0, 0, 0, 0.52);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .alp-platter-disc {
    position: relative;
    width: 100%;
    height: 100%;
    border-radius: 50%;
    background: radial-gradient(circle at center, #18181b 0 42%, #0c0c0e 43% 96%, #232329 100%);
    box-shadow:
      inset 0 0 0 2px rgba(255, 255, 255, 0.07),
      0 10px 30px rgba(0, 0, 0, 0.55);
    display: flex;
    align-items: center;
    justify-content: center;
    animation: alp-pd-spin 22s linear infinite;
    animation-play-state: paused;

    &.spinning {
      animation-play-state: running;
    }
  }

  .alp-platter-grooves {
    position: absolute;
    inset: 10px;
    border-radius: 50%;
    background: repeating-radial-gradient(
      circle at center,
      rgba(255, 255, 255, 0.03) 0px,
      rgba(255, 255, 255, 0.03) 1px,
      transparent 1px,
      transparent 4px
    );
    pointer-events: none;
  }

  .alp-platter-sheen {
    position: absolute;
    inset: 0;
    border-radius: 50%;
    background: conic-gradient(
      from 30deg,
      transparent 0deg 65deg,
      rgba(255, 255, 255, 0.08) 85deg,
      transparent 108deg 245deg,
      rgba(255, 255, 255, 0.07) 265deg,
      transparent 288deg 360deg
    );
    pointer-events: none;
  }

  .alp-platter-art {
    position: relative;
    z-index: 2;
    width: 194px;
    height: 194px;
    border-radius: 50%;
    overflow: hidden;
    border: 5px solid #141418;
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.14);

    :global(img) {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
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
    width: 304px;
    height: 304px;
    border-radius: 18px;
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

  .alp-pd-right {
    height: 100%;
    min-height: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    padding-top: 12px;
  }

  .alp-pd-song-head {
    flex: none;
    padding: 0 8px 14px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .alp-pd-title {
    margin: 0;
    font-size: 24px;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: #ffffff;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .alp-pd-subtitle {
    margin: 0;
    font-size: 13.5px;
    color: rgba(255, 255, 255, 0.64);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .alp-pd-sep {
    margin: 0 8px;
    opacity: 0.55;
  }

  .alp-pd-lyric-wrap {
    flex: 1;
    min-height: 0;
    display: flex;
    overflow: hidden;

    :global(.right) {
      width: 100% !important;
      height: 100%;
    }

    :global(.lyric) {
      mask-image: linear-gradient(180deg, transparent 0%, #000 10%, #000 88%, transparent 100%);
      -webkit-mask-image: linear-gradient(180deg, transparent 0%, #000 10%, #000 88%, transparent 100%);
    }

    :global(.lrc-content) {
      color: rgba(255, 255, 255, 0.46);
    }

    :global(.lrc-content .active),
    :global(.lrc-content .active span) {
      color: #ffffff !important;
      text-shadow: 0 2px 18px color-mix(in srgb, var(--alp-accent) 45%, transparent);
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
    border-radius: 16px;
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
