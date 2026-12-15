import { describe, expect, it } from 'vitest'
import { lookFilesLeftOut } from '../scripts/onlyChosenLook'

const FILES = ['models/eagle/lm.json', 'models/eagle/lm.bin', 'models/eagle/lm-used.json', 'models/eagle/lm-used.bin', 'models/eagle/lm-used.edges.bin', 'models/eagle/lm-palette.png', 'models/eagle/dsky.json', 'models/eagle/dsky.bin']

describe('the build ships one look of each model', () => {
  it('in the used look leaves out the clean files of a model that has a used variant, nothing else', () => {
    expect(lookFilesLeftOut(FILES, 'used').sort()).toEqual(['models/eagle/lm.bin', 'models/eagle/lm.json'])
  })

  it('in the clean look leaves out the used variants', () => {
    expect(lookFilesLeftOut(FILES, 'clean').sort()).toEqual(['models/eagle/lm-used.bin', 'models/eagle/lm-used.edges.bin', 'models/eagle/lm-used.json'])
  })
})
