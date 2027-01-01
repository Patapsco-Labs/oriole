import '@patapsco/tokens/tokens.css'
import '@patapsco/tokens/fonts.css'
import '../packages/oriole/dist/styles.css'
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
