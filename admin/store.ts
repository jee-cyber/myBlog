import { createContext, useContext } from 'react'
import type { Blog, Article } from '../src/content/types'

export interface Snapshot extends Blog {
  drafts: Article[]
  covers: string[]
  revision: string
}

export interface Store {
  data: Snapshot
  saving: boolean
  update: (patch: Partial<Blog & { drafts: Article[] }>, success?: string) => Promise<Snapshot>
  upload: (file: File) => Promise<string>
  deleteCover: (name: string) => Promise<void>
  setDirty: (value: boolean) => void
}

export const StoreContext = createContext<Store | null>(null)
export function useStore() {
  return useContext(StoreContext)!
}

export const base = import.meta.env.BASE_URL
export const imageUrl = (name: string) => base + 'art/' + name + '.webp'
export const articleUrl = (slug: string) => base + 'articles/' + slug + '/'

export async function request<T>(init?: RequestInit, path = ''): Promise<T> {
  const response = await fetch(base + 'admin/api' + path, {
    ...init,
    headers: { 'X-Blog-Admin': '1', ...init?.headers },
    cache: 'no-store',
  })
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('无法连接后台，请通过 pnpm admin 启动本地服务。')
  }
  const body = await response.json()
  if (!response.ok) throw new Error(body.error || '操作失败，请稍后重试。')
  return body
}

// Encode user images in the blog's existing WebP format, stripping EXIF metadata.
export async function uploadImage(file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 12 * 1024 * 1024) {
    throw new Error('请选择 12 MB 以内的 JPG、PNG 或 WebP 图片。')
  }
  const image = await createImageBitmap(file).catch(() => { throw new Error('无法读取这张图片。') })
  const scale = Math.min(1, 2048 / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(image.width * scale))
  canvas.height = Math.max(1, Math.round(image.height * scale))
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()
  const body = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/webp', 0.9))
  if (body?.type !== 'image/webp') throw new Error('当前浏览器不支持转换 WebP，请使用新版浏览器。')
  return (await request<{cover:string}>({ method: 'POST', body }, '/cover')).cover
}

export const categoryClass = (categories: string[], category: string) =>
  'category color-' + (categories.indexOf(category) % 6)

export function saveArticle(data: Snapshot, article: Article, draft: boolean) {
  function upsert(list: Article[]) {
    return list.some(item => item.slug === article.slug)
      ? list.map(item => item.slug === article.slug ? article : item)
      : [article, ...list]
  }
  const other = (item: Article) => item.slug !== article.slug
  return {
    drafts: draft ? upsert(data.drafts) : data.drafts.filter(other),
    articles: draft ? data.articles.filter(other) : upsert(data.articles),
    projects: draft ? unlink(data, [article.slug]) : data.projects,
  }
}

export function unlink(data: Snapshot, slugs: string[]) {
  return data.projects.map(p => slugs.includes(p.article) ? { ...p, article: '' } : p)
}

export function linkWarning(data: Snapshot, slugs: string[]) {
  const linked = data.projects.filter(p => slugs.includes(p.article))
  return linked.length ? '将同时解除与「' + linked.map(p => p.name).join('、') + '」的关联。' : ''
}
