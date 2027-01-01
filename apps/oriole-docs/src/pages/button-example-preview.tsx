import { Loading, lazy } from 'solid-js'

const ButtonExample = lazy(() => import('./button-example'), { export: 'ButtonExample' })

/** Reserve the Button story's space while its portable runtime loads. */
export function ButtonExamplePreview() {
  return (
    <div data-docs-example>
      <Loading fallback={<p role="status">Loading Button example...</p>}>
        <ButtonExample />
      </Loading>
    </div>
  )
}
