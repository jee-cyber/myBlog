export interface Chapter {
  heading: string
  paragraphs: string[]
  code?: { lang: string; text: string }
}

export interface Article {
  slug: string
  cover: string
  title: string
  category: string
  keywords: string
  summary: string
  chapters: Chapter[]
  markdown?: string
  date: string
}

export interface Project {
  id: string
  cover: string
  name: string
  stack: string
  intro: string
  detail: string
  article: string
}

export interface Profile {
  name: string
  title: string
  blog: string
  description: string
  github: string
  source: string
  site: string
  experience: string
  region: string
}

export interface Blog {
  articles: Article[]
  projects: Project[]
  categories: string[]
  profile: Profile
}
