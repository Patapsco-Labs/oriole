import { mdxTags } from '../site-kit/mdx-tags'
import ButtonDoc from './button.mdx'

/** The Button docs page: authored MDX in a single scrolling article. */
export function ButtonPage() {
  return (
    <main>
      <article>
        <ButtonDoc components={mdxTags} />
      </article>
    </main>
  )
}
