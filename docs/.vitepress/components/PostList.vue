<script setup lang="ts">
import { withBase } from 'vitepress'
import { data as posts } from '@/theme/posts.data'

defineProps<{ limit?: number }>()
</script>

<template>
  <ul class="posts">
    <li v-for="post in posts.slice(0, limit)" :key="post.url">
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
