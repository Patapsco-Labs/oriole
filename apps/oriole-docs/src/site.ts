// The app's site definition: the only module that touches page content. The
// page list comes from `virtual:docs-pages` (the same `readPages` the build
// plugin uses to copy shells), paired here with the eagerly compiled MDX —
// pages are first-load content; only the live examples stay lazy.

import pages from 'virtual:docs-pages'
import oriolePackage from '@patapsco/oriole/package.json'
import type { PageContent, SiteDefinition } from './site-kit/site-router'

const content = import.meta.glob<{ default: PageContent }>('./pages/**/*.mdx', { eager: true })

/** Everything the site kit needs to render this site. */
export const site: SiteDefinition = {
  title: 'Oriole',
  logoPath: 'favicon.svg',
  version: oriolePackage.version,
  homePath: '/components/button/',
  pages: pages.map((page) => {
    const entry = content[`./pages${page.path.slice(0, -1)}.mdx`]
    if (!entry) throw new Error(`no MDX module globbed for ${page.path}`)
    return { ...page, content: entry.default }
  }),
}
