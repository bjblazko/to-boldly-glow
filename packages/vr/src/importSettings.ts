import { readdirSync, writeFileSync } from 'node:fs'

// How Godot takes the assets in, written beside them (it fills in the rest): the models at full
// precision (a 4 km ground in 16 bits would step by centimetres), the pictures compressed for the
// graphics chip with mipmaps - but the small colour swatches and the dark sky left as they are.

const PLAIN = ['palette.png', 'lm-palette.png', 'eva-palette.png', 'aes_rad.jpg', 'milkyWay.jpg']

const settings = (importer: string, type: string, file: string, params: Record<string, string | number | boolean>) =>
  `[remap]\n\nimporter="${importer}"\ntype="${type}"\n\n[deps]\n\nsource_file="res://assets/${file}"\n\n[params]\n\n${Object.entries(params).map(([key, value]) => `${key}=${value}\n`).join('')}`

export function writeImportSettings(assets: string): void {
  for (const file of readdirSync(assets).filter((name) => name.endsWith('.glb'))) {
    const params = { 'meshes/generate_lods': false, 'meshes/create_shadow_meshes': true, 'meshes/force_disable_compression': true, 'meshes/ensure_tangents': false }
    writeFileSync(`${assets}${file}.import`, settings('scene', 'PackedScene', file, params))
  }
  for (const file of readdirSync(`${assets}textures`)) {
    const plain = PLAIN.includes(file)
    const params = { 'compress/mode': plain ? 0 : 2, 'mipmaps/generate': !plain, 'detect_3d/compress_to': 0 }
    writeFileSync(`${assets}textures/${file}.import`, settings('texture', 'CompressedTexture2D', `textures/${file}`, params))
  }
}
