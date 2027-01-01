import mdx from '@mdx-js/rollup'
import solid from '@solidjs/vite-plugin'
import remarkGfm from 'remark-gfm'
import { defineConfig } from 'vite'

// MDX runs first and leaves JSX behind (`jsx: true`) so the Solid plugin
// compiles it; every HTML tag MDX can emit must then be a function, which is
// what `components={mdxTags}` supplies (see src/site-kit/mdx-tags.ts).
export default defineConfig({
  base: './',
  plugins: [
    {
      ...mdx({ jsx: true, jsxImportSource: '@solidjs/web', remarkPlugins: [remarkGfm] }),
      enforce: 'pre',
    },
    // `.mdx` modules carry JSX after the MDX plugin; registering the
    // extension routes them through Solid's JSX compiler too.
    solid({ extensions: ['.mdx'] }),
  ],
  resolve: { dedupe: ['solid-js', '@solidjs/web'] },
})
