// TypeDoc JSON → props rows and rules for one component's reference section.
// Pure parsing: `convertProject` is the only I/O, and the Vite plugin
// (reference-plugin) and the unit tests run the same conversion. Only
// supported type shapes render — anything else throws naming the component
// and prop rather than producing a misleading blank cell.

import { resolve } from 'node:path'
import {
  Application,
  Converter,
  type JSONOutput,
  normalizePath,
  type OptionsReader,
  ReflectionKind,
  TypeDocReader,
} from 'typedoc'
import * as ts from 'typescript'
import type { ComponentReference, ReferenceProp } from './reference-data'

/**
 * Run TypeDoc once over `entryPoints` and return the serialized project.
 * `optionsFile` is the app's `typedoc.json`, which points at the dedicated
 * TypeScript 6 `typedoc.tsconfig.json` — TypeDoc 0.28 cannot read the repo's
 * TypeScript 7 configuration (see the spec's TypeScript version note).
 * `watchFile`, when given, receives every local file the conversion depends
 * on: the config and its `extends` chain plus the program's non-library
 * sources — so a dev server can invalidate the conversion on any change.
 */
export async function convertProject(
  entryPoints: readonly string[],
  optionsFile: string,
  watchFile?: (file: string) => void,
): Promise<JSONOutput.ProjectReflection> {
  // The stock TSConfigReader caches parsed configs in a process-wide
  // tsConfigCache, so a second conversion after a config edit would reuse the
  // stale file. This reader parses the dedicated reference config each run —
  // and its host reports every file read, `extends` links included.
  const configReader: OptionsReader = {
    name: 'reference-tsconfig',
    order: 200,
    supportsPackages: false,
    read(options, _logger, cwd) {
      const file = options.getValue('tsconfig')
      const host: ts.ParseConfigFileHost = {
        ...ts.sys,
        readFile(path: string) {
          watchFile?.(path)
          return ts.sys.readFile(path)
        },
        onUnRecoverableConfigFileDiagnostic(diagnostic: ts.Diagnostic) {
          throw new Error(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'))
        },
      }
      const parsed = ts.getParsedCommandLineOfConfigFile(resolve(cwd, file), {}, host)
      if (!parsed || parsed.errors.length) {
        throw new Error(
          parsed
            ? ts.formatDiagnostics(parsed.errors, {
                getCanonicalFileName: (name) => name,
                getCurrentDirectory: () => cwd,
                getNewLine: () => '\n',
              })
            : `Could not read TypeDoc config ${file}`,
        )
      }
      options.setCompilerOptions(parsed.fileNames, parsed.options, parsed.projectReferences)
    },
  }
  const app = await Application.bootstrap(
    { entryPoints: [...entryPoints], options: optionsFile, disableSources: false },
    [new TypeDocReader(), configReader],
  )
  app.converter.on(Converter.EVENT_BEGIN, ({ programs }) => {
    for (const program of programs) {
      for (const file of program.getSourceFiles()) {
        if (
          !program.isSourceFileFromExternalLibrary(file) &&
          !program.isSourceFileDefaultLibrary(file)
        ) {
          watchFile?.(file.fileName)
        }
      }
    }
  })
  const project = await app.convert()
  if (!project) {
    throw new Error(`TypeDoc produced no project for ${entryPoints.join(', ')}`)
  }
  return app.serializer.projectToObject(project, normalizePath(process.cwd()))
}

/**
 * The declarations TypeDoc hangs off the project root: multi-entry projects
 * nest them under one module per entry, a single-entry project emits them
 * flat as top-level children.
 */
function topLevelDeclarations(
  project: JSONOutput.ProjectReflection,
): JSONOutput.DeclarationReflection[] {
  return (project.children ?? []).flatMap((child) =>
    child.kind === ReflectionKind.Module ? (child.children ?? []) : [child],
  )
}

/** Index every top-level declaration by id so reference targets resolve. */
function collectIds(
  project: JSONOutput.ProjectReflection,
): Map<number, JSONOutput.DeclarationReflection> {
  const byId = new Map<number, JSONOutput.DeclarationReflection>()
  const visit = (node: JSONOutput.DeclarationReflection) => {
    byId.set(node.id, node)
    for (const child of node.children ?? []) visit(child)
    if (node.type?.type === 'reflection') visit(node.type.declaration)
  }
  for (const declaration of topLevelDeclarations(project)) visit(declaration)
  return byId
}

/** Join comment display parts, keeping inline code as backticked text. */
function commentText(parts: readonly JSONOutput.CommentDisplayPart[] | undefined): string {
  return (parts ?? [])
    .map((part) => part.text)
    .join('')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Read one block tag's text, unwrapping TypeDoc's fenced-code wrapping of `@default` values. */
function tagText(comment: JSONOutput.Comment | undefined, tag: `@${string}`): string | undefined {
  const found = comment?.blockTags?.find((block) => block.tag === tag)
  if (!found) return undefined
  const raw = found.content.map((part) => part.text).join('')
  const fenced = /^```\S*\s*([\s\S]*?)```\s*$/.exec(raw.trim())
  return (fenced?.[1] ?? raw).trim() || undefined
}

function renderUnion(
  types: readonly JSONOutput.SomeType[],
  byId: Map<number, JSONOutput.DeclarationReflection>,
  where: string,
): string {
  const parts = new Set<string>()
  for (const type of types) {
    // `undefined` (the member is already flagged optional) and Solid's
    // internal `JSX.RemoveAttribute` marker are presentation noise.
    if (type.type === 'intrinsic' && type.name === 'undefined') continue
    if (type.type === 'reference' && (type.qualifiedName ?? type.name) === 'JSX.RemoveAttribute') {
      continue
    }
    const rendered = renderType(type, byId, where)
    // An inline signature needs parentheses beside other union members.
    parts.add(type.type === 'reflection' && types.length > 1 ? `(${rendered})` : rendered)
  }
  if (parts.size === 2 && parts.has('false') && parts.has('true')) return 'boolean'
  return [...parts].join(' | ')
}

/** Element types that need parentheses inside an array type. */
const PARENTHESIZED = new Set(['union', 'intersection', 'optional', 'reflection'])

function renderReflection(
  declaration: JSONOutput.DeclarationReflection,
  byId: Map<number, JSONOutput.DeclarationReflection>,
  where: string,
): string {
  const signature = declaration.signatures?.[0]
  if (!signature || declaration.signatures?.length !== 1 || declaration.children?.length) {
    throw new Error(`${where}: unsupported reflection type`)
  }
  const params = (signature.parameters ?? []).map((param) => {
    const name = param.flags.isOptional ? `${param.name}?` : param.name
    return `${name}: ${renderType(param.type, byId, where)}`
  })
  return `(${params.join(', ')}) => ${signature.type ? renderType(signature.type, byId, where) : 'void'}`
}

function renderIndexedAccess(
  type: JSONOutput.IndexedAccessType,
  byId: Map<number, JSONOutput.DeclarationReflection>,
  where: string,
): string {
  const object = type.objectType
  const target =
    object.type === 'reference' && typeof object.target === 'number'
      ? byId.get(object.target)
      : undefined
  const index = type.indexType?.type === 'literal' ? String(type.indexType.value) : undefined
  const member = index === undefined ? undefined : target?.children?.find((c) => c.name === index)
  if (!member?.type) throw new Error(`${where}: unresolvable indexed access type`)
  return renderType(member.type, byId, where)
}

function renderType(
  type: JSONOutput.SomeType | undefined,
  byId: Map<number, JSONOutput.DeclarationReflection>,
  where: string,
): string {
  if (!type) throw new Error(`${where}: missing type`)
  switch (type.type) {
    case 'intrinsic':
    case 'unknown':
      return type.name
    case 'literal':
      return typeof type.value === 'string' ? JSON.stringify(type.value) : String(type.value)
    case 'union':
      return renderUnion(type.types, byId, where)
    case 'intersection':
      return type.types.map((member) => renderType(member, byId, where)).join(' & ')
    case 'reference': {
      const name = type.qualifiedName ?? type.name
      const args = type.typeArguments
      return args?.length
        ? `${name}<${args.map((arg) => renderType(arg, byId, where)).join(', ')}>`
        : name
    }
    case 'array': {
      const inner = renderType(type.elementType, byId, where)
      return `${PARENTHESIZED.has(type.elementType.type) ? `(${inner})` : inner}[]`
    }
    case 'tuple':
      return `[${(type.elements ?? []).map((member) => renderType(member, byId, where)).join(', ')}]`
    case 'namedTupleMember':
      return `${type.name}: ${renderType(type.element, byId, where)}`
    case 'reflection':
      return renderReflection(type.declaration, byId, where)
    case 'indexedAccess':
      return renderIndexedAccess(type, byId, where)
    case 'typeOperator':
      return `${type.operator} ${renderType(type.target, byId, where)}`
    case 'rest':
      return `...${renderType(type.elementType, byId, where)}`
    case 'optional':
      return `${renderType(type.elementType, byId, where)} | undefined`
    default:
      throw new Error(`${where}: unsupported type kind ${type.type}`)
  }
}

interface CollectedMember {
  readonly declaration: JSONOutput.DeclarationReflection
  /** Members of a conditional union branch count as owned however they are flagged. */
  readonly fromUnion: boolean
}

/**
 * A member is an Oriole prop unless it is inherited from Solid's native JSX
 * declarations: `inheritedFrom` plus a declaration source inside `@solidjs/web`.
 * `isInherited` alone is wrong — shared Oriole types like `OrioleVisualProps`
 * and Ark's `Pick`ed machine props are inherited too but belong in the table.
 */
function isOrioleProp(member: CollectedMember): boolean {
  if (member.fromUnion || !member.declaration.inheritedFrom) return true
  const sources = member.declaration.sources ?? []
  return (
    sources.length === 0 || !sources.every((source) => source.fileName.includes('@solidjs/web'))
  )
}

/** Walk a props declaration — interface or alias — into its member declarations. */
function collectMembers(
  declaration: JSONOutput.DeclarationReflection,
  byId: Map<number, JSONOutput.DeclarationReflection>,
  component: string,
): { members: CollectedMember[]; conditional: boolean } {
  const members: CollectedMember[] = []
  let conditional = false
  const visitType = (type: JSONOutput.SomeType, fromUnion: boolean) => {
    switch (type.type) {
      case 'intersection':
        for (const member of type.types) visitType(member, fromUnion)
        break
      case 'union':
        conditional = true
        for (const member of type.types) visitType(member, true)
        break
      case 'reflection':
        visitDeclaration(type.declaration, fromUnion)
        break
      case 'reference': {
        const target = typeof type.target === 'number' ? byId.get(type.target) : undefined
        if (!target) {
          throw new Error(`${component}.${declaration.name}: unresolvable type ${type.name}`)
        }
        visitDeclaration(target, fromUnion)
        break
      }
      default:
        throw new Error(`${component}.${declaration.name}: unsupported type kind ${type.type}`)
    }
  }
  const visitDeclaration = (decl: JSONOutput.DeclarationReflection, fromUnion: boolean) => {
    for (const child of decl.children ?? []) members.push({ declaration: child, fromUnion })
    if (decl.type) visitType(decl.type, fromUnion)
  }
  visitDeclaration(declaration, false)
  return { members, conditional }
}

/**
 * The props Oriole adds or changes for `component`, plus the written-out
 * rules behind conditional props. `component` is the display name used in
 * error text, such as `Button` — its type is found as `${component}Props`
 * among the project's top-level declarations.
 */
export function referenceProps(
  project: JSONOutput.ProjectReflection,
  component: string,
): Pick<ComponentReference, 'props' | 'rules'> {
  const byId = collectIds(project)
  const declaration = topLevelDeclarations(project).find(
    (child) => child.name === `${component}Props`,
  )
  if (!declaration) {
    throw new Error(`${component}.${component}Props: no generated props`)
  }
  const { members, conditional } = collectMembers(declaration, byId, component)

  interface Merged {
    types: JSONOutput.SomeType[]
    comments: Set<string>
    defaultValue?: string | undefined
  }
  const merged = new Map<string, Merged>()
  for (const member of members) {
    if (!isOrioleProp(member)) continue
    const prop = member.declaration
    if (prop.kind !== ReflectionKind.Property) {
      throw new Error(`${component}.${prop.name}: unsupported member kind ${prop.kind}`)
    }
    const acc = merged.get(prop.name) ?? { types: [], comments: new Set<string>() }
    if (prop.type) acc.types.push(prop.type)
    const summary = commentText(prop.comment?.summary)
    if (summary) acc.comments.add(summary)
    acc.defaultValue ??= tagText(prop.comment, '@default')
    merged.set(prop.name, acc)
  }
  if (merged.size === 0) {
    throw new Error(`${component}.${component}Props: no generated props`)
  }

  const rules = (declaration.comment?.blockTags ?? [])
    .filter((tag) => tag.tag === '@remarks')
    .map((tag) => commentText(tag.content))
    .filter(Boolean)
  if (conditional && rules.length === 0) {
    throw new Error(`${component}.${component}Props: conditional props need a @remarks rule`)
  }

  const props: ReferenceProp[] = [...merged.entries()].map(([name, acc]) => {
    const description = [...acc.comments].join(' ')
    if (!description) throw new Error(`${component}.${name}: missing description`)
    const flat = acc.types.flatMap((type) => (type.type === 'union' ? [...type.types] : [type]))
    const rendered = renderUnion(flat, byId, `${component}.${name}`)
    if (!rendered) throw new Error(`${component}.${name}: missing type`)
    return acc.defaultValue === undefined
      ? { name, type: rendered, description }
      : { name, type: rendered, defaultValue: acc.defaultValue, description }
  })
  props.sort((a, b) => a.name.localeCompare(b.name))
  return { props, rules }
}
