import '@patapsco/tokens/tokens.css'
// Working values for the tokens tickets 03 and 04 have not landed yet. Preview only;
// nothing in packages/ may import this file.
import '../docs/design/tokens.css'
import '../packages/oriole/src/button/button.css'
import './preview.css'
import { createJSXDecorator, definePreview } from 'storybook-solidjs-vite'

export default definePreview({
  addons: [],
  parameters: { layout: 'fullscreen' },
  globalTypes: {
    theme: {
      description: 'Token color scheme',
      toolbar: {
        title: 'Theme',
        icon: 'circlehollow',
        items: [
          { value: 'dark', title: 'Dark' },
          { value: 'light', title: 'Light' },
        ],
        dynamicTitle: true,
      },
    },
    density: {
      description: 'Control density',
      toolbar: {
        title: 'Density',
        icon: 'grow',
        items: [
          { value: 'compact', title: 'Compact' },
          { value: 'comfortable', title: 'Comfortable' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: 'dark', density: 'compact' },
  decorators: [
    createJSXDecorator((Story, context) => (
      <div
        class="oriole-preview"
        data-ptp-theme={context.globals.theme}
        data-ptp-density={context.globals.density}
      >
        <Story />
      </div>
    )),
  ],
})
