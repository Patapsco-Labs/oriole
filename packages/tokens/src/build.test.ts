import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const build = fileURLToPath(new URL('../build.mjs', import.meta.url))
const sources = fileURLToPath(new URL('../tokens', import.meta.url))

type TokenFile = Record<string, Record<string, { $value?: unknown } | undefined>>

function withModifiedTokens(file: string, edit: (json: TokenFile) => void) {
  const cwd = mkdtempSync(join(tmpdir(), 'oriole-tokens-'))
  try {
    cpSync(sources, join(cwd, 'tokens'), { recursive: true })
    const source = join(cwd, 'tokens', file)
    const json: TokenFile = JSON.parse(readFileSync(source, 'utf8'))
    edit(json)
    writeFileSync(source, JSON.stringify(json))
    const result = spawnSync(process.execPath, [build], { cwd, encoding: 'utf8' })
    if (result.error) throw result.error
    expect(result.status).toBe(1)
    expect(existsSync(join(cwd, 'dist', 'tokens.css'))).toBe(false)
    return result.stderr
  } finally {
    rmSync(cwd, { recursive: true, force: true })
  }
}

describe('semantic color coverage', () => {
  it('fails when a theme is missing a semantic color', () => {
    const stderr = withModifiedTokens('scales-light.json', (json) => {
      delete json.color?.scrim
    })
    expect(stderr).toContain('light: missing semantic color token --ptp-color-scrim')
  })

  it('fails when a shared semantic color is missing', () => {
    const stderr = withModifiedTokens('semantic-color.json', (json) => {
      delete json.color?.['surface-active']
    })
    expect(stderr).toContain('missing semantic color token --ptp-color-surface-active')
  })
})

describe('contrast', () => {
  it('fails when on-solid text drops below 4.5:1', () => {
    const stderr = withModifiedTokens('scales-dark.json', (json) => {
      const step = json.red?.['10']
      if (step) step.$value = { colorSpace: 'srgb', components: [197 / 255, 83 / 255, 62 / 255] }
    })
    expect(stderr).toContain('dark')
    expect(stderr).toContain('--ptp-color-danger-on-solid')
    expect(stderr).toContain('--ptp-color-danger-solid-hover')
    expect(stderr).toContain('4.486')
    expect(stderr).toContain('4.5:1')
  })

  it('fails when a non-text pair drops below 3:1', () => {
    const stderr = withModifiedTokens('semantic-color.json', (json) => {
      const strong = json.color?.['border-strong']
      if (strong) strong.$value = '{sand.1}'
    })
    expect(stderr).toContain('--ptp-color-border-strong')
    expect(stderr).toContain('--ptp-color-bg')
    expect(stderr).toContain('3:1')
  })
})

describe('intent distinctness', () => {
  it.each([
    ['solid', '9', [61 / 255, 105 / 255, 138 / 255]],
    ['solid-hover', '10', [47 / 255, 91 / 255, 123 / 255]],
  ] as const)('fails when %s reads as another intent', (part, step, components) => {
    const stderr = withModifiedTokens('scales-light.json', (json) => {
      const green = json.green?.[step]
      if (green) green.$value = { colorSpace: 'srgb', components }
    })
    expect(stderr).toContain('light')
    expect(stderr).toContain(`--ptp-color-primary-${part}`)
    expect(stderr).toContain(`--ptp-color-success-${part}`)
    expect(stderr).toContain('0.003')
    expect(stderr).toContain('minimum 0.12')
  })

  it('fails when the declared minimum is invalid', () => {
    const stderr = withModifiedTokens('semantic-color.json', (json) => {
      Object.assign(json.$extensions?.['com.patapsco.color-checks'] ?? {}, {
        intentDistance: { minimum: null },
      })
    })
    expect(stderr).toContain('invalid intent distance minimum')
  })
})
