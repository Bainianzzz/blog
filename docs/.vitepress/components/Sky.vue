<script setup lang="ts">
// Seeded coordinates keep the sky identical across static rendering and hydration.
defineProps<{ background?: boolean }>()
let seed=1834474051
function random(){seed=seed*16807%2147483647;return seed/2147483647}
const constellations=[
  [[45,164],[107,118],[155,130],[202,68],[240,92],[276,38]],
  [[181,211],[246,168],[303,186],[335,123],[387,99],[365,49]],
  [[303,186],[349,228],[405,195]]
]
const sparks=[...constellations.flat(),[118,51],[80,216],[263,243],[416,143],[291,99]]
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
  <svg viewBox="0 0 440 276" aria-hidden="true">
    <defs><radialGradient id="halo"><stop stop-opacity=".24"/><stop offset="1" stop-opacity="0"/></radialGradient></defs>
    <polyline v-for="(line,i) in constellations" :key="'l'+i" :points="line.map(p=>p.join(',')).join(' ')" fill="none" stroke-opacity=".26" stroke-width=".85" stroke-dasharray="3 4"/>
    <g v-for="([x,y],i) in sparks" :key="'s'+i" :transform="'translate('+x+' '+y+')'">
      <g class="spark" :style="{animationDelay: -(i*2.17%7)+'s',animationDuration: (5+i%4*.8)+'s'}">
        <circle r="16" fill="url(#halo)"/>
        <circle :r="[4,2,3][i%3]"/>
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
.spark{animation:shine 6s ease-in-out infinite}
@keyframes shine{0%,65%,100%{opacity:.38;transform:scale(.62)}30%{opacity:1;transform:scale(1.18)}}
@media(prefers-reduced-motion:reduce){.starfield rect,.spark{animation:none}}
@media(max-width:740px){.sky{width:min(100%,340px);order:0;align-self:center}}
</style>
