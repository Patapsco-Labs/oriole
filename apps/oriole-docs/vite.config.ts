import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import mdx from '@mdx-js/rollup'
import solid from '@solidjs/vite-plugin'
import remarkGfm from 'remark-gfm'
import { defineConfig } from 'vite'
import { docsPages } from './src/site-kit/pages-plugin'

// MDX runs first and leaves JSX behind (`jsx: true`) so the Solid plugin
// compiles it; the html/css name cases make Markdown-generated tags emit real
// `class`/`style` props. Every Markdown-generated tag MDX can emit must then
// be a function, which is what `components={mdxTags}` supplies (see
// src/site-kit/mdx-tags). docsPages comes first so its `pre` transform strips
// page frontmatter before MDX sees it.
export default defineConfig({
  base: './',
  plugins: [
    ...docsPages({
      directory: fileURLToPath(new URL('./src/pages/', import.meta.url)),
      pagesHost: 'patapsco-labs.github.io',
      pagesBase: '/oriole/',
    }),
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
          // Sum separately compressed requests; dynamic imports are not on the startup graph.
          const seen = new Set<string>()
          let bytes = 0
          function visit(fileName: string) {
            if (seen.has(fileName)) return
            const chunk = bundle[fileName]
            if (chunk?.type !== 'chunk') return
            seen.add(fileName)
            bytes += gzipSync(chunk.code).byteLength
            for (const dependency of chunk.imports) visit(dependency)
          }
          for (const chunk of Object.values(bundle)) {
            if (chunk.type === 'chunk' && chunk.isEntry) visit(chunk.fileName)
          }
          const limit = 80_000
          if (bytes > limit)
            this.error(`First-load JavaScript is ${bytes} bytes gzipped; budget is ${limit} bytes.`)
        },
      },
    },
  ],
  resolve: { dedupe: ['solid-js', '@solidjs/web'] },
})
