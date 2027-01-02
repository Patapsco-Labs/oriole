import { defineConfig } from 'tsdown'
import solid from 'unplugin-solid/rolldown'
import { componentNames } from './scripts/components.mjs'

const entry = {
  index: 'src/index.ts',
  ...Object.fromEntries(
    Object.entries({
      ...Object.fromEntries(componentNames.map((name) => [name, `src/${name}/index.ts`])),
      provider: 'src/provider.ts',
    }).sort(),
  ),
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
