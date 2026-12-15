import { copyFileSync } from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'tsup'

// The package's own stylesheets (`import './note-editor.css'`) stay real imports in the built JS,
// with the file copied beside it in dist, so the app's bundler loads them like any CSS import.
// tsup would otherwise pull them out into a dist CSS file that nothing imports. An injected
// <style> tag isn't an option: a strict Content-Security-Policy (style-src 'self') blocks it.
const ownCss = new Map<string, string>()

export default defineConfig({
  entry: ['index.ts', 'note.ts', 'react-router.ts'],
  format: ['esm'],
  dts: true,
  clean: true,
  tsconfig: 'tsconfig.build.json',
  outExtension: () => ({ js: '.js' }),
  esbuildPlugins: [
    {
      name: 'own-css-external',
      setup(build) {
        build.onResolve({ filter: /^\.{1,2}\/.*\.css$/ }, (args) => {
          const file = path.resolve(args.resolveDir, args.path)
          const name = path.basename(file)
          const seen = ownCss.get(name)
          if (seen && seen !== file) throw new Error(`Two stylesheets named ${name}: ${seen} and ${file}`)
          ownCss.set(name, file)
          return { path: `./${name}`, external: true }
        })
      },
    },
  ],
  onSuccess: async () => {
    for (const [name, file] of ownCss) copyFileSync(file, path.join('dist', name))
  },
})
