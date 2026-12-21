<script lang="ts">
  import { t } from '@/plugins/i18n'
  import { showMusicComment } from '@/modules/player/store/actions'
</script>

<button
  type="button"
  class="alp-icon-btn"
  onclick={showMusicComment}
  aria-label={$t('music_comment_btn')}
  title={$t('music_comment_btn')}
>
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z" />
  </svg>
</button>

<style lang="less">
  .alp-icon-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    padding: 0;
    border: none;
    border-radius: 7px;
    background: transparent;
    color: var(--alp-text-secondary);
    cursor: pointer;
    transition: background 150ms ease, color 150ms ease, transform 120ms ease;

    svg {
      width: 16.5px;
      height: 16.5px;
    }

    &:hover {
      background: var(--alp-sidebar-hover);
      color: var(--alp-text-primary);
    }

    &:active {
      transform: scale(0.92);
    }
  }
</style>
