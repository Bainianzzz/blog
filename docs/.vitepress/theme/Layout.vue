<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {useData,withBase} from 'vitepress'
import Sky from '@/components/Sky.vue'
const {localeIndex,page,frontmatter,isDark}=useData()
const selected = ref(-1)
watch(() => page.value.relativePath, () => { selected.value = -1 })
const en=computed(()=>localeIndex.value==='en')
const base=computed(()=>en.value?'/en':'')
const path=computed(()=>page.value.relativePath.replace(/^(en|zh)\//,'').replace(/index\.md$/,'').replace(/\.md$/,'.html'))
const section=computed(()=>['blog/','notes/'].find(prefix=>path.value.startsWith(prefix))??'')
const showStars=computed(()=>frontmatter.value.layout==='stars'||path.value===section.value)
const alternate=computed(()=>(en.value?'':'/en')+'/'+section.value)
const nav=computed(()=>[
  ['',en.value?'Home':'首页'],['blog/',en.value?'Blog':'博客'],
  ['notes/',en.value?'Notes':'随笔'],
])
</script>
<template>
<div class="shell" :class="{ 'has-stars': showStars }">
  <Sky v-if="showStars" background/>
  <header class="top">
    <a class="github" href="https://github.com/Bainianzzz" aria-label="GitHub">
      <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24"><path fill="currentColor" d="M12 .297c-6.63 0-12 5.373-12 12c0 5.303 3.438 9.8 8.205 11.385c.6.113.82-.258.82-.577c0-.285-.01-1.04-.015-2.04c-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729c1.205.084 1.838 1.236 1.838 1.236c1.07 1.835 2.809 1.305 3.495.998c.108-.776.417-1.305.76-1.605c-2.665-.3-5.466-1.332-5.466-5.93c0-1.31.465-2.38 1.235-3.22c-.135-.303-.54-1.523.105-3.176c0 0 1.005-.322 3.3 1.23c.96-.267 1.98-.399 3-.405c1.02.006 2.04.138 3 .405c2.28-1.552 3.285-1.23 3.285-1.23c.645 1.653.24 2.873.12 3.176c.765.84 1.23 1.91 1.23 3.22c0 4.61-2.805 5.625-5.475 5.92c.42.36.81 1.096.81 2.22c0 1.606-.015 2.896-.015 3.286c0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></svg>
    </a>
    <nav><a v-for="[href,label] in nav" :key="href" :aria-current="(href?path.startsWith(href):!path)?'page':undefined" :href="withBase(base+'/'+href)">{{label}}</a>
    <button class="appearance" type="button" role="switch" :aria-checked="isDark"
      :aria-label="en?'Dark mode':'夜间模式'" @click="isDark = !isDark">
      <span aria-hidden="true"></span>
    </button>
    <a class="locale" :href="withBase(alternate)">{{en?'CN':'英文'}}</a></nav>
  </header>
  <main v-if="page.isNotFound"><h1>404</h1><a :href="withBase(base+'/')">{{en?'Home':'返回首页'}}</a></main>
  <main v-else-if="frontmatter.layout==='stars'">
    <section class="hero">
      <Sky v-model:selected="selected"/>
      <div class="copy">
        <h1>{{en?'Hi, I’m Qiyang Zhou':'你好，我是 Qiyang Zhou'}}<span>.</span></h1>
        <Content />
      </div>
    </section>
    <div class="heading"><h2>{{en?'Recent writing':'最近写的'}}</h2><a :href="withBase(base+'/blog/')">{{en?'All posts':'全部文章'}}</a></div>
    <PostList v-model:selected="selected" section="all" :limit="5"/>
  </main>
  <main v-else class="inside">
    <h1 v-if="frontmatter.hero">{{frontmatter.hero.name}}</h1>
    <Content :class="{'vp-doc':!path.endsWith('/')}"/>
  </main>
  <footer>© Qiyang Zhou</footer>
</div>
</template>
