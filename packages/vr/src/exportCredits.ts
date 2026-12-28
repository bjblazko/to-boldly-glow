import { copyFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { CREDIT_GROUPS } from '../../app/src/about/credits'
import { ASSETS, PUBLIC, saveJson } from './assets'

// The licenses page: the web app's list without its own building blocks, and what only this app has.

interface Entry {
  name: string
  license: string
  home: string
  changes: string
  // The license text packed with the app; ENGINE: Godot tells its own; '' where none has to come along.
  text: string
}

const OWN_TEXTS = fileURLToPath(new URL('../', import.meta.url))
export const ENGINE = 'engine'
const WEB_ONLY = ['gl-matrix', 'AssemblyScript', 'Rolldown', 'IBM Plex Mono', 'KevinSonger']

const own = (name: string, license: string, home: string, text: string): Entry => ({ name, license, home, changes: '', text })

const OWN: Entry[] = [
  own('Godot Engine', 'MIT', 'https://godotengine.org/license', ENGINE),
  own('Godot OpenXR Vendors plugin', 'MIT', 'https://github.com/GodotVR/godot_openxr_vendors', 'licenses/godot-openxr-vendors.txt'),
  own('Khronos OpenXR loader', 'Apache-2.0', 'https://github.com/KhronosGroup/OpenXR-SDK', 'licenses/openxr-loader.txt'),
  own('JsonCpp (in the OpenXR loader)', 'MIT', 'https://github.com/open-source-parsers/jsoncpp', 'licenses/jsoncpp.txt'),
  own('jnipp (in the OpenXR loader)', 'MIT', 'https://github.com/mitchdowd/jnipp', 'licenses/jnipp.txt'),
  own('AndroidX, Kotlin and kotlinx.coroutines', 'Apache-2.0', 'https://developer.android.com/jetpack/androidx', 'licenses/apache-2.0.txt'),
]

const short = (name: string) => (name.length > 130 ? `${name.slice(0, 127)}…` : name)

export function credits(): Entry[] {
  const shared = CREDIT_GROUPS.flatMap(({ credits: list }) => list).filter(({ name }) => !WEB_ONLY.some((other) => name.startsWith(other)))
  return [
    ...shared.map(({ name, license, home, changes, text }) => ({ name: short(name), license, home, changes: changes ?? '', text: text?.startsWith('licenses/') ? text : '' })),
    ...OWN,
  ]
}

// Where a packed text comes from: the web app's, or this package's own.
export const textFile = (text: string): string | undefined => [PUBLIC + text, OWN_TEXTS + text].find((file) => existsSync(file))

export function exportCredits(): void {
  const list = credits()
  saveJson('credits.json', list)
  for (const { name, text } of list) {
    if (!text || text === ENGINE) continue
    const file = textFile(text)
    if (!file) throw new Error(`${name}: no ${text}`)
    copyFileSync(file, ASSETS + text)
  }
}
