// Copies the built HTML shell into one folder per page so plain static
// servers find a file at each page's direct address, with no redirect rules.
// Asset URLs and the site-root marker are corrected for the copy's depth.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const dist = new URL('../dist/', import.meta.url)
const shell = readFileSync(new URL('./index.html', dist), 'utf8')

const page = new URL('./components/button/', dist)
mkdirSync(page, { recursive: true })
writeFileSync(
  new URL('./index.html', page),
  shell
    .replace('data-site-root="./"', 'data-site-root="../../"')
    .replaceAll(/\b(src|href)="\.\/(?=assets\/|favicon\.svg")/g, '$1="../../'),
)
