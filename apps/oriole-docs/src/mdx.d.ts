declare module '*.mdx' {
  import type { Component } from 'solid-js'

  /**
   * A compiled MDX page. Every element it emits resolves through
   * `components`, so the map must cover each tag (`src/site-kit/mdx-tags.ts`).
   * `Component<never>` accepts a component of any props shape.
   */
  const Content: Component<{ components?: Record<string, Component<never>> }>
  export default Content
}
