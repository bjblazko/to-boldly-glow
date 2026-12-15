import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { ModelDescription } from '../../../app/src/spacecraft/modelFile'
import { wornEdges } from './wornEdges'

// A model's used variant (docs/superpowers/specs/2026-12-15-used-look-design.md): the same model,
// its triangles on hard edges with vertices of their own, written beside it as <name>-used.json and
// .bin, and its edges as <name>-used.edges.bin (float16 x 4 per vertex).

const VERTEX_FLOATS = 9

export function usedVariant({ description, binary }: { description: ModelDescription; binary: Buffer }): { description: ModelDescription; binary: Buffer; edges: Buffer } {
  const bytes = binary.buffer.slice(binary.byteOffset, binary.byteOffset + binary.byteLength)
  const vertexFloats = description.vertexCount * VERTEX_FLOATS
  const vertices = new Float32Array(bytes, 0, vertexFloats)
  const indices = description.indexFormat === 'uint16' ? new Uint16Array(bytes, vertexFloats * 4, description.indexCount) : new Uint32Array(bytes, vertexFloats * 4, description.indexCount)
  const worn = wornEdges({ vertices, indices })
  const vertexCount = worn.vertices.length / VERTEX_FLOATS
  const small = vertexCount <= 0xffff
  const index = small ? Uint16Array.from(worn.indices) : worn.indices
  const packed = Buffer.concat([Buffer.from(worn.vertices.buffer), Buffer.from(index.buffer, index.byteOffset, index.byteLength)])
  return { description: { ...description, vertexCount, indexFormat: small ? 'uint16' : 'uint32', edges: true }, binary: packed, edges: Buffer.from(worn.edges.buffer) }
}

export function writeUsed(out: string, name: string, model: { description: ModelDescription; binary: Buffer }): number {
  const used = usedVariant(model)
  writeFileSync(join(out, `${name}-used.bin`), used.binary)
  writeFileSync(join(out, `${name}-used.edges.bin`), used.edges)
  writeFileSync(join(out, `${name}-used.json`), JSON.stringify(used.description, null, 1) + '\n')
  console.log(`${name}-used: ${used.description.vertexCount} vertices (${used.description.vertexCount - model.description.vertexCount} more on hard edges)`)
  return used.binary.length + used.edges.length
}
