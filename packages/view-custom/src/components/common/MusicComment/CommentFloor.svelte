<script lang="ts">
  import Image from '@/components/base/Image.svelte'
  import CommentFloor from './CommentFloor.svelte'
  import { t } from '@/plugins/i18n'
  import { dateFormat2 } from '@/shared'

  let { comments = [], nested = false }: { comments?: AnyListen.Resource.MusicCommentItem[]; nested?: boolean } = $props()
</script>

<div class="container" class:reply-floor={nested}>
  <ul>
    {#each comments as item (item.id)}
      <li class="list-item">
        <div class="content">
          <div class="left">
            {#if item.avatar}
              <Image src={item.avatar} />
            {:else}
              <div class="alp-avatar-fallback" aria-hidden="true">
                {(item.userName || '?').slice(0, 1).toUpperCase()}
              </div>
            {/if}
          </div>
          <div class="right">
            <div class="info">
              <div class="base-info">
                <div class="select name">{item.userName}</div>
                <div class="meta-info">
                  {#if item.time}
                    <time class="label">{dateFormat2(item.time)}</time>
                  {/if}
                  {#if item.location}
                    <div class="label">{$t('music_comment.location', { location: item.location })}</div>
                  {/if}
                </div>
              </div>
              {#if item.likedCount != null}
                <div class="likes">
                  <svg
                    class="likes-icon"
                    viewBox="0 0 24 24"
                    width="13"
                    height="13"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.9"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M7 10v12" />
                    <path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" />
                  </svg>
                  <span>{item.likedCount}</span>
                </div>
              {/if}
            </div>
            <p class="select comment-text">{item.text}</p>
            {#if item.images?.length}
              <div class="comment-images">
                {#each item.images as url, index (index)}
                  <Image src={url} />
                {/each}
              </div>
            {/if}
          </div>
        </div>
        {#if item.reply?.length}
          <CommentFloor comments={item.reply} nested={true} />
        {/if}
      </li>
    {/each}
  </ul>
</div>

<style lang="less">
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .list-item {
    border-bottom: 1px solid var(--alp-border-subtle);

    &:last-child {
      border-bottom: none;
    }
  }

  .content {
    display: flex;
    gap: 12px;
    padding: 14px 4px;
    font-size: 13px;
    color: var(--alp-text-primary);
  }

  .left {
    flex: none;
    align-self: flex-start;
    width: 38px;
    height: 38px;
    border-radius: 50%;
    overflow: hidden;
    background: var(--alp-surface-subtle);
    border: 1px solid var(--alp-border-subtle);

    :global(img) {
      width: 100%;
      height: 100%;
      object-fit: cover;
      border-radius: 50%;
    }
  }

  .alp-avatar-fallback {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 14px;
    font-weight: 650;
    color: var(--alp-accent);
    background: var(--alp-accent-soft);
  }

  .right {
    flex: auto;
    min-width: 0;
  }

  .info {
    display: flex;
    flex-flow: row nowrap;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    width: 100%;
    margin-bottom: 6px;
  }

  .base-info {
    display: flex;
    flex: auto;
    flex-flow: column nowrap;
    gap: 2px;
    min-width: 0;
  }

  .name {
    font-size: 13.5px;
    font-weight: 600;
    color: var(--alp-text-primary);
    line-height: 1.3;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .meta-info {
    display: flex;
    flex-flow: row nowrap;
    gap: 10px;
    min-width: 0;
    overflow: hidden;
  }

  .label {
    flex: none;
    font-size: 11.5px;
    color: var(--alp-text-tertiary);
  }

  .likes {
    flex: none;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 3px 8px;
    border-radius: 7px;
    background: var(--alp-surface-subtle);
    border: 1px solid var(--alp-border-subtle);
    font-size: 11.5px;
    font-weight: 550;
    font-variant-numeric: tabular-nums;
    color: var(--alp-text-secondary);
  }

  .likes-icon {
    flex: none;
    color: var(--alp-accent);
  }

  .comment-text {
    margin: 0;
    font-size: 13.5px;
    line-height: 1.62;
    color: var(--alp-text-primary);
    word-break: break-word;
    overflow-wrap: break-word;
    white-space: pre-wrap;
  }

  .comment-images {
    display: flex;
    flex-flow: row wrap;
    gap: 8px;
    margin-top: 8px;

    :global(.img) {
      max-width: 220px;
      border-radius: 8px;
      overflow: hidden;
    }
  }

  .reply-floor {
    margin: 0 0 14px 50px;
    padding: 2px 14px;
    background: var(--alp-surface-subtle);
    border: 1px solid var(--alp-border-subtle);
    border-radius: 10px;

    .content {
      padding: 11px 0;
    }

    .left {
      width: 30px;
      height: 30px;
    }

    .alp-avatar-fallback {
      font-size: 12px;
    }

    .list-item {
      border-bottom-color: var(--alp-border-subtle);
    }
  }
</style>
