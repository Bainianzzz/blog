<script setup lang="ts">
import { onMounted, ref, useId, watch } from 'vue'
import { useData } from 'vitepress'

const props = defineProps<{ source: string }>()
const { isDark, lang } = useData()
const id = `diagram-${useId()}`
const svg = ref('')
const error = ref('')

onMounted(() => {
  watch([() => props.source, isDark], async ([source, dark], _, onCleanup) => {
    let active = true
    onCleanup(() => { active = false })
    try {
      const { default: mermaid } = await import('mermaid')
      if (!active) return
      mermaid.initialize({
        startOnLoad: false,
        suppressErrorRendering: true,
        theme: dark ? 'dark' : 'default',
        themeVariables: dark ? {} : {
          actorBorder: 'var(--color-primary)',
          actorLineColor: 'var(--color-primary)',
          actorBkg: 'var(--color-primary-soft)',
        },
        sequence: { useMaxWidth: false },
      })
      const result = await mermaid.render(id, source)
      if (active) {
        svg.value = result.svg
        error.value = ''
      }
    } catch (err) {
      if (active) error.value = String(err)
    }
  }, { immediate: true })
})
</script>

<template>
  <div v-if="error" role="alert">
    <p>{{ lang === 'en' ? 'Mermaid rendering failed' : 'Mermaid 渲染失败' }}</p>
    <pre>{{ error }}</pre>
  </div>
  <div v-else-if="svg" class="diagram" v-html="svg" />
  <pre v-else>{{ source }}</pre>
</template>

<style scoped>
.diagram {
  margin: 1.5em 0;
  overflow-x: auto;
  line-height: normal;
}
.diagram :deep(svg) {
  display: block;
  margin: auto;
  max-width: none;
}
</style>
