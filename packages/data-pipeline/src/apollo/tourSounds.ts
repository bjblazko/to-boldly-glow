// The Apollo 11 tour's sounds from recordings (the rest it makes itself, apollo11 tourSound.ts):
// each a stretch of a source, looped in the tour. Both sources are free to share: NASA's own
// recording (public domain mark) and a Freesound recording under CC BY 4.0 - named in CREDITS.md and
// the app's credits.

export interface TourSound {
  // Its file's name in the app (public/audio/apollo11/sound/).
  name: 'marsh' | 'saturnRoar'
  source: string
  // The stretch used, in seconds of the source.
  from: number
  to: number
  // Its loudness evened to (LUFS); stereo kept.
  loudness: number
  // Of a long source, only its first bytes fetched (enough for the stretch).
  bytes?: number
}

export const TOUR_SOUNDS: readonly TourSound[] = [
  // A marsh in the St. Marks National Wildlife Refuge, Florida, on an afternoon: cicadas and
  // crickets under bird calls - grackles, osprey, mockingbirds and more (KevinSonger, Freesound
  // 687335, CC BY 4.0; its high-quality preview, the original being 3.4 hours long).
  { name: 'marsh', source: 'https://cdn.freesound.org/previews/687/687335_13113654-hq.mp3', from: 40, to: 100, loudness: -24, bytes: 4_000_000 },
  // A Saturn V's launch from afar, its roar at full power (NASA, Johnson Space Center's Houston Audio
  // Control Room: archive.org item NasaAudioHighlightReels, public domain mark).
  { name: 'saturnRoar', source: 'https://archive.org/download/NasaAudioHighlightReels/Launch-Sound_Saturn-V.flac', from: 5, to: 125, loudness: -16 },
]
