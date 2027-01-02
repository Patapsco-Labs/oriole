// Site tests run against the Vite build output on a plain static server, as
// a user would host it: directories resolve to index.html, nothing else is
// synthesized, and the same dist/ is exercised at the root and under a
// subpath mount so absolute-asset assumptions fail.

import { readFileSync, statSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { createRequire } from 'node:module'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { AxeResults } from 'axe-core'
import { type Browser, chromium, type Page } from 'playwright'
import { extractText } from 'unpdf'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { readPages } from '../src/site-kit/page-files'

// The authored pages drive the matrix: adding a page file adds it here.
const pages = readPages(fileURLToPath(new URL('../src/pages/', import.meta.url)))

const dist = fileURLToPath(new URL('../dist/', import.meta.url))

const mime: Record<string, string> = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
}

const spacedMount = '/preview/caf\u00e9 docs/'
const mounts = [spacedMount, '/preview/oriole/', '/']

/** Resolve a request path to a file under dist/ for one mount, or undefined. No SPA fallback. */
function resolveFile(pathname: string): string | undefined {
  for (const mount of mounts) {
    if (mount !== '/' && pathname !== mount.slice(0, -1) && !pathname.startsWith(mount)) continue
    let rel = mount === '/' ? pathname.slice(1) : pathname.slice(mount.length)
    if (rel === '' || rel.endsWith('/')) rel += 'index.html'
    const file = resolve(dist, rel)
    if (file !== dist && !file.startsWith(dist.endsWith(sep) ? dist : dist + sep)) return undefined
    if (!statSync(file, { throwIfNoEntry: false })?.isDirectory()) {
      return statSync(file, { throwIfNoEntry: false })?.isFile() ? file : undefined
    }
    const index = resolve(file, 'index.html')
    return statSync(index, { throwIfNoEntry: false })?.isFile() ? index : undefined
  }
  return undefined
}

let server: Server
let origin: string
let browser: Browser

beforeAll(async () => {
  server = createServer((req, res) => {
    let pathname: string
    try {
      pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname)
    } catch {
      res.writeHead(400).end()
      return
    }
    const file = resolveFile(pathname)
    if (!file) {
      res.writeHead(404).end()
      return
    }
    res.writeHead(200, { 'content-type': mime[extname(file)] ?? 'application/octet-stream' })
    res.end(readFileSync(file))
  })
  await new Promise<void>((resolveListen) => server.listen(0, '127.0.0.1', resolveListen))
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('server did not bind a port')
  origin = `http://127.0.0.1:${address.port}`
  browser = await chromium.launch()
})

afterAll(async () => {
  if (browser) await browser.close()
  if (server) await new Promise<void>((resolveClose) => server.close(() => resolveClose()))
})

type Observed = {
  page: Page
  consoleErrors: string[]
  pageErrors: string[]
  requests: string[]
  failures: string[]
}

async function observe(): Promise<Observed> {
  const page = await browser.newPage()
  const observed: Observed = { page, consoleErrors: [], pageErrors: [], requests: [], failures: [] }
  page.on('console', (message) => {
    if (message.type() === 'error') observed.consoleErrors.push(message.text())
  })
  page.on('pageerror', (error) => observed.pageErrors.push(String(error)))
  page.on('request', (request) => observed.requests.push(request.url()))
  page.on('response', (response) => {
    if (response.status() >= 400) observed.failures.push(`${response.status()} ${response.url()}`)
  })
  page.on('requestfailed', (request) => observed.failures.push(`failed ${request.url()}`))
  return observed
}

async function axeViolations(page: Page): Promise<AxeResults['violations']> {
  const require = createRequire(import.meta.url)
  await page.addScriptTag({ path: require.resolve('axe-core') })
  return page.evaluate(async () => {
    const axe = (window as unknown as { axe: { run: () => Promise<AxeResults> } }).axe
    return (await axe.run()).violations
  })
}

function expectCleanPage(observed: Observed, mountPath: string) {
  expect(observed.pageErrors).toEqual([])
  expect(observed.consoleErrors).toEqual([])
  expect(observed.failures).toEqual([])
  for (const request of observed.requests) {
    expect(request.startsWith(`${origin}${mountPath}`), `request outside mount: ${request}`).toBe(
      true,
    )
  }
}

