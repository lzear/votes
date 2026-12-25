import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: ['src/index.ts'],
  sourcemap: true,
  format: 'esm',
  // `.js` and `.d.ts` for ESM, as `"type": "module"` exports expect
  fixedExtension: false,
  target: 'esnext',
  // No declaration maps: the package doesn't ship them.
  dts: { sourcemap: false },
  minify: {
    mangle: false,
    compress: true,
    codegen: { removeWhitespace: true },
  },
})
