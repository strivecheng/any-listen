<script lang="ts">
  import Modal from '@/components/material/Modal.svelte'
  import {
    getAvailableSonglistSources,
    importOnlinePlaylistToLove,
    parsePlaylistInput,
    pickPreferredSonglistSource,
    type PlaylistImportResult,
    type SonglistSourceOption,
  } from '@custom/bridge'

  let {
    visible = $bindable(false),
    onimported,
  }: {
    visible: boolean
    onimported?: (res: PlaylistImportResult) => void
  } = $props()

  let inputText = $state('')
  let selectedSId = $state('')
  let loading = $state(false)
  let errorMsg = $state('')
  let result = $state<PlaylistImportResult | null>(null)
  let sources = $state<SonglistSourceOption[]>([])

  $effect(() => {
    if (visible) {
      sources = getAvailableSonglistSources()
      errorMsg = ''
      result = null
      if (!selectedSId && sources.length) {
        const preferred = pickPreferredSonglistSource(sources, 'wy')
        selectedSId = preferred?.sId ?? sources[0].sId
      }
    }
  })

  const handleInputChange = () => {
    errorMsg = ''
    result = null
    const { platformHint } = parsePlaylistInput(inputText)
    if (platformHint && sources.length) {
      const preferred = pickPreferredSonglistSource(sources, platformHint)
      if (preferred) selectedSId = preferred.sId
    }
  }

  const handleImport = async () => {
    if (loading) return
    errorMsg = ''
    result = null
    const trimmed = inputText.trim()
    if (!trimmed) {
      errorMsg = '请先粘贴网易云或其他平台的歌单链接 / ID'
      return
    }
    loading = true
    try {
      const source = sources.find((s) => s.sId === selectedSId) ?? null
      const res = await importOnlinePlaylistToLove(trimmed, source)
      result = res
      onimported?.(res)
    } catch (err) {
      errorMsg = err instanceof Error ? err.message : '歌单解析或导入失败，请检查扩展源是否正常'
    } finally {
      loading = false
    }
  }
</script>

<Modal bind:visible teleport="#root" width="520px" maxwidth="92vw">
  <div class="alp-import-modal">
    <div class="alp-import-head">
      <h3>导入在线歌单到「我喜欢的」</h3>
      <p>粘贴网易云音乐等歌单分享链接或歌单 ID，将自动解析全部曲目并与现有收藏去重合并。</p>
    </div>

    <div class="alp-import-field">
      <label for="alp-import-url">歌单链接或 ID</label>
      <input
        id="alp-import-url"
        type="text"
        bind:value={inputText}
        oninput={handleInputChange}
        placeholder="粘贴歌单分享链接（例如含 ?id=33785951）或直接输入纯数字 ID"
        disabled={loading}
      />
    </div>

    <div class="alp-import-field">
      <label for="alp-import-source">解析音源扩展</label>
      {#if sources.length}
        <select id="alp-import-source" bind:value={selectedSId} disabled={loading}>
          {#each sources as src (src.sId)}
            <option value={src.sId}>{src.name}</option>
          {/each}
        </select>
      {:else}
        <div class="alp-import-warn">
          未检测到已启用的在线歌单扩展源，请先前往「扩展管理」启用网易云等在线音源扩展。
        </div>
      {/if}
    </div>

    {#if errorMsg}
      <div class="alp-import-error">{errorMsg}</div>
    {/if}

    {#if result}
      <div class="alp-import-success">
        已通过「{result.sourceName}」解析 <strong>{result.totalFetched}</strong> 首曲目：新增
        <strong>{result.addedCount}</strong> 首到「我喜欢的」，自动跳过
        <strong>{result.skippedDuplicateCount}</strong> 首重复曲目。
      </div>
    {/if}

    <div class="alp-import-actions">
      <button
        type="button"
        class="alp-btn-ghost"
        disabled={loading}
        onclick={() => {
          visible = false
        }}
      >
        关闭
      </button>
      <button
        type="button"
        class="alp-btn-primary"
        disabled={loading || !sources.length || !inputText.trim()}
        onclick={handleImport}
      >
        {#if loading}
          正在解析并去重导入...
        {:else}
          识别并去重导入
        {/if}
      </button>
    </div>
  </div>
</Modal>

<style lang="less">
  .alp-import-modal {
    padding: 24px 26px 22px;
    display: flex;
    flex-direction: column;
    gap: 16px;
    color: var(--alp-text-primary);
  }

  .alp-import-head {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding-right: 28px;

    h3 {
      margin: 0;
      font-size: 17px;
      font-weight: 700;
      letter-spacing: -0.01em;
    }

    p {
      margin: 0;
      font-size: 13px;
      line-height: 1.5;
      color: var(--alp-text-secondary);
    }
  }

  .alp-import-field {
    display: flex;
    flex-direction: column;
    gap: 6px;

    label {
      font-size: 12.5px;
      font-weight: 600;
      color: var(--alp-text-secondary);
    }

    input,
    select {
      width: 100%;
      height: 38px;
      padding: 0 12px;
      border-radius: 9px;
      border: 1px solid var(--alp-border-card);
      background: var(--alp-surface-input);
      color: var(--alp-text-primary);
      font-family: inherit;
      font-size: 13.5px;
      outline: none;
      transition:
        border-color 140ms ease,
        box-shadow 140ms ease;

      &:focus {
        border-color: var(--alp-accent);
        box-shadow: 0 0 0 3px var(--alp-accent-ring);
      }
    }
  }

  .alp-import-warn,
  .alp-import-error,
  .alp-import-success {
    padding: 10px 12px;
    border-radius: 9px;
    font-size: 12.5px;
    line-height: 1.5;
  }

  .alp-import-warn {
    background: rgba(245, 158, 11, 0.12);
    color: #b45309;
  }

  .alp-import-error {
    background: rgba(255, 59, 48, 0.1);
    color: #e02424;
  }

  .alp-import-success {
    background: color-mix(in srgb, var(--alp-accent) 10%, transparent);
    color: var(--alp-text-primary);
    border: 1px solid color-mix(in srgb, var(--alp-accent) 24%, transparent);
  }

  .alp-import-actions {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
    margin-top: 4px;
  }

  .alp-btn-ghost,
  .alp-btn-primary {
    height: 36px;
    padding: 0 18px;
    border-radius: 9px;
    font-family: inherit;
    font-size: 13.5px;
    font-weight: 600;
    cursor: pointer;
    transition:
      background-color 120ms ease,
      opacity 120ms ease;

    &:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }
  }

  .alp-btn-ghost {
    border: 1px solid var(--alp-border-card);
    background: var(--alp-surface-card);
    color: var(--alp-text-primary);

    &:hover:not(:disabled) {
      background: var(--alp-sidebar-hover);
    }
  }

  .alp-btn-primary {
    border: none;
    background: var(--alp-accent);
    color: #fff;

    &:hover:not(:disabled) {
      background: var(--alp-accent-hover);
    }
  }
</style>
