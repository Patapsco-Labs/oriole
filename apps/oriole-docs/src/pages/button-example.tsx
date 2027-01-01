import { createSignal } from 'solid-js'
import { composeStories } from 'storybook-solidjs-vite'
import * as stories from '../../../../packages/oriole/src/button/button.stories'

const { Solid } = composeStories(stories)

/** The Button "Solid" story with a visible response to its Default button's onClick. */
export function ButtonExample() {
  const [count, setCount] = createSignal(0)
  return (
    <>
      <Solid onClick={() => setCount((n) => n + 1)} />
      <p role="status">Clicks: {count()}</p>
    </>
  )
}
