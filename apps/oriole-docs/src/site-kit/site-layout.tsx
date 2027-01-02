// The site frame around the routed article: skip link, fixed header with
// the preference switches, the Pages sidebar (Collapsible per category, one
// page list per group) and the "On this page" column. The Router's render
// prop mounts it once, so it owns the persistent pieces — document title,
// heading focus on page change, menu state — while `props.children` swaps.
import { Button } from '@patapsco/oriole/button'
import { Collapsible } from '@patapsco/oriole/collapsible'
import { Divider } from '@patapsco/oriole/divider'
import type { IconData } from '@patapsco/oriole/icon'
import { Switch } from '@patapsco/oriole/switch'
import { useLocation, useNavigate } from '@solidjs/router'
import type { JSX } from '@solidjs/web'
import {
  createEffect,
  createMemo,
  createSignal,
  Errored,
  For,
  Loading,
  onSettled,
  Show,
} from 'solid-js'
import { bindEncodedLinks, isPlainClick } from './encoded-links'
import { articleHeadings, type Heading } from './headings'
import './layout.css'
import { getPreference, setPreference } from './preferences'
import type { SiteDefinition, SitePage } from './site-router'

const menuIcon: IconData = [
  ['path', { d: 'M9 6H21M9 12H21M9 18H21' }],
  ['rect', { x: 3, y: 4.5, width: 3, height: 3, fill: 'currentColor', stroke: 'none' }],
  ['rect', { x: 3, y: 10.5, width: 3, height: 3, fill: 'currentColor', stroke: 'none' }],
  ['rect', { x: 3, y: 16.5, width: 3, height: 3, fill: 'currentColor', stroke: 'none' }],
]

/** `location.hash` decoded for `getElementById`, or undefined when it isn't a usable fragment. */
function fragmentId(hash: string): string | undefined {
  if (!hash.startsWith('#')) return undefined
  try {
    return decodeURIComponent(hash.slice(1))
  } catch {
    return undefined
  }
}

