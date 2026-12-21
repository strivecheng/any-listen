<script lang="ts">
  import Image from '@/components/base/Image.svelte'
  import SvgIcon from '@/components/base/SvgIcon.svelte'
  import { i18n, t } from '@/plugins/i18n'
  import { extensionList, useExtensionLatestVersion } from '@/modules/extension/reactive.svelte'
  import {
    disableExtension,
    enableExtension,
    uninstallExtension,
    getOnlineExtensionDetail,
  } from '@/modules/extension/store/actions'
  import Modal from '@/components/material/Modal.svelte'
  import { installOrUpdate } from '@/components/apis/extensionDetail/shared'
  import Aside from '@/components/apis/extensionDetail/Aside.svelte'
  import { tooltip } from '@/components/apis/tooltips/attach.svelte'
  import Loading from '@/components/base/Loading.svelte'
  import Tab from '@/components/base/Tab.svelte'
  import Readme from '@/components/apis/extensionDetail/Readme.svelte'
  import Contributes from '@/components/apis/extensionDetail/Contributes.svelte'
  import { generateIdSimple } from '@/shared'

  let { onafterleave }: { onafterleave: () => void } = $props()

  let visible = $state(false)
  let ext: AnyListen.Extension.Extension | AnyListen.IPCExtension.RemoteOnlineDetail | null = $state.raw(null)
  let loadStats = $state({ loading: false, error: false, errorMessage: '' })

  let localExt = $derived($extensionList.find((e) => e.id == ext?.id))
  let latest = $derived.by(() => {
    if (!ext) return { val: false }
    return useExtensionLatestVersion(ext.id)
  })
  let info = $derived.by(() => {
    if (!ext) return null
    const version = /^\d/.test(ext.version) ? `v${ext.version}` : ext.version
    const grants = ext.grant?.map((g) => ({ id: g, icon: `ext_grant_${g}`, label: i18n.t(`extension__grant_${g}`) })) ?? []
    return { version, grants }
  })

  const tabList = $derived([
    { id: 'readme', label: $t('extension.detail_tab_readme') },
    { id: 'contributes', label: $t('extension.detail_tab_contributes') },
  ] as const)
  let tabValue = $state<(typeof tabList)[number]['id']>('readme')

  const closeModal = () => {
    visible = false
  }

  const handleInstall = async () => {
    if (!ext) return
    await installOrUpdate(ext)
  }

  const handleToggleEnable = () => {
    if (!ext) return
    if (localExt?.enabled) {
      void disableExtension(ext.id)
    } else {
      void enableExtension(ext.id)
    }
  }

  const handleUninstall = () => {
    if (!ext) return
    void uninstallExtension(ext.id)
    closeModal()
  }

  let extId: string | null = null
  let loadKey: string
  const loadExtensionDetail = async () => {
    if (!extId) return
    const key = generateIdSimple()
    loadKey = key
    loadStats = { loading: true, error: false, errorMessage: '' }
    try {
      const detail = await getOnlineExtensionDetail(extId)
      if (key != loadKey) return
      ext = detail
      loadStats.loading = false
    } catch (err) {
      console.log(err)
      if (key != loadKey) return
      loadStats = { loading: false, error: true, errorMessage: (err as Error).message }
    }
  }
  export const show = (_ext: AnyListen.Extension.Extension | AnyListen.IPCExtension.OnlineListItem) => {
    if ('internal' in _ext) {
      ext = _ext
      extId = null
      loadStats = { loading: false, error: false, errorMessage: '' }
    } else {
      ext = {
        ..._ext,
        grant: _ext.grant ?? [],
        contributes: {},
        main: '',
      } satisfies AnyListen.IPCExtension.RemoteOnlineDetail
      extId = _ext.id
      void loadExtensionDetail()
    }
    visible = true
  }
</script>

