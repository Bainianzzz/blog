// Stylelint sees style blocks, but SVG attributes and Tailwind classes live in templates.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'vue/compiler-sfc'

const root = 'docs/.vitepress'
const paint = /^(fill|stroke|stop-color|color|flood-color|lighting-color)$/
const allowed = /^(none|currentColor|inherit|transparent|url\(#[\w-]+\)|var\(--color-[\w-]+\))$/
const literal = /#[\da-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|(?:ok)?l(?:ab|ch)|color)\(/i
const utility = /(?:^|[\s:'"])(?:bg|text|border|ring|outline|fill|stroke|from|via|to|shadow)-(?:black|white|[a-z]+-\d{2,3})(?=\b)/

function inspect(node, file) {
  for (const prop of node.props ?? []) {
    const name = prop.arg?.content ?? prop.name
    const value = prop.exp?.content ?? prop.value?.content ?? ''
    if ((paint.test(name) && !allowed.test(value)) ||
        (name === 'style' && (literal.test(value) || /(?:color|background|fill|stroke)\s*:/i.test(value))) ||
        (name === 'class' && (literal.test(value) || utility.test(value)))) {
      console.error(file + ':' + prop.loc.start.line, '请在样式块中使用 tokens.css 变量', prop.loc.source)
      process.exitCode = 1
    }
  }
  for (const child of node.children ?? []) inspect(child, file)
}

for (const dir of ['theme', 'components']) {
  for (const name of readdirSync(join(root, dir), { recursive: true })) {
    if (!name.endsWith('.vue')) continue
    const file = join(root, dir, name)
    const { descriptor, errors } = parse(readFileSync(file, 'utf8'), { filename: file })
    if (errors.length) throw errors[0]
    if (descriptor.template) inspect(descriptor.template.ast, file)
  }
}