/** The frame every docs page sits in. `root` is the site's mount URL, encoded. */
export function SiteLayout(props: {
  readonly site: SiteDefinition
  readonly root: URL
  readonly children: JSX.Element
}) {
  const location = useLocation()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = createSignal(false)
  const [openGroups, setOpenGroups] = createSignal<ReadonlySet<string>>(new Set())
  const [headings, setHeadings] = createSignal<readonly Heading[]>([])
  // h2 and deeper only: the h1 is the page title, not a section.
  const sections = createMemo(() => headings().filter((heading) => heading.level > 1))
  const [theme, setTheme] = createSignal(getPreference('theme') ?? 'dark')
  const [density, setDensity] = createSignal(getPreference('density') ?? 'compact')
  let main: HTMLElement | undefined
  let header: HTMLElement | undefined
  let menuButton: HTMLButtonElement | undefined

  // Anchor offsets and sticky tops read the real header height — density
  // changes and font metrics can move it off the navbar token.
  const setHeaderHeight = () => {
    if (header)
      document.documentElement.style.setProperty(
        '--docs-header-height',
        `${header.getBoundingClientRect().height}px`,
      )
  }

  // Encoded, mount-aware pathname for a page's site-root-relative path.
  const pagePathname = (path: string) => new URL(path.slice(1), props.root).pathname
  // Match `location.pathname` (encoded) against page addresses without
  // requiring the trailing slash the authored paths carry.
  const normalize = (pathname: string) => pathname.replace(/\/$/, '') || '/'
  const homePath = createMemo(() =>
    props.site.pages.find((page) => page.path === props.site.homePath),
  )
  const currentPage = createMemo(() => {
    const pathname = normalize(location.pathname)
    return (
      props.site.pages.find((page) => normalize(pagePathname(page.path)) === pathname) ??
      (pathname === normalize(props.root.pathname) ? homePath() : undefined)
    )
  })
  const groups = createMemo(() => {
    const byCategory = new Map<string, SitePage[]>()
    for (const page of props.site.pages) {
      const list = byCategory.get(page.category)
      if (list) list.push(page)
      else byCategory.set(page.category, [page])
    }
    return [...byCategory].map(([category, pages]) => ({ category, pages }))
  })

  const closeMenu = () => setMenuOpen(false)
  const restoreMenu = () => {
    setMenuOpen(false)
    menuButton?.focus()
  }

  const pathname = createMemo(() => normalize(location.pathname))
  createEffect(
    () => pathname(),
    (_current, previous) => {
      const page = currentPage()
      document.title = `${page?.title ?? 'Page not found'} | ${props.site.title}`
      closeMenu()
      // Navigation adds the current page's category without dropping the
      // groups the reader opened — closing stays a manual act.
      if (page)
        setOpenGroups((previous) =>
          previous.has(page.category) ? previous : new Set([...previous, page.category]),
        )
      const article = main?.querySelector('article')
      const list = article instanceof HTMLElement ? articleHeadings(article) : []
      setHeadings(list)
      if (previous === undefined) {
        setHeaderHeight()
        // Generated ids did not exist when the browser tried the fragment,
        // so a deep link needs a second pass once they are assigned.
        const id = fragmentId(location.hash)
        if (id) document.getElementById(id)?.scrollIntoView()
        return
      }
      const heading = article?.querySelector('h1')
      if (heading instanceof HTMLElement) {
        heading.setAttribute('tabindex', '-1')
        heading.focus({ preventScroll: true })
      }
    },
  )

  // Escape closes an open mobile disclosure and returns focus to its button.
  // Encoded mounts additionally need `bindEncodedLinks`: the router's own
  // claim never fires there and links would fall through to a full reload.
  onSettled(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && menuOpen()) restoreMenu()
    }
    document.addEventListener('keydown', onKeyDown)
    const unbind = bindEncodedLinks(props.root, navigate)
    setHeaderHeight()
    // Router 2 only records positions on scroll events. Seed a fresh arrival
    // so Back can restore it even if the reader never scrolls. On reload
    // or a document traversal, let the router restore its saved position.
    const [arrival] = performance.getEntriesByType('navigation')
    if (arrival instanceof PerformanceNavigationTiming && arrival.type === 'navigate') {
      window.dispatchEvent(new Event('scroll'))
    }
    const observer = header ? new ResizeObserver(setHeaderHeight) : undefined
    if (observer && header) observer.observe(header)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      unbind?.()
      observer?.disconnect()
      document.documentElement.style.removeProperty('--docs-header-height')
    }
  })

  return (
    <>
      <a href="#main-content" data-docs-skip>
        Skip to content
      </a>
      <header data-docs-header ref={(el) => (header = el)}>
        <span data-docs-menu>
          <Button
            type="button"
            variant="minimal"
            iconOnly
            aria-label="Menu"
            aria-controls="docs-pages"
            aria-expanded={menuOpen() ? 'true' : 'false'}
            startIcon={menuIcon}
            onClick={() => setMenuOpen(!menuOpen())}
            ref={(el) => (menuButton = el)}
          />
        </span>
        <b>
          <img src={new URL(props.site.logoPath, props.root).href} alt="" />
          {props.site.title}
        </b>
        <span data-docs-version>v{props.site.version}</span>
        <Divider orientation="vertical" />
        <Switch
          checked={theme() === 'light'}
          onCheckedChange={(checked) => {
            const value = checked ? 'light' : 'dark'
            setPreference('theme', value)
            setTheme(value)
          }}
        >
          Light
        </Switch>
        <Switch
          checked={density() === 'comfortable'}
          onCheckedChange={(checked) => {
            const value = checked ? 'comfortable' : 'compact'
            setPreference('density', value)
            setDensity(value)
          }}
        >
          Comfortable
        </Switch>
      </header>
      <div data-docs-layout>
        <nav
          aria-label="Pages"
          id="docs-pages"
          data-docs-sidebar
          data-open={menuOpen() || undefined}
        >
          <For each={groups()}>
            {(group) => (
              <Collapsible
                trigger={group.category}
                open={openGroups().has(group.category)}
                onOpenChange={(open) => {
                  setOpenGroups((previous) => {
                    const next = new Set(previous)
                    if (open) next.add(group.category)
                    else next.delete(group.category)
                    return next
                  })
                }}
              >
                <For each={group.pages}>
                  {(page) => {
                    const current = () => currentPage() === page
                    return (
                      <a
                        href={pagePathname(page.path)}
                        link
                        aria-current={current() ? 'page' : undefined}
                        onClick={(event) => {
                          // Choosing the page already shown must not remount
                          // it: close the disclosure and hand focus back.
                          // Modifier and non-primary clicks keep the
                          // browser's and the router's defaults.
                          if (!(menuOpen() && current() && isPlainClick(event))) return
                          event.preventDefault()
                          restoreMenu()
                        }}
                      >
                        {page.title}
                      </a>
                    )
                  }}
                </For>
              </Collapsible>
            )}
          </For>
        </nav>
        <main id="main-content" tabindex={-1} ref={(el) => (main = el)}>
          <Errored fallback={<p role="alert">Could not load this page. Reload to try again.</p>}>
            <Loading
              fallback={
                <p role="status" data-docs-loading>
                  Loading documentation...
                </p>
              }
            >
              {props.children}
            </Loading>
          </Errored>
        </main>
        <Show when={sections().length > 0}>
          <nav aria-label="On this page" data-docs-toc>
            <b>On this page</b>
            <For each={sections()}>
              {(heading) => (
                <a href={`#${encodeURIComponent(heading.id)}`} data-level={heading.level}>
                  {heading.text}
                </a>
              )}
            </For>
          </nav>
        </Show>
      </div>
    </>
  )
}
