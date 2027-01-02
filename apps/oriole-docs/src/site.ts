// The app's site definition: the only module that touches page content. The
// page list comes from `virtual:docs-pages` (the same `readPages` the build
// plugin uses to copy shells), paired here with lazy MDX module thunks — each
// page's code ships as its own chunk, loaded on first navigation.

import pages from 'virtual:docs-pages'
import oriolePackage from '@patapsco/oriole/package.json'
import type { PageContent, SiteDefinition } from './site-kit/site-router'

const content = import.meta.glob<{ default: PageContent }>('./pages/**/*.mdx')

/** Everything the site kit needs to render this site. */
export const site: SiteDefinition = {
  title: 'Oriole',
  logoPath: 'favicon.svg',
  version: oriolePackage.version,
  homePath: '/components/button/',
  pages: pages.map((page) => {
    const load = content[`./pages${page.path.slice(0, -1)}.mdx`]
    if (!load) throw new Error(`no MDX module globbed for ${page.path}`)
    return { ...page, load }
  }),
}
