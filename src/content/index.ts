import blog from './blog.json'
import type { Article, Blog } from './types'

export const { articles, projects, categories, profile }: Blog = blog
export const articlePath = (slug: string) => `/articles/${slug}/`
export const artwork = (name: string) => `${import.meta.env.BASE_URL}art/${name}.webp`

export function minutes(article: Article) {
  const length = article.chapters.reduce((sum, c) => sum + c.paragraphs.join('').length + (c.code?.text.length ?? 0), 0)
  return Math.ceil(length / 320)
}

// Recreate routes and search data in the blog tab without reloading the editor.
if (import.meta.hot && !import.meta.env.SSR) {
  import.meta.hot.accept('./blog.json', () => window.location.reload())
}
