<script setup lang="ts">
import { useData, withBase } from 'vitepress'
import { data as posts } from '@/theme/posts.data'

const { localeIndex } = useData()
const selected = defineModel<number>('selected', { default: -1 })
const recent = posts.slice(0, 5)

// Seeded coordinates keep the sky identical across static rendering and hydration.
defineProps<{ background?: boolean }>()
let seed=1834474051
function random(){seed=seed*16807%2147483647;return seed/2147483647}
const constellations=[
  [[45,164],[107,118],[155,130],[202,68],[240,92],[276,38]],
  [[181,211],[246,168],[303,186],[335,123],[387,99],[365,49]],
  [[303,186],[349,228],[405,195]]
]
const points = [...new Set(constellations.flat().map(p => p.join(',')))]
// Keep the five linked stars spread across both constellations.
const linked = ['45,164','387,99','276,38','181,211','303,186']
const magnitudes = [2.85,3.05,3.58,3.69,3.77,4.08,4.12,4.13,4.27,4.49,4.51,4.72,4.77,4.82,4.49,4.51,4.72,4.77,4.82]
const stars = [...linked, ...points.filter(p => !linked.includes(p)),
  '118,51','80,216','263,243','416,143','291,99'].map((point, i) => {
  const bright = i < linked.length
  const mag = magnitudes[i]
  const flux = 10 ** (-.4 * (mag - magnitudes[0]))
  return {
    point, bright,
    radius: 5 * flux ** .55,
    duration: bright ? 2.1 + (mag - 2.85) : 7 + (mag - 4) * 3,
  }
})

const layers = [463, 517, 571].map(size => ({
  size,
  stars: Array.from({ length: 32 }, () => ({
    x: 2 + random() * (size - 4),
    y: 2 + random() * (size - 4),
    radius: .55 + random() * .85,
    opacity: .2 + random() * .32
  }))
}))
</script>
<template>
<svg v-if="background" class="starfield" aria-hidden="true">
  <defs>
    <pattern v-for="{size, stars} in layers" :key="size" :id="'dust-'+size"
      patternUnits="userSpaceOnUse" :width="size" :height="size">
      <circle v-for="(star,i) in stars" :key="i" class="dust"
        :cx="star.x" :cy="star.y" :r="star.radius" :opacity="star.opacity"/>
    </pattern>
  </defs>
  <rect x="-16" y="-16" width="110%" height="110%" fill="url(#dust-463)"/>
  <rect x="-16" y="-16" width="110%" height="110%" fill="url(#dust-517)"/>
  <rect x="-16" y="-16" width="110%" height="110%" fill="url(#dust-571)"/>
</svg>
<div v-else class="sky">
  <svg viewBox="0 0 440 276" role="group" :aria-label="localeIndex === 'en' ? 'Constellations' : '星座'">
    <defs><radialGradient id="halo"><stop stop-opacity=".32"/><stop offset="1" stop-opacity="0"/></radialGradient></defs>
    <polyline v-for="(line,i) in constellations" :key="i" :points="line.join(' ')" fill="none" stroke-opacity=".26" stroke-width=".85" stroke-dasharray="3 4"/>
    <g v-for="({point,radius,bright,duration},i) in stars" :key="point" :transform="'translate('+point+')'">
      <a v-if="bright && recent.length" :href="withBase(recent[i % recent.length].url)"
        :aria-label="recent[i % recent.length].title"
        @pointerenter="selected = i" @pointerleave="selected = -1"
        @focus="selected = i" @blur="selected = -1">
        <circle class="target" r="13"/>
      </a>
      <g class="spark" :class="{bright, chosen: selected === i}" :style="{animationDelay: -i*.73+'s', animationDuration: duration+'s'}">
        <circle :r="radius * (bright ? 4.6 : 3)" fill="url(#halo)"/>
        <circle :r="radius"/>
      </g>
    </g>
  </svg>
</div>
</template>
<style scoped>
.starfield{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:-1}
.starfield rect{animation:drift 13s ease-in-out infinite}
.starfield rect:nth-of-type(2){animation:drift 17s -6s ease-in-out infinite reverse;--dx:-8px;--dy:5px}
.starfield rect:nth-of-type(3){animation-duration:21s;animation-delay:-14s;--dx:4px;--dy:10px}
@keyframes drift{0%,100%{transform:translate(0,0)}33%{transform:translate(var(--dx,7px),var(--dy,-6px))}67%{transform:translate(var(--dy,-6px),calc(-1 * var(--dx,7px)))}}
.dust{fill:var(--color-muted)}
polyline{stroke:var(--color-primary)}
stop{stop-color:var(--color-primary)}
.spark{fill:var(--color-primary)}
.sky{width:48%;order:2}
.sky>svg{width:100%;display:block}
.sky a:focus{outline:none}
.target{fill:transparent;cursor:pointer}
.spark{pointer-events:none;animation:shimmer ease-in-out infinite}
.bright{animation-name:breathe}
.sky a:focus-visible + .spark,.spark.chosen{animation:none;transform:scale(1.48)}
:is(.sky a:focus-visible + .spark,.spark.chosen) circle:first-child{opacity:.65}
@keyframes shimmer{0%,100%{opacity:.42}50%{opacity:.68}}
@keyframes breathe{0%,100%{opacity:.62;transform:scale(.85)}50%{opacity:1;transform:scale(1.28)}}
@media(prefers-reduced-motion:reduce){.starfield rect,.spark{animation:none}}
@media(max-width:740px){.sky{width:min(100%,340px);order:0;align-self:center}}
</style>
