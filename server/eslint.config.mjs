import next from 'eslint-config-next'

const eslintConfig = [
  ...next,
  {
    ignores: ['.next/', 'node_modules/', 'src/app/(payload)/admin/importMap.js', 'src/payload-types.ts'],
  },
  {
    rules: {
      'react/no-unescaped-entities': 'off',
      '@next/next/no-html-link-for-pages': 'off',
    },
  },
]

export default eslintConfig
