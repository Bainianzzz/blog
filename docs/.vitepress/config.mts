import { readFileSync } from 'node:fs'
import { defineConfig } from 'vitepress'
import tailwindcss from '@tailwindcss/vite'

// A standalone favicon cannot inherit the page's CSS variables.
const tokens = readFileSync(new URL('./theme/tokens.css', import.meta.url), 'utf8')
const primary = tokens.match(/--color-primary:\s*(#[\da-f]{6});/i)?.[1]
if (!primary) throw new Error('Expected a six-digit --color-primary in tokens.css')
const icon = readFileSync(new URL('../public/star.svg', import.meta.url), 'utf8')
  .replace('<path ', '<path fill="' + primary + '" ')

export default defineConfig({
  // docs/zh/** 挂到根路由，URL 里不出现 /zh/
  rewrites: (id: string) => id.replace(/^zh\//, ""),

  vite: {
    plugins: [tailwindcss()],
    resolve: {
      alias: {
        // docs/.vitepress/ → @/
        "@": new URL(".", import.meta.url).pathname,
      },
    },
  },

  base: process.env.PAGES_BASE || '/',
  outDir: '../dist',
  appearance: true,
  head: [['link', { rel: 'icon', href: 'data:image/svg+xml,' + encodeURIComponent(icon) }]],
  locales: {
    root: { label: '中文', lang: 'zh-CN', title: 'Bainianzzz', description: 'Qiyang Zhou 的 AI 与 Web 开发笔记' },
    en: { label: 'English', lang: 'en', title: 'Bainianzzz', description: 'Notes on AI and web development by Qiyang Zhou' },
  },
})
