import '@patapsco/tokens/tokens.css'
import '@patapsco/tokens/fonts.css'
import '@patapsco/oriole/button.css'
import './site.css'
import { createRouter } from '@solidjs/router'
import { render } from '@solidjs/web'
import { ButtonPage } from './pages/button-page'

const mount = document.getElementById('app')
if (mount) {
  const Router = createRouter({
    // The shell marker records where this copy sits relative to the site
    // root, so the same build works at a domain root or any subpath.
    base: new URL(mount.dataset.siteRoot ?? './', window.location.href).pathname,
    routes: [{ path: ['/', '/components/button/'], component: ButtonPage }],
  })
  render(() => <Router />, mount)
}
