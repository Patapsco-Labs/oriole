// Renders one component's generated reference — the Props, Parts and data
// attributes and Component variables sections — as named, keyboard-scrollable
// tables mirroring docs/design/docs-site.html. Descriptions carry inline code
// as backticked text, split into real <code> nodes here (never innerHTML).

import { For, Show } from 'solid-js'
import type { ComponentReference } from './reference-data'

/** Split text on backtick pairs into alternating plain and `code` nodes. */
function InlineText(props: { readonly text: string }) {
  const segments = props.text.split(/`([^`]+)`/)
  return segments.map((segment, index) => (index % 2 === 1 ? <code>{segment}</code> : segment))
}

/**
 * The generated reference for one component, rendered from a
 * `virtual:docs-reference/<Component>` module's embedded data.
 */
export function ReferenceTables(props: { readonly reference: ComponentReference }) {
  return (
    <>
      <h2 id="props">Props</h2>
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: scrollable regions need focus for keyboard scrolling */}
      <section data-docs-table-scroll aria-labelledby="props" tabindex={0}>
        <table>
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Type</th>
              <th scope="col" data-docs-reference-default>
                Default
              </th>
              <th scope="col">Description</th>
            </tr>
          </thead>
          <tbody>
            <For each={props.reference.props}>
              {(prop) => (
                <tr>
                  <td>
                    <code>{prop.name}</code>
                  </td>
                  <td>
                    <code>{prop.type}</code>
                  </td>
                  <td data-docs-reference-default>
                    <Show when={prop.defaultValue}>{(value) => <code>{value()}</code>}</Show>
                  </td>
                  <td>
                    <InlineText text={prop.description} />
                  </td>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      </section>
      <For each={props.reference.rules}>
        {(rule) => (
          <p>
            <InlineText text={rule} />
          </p>
        )}
      </For>
      <Show when={props.reference.nativeElement}>
        {(tag) => (
          <p>
            Also accepts the native{' '}
            <a
              href={`https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/${tag()}`}
            >
              {tag()} element
            </a>{' '}
            attributes.
          </p>
        )}
      </Show>
      <h2 id="parts">Parts and data attributes</h2>
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: scrollable regions need focus for keyboard scrolling */}
      <section data-docs-table-scroll aria-labelledby="parts" tabindex={0}>
        <table>
          <thead>
            <tr>
              <th scope="col">Part</th>
              <th scope="col">Data attributes</th>
            </tr>
          </thead>
          <tbody>
            <For each={props.reference.parts}>
              {(part) => (
                <tr>
                  <td>
                    <code>{part.name}</code>
                  </td>
                  <td>
                    {part.attributes.map((attribute) => (
                      <>
                        <code>{attribute}</code>{' '}
                      </>
                    ))}
                  </td>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      </section>
      <h2 id="variables">Component variables</h2>
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: scrollable regions need focus for keyboard scrolling */}
      <section data-docs-table-scroll aria-labelledby="variables" tabindex={0}>
        <table>
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Default</th>
              <th scope="col">Description</th>
            </tr>
          </thead>
          <tbody>
            <For each={props.reference.variables}>
              {(variable) => (
                <tr>
                  <td>
                    <code>{variable.name}</code>
                  </td>
                  <td>
                    <code>{variable.defaultValue}</code>
                    {variable.overrides.map((override) => (
                      <>
                        <br />
                        <code>{override.condition}</code>: <code>{override.value}</code>
                      </>
                    ))}
                  </td>
                  <td>{variable.description}</td>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      </section>
    </>
  )
}
