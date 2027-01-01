import type { OrioleProviderProps } from '@patapsco/oriole/provider'

/** Provider props as a consumer writes them, replacing one built-in icon. */
export const providerProps: OrioleProviderProps = {
  icons: { check: [['path', { d: 'M4 12.5L9.5 18L20 6.5' }]] },
}
