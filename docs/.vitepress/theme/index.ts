// https://vitepress.dev/guide/custom-theme
import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import MermaidDiagram from "@/components/MermaidDiagram.vue"
import PostList from "@/components/PostList.vue"
import "@/theme/style.css"

import Layout from "@/theme/Layout.vue"

export default {
  Layout,
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component("MermaidDiagram", MermaidDiagram)
    app.component("PostList", PostList)
  },
} satisfies Theme
