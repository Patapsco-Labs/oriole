import { defineMain } from 'storybook-solidjs-vite'

export default defineMain({
  framework: 'storybook-solidjs-vite',
  stories: ['../packages/**/*.stories.@(js|jsx|ts|tsx)'],
  features: { sidebarOnboardingChecklist: false, menuOnboardingChecklist: false },
  core: { disableTelemetry: true },
})
