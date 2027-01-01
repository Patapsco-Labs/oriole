import { defineConfig } from 'tsdown'
import solid from 'unplugin-solid/rolldown'

const entry = {
  index: 'src/index.ts',
  button: 'src/button/index.ts',
  collapsible: 'src/collapsible/index.ts',
  divider: 'src/divider/index.ts',
  icon: 'src/icon/index.ts',
  panel: 'src/panel/index.ts',
  provider: 'src/provider.ts',
  switch: 'src/switch/index.ts',
}

export default defineConfig([
  {
    entry,
    format: 'esm',
    outDir: 'dist/browser',
    target: 'es2022',
    platform: 'browser',
    plugins: [solid({ solid: { generate: 'dom', hydratable: true } })],
    dts: true,
  },
  {
    entry,
    format: 'esm',
    outDir: 'dist/server',
    target: 'es2022',
    platform: 'node',
    plugins: [solid({ ssr: true })],
    outExtensions: () => ({ js: '.js' }),
    dts: false,
  },
  {
    entry,
    format: 'esm',
    outDir: 'dist/solid',
    target: 'es2022',
    platform: 'neutral',
    inputOptions: {
      transform: { jsx: 'preserve' },
    },
    outExtensions: () => ({ js: '.jsx' }),
    dts: false,
  },
])
