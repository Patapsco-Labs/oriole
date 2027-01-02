import { generateHydrationScript } from '@solidjs/web'
import type { Plugin } from 'vite'

interface Fixture {
  /** The fixture name passed to hydrateBlockedInlineStyles. */
  name: string
  /** Built CSS filename in packages/oriole/dist. */
  stylesheet: string
  render: (url: URL, root: string) => string | Promise<string>
  /** A Vite module URL or a function returning compiled JavaScript. */
  client: string | ((url: URL, root: string) => string | Promise<string>)
}

/** Serve a component's SSR markup and hydration module with inline styles blocked. */
export function blockedInlineStylesFixture(fixture: Fixture): Plugin {
  const pagePath = `/__${fixture.name}`
  const clientPath = `${pagePath}-client`
  return {
    name: `blocked-inline-styles:${fixture.name}`,
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        const url = new URL(request.originalUrl ?? request.url ?? '/', 'http://localhost')
        const root = server.config.root
        try {
          if (url.pathname === pagePath) {
            const markup = await fixture.render(url, root)
            const document =
              `<!doctype html><html lang="en"><head><title>${fixture.name}</title><link rel="stylesheet" href="/packages/tokens/dist/tokens.css?direct"><link rel="stylesheet" href="/packages/oriole/dist/${fixture.stylesheet}?direct">` +
              generateHydrationScript({ eventNames: [] }) +
              `</head><body><div id="policy-probe" style="display:none">CSP probe</div><div id="app">${markup}</div></body></html>`
            response.setHeader('Content-Type', 'text/html; charset=utf-8')
            response.setHeader('Content-Security-Policy', "style-src-attr 'none'")
            response.end(document)
          } else if (url.pathname === clientPath) {
            if (typeof fixture.client === 'string') {
              response.statusCode = 302
              response.setHeader('Location', fixture.client)
              response.end()
            } else {
              const source = await fixture.client(url, root)
              response.setHeader('Content-Type', 'text/javascript; charset=utf-8')
              response.end(source)
            }
          } else {
            next()
          }
        } catch (error) {
          next(error)
        }
      })
    },
  }
}

interface FixtureFrame {
  doc: Document
  win: Window
  app: HTMLElement
}

interface FrameOptions {
  name: string
  query?: Record<string, string>
  onCleanup: (cleanup: () => void) => void
}

function load(element: HTMLIFrameElement | HTMLScriptElement, src: string, parent: Node) {
  return new Promise<void>((resolve, reject) => {
    element.onload = () => resolve()
    element.onerror = () => reject(new Error(`Failed to load ${src}`))
    element.src = src
    parent.appendChild(element)
  })
}

function getSsrRoot(doc: Document, name: string) {
  const app = doc.getElementById('app')
  if (!app || app.dataset.hydrated !== undefined) {
    throw new Error(`${name}: expected an unhydrated fixture root`)
  }
  return app
}

/** Load an SSR frame, verify its policy, and hydrate it after optional SSR assertions. */
export function hydrateBlockedInlineStyles(options: FrameOptions): Promise<FixtureFrame>
/** Return the hydrated frame and the snapshot captured before loading its client module. */
export function hydrateBlockedInlineStyles<T>(
  options: FrameOptions,
  beforeHydrate: (frame: FixtureFrame) => T | Promise<T>,
): Promise<FixtureFrame & { beforeHydration: T }>
export async function hydrateBlockedInlineStyles<T>(
  options: FrameOptions,
  beforeHydrate?: (frame: FixtureFrame) => T | Promise<T>,
) {
  const frame = document.createElement('iframe')
  options.onCleanup(() => frame.remove())
  const query = new URLSearchParams(options.query).toString()
  const suffix = query ? `?${query}` : ''
  const path = `/__${options.name}`
  await load(frame, `${path}${suffix}`, document.body)
  const doc = frame.contentDocument
  const win = frame.contentWindow
  if (!doc || !win) throw new Error(`${options.name}: fixture frame unavailable`)

  // The style-attribute policy is actually enforced: the probe's inline
  // display:none is blocked, so it computes to block.
  const probe = doc.getElementById('policy-probe')
  if (!probe || win.getComputedStyle(probe).display !== 'block') {
    throw new Error(`${options.name}: inline style policy probe failed`)
  }
  const app = getSsrRoot(doc, options.name)
  const beforeHydration = await beforeHydrate?.({ doc, win, app })

  const script = doc.createElement('script')
  script.type = 'module'
  await load(script, `${path}-client${suffix}`, doc.body)
  if (app.dataset.hydrated !== 'true') {
    throw new Error(`${options.name}: client module did not mark the frame hydrated`)
  }
  return { doc, win, app, beforeHydration }
}
