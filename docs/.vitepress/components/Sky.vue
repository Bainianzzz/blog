<script setup lang="ts">
// Seeded coordinates keep the sky identical across static rendering and hydration.
let seed=137
function random(){seed=seed*16807%2147483647;return seed/2147483647}
const dust=Array.from({length:185},()=>[random()*440,random()*276,random()*1.15+.32,random()*.45+.2])
const constellations=[
  [[45,164],[107,118],[155,130],[202,68],[240,92],[276,38]],
  [[181,211],[246,168],[303,186],[335,123],[387,99],[365,49]],
  [[303,186],[349,228],[405,195]]
]
const sparks=[...constellations.flat(),[118,51],[80,216],[263,243],[416,143],[291,99]]
</script>
<template>
<div class="sky">
  <svg viewBox="0 0 440 276" aria-hidden="true">
    <defs><radialGradient id="halo"><stop stop-opacity=".24"/><stop offset="1" stop-opacity="0"/></radialGradient></defs>
    <circle v-for="([x,y,r,o],i) in dust" :key="i" :cx="x" :cy="y" :r="r" :opacity="o" class="dust"/>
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
.dust{fill:var(--color-muted)}
polyline{stroke:var(--color-primary)}
stop{stop-color:var(--color-primary)}
.spark{fill:var(--color-primary)}
.sky{width:48%;order:2}
.sky>svg{width:100%;display:block}
.spark{animation:shine 6s ease-in-out infinite}
@keyframes shine{0%,65%,100%{opacity:.38;transform:scale(.62)}30%{opacity:1;transform:scale(1.18)}}
@media(prefers-reduced-motion:reduce){.spark{animation:none}}
@media(max-width:740px){.sky{width:min(100%,340px);order:0;align-self:center}}
</style>