// The assertions every mount of the built site must satisfy.
async function checkSiteAt(base: string) {
  const mountPath = new URL(base).pathname

  const observed = await observe()
  const { page } = observed

  // Direct address on a plain static server, then refresh.
  const response = await page.goto(`${base}components/button/`)
  expect(response?.status()).toBe(200)
  await page.getByRole('heading', { name: 'Button', level: 1 }).waitFor()
  await page.reload()
  await page.getByRole('heading', { name: 'Button', level: 1 }).waitFor()

  // The site's layer order is declared before Oriole's own layer registers.
  const layers = await page.evaluate(() =>
    [...document.styleSheets].flatMap((sheet) =>
      [...sheet.cssRules].flatMap((rule) => {
        if ('nameList' in rule) return [(rule as CSSLayerStatementRule).nameList.join(',')]
        if (rule instanceof CSSLayerBlockRule) return [`block:${rule.name}`]
        return []
      }),
    ),
  )
  // Vite drops the `@layer docs, oriole;` statement, so the emitted order of
  // the first blocks is what registers docs before oriole.
  const order = layers.indexOf('block:docs')
  expect(order).toBeGreaterThanOrEqual(0)
  expect(layers.indexOf('block:oriole')).toBeGreaterThan(order)

  // The favicon resolves relative to this copy's depth and serves locally.
  expect(
    await page.locator('link[rel="icon"]').evaluate((icon) => (icon as HTMLLinkElement).href),
  ).toBe(`${base}favicon.svg`)
  const icon = await page.request.get(`${base}favicon.svg`)
  expect(icon.status()).toBe(200)
  expect(icon.headers()['content-type']).toContain('image/svg+xml')

  // The header mark is the same deployed favicon asset, decorative (empty
  // alt) and mount-depth-aware like every other site URL.
  const logo = page.getByRole('banner').locator('img')
  await logo.waitFor({ timeout: 2000 })
  await expect
    .poll(() => logo.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0))
    .toBe(true)
  expect(await logo.getAttribute('alt')).toBe('')
  expect(await logo.evaluate((el: HTMLImageElement) => el.src)).toBe(`${base}favicon.svg`)

  // Page content: lede, usage list, example code, props table, links.
  const items = await page.getByRole('listitem').allTextContents()
  expect(items.join(' ')).toContain('primary')
  const code = await page.getByRole('code').allTextContents()
  expect(code.join(' ')).toContain('<Button intent="primary">Save changes</Button>')
  const propsRegion = page.getByRole('region', { name: 'Props' })
  // The props table cells are scoped to their region: Parts and Component
  // variables render tables with the same column roles further down.
  const headers = await propsRegion.getByRole('columnheader').allTextContents()
  expect(headers).toEqual(['Name', 'Type', 'Default', 'Description'])
  const cells = await propsRegion.getByRole('cell').allTextContents()
  expect(cells).toContain('intent')
  expect(cells).toContain('"none" | "primary" | "success" | "warning" | "danger"')
  expect(cells).toContain('"none"')
  expect(cells).toContain('variant')
  expect(cells).toContain('"solid" | "outline" | "minimal"')
  expect(cells).toContain('size')
  expect(cells).toContain('"md" | "lg"')
  expect(cells).toContain('startIcon')
  expect(cells).toContain('endIcon')
  expect(cells).toContain('iconOnly')
  expect(cells).toContain('loading')
  expect(await page.getByRole('link', { name: /button element/i }).getAttribute('href')).toContain(
    'developer.mozilla.org',
  )

  // The fenced code block is a labeled, focusable scroll region carrying the
  // language class remark emits.
  const codeRegion = page.getByRole('region', { name: 'Code example' })
  expect(await codeRegion.locator('code').getAttribute('class')).toBe('language-tsx')

  // The generated Default column is right-aligned by its scoped data attribute.
  expect(
    await propsRegion
      .getByRole('columnheader', { name: 'Default', exact: true })
      .evaluate((el) => getComputedStyle(el).textAlign),
  ).toBe('right')
  expect(
    await propsRegion
      .getByRole('cell', { name: '"none"', exact: true })
      .evaluate((el) => getComputedStyle(el).textAlign),
  ).toBe('right')

  // Tab order from the section link reaches the two focusable scroll regions.
  await page.getByRole('link', { name: 'props table' }).focus()
  await page.keyboard.press('Tab')
  await expect
    .poll(() => page.evaluate(() => document.activeElement?.getAttribute('aria-label')))
    .toBe('Code example')
  await page.keyboard.press('Tab')
  await expect
    .poll(() => page.evaluate(() => document.activeElement?.getAttribute('aria-labelledby')))
    .toBe('props')
  await propsRegion.waitFor()

  // The authored h2 carries the anchor id the section link targets.
  expect(await page.getByRole('heading', { name: 'Props', level: 2 }).getAttribute('id')).toBe(
    'props',
  )

  // The live example is the real story: click and keyboard activation.
  const status = page.getByRole('status')
  const defaultButton = page.getByRole('button', { name: 'Default', exact: true })
  await defaultButton.waitFor()
  expect(await page.getByRole('button', { name: 'Primary', exact: true }).isVisible()).toBe(true)
  await defaultButton.click()
  await expect.poll(() => status.textContent()).toBe('Clicks: 1')
  await defaultButton.focus()
  await page.keyboard.press('Enter')
  await expect.poll(() => status.textContent()).toBe('Clicks: 2')

  // axe in the default (dark) theme and with the light theme set. Durations
  // go to zero first so nothing is measured mid-transition.
  expect(await axeViolations(page)).toEqual([])
  await page.evaluate(() => {
    document.documentElement.style.setProperty('--ptp-duration', '0s')
    document.documentElement.setAttribute('data-ptp-theme', 'light')
  })
  expect(await axeViolations(page)).toEqual([])

  expectCleanPage(observed, mountPath)
  await page.close()

  // The story chunk is lazy; while it is held, the reserved example slot must
  // keep content below from moving when the story lands.
  for (const width of [320, 400, 1440]) {
    const held = await observe()
    await held.page.setViewportSize({ width, height: 800 })
    let releaseStory: (() => void) | undefined
    const storyGate = new Promise<void>((resolve) => {
      releaseStory = resolve
    })
    await held.page.route('**/assets/button-example-*.js', async (route) => {
      await storyGate
      await route.continue()
    })
    try {
      await held.page.goto(`${base}components/button/`, { waitUntil: 'domcontentloaded' })
      await held.page.getByRole('status').waitFor()
      await held.page.evaluate(() => document.fonts.ready)
      const usage = held.page.getByRole('heading', { name: 'Usage', level: 2 })
      const beforeY = await usage.evaluate((el) => el.getBoundingClientRect().top)
      releaseStory?.()
      releaseStory = undefined
      await held.page.getByRole('button', { name: 'Default', exact: true }).waitFor()
      await expect.poll(() => held.page.getByRole('status').textContent()).toBe('Clicks: 0')
      const afterY = await usage.evaluate((el) => el.getBoundingClientRect().top)
      expect(Math.abs(afterY - beforeY)).toBeLessThanOrEqual(1)
    } finally {
      releaseStory?.()
      await held.page.close()
    }
  }

  // The landing address renders the same page.
  const landing = await observe()
  await landing.page.goto(base)
  await landing.page.getByRole('heading', { name: 'Button', level: 1 }).waitFor()
  expect(
    await landing.page
      .locator('link[rel="icon"]')
      .evaluate((icon) => (icon as HTMLLinkElement).href),
  ).toBe(`${base}favicon.svg`)
  expectCleanPage(landing, mountPath)
  await landing.page.close()

  // No page-level horizontal overflow at the supported widths.
  for (const width of [320, 768, 1024, 1440]) {
    const sized = await observe()
    await sized.page.setViewportSize({ width, height: 800 })
    await sized.page.goto(`${base}components/button/`)
    await sized.page.getByRole('heading', { name: 'Button', level: 1 }).waitFor()
    const overflow = await sized.page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow, `horizontal overflow at ${width}px`).toBeLessThanOrEqual(0)
    if (width === 320) {
      // axe at the narrowest viewport, in both themes, with the example
      // settled so its rendered buttons are covered too.
      await sized.page.getByRole('button', { name: 'Default', exact: true }).waitFor()
      expect(await axeViolations(sized.page)).toEqual([])
      await sized.page.evaluate(() => {
        document.documentElement.style.setProperty('--ptp-duration', '0s')
        document.documentElement.setAttribute('data-ptp-theme', 'light')
      })
      expect(await axeViolations(sized.page)).toEqual([])
    }
    await sized.page.close()
  }
}

