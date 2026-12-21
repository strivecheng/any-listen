<script lang="ts">
  import { t } from '@/plugins/i18n'
  import { verticalScrollbar } from '@/shared/compositions/verticalScrollbar.svelte'
  import { EXTENSION_ENGINE } from '@any-listen/common/constants'
  import { openUrl } from '@/shared/ipc/app'
  import { dateFormat } from '@/shared'

  let {
    ext,
    localExt,
  }: {
    ext: AnyListen.Extension.Extension | AnyListen.IPCExtension.RemoteOnlineDetail
    localExt?: AnyListen.Extension.Extension
  } = $props()
</script>

<aside class="alp-ext-aside">
  <div class="alp-ext-aside__content" {@attach verticalScrollbar({ offset: '0' })}>
    <div class="meta-item">
      <span class="meta-label">{$t('extension.id')}</span>
      <span class="meta-value meta-id">{ext.id}</span>
    </div>
    {#if ext.license}
      <div class="meta-item">
        <span class="meta-label">{$t('extension.license')}</span>
        <span class="meta-value">{ext.license}</span>
      </div>
    {/if}
    {#if ext.target_engine}
      <div class="meta-item">
        <span class="meta-label">{$t('extension.target_engine')}</span>
        <span class="meta-value">
          {$t('extension.target_engine_val', { target: ext.target_engine, current: EXTENSION_ENGINE })}
        </span>
      </div>
    {/if}
    {#if localExt}
      <div class="meta-item">
        <span class="meta-label">{$t('extension.load_timestamp')}</span>
        <span class="meta-value">{localExt.loaded ? `${localExt.loadTimestamp}ms` : '-'}</span>
      </div>
      <div class="meta-item">
        <span class="meta-label">{$t('extension.install_updated_timestamp')}</span>
        <span class="meta-value">{dateFormat(localExt.updatedTimestamp || localExt.installedTimestamp, 'Y-M-D h:m:s')}</span>
      </div>
    {/if}

    {#if 'create_timestamp' in ext}
      <div class="meta-item">
        <span class="meta-label">{$t('extension.create_timestamp')}</span>
        <span class="meta-value">{dateFormat(ext.create_timestamp, 'Y-M-D h:m:s')}</span>
      </div>
      <div class="meta-item">
        <span class="meta-label">{$t('extension.updated_timestamp')}</span>
        <span class="meta-value">{dateFormat(ext.update_timestamp, 'Y-M-D h:m:s')}</span>
      </div>
    {/if}

    {#if ext.homepage}
      <div class="meta-item">
        <span class="meta-label">{$t('extension.links')}</span>
        <button
          type="button"
          class="meta-link"
          onclick={() => {
            void openUrl(ext.homepage!)
          }}
        >
          <span>{$t('extension.homepage')}</span>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M6 4h6v6M12 4 4.5 11.5" />
          </svg>
        </button>
      </div>
    {/if}
  </div>
</aside>

<style lang="less">
  .alp-ext-aside {
    position: relative;
    display: flex;
    flex: none;
    width: 224px;
    min-height: 0;
    overflow: hidden;
    border-radius: 12px;
    background: var(--alp-surface-subtle);
    border: 1px solid var(--alp-border-subtle);

    &__content {
      display: flex;
      flex: auto;
      flex-flow: column nowrap;
      padding: 12px 14px;
    }
  }

  .meta-item {
    display: flex;
    flex-flow: column nowrap;
    gap: 3px;
    padding: 8px 0;
    border-bottom: 1px solid var(--alp-border-subtle);

    &:first-child {
      padding-top: 2px;
    }

    &:last-child {
      padding-bottom: 2px;
      border-bottom: none;
    }
  }

  .meta-label {
    font-size: 11px;
    font-weight: 550;
    color: var(--alp-text-tertiary);
  }

  .meta-value {
    font-size: 12.5px;
    color: var(--alp-text-primary);
    word-break: break-all;
    line-height: 1.4;
  }

  .meta-id {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 12px;
    color: var(--alp-text-secondary);
  }

  .meta-link {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    align-self: flex-start;
    margin-top: 2px;
    padding: 4px 10px;
    border: none;
    border-radius: 99px;
    background: var(--alp-accent-soft);
    color: var(--alp-accent);
    font-family: inherit;
    font-size: 12px;
    font-weight: 550;
    cursor: pointer;
    transition: filter 120ms ease;

    svg {
      width: 12px;
      height: 12px;
    }

    &:hover {
      filter: brightness(0.95);
    }
  }
</style>
