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
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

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

  // Page content: lede, usage list, example code, props table, links.
  const items = await page.getByRole('listitem').allTextContents()
  expect(items.join(' ')).toContain('primary')
  const code = await page.getByRole('code').allTextContents()
  expect(code.join(' ')).toContain('<Button intent="primary">Save changes</Button>')
  const headers = await page.getByRole('columnheader').allTextContents()
  expect(headers).toEqual(['Name', 'Type', 'Default', 'Description'])
  const cells = await page.getByRole('cell').allTextContents()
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
  const propsRegion = page.getByRole('region', { name: 'Props' })

  // The Default column is right-aligned by the GFM delimiter.
  expect(
    await page
      .getByRole('columnheader', { name: 'Default', exact: true })
      .evaluate((el) => getComputedStyle(el).textAlign),
  ).toBe('right')
  expect(
    await page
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

  it('emits TypeDoc JSON for Button props', () => {
    interface TypeDocType {
      type?: string
      value?: unknown
      types?: TypeDocType[]
      declaration?: TypeDocNode
    }
    interface TypeDocNode {
      name?: string
      children?: TypeDocNode[]
      comment?: { summary?: { text?: string }[] }
      type?: TypeDocType
    }
    const json = JSON.parse(readFileSync(resolve(dist, 'button-props.json'), 'utf8')) as TypeDocNode
    const find = (node: TypeDocNode, name: string): TypeDocNode | undefined =>
      node.name === name ? node : node.children?.flatMap((child) => find(child, name) ?? [])[0]

    // ButtonProps is an intersection: ButtonBaseProps (where TypeDoc inlines
    // the inherited visual props) and the iconOnly/aria-label discriminant.
    const base = find(json, 'ButtonBaseProps')
    expect(base).toBeDefined()
    const intent = base && find(base, 'intent')
    expect(intent?.comment?.summary?.map((part) => part.text).join('')).toContain('danger')
    // Order isn't contractual.
    expect(intent?.type?.types?.map((type) => type.value)?.sort()).toEqual([
      'danger',
      'none',
      'primary',
      'success',
      'warning',
    ])
    const variant = base && find(base, 'variant')
    expect(variant?.type?.types?.map((type) => type.value)?.sort()).toEqual([
      'minimal',
      'outline',
      'solid',
    ])
    const size = base && find(base, 'size')
    expect(size?.type?.types?.map((type) => type.value)?.sort()).toEqual(['lg', 'md'])
    for (const name of ['startIcon', 'endIcon', 'loading']) {
      expect(base && find(base, name), name).toBeDefined()
    }

    const props = find(json, 'ButtonProps')
    expect(props).toBeDefined()
    const union = props?.type?.types?.find((member) => member?.type === 'union')
    const members = union?.types
      ?.map((member) => member?.declaration?.children?.map((child) => child.name).sort())
      .sort()
    expect(members).toEqual([['aria-label', 'iconOnly'], ['iconOnly']])
  })
})
