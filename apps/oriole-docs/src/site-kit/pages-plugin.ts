// The build half of page discovery. One plugin set:
// - strips frontmatter before MDX compiles each page file, so `---` never
//   becomes a thematic break;
// - serves `virtual:docs-pages`, the JSON form of `readPages`, so the app's
//   site definition and this plugin share one discovery pass;
// - injects the preference bootstrap into index.html ahead of the CSS, and
//   fixes `data-site-root` for dev-server nested routes, where `./` would
//   resolve relative to the route instead of the server root;
// - after the bundle is written, copies the built HTML shell into a folder
//   per page so plain static servers find a file at each page's direct
//   address, and emits a standalone 404.html for GitHub Pages.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { normalizePath, type Plugin } from 'vite'
import { pageSource, readPages } from './page-files'
import { preferencesBootstrap } from './preferences'

const VIRTUAL_ID = 'virtual:docs-pages'
const RESOLVED_ID = `\0${VIRTUAL_ID}`

/** What `docsPages` needs from the app's `vite.config.ts`. */
export interface DocsPagesOptions {
  /** Absolute path of the directory holding the authored `.mdx` page files. */
  readonly directory: string
  /** Hostname of the GitHub Pages deployment, such as `patapsco-labs.github.io`. */
  readonly pagesHost: string
  /** Base path of the GitHub Pages deployment, such as `/oriole/`. */
  readonly pagesBase: string
}

// Watcher paths can use backslashes. Vite only converts them on Windows,
// so normalize the separators explicitly before comparing paths.
const modulePath = (path: string): string => normalizePath(path.replaceAll('\\', '/'))

const insidePages = (directory: string, id: string): string | undefined => {
  const file = id.split('?', 1)[0]
  if (!file?.endsWith('.mdx')) return undefined
  const root = modulePath(directory)
  const prefix = root.endsWith('/') ? root : `${root}/`
  const normalized = modulePath(file)
  return normalized.startsWith(prefix) ? normalized : undefined
}

/**
 * A standalone not-found document: no app JS and no external assets, so a
 * static fallback serving it at an arbitrary error path can never misresolve
 * `./` before the host script runs. Theme/density reuse the same bootstrap
 * the app pages carry; `color-scheme` follows it. The home link stays `./`
 * for a generic server or the file itself, and the inline script rewrites it
 * to the configured base on the Pages host.
 */
function notFoundDocument(options: DocsPagesOptions): string {
  const host = JSON.stringify({ host: options.pagesHost, base: options.pagesBase })
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Page not found</title>
    <script>${preferencesBootstrap()}</script>
    <style>
      :root { color-scheme: dark }
      :root[data-ptp-theme="light"] { color-scheme: light }
      body { font-family: system-ui, sans-serif; margin: 2rem auto; max-width: 36rem; padding: 0 1rem }
    </style>
  </head>
  <body>
    <main>
      <h1>Page not found</h1>
      <p>That address has no page. <a href="./" data-docs-home>Back to the docs home page</a></p>
    </main>
    <script>var s=${host};if(location.hostname===s.host)document.querySelector("[data-docs-home]").setAttribute("href",s.base);</script>
  </body>
</html>
`
}

/**
 * Vite plugins wiring the authored pages into the build. Spread first in the
 * `plugins` array: the frontmatter strip is `enforce: 'pre'` and must reach
 * each `.mdx` before the MDX plugin compiles it.
 */
export function docsPages(options: DocsPagesOptions): Plugin[] {
  const directory = resolve(options.directory)
  return [
    {
      name: 'docs-pages-frontmatter',
      enforce: 'pre',
      transform(code, id) {
        const file = insidePages(directory, id)
        if (!file) return
        return pageSource(code, file).body
      },
    },
    {
      name: 'docs-pages',
      resolveId(id) {
        if (id === VIRTUAL_ID) return RESOLVED_ID
      },
      load(id) {
        if (id === RESOLVED_ID) return `export default ${JSON.stringify(readPages(directory))}`
      },
      transformIndexHtml: {
        order: 'pre',
        handler(html, ctx) {
          return {
            // `./` marks the copy's root in build output; in dev the server
            // root is always `/`, including on nested-route reloads.
            html: ctx.server ? html.replace('data-site-root="./"', 'data-site-root="/"') : html,
            tags: [
              {
                tag: 'script',
                children: preferencesBootstrap(),
                injectTo: 'head-prepend',
              },
            ],
          }
        },
      },
      configureServer(server) {
        server.watcher.add(directory)
        const changed = (file: string) => {
          if (!insidePages(directory, file)) return
          const mod = server.moduleGraph.getModuleById(RESOLVED_ID)
          if (mod) server.moduleGraph.invalidateModule(mod)
          // Page metadata may have changed: simplest correct answer is a full reload.
          server.ws.send({ type: 'full-reload' })
        }
        server.watcher.on('add', changed)
        server.watcher.on('unlink', changed)
        server.watcher.on('change', changed)
      },
      writeBundle(output) {
        const outDir = output.dir ?? resolve('dist')
        const shell = readFileSync(join(outDir, 'index.html'), 'utf8')
        for (const page of readPages(directory)) {
          const prefix = '../'.repeat(page.path.split('/').length - 2)
          mkdirSync(join(outDir, ...page.path.split('/').filter(Boolean)), { recursive: true })
          writeFileSync(
            join(outDir, page.path, 'index.html'),
            shell
              .replace('data-site-root="./"', `data-site-root="${prefix}"`)
              .replaceAll(/\b(src|href)="\.\/(?=assets\/|favicon\.svg")/g, `$1="${prefix}`),
          )
        }
        writeFileSync(join(outDir, '404.html'), notFoundDocument(options))
      },
    },
  ]
}
