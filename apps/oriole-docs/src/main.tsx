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
if (mount) renderSite(mount, site)
