<script setup lang="ts">
import { computed } from 'vue'
import { withBase } from 'vitepress'
import { data as posts } from '@/theme/posts.data'

const props = defineProps<{
  /** 按 URL 前缀取文章，如 /blog/ */
  prefix?: string
  limit?: number
}>()

const list = computed(() =>
  posts.filter((post) => post.url.startsWith(props.prefix ?? '')).slice(0, props.limit),
)
</script>

<template>
  <ul class="posts">
    <li v-for="post in list" :key="post.url">
      <a :href="withBase(post.url)">{{post.title}}<time :datetime="post.date">{{post.date.replaceAll('-', '.')}}</time></a>
    </li>
  </ul>
</template>
