import { readdirSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

// The Neo 3 loses what a shader hands on to its pixels past three numbers (godot/shaders/stars.gdshader).
const FOLDER = new URL('../godot/shaders/', import.meta.url)
const SIZES: Record<string, number> = { float: 1, vec2: 2, vec3: 3 }

// A shader with what it includes from beside it.
const codeOf = (name: string): string =>
  readFileSync(new URL(name, FOLDER), 'utf8').replace(/#include "(?:res:\/\/shaders\/)?([^"]+)"/g, (_, included: string) => codeOf(included))

const handedOn = (code: string) => {
  const own = [...code.matchAll(/^varying (?:flat )?(\w+) \w+;/gm)].map((found) => SIZES[found[1]!] ?? 4)
  const fragment = code.slice(code.indexOf('void fragment'))
  const builtIn = [/\bUV\b/, /\bUV2\b/, /\bCOLOR\b/].filter((name) => name.test(fragment)).length
  return { own, builtIn }
}

test('no shader hands on more than the headset passes to the pixels', () => {
  const files = readdirSync(FOLDER).filter((name) => name.endsWith('.gdshader'))
  expect(files.length).toBeGreaterThan(20)
  for (const name of files) {
    const { own, builtIn } = handedOn(codeOf(name))
    expect(own.length, `${name}: varyings`).toBeLessThanOrEqual(1)
    expect(own[0] ?? 0, `${name}: numbers`).toBeLessThanOrEqual(3)
    // One varying beside UV was seen to arrive in lit shaders only; UV and COLOR together never.
    expect(builtIn, `${name}: UV, UV2, COLOR`).toBeLessThanOrEqual(1)
    if (/render_mode[^;]*unshaded/.test(codeOf(name))) {
      expect(own.length + builtIn, `${name}: unshaded`).toBeLessThanOrEqual(1)
    }
  }
})

// Where the headset draws the edges of the view coarser, noise from pixel to pixel becomes flickering
// squares: none of our own, none in the engine's soft shadows, and no switching on and off with the heat.
test('nothing flickers at the edges of the view', () => {
  for (const name of readdirSync(FOLDER).filter((one) => one.endsWith('.gdshader'))) {
    expect(codeOf(name), name).not.toContain('FRAGCOORD')
  }
  const project = readFileSync(new URL('../project.godot', FOLDER), 'utf8')
  expect(project).toContain('soft_shadow_filter_quality.mobile=0')
  expect(project).toContain('openxr/foveation_dynamic=false')
})
