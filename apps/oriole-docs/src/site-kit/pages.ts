/**
 * One docs page discovered from an MDX file under the pages directory:
 * the frontmatter metadata plus the site-root-relative address the page is
 * served at. The same list drives the routes, the shell copies the build
 * writes and (later) the sidebar and site tests — adding a page is adding
 * one `.mdx` file.
 */
export interface Page {
  /** Page heading, used for the document title and navigation labels. */
  readonly title: string
  /** Sidebar group the page belongs to, such as `Getting started`. Display text; not a slug. */
  readonly category: string
  /** Sort position inside the category; ties break on `path`. */
  readonly order: number
  /** Site-root-relative address ending in a slash, such as `/components/button/`. */
  readonly path: string
}
