export default {
  plugins: ['stylelint-declaration-strict-value'],
  overrides: [
    { files: ['**/*.vue'], customSyntax: 'postcss-html' },
    {
      files: ['docs/.vitepress/theme/tokens.css'],
      rules: { 'color-no-hex': null },
    },
  ],
  rules: {
    'color-no-invalid-hex': true,
    'color-no-hex': true,
    'color-named': 'never',
    'function-disallowed-list': [
      'rgb', 'rgba', 'hsl', 'hsla', 'hwb', 'lab', 'lch', 'oklab', 'oklch', 'color', 'light-dark',
    ],
    'scale-unlimited/declaration-strict-value': [
      ['color', 'background-color', 'fill', 'stroke', 'stop-color', 'border-color', 'outline-color'],
      { ignoreValues: ['none', 'transparent', 'currentColor', 'inherit'], disableFix: true },
    ],
  },
}
