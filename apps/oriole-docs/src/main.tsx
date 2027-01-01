import './site.css'
import '@patapsco/tokens/tokens.css'
import '@patapsco/tokens/fonts.css'
import '@patapsco/oriole/button.css'
import { createRouter } from '@solidjs/router'
import { render } from '@solidjs/web'
import { ButtonPage } from './pages/button-page'

const mount = document.getElementById('app')
if (mount) {
  const Router = createRouter({
    // The shell marker records where this copy sits relative to the site
    // root, so the same build works at a domain root or any subpath.
    base: decodeURIComponent(
      new URL(mount.dataset.siteRoot ?? './', window.location.href).pathname,
    ),
    // Links between docs pages need the link attribute; section links stay native.
    explicitLinks: true,
    routes: [{ path: ['/', '/components/button/'], component: ButtonPage }],
  })
  render(() => <Router />, mount)
}
