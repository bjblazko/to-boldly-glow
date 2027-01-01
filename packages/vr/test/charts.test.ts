import { describe, expect, it } from 'vitest'
import { lineThrough, scalesOf, type Plot } from '../src/exportCharts'

const plot = (log: boolean): Plot => ({
  title: '',
  series: [{ name: '', color: '', points: [[0, 1], [10, 100]] }],
  markers: [],
  xTicks: [],
  yTicks: [{ y: 1, label: '' }, { y: 100, label: '' }],
  log,
})

describe('scalesOf', () => {
  it('puts a power of ten halfway on a logarithmic axis', () => {
    const { y } = scalesOf(plot(true))
    expect(y(10)).toBeCloseTo((y(1) + y(100)) / 2)
  })
})

describe('lineThrough', () => {
  it('breaks where nothing was measured', () => {
    const line = lineThrough([[0, 1], [2, 50], [4, null], [6, 20], [8, 30]], scalesOf(plot(false)))
    expect(line.match(/M/g)).toHaveLength(2)
    expect(line.match(/L/g)).toHaveLength(2)
  })
})
