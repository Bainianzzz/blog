<script setup lang="ts">
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'
import { data as posts } from '@/theme/posts.data'

const props = withDefaults(defineProps<{ limit?: number; section?: 'all' | 'blog' | 'notes' }>(), {
  section: 'blog',
})
const selected = defineModel<number>('selected', { default: -1 })
const { localeIndex } = useData()
const entries = computed(() => posts
  .filter(post => props.section === 'all' || post.url.startsWith(`/${props.section}/`))
  .slice(0, props.limit))
</script>

<template>
  <p v-if="!entries.length">{{ localeIndex === 'en' ? 'No posts yet.' : '暂无文章。' }}</p>
  <ul v-else class="posts">
    <li v-for="(post,i) in entries" :key="post.url">
      <a :href="withBase(post.url)" :class="{chosen: section === 'all' && selected % entries.length === i && selected >= 0}"
        @pointerenter="selected = i" @pointerleave="selected = -1"
        @focus="selected = i" @blur="selected = -1">
        <span class="post-title" :lang="post.lang">
          <span class="post-lang">{{ post.lang.startsWith('en') ? 'English' : '中文' }}</span>
          <span class="title-text">{{ post.title }}</span>
        </span>
        <time :datetime="post.date">{{post.date.replaceAll('-', '.')}}</time>
      </a>
    </li>
  </ul>
</template>

<style scoped>
.posts a{transition:background-color .22s,color .22s}
.posts a.chosen{background-color:var(--color-primary-soft);color:var(--color-primary-hover)}
.title-text{position:relative}
.title-text::after{
  content:"";position:absolute;inset:auto 0 0;height:2px;background:currentColor;
  transform:scaleX(0);transform-origin:left;transition:transform .3s ease-out;
}
.chosen .title-text::after{transform:scaleX(1)}
@media(prefers-reduced-motion:reduce){.posts a,.title-text::after{transition:none}}
</style>
