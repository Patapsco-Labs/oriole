import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import mdx from '@mdx-js/rollup'
import solid from '@solidjs/vite-plugin'
import remarkGfm from 'remark-gfm'
import { defineConfig, normalizePath } from 'vite'
import { referenceSources } from './reference-sources'
import { readPages } from './src/site-kit/page-files'
import { docsPages } from './src/site-kit/pages-plugin'
import { docsReference } from './src/site-kit/reference-plugin'

// MDX runs first and leaves JSX behind (`jsx: true`) so the Solid plugin
// compiles it; the html/css name cases make Markdown-generated tags emit real
// `class`/`style` props. Every Markdown-generated tag MDX can emit must then
// be a function, which is what `components={mdxTags}` supplies (see
// src/site-kit/mdx-tags). docsPages comes first so its `pre` transform strips
// page frontmatter before MDX sees it.
const pagesDirectory = fileURLToPath(new URL('./src/pages/', import.meta.url))

export default defineConfig({
  base: './',
  plugins: [
    ...docsPages({
      directory: pagesDirectory,
      pagesHost: 'patapsco-labs.github.io',
      pagesBase: '/oriole/',
    }),
    docsReference(referenceSources),
    {
      ...mdx({
        jsx: true,
        jsxImportSource: '@solidjs/web',
        elementAttributeNameCase: 'html',
        stylePropertyNameCase: 'css',
        remarkPlugins: [remarkGfm],
      }),
      enforce: 'pre',
    },
    // `.mdx` modules carry JSX after the MDX plugin; registering the
    // extension routes them through Solid's JSX compiler too.
    solid({ extensions: ['.mdx'] }),
    {
      name: 'docs-first-load-budget',
      apply: 'build',
      generateBundle: {
        order: 'post',
        handler(_options, bundle) {
          const entries = Object.values(bundle).flatMap((chunk) =>
            chunk.type === 'chunk' && chunk.isEntry ? [chunk.fileName] : [],
          )
          const routeChunks = new Map<string, string>()
          const compressed = new Map<string, number>()
          for (const chunk of Object.values(bundle)) {
            if (chunk.type === 'chunk' && chunk.isDynamicEntry && chunk.facadeModuleId) {
              routeChunks.set(normalizePath(chunk.facadeModuleId), chunk.fileName)
            }
          }
          function firstLoadBytes(files: readonly string[]) {
            const seen = new Set<string>()
            function visit(fileName: string): number {
              const chunk = bundle[fileName]
              if (seen.has(fileName) || chunk?.type !== 'chunk') return 0
              seen.add(fileName)
              let bytes = compressed.get(fileName)
              if (bytes === undefined) {
                bytes = gzipSync(chunk.code).byteLength
                compressed.set(fileName, bytes)
              }
              for (const dependency of chunk.imports) bytes += visit(dependency)
              return bytes
            }
            return files.reduce((bytes, file) => bytes + visit(file), 0)
          }
          const limit = 80_000
          for (const page of readPages(pagesDirectory)) {
            const source = normalizePath(resolve(pagesDirectory, `${page.path.slice(1, -1)}.mdx`))
            const route = routeChunks.get(source)
            if (route === undefined) this.error(`Missing a route chunk for ${page.path}.`)
            // Include the requested page's static dependency graph, but not dynamic examples.
            const bytes = firstLoadBytes([...entries, route])
            if (bytes > limit) {
              this.error(
                `First-load JavaScript for ${page.path} is ${bytes} bytes gzipped; budget is ${limit} bytes.`,
              )
            }
            this.info(`First-load JavaScript for ${page.path}: ${bytes}/${limit} bytes gzipped.`)
          }
        },
      },
    },
  ],
  resolve: { dedupe: ['solid-js', '@solidjs/web'] },
})
