import { readdirSync, rmSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import type { Plugin } from 'vite'

// The built app carries one look of each model (docs/superpowers/specs/2026-12-15-used-look-design.md):
// public/ keeps both, the clean model as the original and its used variant beside it
// (<name>-used.json, .bin, .edges.bin); the build leaves out the look it does not draw
// (VITE_MODEL_LOOK=clean draws the clean ones, otherwise the used).

export type ModelLook = 'used' | 'clean'

// Of the built files (paths, /-separated), those of the look not drawn.
export function lookFilesLeftOut(files: readonly string[], look: ModelLook): string[] {
  const used = new Set(files.filter((file) => file.endsWith('-used.json')).map((file) => file.slice(0, -'-used.json'.length)))
  if (look === 'clean') return files.filter((file) => /-used(\.edges)?\.(json|bin)$/.test(file))
  return files.filter((file) => {
    const match = /^(.*)\.(json|bin)$/.exec(file)
    return match !== null && used.has(match[1])
  })
}

function filesUnder(root: string, dir = root): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? filesUnder(root, join(dir, entry.name)) : [relative(root, join(dir, entry.name)).split('\\').join('/')]))
}

export function onlyChosenLook(look: ModelLook): Plugin {
  let outDir = 'dist'
  return {
    name: 'only-chosen-look',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      const models = join(outDir, 'models')
      for (const file of lookFilesLeftOut(filesUnder(models), look)) rmSync(join(models, file))
    },
  }
}
