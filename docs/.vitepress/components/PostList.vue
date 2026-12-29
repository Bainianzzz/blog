<script setup lang="ts">
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'
import { data as posts } from '@/theme/posts.data'

const props = withDefaults(defineProps<{ limit?: number; section?: 'all' | 'blog' | 'notes' }>(), {
  section: 'blog',
})
const { localeIndex } = useData()
const entries = computed(() => posts
  .filter(post => props.section === 'all' || post.url.startsWith(`/${props.section}/`))
  .slice(0, props.limit))
</script>

<template>
  <p v-if="!entries.length">{{ localeIndex === 'en' ? 'No posts yet.' : '暂无文章。' }}</p>
  <ul v-else class="posts">
    <li v-for="post in entries" :key="post.url">
      <a :href="withBase(post.url)">
        <span class="post-title" :lang="post.lang">
          <span class="post-lang">{{ post.lang.startsWith('en') ? 'English' : '中文' }}</span>
          {{ post.title }}
        </span>
        <time :datetime="post.date">{{post.date.replaceAll('-', '.')}}</time>
      </a>
    </li>
  </ul>
</template>
