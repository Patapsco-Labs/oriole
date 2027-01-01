import Color from 'colorjs.io'

const intents = ['primary', 'success', 'warning', 'danger']

const required = [
  'bg',
  'surface',
  'surface-raised',
  'surface-hover',
  'surface-active',
  'surface-selected',
  'input',
  'tooltip',
  'tooltip-text',
  'scrim',
  'border-subtle',
  'border',
  'border-strong',
  'focus-ring',
  'text',
  'text-muted',
  ...intents.flatMap((intent) =>
    ['subtle', 'subtle-hover', 'border', 'solid', 'solid-hover', 'text', 'on-solid'].map(
      (part) => `${intent}-${part}`,
    ),
  ),
]

const cssName = (name) => `--ptp-color-${name}`

/** Checks resolved semantic colors and returns their CSS names. */
export function validateColors(theme, tokens, checks) {
  const values = new Map(
    tokens
      .filter(({ name }) => name.startsWith('ptp-color-'))
      .map(({ name, $value }) => [`--${name}`, $value]),
  )
  for (const name of required) {
    if (!values.has(cssName(name))) {
      throw new Error(`${theme}: missing semantic color token ${cssName(name)}`)
    }
  }
  const color = (name) => {
    const value = values.get(cssName(name))
    if (typeof value !== 'string' || !/^#[\da-f]{6}$/i.test(value)) {
      throw new Error(`${theme}: ${cssName(name)} must resolve to an opaque sRGB hex color`)
    }
    return new Color(value)
  }
  for (const [foreground, { against, minimum }] of Object.entries(checks.contrast)) {
    if (!Number.isFinite(minimum) || minimum <= 0) {
      throw new Error(`${theme}: invalid contrast minimum for ${cssName(foreground)}`)
    }
    for (const background of against) {
      // https://www.w3.org/TR/WCAG22/#dfn-contrast-ratio
      const ratio = color(foreground).contrast(color(background), 'WCAG21')
      if (ratio < minimum) {
        throw new Error(
          `${theme}: ${cssName(foreground)} on ${cssName(background)} has contrast ${ratio.toFixed(3)}:1; minimum ${minimum}:1`,
        )
      }
    }
  }
  const { minimum } = checks.intentDistance
  if (!Number.isFinite(minimum) || minimum <= 0) {
    throw new Error(`${theme}: invalid intent distance minimum`)
  }
  for (const part of ['solid', 'solid-hover']) {
    const names = intents.map((intent) => `${intent}-${part}`)
    for (const [index, first] of names.entries()) {
      for (const second of names.slice(index + 1)) {
        // https://www.w3.org/TR/css-color-4/#deltaEOK
        const distance = color(first).deltaE(color(second), 'OK')
        if (distance < minimum) {
          throw new Error(
            `${theme}: ${cssName(first)} and ${cssName(second)} have ΔEOK ${distance.toFixed(3)}; minimum ${minimum}`,
          )
        }
      }
    }
  }
  return new Set(values.keys())
}
