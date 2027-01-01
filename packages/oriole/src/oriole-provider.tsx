import type { JSX } from '@solidjs/web'
import { createContext, useContext } from 'solid-js'
import type { IconSource } from './icon/icon'
import { type BuiltInIcons, builtInIcons } from './internal/built-in-icons'

/** Props for OrioleProvider. */
export interface OrioleProviderProps {
  children?: JSX.Element
  /** Replacement icons for Oriole's built-ins. Names left out keep their default. */
  icons?: Partial<BuiltInIcons>
}

type ResolveIcon = (name: keyof BuiltInIcons) => IconSource

const IconsContext = createContext<ResolveIcon>((name) => builtInIcons[name])

/**
 * Set Oriole-wide defaults for a subtree. Today that is replacements for the
 * built-in icons; a nested provider changes only the names it sets.
 *
 * ```tsx
 * <OrioleProvider icons={{ check: myCheck }}>
 *   <App />
 * </OrioleProvider>
 * ```
 */
export function OrioleProvider(props: OrioleProviderProps) {
  const inherited = useContext(IconsContext)
  const resolve: ResolveIcon = (name) => props.icons?.[name] ?? inherited(name)
  return <IconsContext value={resolve}>{props.children}</IconsContext>
}

/** Resolve a built-in icon for the current subtree. The consumption seam for Oriole's own components. */
export function useBuiltInIcon(name: keyof BuiltInIcons): () => IconSource {
  const resolve = useContext(IconsContext)
  return () => resolve(name)
}
