<script lang="ts">
  import Checkbox from '@/components/base/Checkbox.svelte'
  import { t } from '@/plugins/i18n'

  let {
    multimode,
    picwidth,
    selectall,
    onselectall,
    disabledselect,
  }: {
    multimode: boolean
    selectall: boolean
    picwidth: number
    disabledselect?: boolean
    onselectall: (all: boolean) => void
  } = $props()
</script>

<div class="header alp-list-colhead">
  <div class="num" style={`width:${picwidth}px;`}>
    {#if multimode}
      <Checkbox
        arialabel={$t('select_all')}
        checked={selectall}
        id="music_list_select_all_checkbox"
        disabled={disabledselect}
        onchange={() => {
          onselectall(!selectall)
        }}
      />
    {/if}
  </div>
  <span style="flex: auto;">{$t('music_name')}</span>
  <span style="width: 22%;">{$t('music_singer')}</span>
  <span style="width: 22%;">{$t('music_album')}</span>
  <span style="width: 9%;">{$t('music_time')}</span>
</div>

<style lang="less">
  .alp-list-colhead {
    display: flex;
    flex: none;
    flex-flow: row nowrap;
    gap: 10px;
    align-items: center;
    height: 38px;
    padding: 0 18px;
    border-bottom: 1px solid var(--alp-border-subtle);
    font-size: 13px;
    font-weight: 550;
    color: var(--alp-text-secondary);
    user-select: none;
  }

  .num {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
  }
</style>
