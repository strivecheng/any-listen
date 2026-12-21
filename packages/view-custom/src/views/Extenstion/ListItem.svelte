<script lang="ts">
  import Image from '@/components/base/Image.svelte'
  import SvgIcon from '@/components/base/SvgIcon.svelte'
  import { i18n, t } from '@/plugins/i18n'
  import { extT } from '@/modules/extension/i18n'
  import ActionBtn from '@/views/Extenstion/ActionBtn.svelte'
  import { tooltip } from '@/components/apis/tooltips/attach.svelte'
  import { useExtensionLatestVersion } from '@/modules/extension/reactive.svelte'
  import Btn from '@/components/base/Btn.svelte'
  import { installOrUpdate } from '@/views/Extenstion/shared'

  let { ext, onshowdetail }: { ext: AnyListen.Extension.Extension; onshowdetail: () => void } = $props()
  const latest = $derived(useExtensionLatestVersion(ext.id))
  const version = $derived(/^\d/.test(ext.version) ? `v${ext.version}` : ext.version)
  const grants = $derived(ext.grant.map((g) => ({ id: g, icon: `ext_grant_${g}`, label: i18n.t(`extension__grant_${g}`) })))
</script>

<li class="list-item alp-ext-card" class:disabled={!ext.enabled}>
  <div class="top">
    <Btn link onclick={onshowdetail}>
      <div class="left">
        <Image src={ext.icon} />
      </div>
      <div class="right">
        <div class="title">
          <h3>{ext.name}</h3>
          {#if ext.official}
            <span class="official" aria-label={$t('extension.official')} data-ignore-tip {@attach tooltip()}>
              <SvgIcon name="guarantee" />
            </span>
          {/if}
        </div>
        {#if ext.description}
          <p class="label">{$extT(ext.id, ext.description)}</p>
        {/if}
      </div>
    </Btn>
  </div>
  <div class="footer">
    <div class="left">
      {#if grants.length}
        <div class="grant">
          {#each grants as grant (grant.id)}
            <span class="grant-icon" aria-label={grant.label} data-ignore-tip {@attach tooltip()}>
              <SvgIcon name={grant.icon} />
            </span>
          {/each}
        </div>
      {/if}
      <p class="label">{version}</p>
      {#if ext.author}
        <p class="author">{ext.author}</p>
      {/if}
      {#if ext.loaded}
        <p class="load-time">{ext.loadTimestamp}ms</p>
      {:else if ext.errorMessage}
        <p
          class="load-error"
          aria-label={$t('extension.load_error', { msg: ext.errorMessage })}
          data-ignore-tip
          {@attach tooltip()}
        >
          <SvgIcon name="warning" />
          <span>{ext.errorMessage}</span>
        </p>
      {/if}
    </div>
    <div class="right">
      {#if !latest.val}
        <Btn
          min
          onclick={async () => {
            await installOrUpdate(ext)
          }}
        >
          {$t('extension__action_update')}
        </Btn>
      {/if}
      <ActionBtn {ext} />
    </div>
  </div>
</li>

<style lang="less">
  .alp-ext-card {
    display: flex;
    flex: 1;
    flex-flow: column nowrap;
    justify-content: space-between;
    gap: 10px;
    min-width: 300px;
    height: 112px;
    padding: 12px 14px;
    background: var(--alp-surface-card);
    border: 1px solid var(--alp-border-card);
    border-radius: 14px;
    box-shadow: var(--alp-shadow-card);
    transition:
      background-color 140ms ease,
      box-shadow 140ms ease,
      transform 140ms ease,
      opacity 140ms ease;

    &.disabled {
      opacity: 0.58;
    }

    &:hover {
      background: var(--alp-surface-card-hover);
      box-shadow: var(--alp-shadow-card-hover);
      transform: translateY(-1px);
    }
  }

  .top {
    display: flex;
    flex: 1;
    min-height: 0;

    :global(.btn) {
      display: flex;
      flex-flow: row nowrap;
      gap: 12px;
      align-items: center;
      width: 100%;
      padding: 0;
      color: inherit;
      text-align: left;
    }

    .left {
      flex: none;
      width: 46px;
      height: 46px;
      border-radius: 10px;
      overflow: hidden;
      background: var(--alp-surface-subtle);
      border: 1px solid var(--alp-border-subtle);

      :global(img) {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
    }

    .right {
      display: flex;
      flex: 1;
      flex-flow: column nowrap;
      gap: 3px;
      min-width: 0;

      .title {
        display: flex;
        flex-flow: row nowrap;
        gap: 6px;
        align-items: center;
        justify-content: space-between;
        min-width: 0;

        h3 {
          margin: 0;
          min-width: 0;
          font-size: 14px;
          font-weight: 600;
          color: var(--alp-text-primary);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .official {
          flex: none;
          display: inline-flex;
          align-items: center;
          color: var(--alp-accent);
        }
      }

      .label {
        margin: 0;
        font-size: 12px;
        line-height: 1.4;
        color: var(--alp-text-secondary);
        display: -webkit-box;
        -webkit-line-clamp: 2;
        line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
    }
  }

  .footer {
    display: flex;
    flex: none;
    flex-flow: row nowrap;
    gap: 10px;
    align-items: center;
    justify-content: space-between;
    padding-top: 6px;
    border-top: 1px solid var(--alp-border-subtle);

    .left {
      display: flex;
      flex: 1;
      flex-flow: row nowrap;
      gap: 8px;
      align-items: center;
      min-width: 0;

      .grant {
        display: flex;
        flex: none;
        flex-flow: row nowrap;
        gap: 6px;
        color: var(--alp-text-secondary);

        .grant-icon {
          display: inline-flex;
          align-items: center;
          font-size: 13px;
          opacity: 0.85;
        }
      }

      .label,
      .author,
      .load-time {
        margin: 0;
        font-size: 11.5px;
        color: var(--alp-text-tertiary);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .label,
      .load-time {
        flex: none;
        font-variant-numeric: tabular-nums;
      }

      .load-error {
        margin: 0;
        flex-shrink: 1;
        color: var(--color-font-error);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;

        span {
          font-size: 11.5px;
        }
      }
    }

    .right {
      display: flex;
      flex: none;
      flex-flow: row nowrap;
      gap: 8px;
      align-items: center;
      font-size: 15px;
    }
  }
</style>