describe('built site', () => {
  it('serves pages and assets at the domain root', async () => {
    await checkSiteAt(`${origin}/`)
  })

  it('serves pages and assets under a subpath', async () => {
    await checkSiteAt(`${origin}/preview/oriole/`)
  })

  it('serves the landing and Button pages under an encoded mount', async () => {
    const base = new URL(spacedMount, origin)
    const observed = await observe()
    try {
      for (const route of ['', 'components/button/']) {
        const url = new URL(route, base)
        const response = await observed.page.goto(url.href)
        expect(response?.status()).toBe(200)
        await observed.page
          .getByRole('heading', { name: 'Button', level: 1 })
          .waitFor({ timeout: 5000 })
        // Let the lazy example and its fonts finish before leaving this document.
        await observed.page.getByRole('button', { name: 'Default', exact: true }).waitFor()
        await observed.page.evaluate(() => document.fonts.ready)
      }
      expectCleanPage(observed, base.pathname)
    } finally {
      await observed.page.close()
    }
  })

  it('navigates from Install to Button without reloading', async () => {
    const { page } = await observe()
    try {
      await page.goto(`${origin}/preview/oriole/install/`)
      await page.getByRole('heading', { level: 1, name: 'Install' }).waitFor({ timeout: 3000 })
      await page.locator('html').evaluate((el) => el.setAttribute('data-test-document', 'same'))
      await page.getByRole('article').getByRole('link', { name: 'Button' }).click()
      await page.getByRole('heading', { level: 1, name: 'Button' }).waitFor()
      expect(await page.locator('html').getAttribute('data-test-document')).toBe('same')
      expect(new URL(page.url()).pathname).toBe('/preview/oriole/components/button/')
      await expect.poll(() => page.title()).toBe('Button | Oriole')
    } finally {
      await page.close()
    }
  })

  it.each(['/', spacedMount])(
    'keeps the Button to Install to Button round trip in one document at %s',
    async (mount) => {
      const base = new URL(mount, origin)
      const { page } = await observe()
      try {
        await page.goto(new URL('components/button/', base).href)
        await page.getByRole('heading', { level: 1, name: 'Button' }).waitFor({ timeout: 5000 })
        await page.locator('html').evaluate((el) => el.setAttribute('data-test-document', 'same'))
        const sidebar = page.getByRole('navigation', { name: 'Pages' })
        await sidebar.getByRole('button', { name: 'Getting started' }).click()
        await sidebar.getByRole('link', { name: 'Install' }).click()
        await page.getByRole('heading', { level: 1, name: 'Install' }).waitFor({ timeout: 5000 })
        expect(await page.locator('html').getAttribute('data-test-document')).toBe('same')
        await page.getByRole('article').getByRole('link', { name: 'Button', exact: true }).click()
        await page.getByRole('heading', { level: 1, name: 'Button' }).waitFor({ timeout: 5000 })
        expect(await page.locator('html').getAttribute('data-test-document')).toBe('same')
        expect(new URL(page.url()).pathname).toBe(new URL('components/button/', base).pathname)
      } finally {
        await page.close()
      }
    },
  )

  it('opens and closes the mobile menu', async () => {
    const { page } = await observe()
    try {
      await page.setViewportSize({ width: 390, height: 700 })
      await page.goto(`${origin}/components/button/`)
      await page.keyboard.press('Tab')
      const skip = page.getByRole('link', { name: 'Skip to content' })
      expect(await skip.evaluate((el) => el === document.activeElement)).toBe(true)
      // Focused is not enough — the header must not paint over the link at
      // its own position.
      expect(
        await skip.evaluate((el) => {
          const { left, top, width, height } = el.getBoundingClientRect()
          const hit = document.elementFromPoint(left + width / 2, top + height / 2)
          return el.contains(hit)
        }),
      ).toBe(true)
      // The skip link navigates natively: main takes focus, lands below the
      // sticky header, and the disclosure stays shut.
      await page.keyboard.press('Enter')
      const main = page.locator('main#main-content')
      expect(await main.evaluate((el) => el === document.activeElement)).toBe(true)
      const clearOfHeader = await main.evaluate(
        (el) =>
          el.getBoundingClientRect().top >=
          (document.querySelector('[data-docs-header]')?.getBoundingClientRect().bottom ?? 0) - 1,
      )
      expect(clearOfHeader).toBe(true)
      const menu = page.getByRole('button', { name: 'Menu', exact: true })
      const sidebar = page.getByRole('navigation', { name: 'Pages' })
      expect(await menu.getAttribute('aria-expanded')).toBe('false')
      await menu.click({ timeout: 3000 })
      expect(await menu.getAttribute('aria-expanded')).toBe('true')
      await sidebar.getByRole('link', { name: 'Button' }).focus()
      await page.keyboard.press('Escape')
      expect(await menu.getAttribute('aria-expanded')).toBe('false')
      expect(await menu.evaluate((el) => el === document.activeElement)).toBe(true)
      // Choosing the page already shown closes and returns focus.
      await menu.click()
      await sidebar.getByRole('link', { name: 'Button' }).click()
      expect(await menu.getAttribute('aria-expanded')).toBe('false')
      expect(await menu.evaluate((el) => el === document.activeElement)).toBe(true)
      await menu.click()
      await sidebar.getByRole('button', { name: 'Getting started' }).click()
      await sidebar.getByRole('link', { name: 'Install' }).click()
      // The disclosure closes when the lazy page's frame commits.
      await expect.poll(() => menu.getAttribute('aria-expanded')).toBe('false')
      const h1 = page.getByRole('heading', { level: 1, name: 'Install' })
      await expect.poll(() => h1.evaluate((el) => el === document.activeElement)).toBe(true)
    } finally {
      await page.close()
    }
  })

  it('extends the desktop sidebar to the bottom of a short page', async () => {
    const { page } = await observe()
    try {
      await page.setViewportSize({ width: 1280, height: 900 })
      await page.goto(`${origin}/install/`)
      const sidebar = page.getByRole('navigation', { name: 'Pages' })
      await sidebar.getByRole('link', { name: 'Install' }).waitFor()
      const gap = await sidebar.evaluate(
        (el) => window.innerHeight - el.getBoundingClientRect().bottom,
      )
      expect(Math.abs(gap)).toBeLessThanOrEqual(1)
      expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(900)
    } finally {
      await page.close()
    }
  })

  it.each(['PageDown', 'Space', 'End'])(
    'scrolls the document on a fresh load with %s',
    async (key) => {
      const { page } = await observe()
      try {
        await page.setViewportSize({ width: 1280, height: 400 })
        await page.goto(`${origin}/components/button/`)
        await page.getByRole('button', { name: 'Default', exact: true }).waitFor()
        expect(await page.evaluate(() => window.scrollY)).toBe(0)
        await page.keyboard.press(key)
        await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
        if (key === 'End') {
          // End's scroll is animated — poll until it lands on the bottom.
          await expect
            .poll(() =>
              page.evaluate(() =>
                Math.abs(
                  document.documentElement.scrollHeight - window.innerHeight - window.scrollY,
                ),
              ),
            )
            .toBeLessThanOrEqual(1)
        }
      } finally {
        await page.close()
      }
    },
  )

  it('keeps the header pinned while the document and each nav scroll', async () => {
    const { page } = await observe()
    try {
      await page.setViewportSize({ width: 1440, height: 400 })
      await page.goto(`${origin}/components/button/`)
      await page.getByRole('button', { name: 'Default', exact: true }).waitFor()
      const sidebar = page.getByRole('navigation', { name: 'Pages' })
      const toc = page.getByRole('navigation', { name: 'On this page' })
      const header = page.getByRole('banner')
      // Force both nav columns taller than the viewport.
      for (const nav of [sidebar, toc]) {
        await nav.evaluate((el) => {
          const filler = document.createElement('div')
          for (let i = 0; i < 25; i++) {
            const p = document.createElement('p')
            p.textContent = 'Additional sidebar item'
            filler.append(p)
          }
          el.append(filler)
        })
      }
      await page.evaluate(() => window.scrollTo(0, 160))
      expect(await page.evaluate(() => window.scrollY)).toBeGreaterThanOrEqual(159)
      expect(await header.evaluate((el) => el.getBoundingClientRect().top)).toBe(0)
      const headerBottom = await header.evaluate((el) => el.getBoundingClientRect().bottom)
      for (const nav of [sidebar, toc]) {
        expect(await nav.evaluate((el) => el.getBoundingClientRect().top)).toBe(headerBottom)
      }
      // A wheel over each column scrolls that column, never the document.
      for (const nav of [sidebar, toc]) {
        await nav.hover()
        await page.mouse.wheel(0, 160)
        await expect.poll(() => nav.evaluate((el) => el.scrollTop)).toBeGreaterThan(0)
        expect(await page.evaluate(() => window.scrollY)).toBe(160)
      }
    } finally {
      await page.close()
    }
  })

  it('revisits the props section and continues tabbing there', async () => {
    const { page } = await observe()
    try {
      await page.setViewportSize({ width: 800, height: 200 })
      await page.goto(`${origin}/components/button/`)
      await page.getByRole('button', { name: 'Default', exact: true }).waitFor()
      await page.evaluate(() => document.fonts.ready)
      const link = page.getByRole('link', { name: 'props table' })
      const heading = page.getByRole('heading', { name: 'Props', level: 2 })
      const inViewport = () =>
        heading.evaluate((el) => {
          const { top, bottom } = el.getBoundingClientRect()
          return top >= 0 && bottom <= window.innerHeight
        })
      await link.click()
      await expect.poll(() => page.evaluate(() => window.location.hash)).toBe('#props')
      await expect.poll(inViewport).toBe(true)
      await page.evaluate(() => window.scrollTo(0, 0))
      await expect.poll(inViewport).toBe(false)
      await link.click()
      await expect.poll(inViewport).toBe(true)
      await page.keyboard.press('Tab')
      const region = page.getByRole('region', { name: 'Props' })
      await expect
        .poll(() => region.evaluate((el) => el.contains(document.activeElement)))
        .toBe(true)
    } finally {
      await page.close()
    }
  })

  it('renders every page cleanly at each mount, width and theme', {
    timeout: 180_000,
  }, async () => {
    for (const mount of mounts) {
      const base = new URL(mount, origin)
      const mountPath = base.pathname
      for (const info of pages) {
        const pageUrl = new URL(info.path.slice(1), base)
        for (const width of [1440, 390]) {
          const observed = await observe()
          const { page } = observed
          try {
            await page.setViewportSize({ width, height: 800 })
            const response = await page.goto(pageUrl.href)
            expect(response?.status()).toBe(200)
            await page
              .getByRole('heading', { level: 1, name: info.title })
              .waitFor({ timeout: 5000 })
            await expect.poll(() => page.title()).toBe(`${info.title} | Oriole`)

            // Heading ids: every article h1-h6 has a unique id, and the
            // "On this page" column lists the sections (h2+) in order —
            // the h1 is the page title, not a section. Section links are
            // native fragments, so the ids are the public anchor names.
            const headings = await page.evaluate(() =>
              [
                ...document.querySelectorAll(
                  'article h1, article h2, article h3, article h4, article h5, article h6',
                ),
              ].map((h) => ({ id: h.id, level: Number(h.tagName.slice(1)) })),
            )
            for (const heading of headings) expect(heading.id).not.toBe('')
            expect(new Set(headings.map((h) => h.id)).size).toBe(headings.length)
            const toc = await page
              .locator('[data-docs-toc] a')
              .evaluateAll((links) => links.map((a) => a.getAttribute('href')))
            expect(toc).toEqual(
              headings.filter((h) => h.level > 1).map((h) => `#${encodeURIComponent(h.id)}`),
            )

            // Stable across reloads: same authored input, same ids.
            if (mount === mounts[0] && width === 1440) {
              await page.reload()
              await page
                .getByRole('heading', { level: 1, name: info.title })
                .waitFor({ timeout: 5000 })
              expect(
                await page.evaluate(() =>
                  [
                    ...document.querySelectorAll(
                      'article h1, article h2, article h3, article h4, article h5, article h6',
                    ),
                  ].map((h) => h.id),
                ),
              ).toEqual(headings.map((h) => h.id))
            }

            // Link audit: fragments must resolve to real ids (sidebar links
            // count even while the mobile disclosure hides them) and every
            // same-origin document link must serve a file. External links
            // are never requested; expectCleanPage proves none were.
            const audit = await page.evaluate((siteOrigin) => {
              const bad: string[] = []
              const internal = new Set<string>()
              for (const anchor of document.querySelectorAll<HTMLAnchorElement>('a[href]')) {
                const raw = anchor.getAttribute('href') ?? ''
                const fragment = (hash: string, where: string) => {
                  try {
                    if (!document.getElementById(decodeURIComponent(hash.slice(1)))) {
                      bad.push(`${where}: no element for ${hash}`)
                    }
                  } catch {
                    bad.push(`${where}: malformed fragment ${hash}`)
                  }
                }
                if (raw.startsWith('#')) {
                  fragment(raw, raw)
                  continue
                }
                let url: URL
                try {
                  url = new URL(anchor.href)
                } catch {
                  bad.push(`unparseable href ${raw}`)
                  continue
                }
                if (url.origin !== siteOrigin) continue
                if (url.pathname === location.pathname && url.hash) {
                  fragment(url.hash, raw)
                } else {
                  url.hash = ''
                  internal.add(url.href)
                }
              }
              return { bad, internal: [...internal] }
            }, origin)
            expect(audit.bad).toEqual([])
            for (const url of audit.internal) {
              expect((await page.request.get(url)).status(), url).toBe(200)
            }

            // The disclosure hides the sidebar below 680px; its links stay
            // in the DOM for the audit above, and the button reveals them.
            const sidebar = page.getByRole('navigation', { name: 'Pages' })
            if (width < 680) {
              expect(await sidebar.isVisible()).toBe(false)
              await page.getByRole('button', { name: 'Menu', exact: true }).click()
              expect(await sidebar.isVisible()).toBe(true)
              await page.keyboard.press('Escape')
            } else {
              expect(await sidebar.isVisible()).toBe(true)
            }

            // Both themes via the header switch: axe after each toggle.
            // The role target is the hidden input under the control span;
            // a reader presses the label row that wraps it. Durations go to
            // zero first so axe never measures mid-transition colors.
            await page.evaluate(() =>
              document.documentElement.style.setProperty('--ptp-duration', '0s'),
            )
            const light = page.getByRole('switch', { name: 'Light' })
            const lightRow = light.locator('xpath=..')
            await lightRow.click()
            await expect
              .poll(() => page.locator('html').getAttribute('data-ptp-theme'))
              .toBe('light')
            expect(await axeViolations(page)).toEqual([])
            await lightRow.click()
            await expect
              .poll(() => page.locator('html').getAttribute('data-ptp-theme'))
              .toBe('dark')
            expect(await axeViolations(page)).toEqual([])

            expectCleanPage(observed, mountPath)
          } finally {
            await page.close()
          }
        }
      }
    }
  })

  it('restores scroll and selection on history back', async () => {
    const base = new URL(spacedMount, origin)
    const { page } = await observe()
    try {
      await page.setViewportSize({ width: 900, height: 300 })
      await page.goto(new URL('components/button/', base).href)
      await page.getByRole('heading', { level: 1, name: 'Button' }).waitFor({ timeout: 5000 })
      await page.getByRole('button', { name: 'Default', exact: true }).waitFor()
      await page.evaluate(() => window.scrollTo(0, 250))
      // The router captures positions from the scroll event, which dispatches
      // after the script returns — let it land before navigating.
      await page.evaluate(
        () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
      )
      expect(await page.evaluate(() => window.scrollY)).toBeGreaterThanOrEqual(249)
      await page.locator('html').evaluate((el) => el.setAttribute('data-test-document', 'same'))

      // DOM clicks keep the router's and the collapsible's bookkeeping while
      // leaving the outgoing scroll offset untouched for the browser to
      // restore — a locator click would scroll the element into view first.
      const sidebar = page.getByRole('navigation', { name: 'Pages' })
      await sidebar
        .getByRole('button', { name: 'Getting started' })
        .evaluate((el) => (el as HTMLElement).click())
      const install = sidebar.getByRole('link', { name: 'Install' })
      await install.waitFor({ state: 'attached' })
      await install.evaluate((el) => (el as HTMLAnchorElement).click())
      await page.getByRole('heading', { level: 1, name: 'Install' }).waitFor()
      // The marker proves the encoded-mount link navigated without a reload.
      expect(await page.locator('html').getAttribute('data-test-document')).toBe('same')
      expect(await page.evaluate(() => window.scrollY)).toBeLessThanOrEqual(1)
      await expect
        .poll(() =>
          page
            .getByRole('heading', { level: 1, name: 'Install' })
            .evaluate((el) => el === document.activeElement),
        )
        .toBe(true)

      await page.goBack()
      await page.getByRole('heading', { level: 1, name: 'Button' }).waitFor()
      await expect
        .poll(() => page.evaluate(() => window.scrollY))
        .toSatisfy((y) => Math.abs((y as number) - 250) <= 1)
      const current = page.locator('[data-docs-sidebar] a[aria-current="page"]')
      await expect.poll(() => current.textContent()).toBe('Button')
      // The Components group reopens on return, making the current link visible.
      expect(
        await page
          .getByRole('navigation', { name: 'Pages' })
          .getByRole('link', { name: 'Button' })
          .isVisible(),
      ).toBe(true)

      // Forward lands on the Install entry at its own top; back again
      // restores the Button offset a second time.
      await page.goForward()
      await page.getByRole('heading', { level: 1, name: 'Install' }).waitFor()
      await expect
        .poll(() => page.evaluate(() => window.scrollY))
        .toSatisfy((y) => Math.abs(y as number) <= 1)
      await page.goBack()
      await page.getByRole('heading', { level: 1, name: 'Button' }).waitFor()
      await expect
        .poll(() => page.evaluate(() => window.scrollY))
        .toSatisfy((y) => Math.abs((y as number) - 250) <= 1)

      // A section link still behaves natively: hash navigation, native scroll.
      await page.getByRole('link', { name: 'props table' }).click()
      await expect.poll(() => page.evaluate(() => window.location.hash)).toBe('#props')
    } finally {
      await page.close()
    }
  })

  it('restores the scroll position after a reload', async () => {
    const { page } = await observe()
    try {
      await page.setViewportSize({ width: 900, height: 300 })
      await page.goto(`${origin}/components/button/`)
      await page.getByRole('button', { name: 'Default', exact: true }).waitFor()
      await page.evaluate(() => document.fonts.ready)
      await page.evaluate(() => window.scrollTo(0, 240))
      // The router hands the offset to the session history on the scroll
      // event, which dispatches after the script returns.
      await page.evaluate(
        () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
      )
      expect(await page.evaluate(() => window.scrollY)).toBeGreaterThanOrEqual(239)
      await page.reload()
      await page.getByRole('button', { name: 'Default', exact: true }).waitFor()
      await expect
        .poll(() => page.evaluate(() => window.scrollY))
        .toSatisfy((y) => Math.abs((y as number) - 240) <= 1)
    } finally {
      await page.close()
    }
  })

  it('returns to the top of an initial unscrolled page on Back', async () => {
    const { page } = await observe()
    try {
      await page.setViewportSize({ width: 900, height: 230 })
      await page.goto(`${origin}/install/`)
      await page.getByRole('heading', { level: 1, name: 'Install' }).waitFor({ timeout: 5000 })
      // The Install entry never scrolled: its saved offset is the top itself.
      expect(await page.evaluate(() => window.scrollY)).toBe(0)
      const range = await page.evaluate(
        () => document.documentElement.scrollHeight - window.innerHeight,
      )
      expect(range).toBeGreaterThan(0)
      // A DOM click: a locator click scrolls the link into view first and
      // would manufacture the outgoing offset this test must avoid.
      await page
        .getByRole('article')
        .getByRole('link', { name: 'Button', exact: true })
        .evaluate((el) => (el as HTMLAnchorElement).click())
      await page.getByRole('heading', { level: 1, name: 'Button' }).waitFor({ timeout: 5000 })
      await page.getByRole('button', { name: 'Default', exact: true }).waitFor()
      await page.evaluate(() => window.scrollTo(0, 240))
      // The router hands the offset to the session history on the scroll
      // event, which dispatches after the script returns.
      await page.evaluate(
        () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
      )
      expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(200)
      await page.goBack()
      await page.getByRole('heading', { level: 1, name: 'Install' }).waitFor({ timeout: 5000 })
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThanOrEqual(1)
    } finally {
      await page.close()
    }
  })

  it('keeps other sidebar groups open across navigation', async () => {
    const { page } = await observe()
    try {
      await page.setViewportSize({ width: 1280, height: 700 })
      await page.goto(`${origin}/components/button/`)
      await page.getByRole('heading', { level: 1, name: 'Button' }).waitFor()
      const sidebar = page.getByRole('navigation', { name: 'Pages' })
      // The current page's group starts open; the reader opens a second one.
      await sidebar.getByRole('button', { name: 'Getting started' }).click()
      await sidebar.getByRole('link', { name: 'Install' }).click()
      await page.getByRole('heading', { level: 1, name: 'Install' }).waitFor()
      for (const category of ['Components', 'Getting started']) {
        expect(
          await sidebar.getByRole('button', { name: category }).getAttribute('aria-expanded'),
        ).toBe('true')
      }
      expect(await page.locator('[data-docs-sidebar] a[aria-current="page"]').textContent()).toBe(
        'Install',
      )
    } finally {
      await page.close()
    }
  })

  it('prints the article without the site chrome', async () => {
    const { page } = await observe()
    try {
      await page.goto(`${origin}/components/button/`)
      await page.getByRole('button', { name: 'Default', exact: true }).waitFor()
      // Force multiple printed pages and plant a unique last line.
      await page.locator('article').evaluate((el) => {
        for (let i = 0; i < 100; i++) {
          const p = document.createElement('p')
          p.textContent = 'A printable paragraph of documentation.'
          el.append(p)
        }
        const sentinel = document.createElement('p')
        sentinel.textContent = 'Final printable line'
        el.append(sentinel)
      })
      const { totalPages, text } = await extractText(
        new Uint8Array(await page.pdf({ format: 'A4' })),
        { mergePages: true },
      )
      expect(totalPages).toBeGreaterThan(1)
      expect(text).toContain('Final printable line')
      expect(text).not.toContain('Comfortable')
      expect(text).not.toContain('On this page')
      await page.emulateMedia({ media: 'print' })
      expect(await page.getByRole('banner').isVisible()).toBe(false)
      expect(await page.getByRole('navigation', { name: 'Pages' }).isVisible()).toBe(false)
    } finally {
      await page.close()
    }
  })

  // A heading is "reached" when its top clears the sticky header and some of
  // it is inside the viewport.
  const belowHeader = (page: Page) =>
    page.getByRole('heading', { level: 2, name: 'Usage' }).evaluate((el) => {
      const { top, bottom } = el.getBoundingClientRect()
      const headerBottom =
        document.querySelector('[data-docs-header]')?.getBoundingClientRect().bottom ?? 0
      return top >= headerBottom - 1 && top < window.innerHeight && bottom > headerBottom
    })

  it('scrolls a generated section into view for a deep link', async () => {
    const { page } = await observe()
    try {
      await page.setViewportSize({ width: 1440, height: 400 })
      await page.goto(`${origin}/components/button/#usage`)
      const usage = page.getByRole('heading', { level: 2, name: 'Usage' })
      await usage.waitFor({ timeout: 5000 })
      // The id only exists once the app runs, so the browser's own anchor
      // jump can't have landed — the layout must finish it.
      await expect.poll(() => belowHeader(page)).toBe(true)
    } finally {
      await page.close()
    }
  })

  it('scrolls to a generated section after client navigation', async () => {
    const { page } = await observe()
    try {
      await page.setViewportSize({ width: 1440, height: 400 })
      await page.goto(`${origin}/install/`)
      await page.getByRole('heading', { level: 1, name: 'Install' }).waitFor({ timeout: 5000 })
      // Same spelling the SiteLink tag produces for a page-plus-fragment
      // authored link; injected so the check doesn't depend on authored
      // content having one.
      await page.evaluate((href) => {
        const anchor = document.createElement('a')
        anchor.href = href
        anchor.setAttribute('link', '')
        document.body.append(anchor)
        anchor.click()
        anchor.remove()
      }, `${origin}/components/button/#usage`)
      await page.getByRole('heading', { level: 1, name: 'Button' }).waitFor({ timeout: 5000 })
      await expect.poll(() => belowHeader(page)).toBe(true)
    } finally {
      await page.close()
    }
  })

  // Vite hashes can contain hyphens; exclude the story by name instead.
  const buttonPageChunk = /\/button-(?!example-)[^/]+\.js$/
  const buttonExampleChunk = /\/button-example-[^/]+\.js$/
  const installPageChunk = /\/install-[^/]+\.js$/

  it('keeps the static status until a held direct-load chunk lands, without moving the fragment', async () => {
    const { page } = await observe()
    let releasePage = () => {}
    const pageHeld = new Promise<void>((resolve) => {
      releasePage = resolve
    })
    let releaseExample = () => {}
    const exampleHeld = new Promise<void>((resolve) => {
      releaseExample = resolve
    })
    try {
      await page.route(buttonPageChunk, async (route) => {
        await pageHeld
        await route.continue()
      })
      await page.route(buttonExampleChunk, async (route) => {
        await exampleHeld
        await route.continue()
      })
      await page.setViewportSize({ width: 900, height: 300 })
      const requested = page.waitForRequest(buttonPageChunk)
      await page.goto(`${origin}/components/button/#props`, { waitUntil: 'commit' })
      await requested
      // While the page chunk is in flight the shell's own status is all the
      // visitor sees — no chrome, no partial article.
      const status = page.locator('[data-docs-loading]')
      expect(await status.isVisible()).toBe(true)
      expect(await status.getAttribute('role')).toBe('status')
      releasePage()
      const props = page.getByRole('heading', { level: 2, name: 'Props' })
      await props.waitFor({ timeout: 5000 })
      // The fragment lands just below the sticky header — the scroll
      // padding — with the heading inside the viewport once the article exists.
      await expect
        .poll(() =>
          props.evaluate((el) => {
            const { top, bottom } = el.getBoundingClientRect()
            const headerBottom =
              document.querySelector('[data-docs-header]')?.getBoundingClientRect().bottom ?? 0
            return top >= headerBottom - 1 && bottom <= window.innerHeight
          }),
        )
        .toBe(true)
      const settledTop = await props.evaluate((el) => el.getBoundingClientRect().top)
      // The story chunk is still held: the example keeps its loading status
      // and no live button exists yet.
      expect(await page.getByRole('button', { name: 'Default', exact: true }).count()).toBe(0)
      // Releasing it later still can't shift the anchored heading — the
      // example's reserved space absorbed it.
      releaseExample()
      await page.getByRole('button', { name: 'Default', exact: true }).waitFor()
      const finalTop = await props.evaluate((el) => el.getBoundingClientRect().top)
      expect(Math.abs(finalTop - settledTop)).toBeLessThanOrEqual(1)
    } finally {
      releasePage()
      releaseExample()
      await page.unrouteAll({ behavior: 'ignoreErrors' })
      await page.close()
    }
  })

  it('keeps the current page shown while a lazy route loads during client navigation', async () => {
    const { page, requests } = await observe()
    let release = () => {}
    const held = new Promise<void>((resolve) => {
      release = resolve
    })
    try {
      await page.route(buttonPageChunk, async (route) => {
        await held
        await route.continue()
      })
      await page.goto(`${origin}/install/`)
      await page.getByRole('heading', { level: 1, name: 'Install' }).waitFor({ timeout: 5000 })
      // Nothing of the destination page downloads before it is asked for.
      expect(requests.some((url) => buttonPageChunk.test(url))).toBe(false)
      await page.locator('html').evaluate((el) => el.setAttribute('data-test-document', 'same'))
      const requested = page.waitForRequest(buttonPageChunk)
      await page.getByRole('article').getByRole('link', { name: 'Button' }).click()
      await requested
      // The previous article stays on screen — no blank, no loading flash —
      // while the next page's chunk is still in flight.
      expect(await page.getByRole('heading', { level: 1, name: 'Install' }).isVisible()).toBe(true)
      release()
      const button = page.getByRole('heading', { level: 1, name: 'Button' })
      await button.waitFor({ timeout: 5000 })
      await expect.poll(() => button.evaluate((el) => el === document.activeElement)).toBe(true)
      await expect.poll(() => page.title()).toBe('Button | Oriole')
      const toc = page.getByRole('navigation', { name: 'On this page' })
      expect(await toc.getByRole('link', { name: 'Props' }).isVisible()).toBe(true)
      expect(await page.locator('html').getAttribute('data-test-document')).toBe('same')
      expect(new URL(page.url()).pathname).toBe('/components/button/')
    } finally {
      release()
      await page.unroute(buttonPageChunk)
      await page.close()
    }
  })

  it('downloads only the visited page chunk on a direct load', async () => {
    const { page, requests } = await observe()
    try {
      await page.goto(`${origin}/components/button/`)
      await page.getByRole('heading', { level: 1, name: 'Button' }).waitFor({ timeout: 5000 })
      expect(requests.some((url) => buttonPageChunk.test(url))).toBe(true)
      expect(requests.some((url) => installPageChunk.test(url))).toBe(false)
    } finally {
      await page.close()
    }
  })

  it('marks the current page under forced colors', async () => {
    const { page } = await observe()
    try {
      await page.goto(`${origin}/components/button/`)
      const current = page.locator('[data-docs-sidebar] a[aria-current="page"]')
      await expect.poll(() => current.textContent()).toBe('Button')
      expect(await current.getAttribute('aria-current')).toBe('page')
      const before = await current.evaluate((el) => getComputedStyle(el).borderInlineStartColor)
      await page.emulateMedia({ forcedColors: 'active' })
      await expect
        .poll(() => current.evaluate((el) => getComputedStyle(el).borderInlineStartColor))
        .not.toBe(before)
      expect(await current.evaluate((el) => getComputedStyle(el).borderInlineStartStyle)).toBe(
        'solid',
      )
    } finally {
      await page.close()
    }
  })

  it('persists preferences across reloads and tolerates blocked storage', async () => {
    const { page } = await observe()
    try {
      await page.goto(`${origin}/components/button/`)
      const light = page.getByRole('switch', { name: 'Light' })
      const comfortable = page.getByRole('switch', { name: 'Comfortable' })
      // Readers press the label row; the role target is the hidden input.
      await light.locator('xpath=..').click()
      await comfortable.locator('xpath=..').click()
      await page.reload()
      await page.getByRole('heading', { level: 1, name: 'Button' }).waitFor()
      expect(await page.locator('html').getAttribute('data-ptp-theme')).toBe('light')
      expect(await page.locator('html').getAttribute('data-ptp-density')).toBe('comfortable')
      expect(await light.isChecked()).toBe(true)
      expect(await comfortable.isChecked()).toBe(true)
    } finally {
      await page.close()
    }

    // Private windows can throw on any localStorage access; the switches and
    // the bootstrap both degrade to session-only instead of breaking.
    const blocked = await browser.newPage()
    const errors: string[] = []
    blocked.on('pageerror', (error) => errors.push(String(error)))
    try {
      await blocked.addInitScript(() =>
        Object.defineProperty(window, 'localStorage', {
          get() {
            throw new DOMException('blocked', 'SecurityError')
          },
          configurable: true,
        }),
      )
      await blocked.goto(`${origin}/components/button/`)
      await blocked.getByRole('heading', { level: 1, name: 'Button' }).waitFor()
      await blocked.getByRole('switch', { name: 'Light' }).locator('xpath=..').click()
      expect(await blocked.locator('html').getAttribute('data-ptp-theme')).toBe('light')
      await blocked.reload()
      await blocked.getByRole('heading', { level: 1, name: 'Button' }).waitFor()
      expect(errors).toEqual([])
    } finally {
      await blocked.close()
    }
  })

  it('applies a stored theme before first paint', async () => {
    const page = await browser.newPage()
    let release: (() => void) | undefined
    let navigation: Promise<unknown> | undefined
    try {
      await page.addInitScript(() => localStorage.setItem('oriole-docs-theme', 'light'))
      // Hold the entry module: if the theme came from app code it would
      // appear late; the bootstrap must set it while the HTML is still
      // parsing.
      const gate = new Promise<void>((done) => {
        release = done
      })
      await page.route('**/assets/index-*.js', async (route) => {
        await gate
        await route.continue()
      })
      navigation = page.goto(`${origin}/components/button/`)
      await page.waitForFunction(() => (document.body?.childElementCount ?? 0) > 0)
      expect(await page.locator('html').getAttribute('data-ptp-theme')).toBe('light')
      release?.()
      release = undefined
      await navigation
      await page.getByRole('heading', { level: 1, name: 'Button' }).waitFor()
    } finally {
      // If an assertion failed with the module still held, free it and drain
      // the navigation so its rejection can't leak past the test.
      release?.()
      await navigation?.catch(() => {})
      await page.close()
    }
  })

  it('serves a useful standalone 404 on generic and GitHub Pages hosts', async () => {
    const notFound = readFileSync(resolve(dist, '404.html'), 'utf8')

    // The GitHub Pages host serves dist/404.html for unknown paths, at any
    // depth; the inline host script must point Home at the published base.
    const gh = await browser.newPage()
    const ghRequests: string[] = []
    gh.on('request', (request) => ghRequests.push(request.url()))
    try {
      await gh.route('**://patapsco-labs.github.io/**', (route) =>
        route.fulfill({ status: 404, contentType: 'text/html; charset=utf-8', body: notFound }),
      )
      await gh.goto('https://patapsco-labs.github.io/oriole/missing/deep/')
      await gh.getByRole('heading', { level: 1, name: 'Page not found' }).waitFor()
      const home = gh.getByRole('link', { name: 'Back to the docs home page' })
      expect(await home.evaluate((el) => (el as HTMLAnchorElement).href)).toBe(
        'https://patapsco-labs.github.io/oriole/',
      )
      // Fully self-contained: nothing but the document left the fixture host.
      for (const url of ghRequests) {
        expect(url.startsWith('https://patapsco-labs.github.io/')).toBe(true)
      }
    } finally {
      await gh.close()
    }

    // A generic host serving the file itself keeps `./` — correct at both the
    // site root and under a subpath copy.
    for (const location of [`${origin}/404.html`, `${origin}/preview/oriole/404.html`]) {
      const { page } = await observe()
      try {
        const response = await page.goto(location)
        expect(response?.status()).toBe(200)
        await page.getByRole('heading', { level: 1, name: 'Page not found' }).waitFor()
        const home = page.getByRole('link', { name: 'Back to the docs home page' })
        expect(await home.evaluate((el) => (el as HTMLAnchorElement).href)).toBe(
          new URL('./', location).href,
        )
      } finally {
        await page.close()
      }
    }
  })

  it('routes in-site dead ends to the not-found page', async () => {
    const { page } = await observe()
    try {
      await page.goto(`${origin}/preview/oriole/components/button/`)
      await page.getByRole('heading', { level: 1, name: 'Button' }).waitFor()
      // No authored page links here; a marked in-site anchor the router has
      // never seen must still navigate client-side to the catch-all.
      await page.evaluate(() => {
        const anchor = document.createElement('a')
        anchor.setAttribute('href', '/preview/oriole/not-a-page/')
        anchor.setAttribute('link', '')
        anchor.textContent = 'nowhere'
        document.body.append(anchor)
        anchor.click()
        anchor.remove()
      })
      await page.getByRole('heading', { level: 1, name: 'Page not found' }).waitFor()
      await expect.poll(() => page.title()).toBe('Page not found | Oriole')
      expect(new URL(page.url()).pathname).toBe('/preview/oriole/not-a-page/')
      await page.getByRole('link', { name: 'Back to the docs home page' }).click()
      await page.getByRole('heading', { level: 1, name: 'Button' }).waitFor()
    } finally {
      await page.close()
    }
  })

  it('renders the generated component reference for Button and Collapsible', async () => {
    const observed = await observe()
    const { page } = observed
    try {
      await page.goto(`${origin}/components/button/`)
      await page.getByRole('heading', { level: 1, name: 'Button' }).waitFor()

      // The generated sections carry the stable ids the TOC and links target.
      for (const [id, name] of [
        ['props', 'Props'],
        ['parts', 'Parts and data attributes'],
        ['variables', 'Component variables'],
      ] as const) {
        expect(await page.getByRole('heading', { level: 2, name }).getAttribute('id')).toBe(id)
      }

      // The iconOnly/aria-label rule is written out beside the props table.
      const rule = page.locator('p', { hasText: 'requires' })
      expect(await rule.textContent()).toContain('iconOnly requires aria-label')

      // Parts: one row per anatomy part, listing the attributes it renders.
      const partsRegion = page.getByRole('region', { name: 'Parts and data attributes' })
      const partCells = await partsRegion.getByRole('cell').allTextContents()
      expect(partCells).toContain('root')
      for (const attribute of ['data-intent', 'data-variant', 'data-size', 'data-icon-only']) {
        expect(partCells.join(' ')).toContain(attribute)
      }

      // Variables: name, default, override condition and description.
      const varsRegion = page.getByRole('region', { name: 'Component variables' })
      expect(await varsRegion.getByRole('columnheader').allTextContents()).toEqual([
        'Name',
        'Default',
        'Description',
      ])
      const varCells = await varsRegion.getByRole('cell').allTextContents()
      expect(varCells).toContain('--ori-button-height')
      expect(varCells.join(' ')).toContain('var(--ptp-control-height-md)')
      expect(varCells.join(' ')).toContain('var(--ptp-control-height-lg)')
      expect(varCells.join(' ')).toContain('size="lg"')
      expect(varCells.join(' ')).toContain('Control height.')

      // The generated Default cells agree with what a default button really
      // renders — string defaults with the rendered attributes, boolean
      // defaults with the attributes' presence.
      const defaultButton = page.getByRole('button', { name: 'Default', exact: true })
      await defaultButton.waitFor()
      const propsRegion = page.getByRole('region', { name: 'Props' })
      const defaultCell = (name: string) =>
        propsRegion
          .getByRole('row')
          .filter({ has: page.getByRole('cell', { name, exact: true }) })
          .getByRole('cell')
          .nth(2)
      for (const [prop, attribute] of [
        ['intent', 'data-intent'],
        ['variant', 'data-variant'],
        ['size', 'data-size'],
        ['type', 'type'],
      ] as const) {
        expect(JSON.parse((await defaultCell(prop).textContent()) ?? 'null'), prop).toBe(
          await defaultButton.getAttribute(attribute),
        )
      }
      for (const [prop, attribute] of [
        ['iconOnly', 'data-icon-only'],
        ['loading', 'aria-busy'],
      ] as const) {
        expect(JSON.parse((await defaultCell(prop).textContent()) ?? 'null'), prop).toBe(
          (await defaultButton.getAttribute(attribute)) !== null,
        )
      }

      expectCleanPage(observed, '/')
    } finally {
      if (!page.isClosed()) await page.close()
    }

    const collapsible = await observe()
    const cpage = collapsible.page
    try {
      await cpage.goto(`${origin}/components/collapsible/`)
      await cpage.getByRole('heading', { level: 1, name: 'Collapsible' }).waitFor()

      // Props: the machine props plus Oriole's own — native div attributes
      // collapse into the one-line note and never appear as rows.
      const propsRegion = cpage.getByRole('region', { name: 'Props' })
      const propNames = await propsRegion.locator('tbody td:first-child').allTextContents()
      expect(propNames).toEqual([
        'children',
        'defaultOpen',
        'dir',
        'disabled',
        'id',
        'onOpenChange',
        'open',
        'trigger',
      ])
      expect(
        await cpage.getByRole('link', { name: /div element/i }).getAttribute('href'),
      ).toContain('developer.mozilla.org')

      // Parts: all four anatomy parts, each listing the Zag state attributes.
      const partsRegion = cpage.getByRole('region', { name: 'Parts and data attributes' })
      const partNames = await partsRegion.locator('tbody td:first-child').allTextContents()
      expect(partNames).toEqual(['root', 'trigger', 'indicator', 'content'])
      const partCells = await partsRegion.getByRole('cell').allTextContents()
      expect(partCells.join(' ')).toContain('data-state')
      expect(partCells.join(' ')).toContain('data-disabled')

      // The generated list matches the real DOM: the page sidebar's
      // Collapsible renders these parts with data-state on each.
      const sidebarRoot = cpage.locator('[data-scope="collapsible"][data-part="root"]').first()
      for (const name of ['root', 'trigger', 'indicator', 'content']) {
        const element =
          name === 'root' ? sidebarRoot : sidebarRoot.locator(`[data-part="${name}"]`).first()
        await element.waitFor({ state: 'attached' })
        expect(await element.getAttribute('data-state')).not.toBeNull()
      }

      // Variables: both component variables with their token fallbacks.
      const varsRegion = cpage.getByRole('region', { name: 'Component variables' })
      const varCells = await varsRegion.getByRole('cell').allTextContents()
      expect(varCells).toContain('--ori-collapsible-trigger-height')
      expect(varCells).toContain('--ori-collapsible-indent')
      expect(varCells.join(' ')).toContain('var(--ptp-control-height-md)')
      expect(varCells.join(' ')).toContain('var(--ptp-space-8)')

      // dir is a props row, and its part-forwarding is spelled out in the
      // keyboard guidance too.
      expect(await cpage.locator('article').textContent()).toContain('dir')

      expectCleanPage(collapsible, '/')
    } finally {
      await cpage.close()
    }
  })

  it('keeps the generated tables inside their own scroll regions at 320px', async () => {
    const { page } = await observe()
    try {
      await page.setViewportSize({ width: 320, height: 800 })
      await page.goto(`${origin}/components/button/`)
      await page.getByRole('heading', { level: 1, name: 'Button' }).waitFor()
      const pageOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(pageOverflow).toBeLessThanOrEqual(0)
      // Long type signatures don't wrap — the region scrolls sideways instead.
      const propsRegion = page.getByRole('region', { name: 'Props' })
      expect(await propsRegion.evaluate((el) => getComputedStyle(el).overflowX)).toBe('auto')
      expect(
        await propsRegion.evaluate((el) => el.scrollWidth > el.clientWidth),
        'props table scrolls inside its region at 320px',
      ).toBe(true)
    } finally {
      await page.close()
    }
  })
})
