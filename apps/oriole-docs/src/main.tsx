import './site.css'
import '@patapsco/tokens/tokens.css'
import '@patapsco/tokens/fonts.css'
import '@patapsco/oriole/button.css'
import '@patapsco/oriole/collapsible.css'
import '@patapsco/oriole/divider.css'
import '@patapsco/oriole/icon.css'
import '@patapsco/oriole/switch.css'
import { site } from './site'
import { renderSite } from './site-kit/site-router'

const mount = document.getElementById('app')
if (mount) {
  void renderSite(mount, site).catch(() => {
    // The shell's own status node is still mounted when the first page's
    // chunk could not load — turn it into the alert.
    const status = mount.querySelector('[data-docs-loading]')
    if (status) {
      status.setAttribute('role', 'alert')
      status.textContent = 'Could not load this page. Reload to try again.'
    }
  })
}
