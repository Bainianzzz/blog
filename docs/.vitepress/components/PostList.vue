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
      <a :href="withBase(post.url)">
        <span class="post-title">
          {{ post.title }}
          <span v-for="tag in post.tags" :key="tag" class="post-tag">{{ tag }}</span>
        </span>
        <time :datetime="post.date">{{post.date.replaceAll('-', '.')}}</time>
      </a>
    </li>
  </ul>
</template>
