// Renders the docs site onto the shell's mount element: one router built
// from the discovered page list. The shell marker `data-site-root` records
// where this copy sits relative to the site root, so the same build works at
// a domain root or any subpath; the router reads its base from it at runtime.
import { createRouter } from '@solidjs/router'
import { type JSX, render } from '@solidjs/web'
import type { Component } from 'solid-js'
import { createComponent } from 'solid-js'
import { contentHistory } from './content-history'
import { createMdxTags } from './mdx-tags'
import type { Page } from './pages'
import { SiteLayout } from './site-layout'

/** A compiled MDX page: what `import ... from './pages/x.mdx'` returns. */
export type PageContent = Component<{ components?: Record<string, Component<never>> }>

/** A discovered page paired with its compiled MDX content. */
export interface SitePage extends Page {
  readonly content: PageContent
}

/** The app's inputs to the site kit: everything page-specific lives here. */
export interface SiteDefinition {
  /** Product name; joined with page titles for the document title. */
  readonly title: string
  /** Published package version the docs describe. */
  readonly version: string
  /** Brand mark shown beside the title in the header, relative to the deployed site root. */
  readonly logoPath: string
  /** Path of the page also served at the site root. */
  readonly homePath: string
  /** Every discovered page, sorted by `order`. */
  readonly pages: readonly SitePage[]
}

function Article(props: { children: JSX.Element }) {
  return <article>{props.children}</article>
}

/**
 * Mount the site: mount point from `data-site-root`, `explicitLinks` on so
 * only `link`-marked anchors navigate client-side, one route per page, the
 * home page aliased at `/`, and a not-found catch-all. The base goes to the
 * router decoded — it re-encodes route patterns itself — while `root` stays
 * encoded for building link targets. The one place the router compares the
 * base literally, its click claim, is covered by SiteLayout's own listener.
 */
export function renderSite(mount: HTMLElement, site: SiteDefinition): void {
  const root = new URL(mount.dataset.siteRoot ?? './', window.location.href)
  let base = root.pathname
  try {
    base = decodeURIComponent(root.pathname)
  } catch {
    // A malformed escape can't be a mount point the browser produced.
  }
  const routes = [
    ...site.pages.map((page) => ({
      path: page.path === site.homePath ? ['/', page.path] : page.path,
      // A fresh tag map per route mount keeps per-page counters — the code
      // region numbering — page-local.
      component: () => (
        <Article>{createComponent(page.content, { components: createMdxTags(root) })}</Article>
      ),
    })),
    {
      path: '*rest',
      component: () => (
        <Article>
          <h1>Page not found</h1>
          <p>
            That address has no page.{' '}
            <a href={root.pathname} link>
              Back to the docs home page
            </a>
          </p>
        </Article>
      ),
    },
  ]
  // `contentHistory` keeps article scroll positions per history entry — the
  // window never scrolls, so the router's own (window-based) restoration has
  // nothing to do and stays off by default once a history is supplied.
  const Router = createRouter({ base, explicitLinks: true, routes, history: contentHistory(mount) })
  render(
    () => (
      <Router>
        {(props) => (
          <SiteLayout site={site} root={root}>
            {props.children}
          </SiteLayout>
        )}
      </Router>
    ),
    mount,
  )
}
