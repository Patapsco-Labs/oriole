import type { JSX } from '@solidjs/web'
import { parts } from './anatomy'

/** Props for Panel and its header part. */
export type PanelProps = JSX.HTMLAttributes<HTMLElement>

function PanelRoot(props: PanelProps) {
  return <section {...props} {...parts.root} />
}

function PanelHeader(props: JSX.HTMLAttributes<HTMLElement>) {
  return <header {...props} {...parts.header} />
}

function PanelBody(props: JSX.HTMLAttributes<HTMLDivElement>) {
  return <div {...props} {...parts.body} />
}

/**
 * Group related content in a bordered surface. `Panel.Header` and `Panel.Body`
 * are optional; compose what the widget needs.
 *
 * ```tsx
 * <Panel>
 *   <Panel.Header>
 *     <Icon icon={layers} />
 *     <span style={{ flex: '1' }}>Layers</span>
 *   </Panel.Header>
 *   <Panel.Body>Three layers are visible.</Panel.Body>
 * </Panel>
 * ```
 */
export const Panel = Object.assign(PanelRoot, {
  Root: PanelRoot,
  Header: PanelHeader,
  Body: PanelBody,
})