<Modal bind:visible teleport="#root" bgclose maxheight="84%" width="78%" maxwidth="880px" {onafterleave} onclose={closeModal}>
  {#if ext}
    <main class="alp-ext-detail">
      <div class="alp-ext-hero">
        <div class="alp-ext-icon">
          <Image src={ext.icon} />
        </div>
        <div class="alp-ext-info">
          <h2 class="alp-ext-title" class:disabled={localExt && !localExt.enabled}>
            <span class="name">{ext.name}</span>
            {#if ext.official}
              <span class="official" aria-label={$t('extension.official')} data-ignore-tip {@attach tooltip()}>
                <SvgIcon name="guarantee" />
              </span>
            {/if}
          </h2>
          <div class="alp-ext-meta">
            {#if ext.author}
              <span class="meta-chip">{ext.author}</span>
            {/if}
            <span class="meta-chip version">{info!.version}</span>
            {#if localExt}
              {#if localExt.enabled}
                <span class="status status--enabled">{$t('extension__type_enabled')}</span>
              {:else}
                <span class="status status--disabled">{$t('extension__type_disabled')}</span>
              {/if}
            {/if}
            {#if localExt?.errorMessage}
              <span
                class="error"
                aria-label={$t('extension.load_error', { msg: localExt.errorMessage })}
                data-ignore-tip
                {@attach tooltip()}
              >
                <SvgIcon name="warning" />
                <span>{localExt.errorMessage}</span>
              </span>
            {/if}
          </div>
        </div>

        <div class="alp-ext-actions">
          {#if localExt}
            {#if !latest.val}
              <button type="button" class="alp-btn primary" onclick={handleInstall}>
                {$t('extension__action_update')}
              </button>
            {/if}
            <button type="button" class="alp-btn" onclick={handleToggleEnable}>
              {localExt.enabled ? $t('extension__action_disable') : $t('extension__action_enable')}
            </button>
            <button type="button" class="alp-btn danger" onclick={handleUninstall}>
              {$t('extension__action_uninstall')}
            </button>
          {:else}
            <button type="button" class="alp-btn primary" onclick={handleInstall}>
              {$t('extension__action_install')}
            </button>
          {/if}
        </div>
      </div>

      <div class="alp-ext-body">
        <div class="alp-ext-left">
          <div class="alp-ext-tabs">
            <Tab list={tabList} itemkey="id" itemlabel="label" bind:value={tabValue} />
          </div>
          <div class="alp-ext-content">
            {#if tabValue == 'readme'}
              <Readme {ext} />
            {:else if tabValue == 'contributes'}
              <Contributes {ext} />
            {/if}
          </div>
          <Loading {...loadStats} onreload={loadExtensionDetail} />
        </div>
        <Aside {ext} {localExt} />
      </div>
    </main>
  {/if}
</Modal>

<style lang="less">
  .alp-ext-detail {
    display: flex;
    flex: auto;
    flex-flow: column nowrap;
    min-height: 0;
    padding: 4px 24px 22px;
    gap: 16px;
  }

  .alp-ext-hero {
    display: flex;
    flex: none;
    flex-flow: row nowrap;
    gap: 16px;
    align-items: center;
    padding-bottom: 16px;
    border-bottom: 1px solid var(--alp-border-subtle);
  }

  .alp-ext-icon {
    flex: none;
    width: 56px;
    height: 56px;
    border-radius: 14px;
    overflow: hidden;
    background: var(--alp-surface-subtle);
    border: 1px solid var(--alp-border-card);
    box-shadow: var(--alp-shadow-card);
    padding: 4px;
  }

  .alp-ext-info {
    display: flex;
    flex: auto;
    flex-flow: column nowrap;
    gap: 5px;
    min-width: 0;
  }

  .alp-ext-title {
    display: flex;
    flex-flow: row nowrap;
    gap: 6px;
    align-items: center;
    margin: 0;
    font-size: 18px;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: var(--alp-text-primary);

    .name {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    &.disabled {
      opacity: 0.55;
    }

    .official {
      flex: none;
      color: var(--alp-accent);
      display: inline-flex;
      align-items: center;
    }
  }

  .alp-ext-meta {
    display: flex;
    flex-flow: row wrap;
    gap: 8px;
    align-items: center;
    font-size: 12.5px;
    color: var(--alp-text-secondary);

    .version {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 11.5px;
      padding: 1px 7px;
      border-radius: 99px;
      background: var(--alp-surface-subtle);
      color: var(--alp-text-secondary);
    }

    .status {
      flex: none;
      padding: 2px 8px;
      font-size: 11.5px;
      font-weight: 550;
      border-radius: 99px;

      &--enabled {
        color: var(--alp-accent);
        background: var(--alp-accent-soft);
      }

      &--disabled {
        color: var(--alp-text-tertiary);
        background: var(--alp-surface-subtle);
      }
    }

    .error {
      display: inline-flex;
      gap: 4px;
      align-items: center;
      min-width: 0;
      color: #ff453a;

      :global(svg) {
        flex: none;
        width: 15px;
        height: 15px;
      }

      > span {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: 12px;
      }
    }
  }

  .alp-ext-actions {
    display: flex;
    flex: none;
    flex-direction: row;
    gap: 8px;
    margin-left: auto;
  }

  .alp-btn {
    height: 32px;
    min-width: 68px;
    padding: 0 14px;
    border-radius: 8px;
    border: 1px solid var(--alp-border-card);
    background: var(--alp-surface-card);
    color: var(--alp-text-primary);
    font-family: inherit;
    font-size: 13px;
    font-weight: 550;
    cursor: pointer;
    box-shadow: var(--alp-shadow-card);
    transition:
      background-color 140ms ease,
      border-color 140ms ease,
      color 140ms ease,
      transform 110ms ease;

    &:hover {
      background: var(--alp-surface-subtle);
    }

    &:active {
      transform: scale(0.97);
    }

    &.primary {
      background: var(--alp-accent);
      border-color: var(--alp-accent);
      color: #ffffff;

      &:hover {
        filter: brightness(1.06);
      }
    }

    &.danger:hover {
      color: #ff453a;
      border-color: rgba(255, 69, 58, 0.35);
      background: rgba(255, 69, 58, 0.08);
    }
  }

  .alp-ext-body {
    display: flex;
    flex: auto;
    flex-flow: row nowrap;
    gap: 20px;
    min-height: 0;
  }

  .alp-ext-left {
    position: relative;
    display: flex;
    flex: auto;
    flex-flow: column nowrap;
    min-width: 0;
    gap: 14px;
  }

  .alp-ext-tabs {
    display: flex;
    align-items: center;
  }

  .alp-ext-content {
    display: flex;
    flex: auto;
    flex-flow: column nowrap;
    min-height: 0;
    overflow: hidden;
  }
</style>
