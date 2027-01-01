import type { NasspGroup } from './nasspParts'

// A part's lowest and highest corner (m).
export type Box = [[number, number, number], [number, number, number]]

// What is to be found, by our name for it, and the labels of the groups it is made of.
// What stands on both sides in one group is told apart by `port`: only what is there on the -x side.
export type NamedParts = Record<string, RegExp | { labels: RegExp; port: true }>

const round = (value: number) => Math.round(value * 1000) / 1000

function boxOf(groups: { positions: ArrayLike<number> }[]): Box {
  const low = [Infinity, Infinity, Infinity]
  const high = [-Infinity, -Infinity, -Infinity]
  for (const { positions } of groups) {
    Array.from(positions).forEach((value, i) => {
      low[i % 3] = Math.min(low[i % 3], value)
      high[i % 3] = Math.max(high[i % 3], value)
    })
  }
  return [low.map(round), high.map(round)] as Box
}

function portOf({ positions }: NasspGroup): { positions: number[] } {
  return { positions: Array.from(positions).filter((_, i) => positions[i - (i % 3)] < 0) }
}

export function boxesOf(names: NamedParts, groups: NasspGroup[]): Record<string, Box> {
  return Object.fromEntries(
    Object.entries(names).map(([name, wanted]) => {
      const { labels, port } = wanted instanceof RegExp ? { labels: wanted, port: false } : wanted
      const found = groups.filter(({ label }) => labels.test(label))
      if (found.length === 0) throw new Error(`the cockpit has no part for ${name} (${labels})`)
      return [name, boxOf(port ? found.map(portOf) : found)]
    }),
  )
}
