// Theme and density preferences: which root attribute each one drives, its
// allowed values and where it persists. The same table generates the
// `transformIndexHtml` bootstrap snippet (`preferencesBootstrap`) that
// restores a stored choice before first paint, so a reader who chose Light
// never sees a flash of dark. Both work when storage is blocked: the
// attribute is set first and storage failures are swallowed.
//
// The generated script contains only ASCII and serializes this trusted
// constant, never page or user data — it is safe to inline ahead of the
// stylesheets.

/** One preference: the root attribute it drives, its allowed values and its storage key. */
export interface Preference {
  readonly attribute: string
  readonly values: readonly string[]
  readonly storageKey: string
}

/** The site's remembered preferences. */
export const preferences = {
  theme: {
    attribute: 'data-ptp-theme',
    values: ['dark', 'light'],
    storageKey: 'oriole-docs-theme',
  },
  density: {
    attribute: 'data-ptp-density',
    values: ['compact', 'comfortable'],
    storageKey: 'oriole-docs-density',
  },
} as const satisfies Record<string, Preference>

/** A preference name: `theme` or `density`. */
export type PreferenceName = keyof typeof preferences

/** The values one preference accepts, such as `'dark' | 'light'` for `theme`. */
export type PreferenceValue<N extends PreferenceName> = (typeof preferences)[N]['values'][number]

/**
 * Apply a preference: set the root attribute immediately, then remember the
 * choice. Storage may be unavailable (private mode, blocked); the page still
 * reflects the choice for the session.
 */
export function setPreference<N extends PreferenceName>(name: N, value: PreferenceValue<N>): void {
  const preference = preferences[name]
  document.documentElement.setAttribute(preference.attribute, value)
  try {
    localStorage.setItem(preference.storageKey, value)
  } catch {
    // Storage blocked: the attribute above already restyled the page.
  }
}

/** The current value of a preference from the document root, or undefined. */
export function getPreference<N extends PreferenceName>(name: N): PreferenceValue<N> | undefined {
  const preference = preferences[name]
  const value = document.documentElement.getAttribute(preference.attribute)
  return (preference.values as readonly string[]).includes(value ?? '')
    ? (value as PreferenceValue<N>)
    : undefined
}

/**
 * The `<script>` contents that restore stored preferences onto the document
 * root before stylesheets apply. Generated from the same `preferences` table
 * the app uses, so the two can never disagree. Only listed values are
 * applied; storage failures are ignored.
 */
export function preferencesBootstrap(): string {
  const table = Object.fromEntries(
    Object.values(preferences).map((p) => [p.storageKey, [p.attribute, p.values]]),
  )
  return (
    `var p=${JSON.stringify(table)};` +
    'for(var k in p){try{var v=localStorage.getItem(k)}catch(e){continue}' +
    'if(p[k][1].indexOf(v)>=0)document.documentElement.setAttribute(p[k][0],v)}'
  )
}
