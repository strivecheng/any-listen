<script lang="ts">
  import Icons from '@/components/layout/Icons.svelte'
  import Loading from '@/components/layout/Loading.svelte'
  import Login from '@/views/Login/index.svelte'
  import CustomLayout from '@custom/components/layout/CustomLayout.svelte'
  import { useAppAeady, useShowLogin } from '@custom/bridge'
  import { onMount } from 'svelte'

  const appReady = useAppAeady()
  const showLogin = useShowLogin()

  onMount(() => {
    document.getElementById('root')!.style.display = 'block'
  })
</script>

<div id="container" class="view-container anylisten-custom-root">
  <Icons />
  {#if import.meta.env.VITE_IS_DESKTOP}
    {#if appReady.appAeady}
      <CustomLayout />
    {/if}
  {/if}
  {#if import.meta.env.VITE_IS_WEB}
    {#if appReady.appAeady}
      <CustomLayout />
    {:else}
      <Loading />
    {/if}
    {#if showLogin.showLogin}
      <Login />
    {/if}
  {/if}
</div>
