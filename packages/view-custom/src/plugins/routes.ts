import type { ComponentProps } from 'svelte'

import type Router from '@/plugins/svelte-spa-router/Router.svelte'
import Extenstion from '@/views/Extenstion/index.svelte'
import Library from '@/views/Library/index.svelte'
import Online from '@/views/Online/index.svelte'
import SonglistDetail from '@/views/Online/Songlist/detail/Detail.svelte'
import TopSongsDetail from '@/views/Online/TopSongs/detail/Detail.svelte'
import Search from '@/views/Search/index.svelte'
import Setting from '@/views/Setting/index.svelte'
import Home from '@custom/views/Home.svelte'
import Stats from '@custom/views/Stats.svelte'

const routes: ComponentProps<typeof Router>['routes'] = {
  '/': Home,
  '/home': Home,
  '/stats': Stats,
  '/online': Online,
  '/online/songlist': SonglistDetail,
  '/online/topSongs': TopSongsDetail,
  '/library': Library,
  '/songList/list': Search,
  '/songList/detail': Search,
  '/topSongs': Search,
  '/list': Search,
  '/download': Search,
  '/settings': Setting,
  '/extenstion': Extenstion,
  '*': Home,
}

export default routes

export {
  getLocation,
  link,
  location,
  push,
  query,
  replace,
  buildQueryParams,
  type Params,
} from '@/plugins/svelte-spa-router/navigator'
