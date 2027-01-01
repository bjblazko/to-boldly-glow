import type { Document } from '@gltf-transform/core'
import { simplify, weld } from '@gltf-transform/functions'
import { MeshoptSimplifier } from 'meshoptimizer'

// Fewer triangles for the headset: as few as `ratio` of them, never moving a surface by more than
// `error` (of the mesh's size). Corners at the same place with the same look become one first.
export interface Fewer {
  ratio: number
  error: number
}

export async function fewer(document: Document, { ratio, error }: Fewer): Promise<void> {
  await MeshoptSimplifier.ready
  await document.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio, error }))
}

export function triangles(document: Document): number {
  const primitives = document.getRoot().listMeshes().flatMap((mesh) => mesh.listPrimitives())
  return primitives.reduce((sum, primitive) => sum + (primitive.getIndices()?.getCount() ?? 0) / 3, 0)
}
