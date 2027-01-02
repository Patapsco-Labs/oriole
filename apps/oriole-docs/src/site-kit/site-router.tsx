// Renders the docs site onto the shell's mount element: one router built
// from the discovered page list. The shell marker `data-site-root` records
// where this copy sits relative to the site root, so the same build works at
// a domain root or any subpath; the router reads its base from it at runtime.
import { createRouter, type RouteDefinition } from '@solidjs/router'
import { type JSX, render } from '@solidjs/web'
import type { Component } from 'solid-js'
import { createComponent, lazy } from 'solid-js'
import { createMdxTags } from './mdx-tags'
import type { Page } from './pages'
import { SiteLayout } from './site-layout'

/** A compiled MDX page: what `import ... from './pages/x.mdx'` returns. */
export type PageContent = Component<{ components?: Record<string, Component<never>> }>

/** A discovered page paired with the thunk that loads its compiled MDX chunk. */
export interface SitePage extends Page {
  /** Resolves the page's compiled MDX module; the router calls it on first navigation. */
  readonly load: () => Promise<{ default: PageContent }>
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
 *
 * Every page but the document's own mounts through `lazy()`, so its chunk
 * loads inside the navigation frame — which the router holds, keeping the
 * previous article on screen until the next one is ready. (Router lazy route
 * children would do this too, but Router 2 double-encodes a non-ASCII base
 * when it re-branches on the resolved children, and the encoded mounts 404.)
 * The document's own page resolves before the router mounts, so its article
 * — generated ids included — already exists when the browser applies the
 * URL fragment or restores a scroll position. Resolves when mounted; the
 * caller turns a rejection into a visible alert.
 */
export async function renderSite(mount: HTMLElement, site: SiteDefinition): Promise<void> {
  const root = new URL(mount.dataset.siteRoot ?? './', window.location.href)
  let base = root.pathname
  try {
    base = decodeURIComponent(root.pathname)
  } catch {
    // A malformed escape can't be a mount point the browser produced.
  }
  // A fresh tag map per route mount keeps per-page counters — the code
  // region numbering — page-local.
  const articleComponent =
    (Content: PageContent): Component =>
    () => <Article>{createComponent(Content, { components: createMdxTags(root) })}</Article>
  const initialPath = window.location.pathname.replace(/\/$/, '')
  const initialPage = site.pages.find(
    (page) =>
      new URL(page.path.slice(1), root).pathname.replace(/\/$/, '') === initialPath ||
      (page.path === site.homePath && root.pathname.replace(/\/$/, '') === initialPath),
  )
  const initialContent = (await initialPage?.load())?.default
  const routes: RouteDefinition[] = [
    ...site.pages.map((page): RouteDefinition => {
      const path = page.path === site.homePath ? ['/', page.path] : page.path
      if (page === initialPage && initialContent) {
        return { path, component: articleComponent(initialContent) }
      }
      return {
        path,
        component: lazy(() =>
          page.load().then(({ default: Content }) => ({ default: articleComponent(Content) })),
        ),
      }
    }),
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
  const Router = createRouter({ base, explicitLinks: true, routes })
  // The static loading status in the shell served its turn once the app's
  // first route is ready to mount.
  mount.replaceChildren()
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
