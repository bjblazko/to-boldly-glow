import { Document, NodeIO, type Buffer as GltfBuffer, type Material, type Node } from '@gltf-transform/core'
import { mat4, quat, vec3 } from 'gl-matrix'
import type { ModelData } from '../../app/src/spacecraft/modelFile'
import type { Mesh } from './ground'

// Models as .glb files for Godot. They carry no pictures: each material is named after the picture
// it wears, which the app puts on (godot/scripts/materials.gd).

const FLOATS = 9

export class GlbScene {
  private readonly document = new Document()
  private readonly buffer: GltfBuffer = this.document.createBuffer()
  private readonly scene = this.document.createScene()
  private readonly materials = new Map<string, Material>()

  private material(name: string): Material {
    const known = this.materials.get(name)
    if (known) return known
    const made = this.document.createMaterial(name)
    this.materials.set(name, made)
    return made
  }

  private accessor(type: 'VEC2' | 'VEC3' | 'VEC4' | 'SCALAR', array: Float32Array | Uint32Array | Uint16Array) {
    return this.document.createAccessor().setType(type).setArray(array as never).setBuffer(this.buffer)
  }

  add(name: string, parts: { material: string; mesh: Mesh }[]): Node {
    const made = this.document.createMesh(name)
    for (const { material, mesh } of parts) {
      if (mesh.indices.length === 0) continue
      const primitive = this.document.createPrimitive().setMaterial(this.material(material))
      primitive.setAttribute('POSITION', this.accessor('VEC3', new Float32Array(mesh.positions)))
      primitive.setAttribute('NORMAL', this.accessor('VEC3', new Float32Array(mesh.normals)))
      primitive.setAttribute('TEXCOORD_0', this.accessor('VEC2', new Float32Array(mesh.uvs)))
      if (mesh.colors.length > 0) primitive.setAttribute('COLOR_0', this.accessor('VEC4', new Float32Array(mesh.colors)))
      primitive.setIndices(this.accessor('SCALAR', new Uint32Array(mesh.indices)))
      made.addPrimitive(primitive)
    }
    const node = this.document.createNode(name).setMesh(made)
    this.scene.addChild(node)
    return node
  }

  // Rigid moves of nodes, `poses[frame]` a matrix for each.
  animate(name: string, nodes: Node[], times: number[], poses: (frame: number, node: number) => mat4): void {
    const input = this.accessor('SCALAR', new Float32Array(times))
    const animation = this.document.createAnimation(name)
    nodes.forEach((node, n) => {
      const [moves, turns] = [new Float32Array(times.length * 3), new Float32Array(times.length * 4)]
      let before: quat | null = null
      times.forEach((_, frame) => {
        const m = poses(frame, n)
        moves.set(mat4.getTranslation(vec3.create(), m), frame * 3)
        const turn = quat.normalize(quat.create(), mat4.getRotation(quat.create(), m))
        if (before && quat.dot(before, turn) < 0) quat.scale(turn, turn, -1)
        turns.set(turn, frame * 4)
        before = turn
      })
      for (const [path, type, output] of [['translation', 'VEC3', moves], ['rotation', 'VEC4', turns]] as const) {
        const sampler = this.document.createAnimationSampler().setInput(input).setOutput(this.accessor(type, output)).setInterpolation('LINEAR')
        animation.addSampler(sampler).addChannel(this.document.createAnimationChannel().setTargetNode(node).setTargetPath(path).setSampler(sampler))
      }
    })
  }

  async write(path: string): Promise<void> {
    await new NodeIO().write(path, this.document)
  }
}

// The triangles of a model that belong to the assemblies `takes` says, one part per picture; only
// the corners they use, moved by `move`.
export function partsOf(model: ModelData, takes: (assembly: number) => boolean, move: (v: number[]) => number[] = (v) => v): { material: string; mesh: Mesh }[] {
  const { vertices, indices, description } = model
  return description.draws.map(({ texture, firstIndex, indexCount }) => {
    const mesh: Mesh = { positions: [], normals: [], uvs: [], colors: [], indices: [] }
    const known = new Map<number, number>()
    for (let i = firstIndex; i < firstIndex + indexCount; i++) {
      const index = indices[i]
      if (!takes(vertices[index * FLOATS + 8])) continue
      if (!known.has(index)) {
        known.set(index, mesh.positions.length / 3)
        const v = Array.from(vertices.subarray(index * FLOATS, index * FLOATS + 8))
        mesh.positions.push(...move(v.slice(0, 3)))
        mesh.normals.push(...v.slice(3, 6))
        mesh.uvs.push(v[6], v[7])
      }
      mesh.indices.push(known.get(index)!)
    }
    return { material: texture.split('/').pop()!.replace(/\.\w+$/, ''), mesh }
  })
}
