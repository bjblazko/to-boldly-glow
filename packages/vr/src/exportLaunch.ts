import { inPadFrame, padFrame } from '../../app/src/missions/apollo11/launchSite'
import type { Apollo11Scene } from '../../app/src/missions/apollo11/apollo11Scene'
import { launchAscent } from '../../app/src/missions/apollo11/launchAscent'
import { bytes, copy, saveJson } from './assets'

// The launch from pad 39A: where the Sun stood at 9:32 that morning and the rocket's measured climb
// (m up, to the right of the flight's way and along it; radians tipped over), twice a second.

const SECONDS = 160

export function exportLaunch(scene: Apollo11Scene): void {
  scene.setMoment(0, 'columbia')
  const frame = padFrame(0)
  const [east, north, up] = inPadFrame(frame, [0, 0, 0], [0, 1, 2].map((k) => frame.place[k] + scene.toSun[k]) as [number, number, number]).map((v) => v / 1000)
  const { at } = launchAscent(bytes('data/apollo11/ascent.bin'), () => null)
  const climb = Array.from({ length: SECONDS * 2 + 1 }, (_, i) => {
    const moment = at(i / 2)!
    return [...moment.rise, moment.pitch].map((v) => Math.round(v * 1000) / 1000)
  })
  saveJson('launch.json', { toSun: [east, up, -north], climb })
  copy('audio/apollo11/sound/saturnRoar.mp3', 'audio/roar.mp3')
}
