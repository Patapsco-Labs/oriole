// `virtual:docs-reference/<Component>` — a Vite plugin serving each enabled
// component's generated reference as a no-props Solid component the MDX page
// imports once:
//
//   import Reference from 'virtual:docs-reference/Button'
//   <Reference />
//
// The generated module is only data plus the ReferenceTables renderer —
// TypeDoc and PostCSS stay in Node at build/dev time and never reach the
// bundle, and nothing here makes a request or names a component: the app
// supplies the component choices through `DocsReferenceOptions`.

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { JSONOutput } from 'typedoc'
import { normalizePath, type Plugin, type ViteDevServer } from 'vite'
import type { ComponentReference } from './reference-data'
import { convertProject, referenceProps } from './reference-props'
import { referenceParts, referenceVariables } from './reference-styles'

const VIRTUAL_PREFIX = 'virtual:docs-reference/'
const RESOLVED_PREFIX = `\0${VIRTUAL_PREFIX}`

/** What `docsReference` needs for one component. */
export interface ReferenceComponentSource {
  /** Component scope, such as `button` — matches `--ori-<scope>-*` variables. */
  readonly scope: string
  /** Absolute TypeDoc entry points covering the component's props type. */
  readonly entryPoints: readonly string[]
  /** Absolute path of the stylesheet the component variables come from. */
  readonly css: string
  /** The component's `parts` object from its anatomy file. */
  readonly anatomy: Readonly<Record<string, { readonly 'data-part': string }>>
  /** The component's `partDataAttributes` from its anatomy file. */
  readonly attributes: Readonly<Record<string, readonly string[]>>
  /** Native element named by the attributes note, such as `button`. */
  readonly nativeElement?: string
}

/** What `docsReference` needs from the app's `vite.config.ts`. */
export interface DocsReferenceOptions {
  /** Absolute path of the app's `typedoc.json` options file. */
  readonly optionsFile: string
  /** Enabled components by display name, such as `Button` — the virtual import's last segment. */
  readonly components: Readonly<Record<string, ReferenceComponentSource>>
}

/**
 * Serve one `virtual:docs-reference/<Component>` module per configured
 * component. All entry points share a single TypeDoc conversion, run lazily
 * on first load (and again after a watched source changes in dev).
 */
export function docsReference(options: DocsReferenceOptions): Plugin {
  const renderer = normalizePath(fileURLToPath(new URL('./reference-tables.tsx', import.meta.url)))
  const components = options.components
  const entryPoints = Object.values(components).flatMap((source) => source.entryPoints)
  const knownNames = () => Object.keys(components).join(', ')

  // The consolidated dependency set: the static sources plus every local
  // file the conversion reports — shared imports and the tsconfig extends
  // chain included. A hit on any of them clears the cached conversion.
  const watched = new Set(
    [
      options.optionsFile,
      ...entryPoints,
      ...Object.values(components).flatMap((source) => [
        source.css,
        // The anatomy file sits beside the component source.
        ...source.entryPoints.map((entry) => normalizePath(entry).replace(/[^/]+$/, 'anatomy.ts')),
      ]),
    ].map((path) => normalizePath(path)),
  )

  let devServer: ViteDevServer | undefined
  const watchPath = (path: string, context: { addWatchFile(file: string): void }) => {
    // Package dependencies are not local reference inputs.
    const normalized = normalizePath(path)
    if (normalized.split('/').includes('node_modules')) return
    context.addWatchFile(path)
    if (watched.has(normalized)) return
    watched.add(normalized)
    devServer?.watcher.add(path)
  }

  // One conversion for all enabled components; invalidated on source change
  // in dev so editing a component regenerates its tables on the next load.
  let project: Promise<JSONOutput.ProjectReflection> | undefined
  const converted = (watchFile: (file: string) => void) => {
    if (project) return project
    const current = convertProject(entryPoints, options.optionsFile, watchFile)
    project = current
    // A rejected conversion must not poison the cache — the next load retries.
    void current.catch(() => {
      if (project === current) project = undefined
    })
    return current
  }

  return {
    name: 'docs-reference',
    buildStart() {
      for (const file of watched) this.addWatchFile(file)
    },
    resolveId(id) {
      if (!id.startsWith(VIRTUAL_PREFIX)) return undefined
      const component = id.slice(VIRTUAL_PREFIX.length)
      if (!Object.hasOwn(components, component)) {
        this.error(
          `${id}: no generated props for component "${component}"; known components: ${knownNames()}`,
        )
      }
      return `${RESOLVED_PREFIX}${component}`
    },
    async load(id) {
      if (!id.startsWith(RESOLVED_PREFIX)) return undefined
      const component = id.slice(RESOLVED_PREFIX.length)
      const source = Object.hasOwn(components, component) ? components[component] : undefined
      if (!source) {
        this.error(
          `${component}: no generated props for component "${component}"; known components: ${knownNames()}`,
        )
      }
      const reference: ComponentReference = {
        ...referenceProps(await converted((path) => watchPath(path, this)), component),
        parts: referenceParts(source.anatomy, source.attributes),
        variables: referenceVariables(component, source.scope, readFileSync(source.css, 'utf8')),
        ...(source.nativeElement === undefined ? {} : { nativeElement: source.nativeElement }),
      }
      return `import { createComponent } from 'solid-js';\nimport { ReferenceTables } from ${JSON.stringify(renderer)};\nexport default () => createComponent(ReferenceTables, { reference: ${JSON.stringify(reference)} });\n`
    },
    configureServer(server) {
      devServer = server
      server.watcher.add([...watched])
      server.watcher.on('all', (event, file) => {
        if (event !== 'change' && event !== 'add' && event !== 'unlink') return
        if (!watched.has(normalizePath(file))) return
        project = undefined
        for (const name of Object.keys(components)) {
          const module = server.moduleGraph.getModuleById(`${RESOLVED_PREFIX}${name}`)
          if (module) server.moduleGraph.invalidateModule(module)
        }
        // A component's reference may appear on any page: full reload.
        server.ws.send({ type: 'full-reload' })
      })
    },
  }
}
