import config from '@lzear/forge/eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

const base = await config()

export default defineConfig(
  globalIgnores(['votes/docs/**', 'votes/CHANGELOG.md']),
  ...base,
  {
    files: ['votes/**/*.test.ts'],
    rules: {
      'vitest/expect-expect': [
        'error',
        { assertFunctionNames: ['expect', 'expectNTimes'] },
      ],
    },
  },
  {
    // Shared fixtures and helpers, not test files. eslint-plugin-sonarjs 4.2.3
    // treats every file in a `test` folder as a test file.
    files: ['votes/src/test/*.ts'],
    rules: { 'sonarjs/no-empty-test-file': 'off' },
  },
)
