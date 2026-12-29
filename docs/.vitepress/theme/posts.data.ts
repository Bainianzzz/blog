import { createContentLoader } from 'vitepress'

export interface Post {
  title: string
  url: string
  date: string
  lang: string
}

declare const data: Post[]
export { data }

export default createContentLoader(
  ['blog/*.md', 'notes/*.md'],
  {
    transform(raw): Post[] {
      return raw
        .map(({ url, frontmatter }) => ({
          title: frontmatter.title ?? url,
          url,
          date: toDateString(frontmatter.date),
          lang: frontmatter.lang ?? 'zh-CN',
        }))
        .sort((a, b) => b.date.localeCompare(a.date))
    },
  },
)

// frontmatter 里的 date 会被 YAML 解析成 Date，统一转成 YYYY-MM-DD
function toDateString(value: unknown): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10)
  return value ? String(value) : ''
}
