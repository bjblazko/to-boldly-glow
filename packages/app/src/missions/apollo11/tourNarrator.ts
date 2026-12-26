import type { MissionNarration } from '../missionNarration'
import { missionClipId } from '../missionTimeline'
import { APOLLO11_STATIONS } from './apollo11Stations'
import type { TourSound } from './tourSound'

// The narrator in the Apollo 11 tour: each station read out as it arrives (not while shuttled
// through), the next one fetched ahead, held with the tour; the tour's own sound steps back under
// the voice.
export class TourNarrator {
  constructor(private readonly narration: MissionNarration | undefined, sound: TourSound) {
    narration?.whileSpeaking((audible) => sound.underVoice(audible))
  }

  read(index: number, tour: { shuttled: boolean; paused: boolean }): void {
    const { narration } = this
    if (!narration) return
    if (tour.shuttled) return narration.stop()
    narration.say(missionClipId('apollo11', APOLLO11_STATIONS[index].id))
    if (tour.paused) narration.pause()
    const next = APOLLO11_STATIONS[index + 1]
    if (next) narration.prefetch(missionClipId('apollo11', next.id))
  }

  hold(paused: boolean): void {
    if (paused) this.narration?.pause()
    else this.narration?.resume()
  }

  stop(): void {
    this.narration?.stop()
  }
}
