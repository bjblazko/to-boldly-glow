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

// NASA's Apollo 11 audio, digitized by the Houston Audio Control Room at Johnson Space Center and
// published on the Internet Archive (item "Apollo11Audio", public domain mark).
const JSC_TAPES = 'https://archive.org/download/Apollo11Audio/'
// Of tape 175-AAA (128 kbit/s), as far as the moonwalk's last stretch.
const MOONWALK_BYTES = 6100 * 16_000

// The radio from the time, each stretch laid on the mission clock in the tour (apollo11
// tourSoundEvents.ts: RADIO names each at its mission time). Found with a speech recogniser over the
// tapes and set by the words against the events: the climb's air-to-ground as NASA played it back
// after the launch (tape 155-AAA, its silences shortened - so each stretch has its own offset: the
// first staging's "staging", the S-IVB's "ignition", the cutoff's "shutdown"); the landing from the
// flight director's loop (tape 550-AAG, "contact light" at 102:45:39.9); Eagle's own recorder at
// the liftoff from the Moon ("proceed" at the ignition, 124:22:00.79).
export interface RadioStretch {
  // Its level against the others' (dB; each is set by its loudest words).
  gain?: number
  // Of a long tape, only its first bytes fetched (enough for the stretch).
  bytes?: number
  name: 'radioLaunch' | 'radioTli' | 'radioStaging' | 'radioStaging2' | 'radioOrbit' | 'radioAlarm' | 'radioLanding' | 'radioSurface' | 'radioDesolation' | 'radioPlaque' | 'radioMobility' | 'radioPresident' | 'radioLevel' | 'radioMoonLiftoff' | 'radioEntry'
  source: string
  from: number
  to: number
}

export const TOUR_RADIO: readonly RadioStretch[] = [
  // GET 5 to 90: the roll program, "you're good at one minute" (tape second = GET + 5661.3).
  { name: 'radioLaunch', source: `${JSC_TAPES}155-AAA.mp3`, from: 5666.3, to: 5751.3 },
  // GET 150 to 205: "staging, and ignition", "skirt sep", "tower is gone".
  // (tape second = GET + 5661.6: "skirt sep" a moment after the ring's cast off)
  { name: 'radioStaging', source: `${JSC_TAPES}155-AAA.mp3`, from: 5811.6, to: 5866.6 },
  // GET 540 to 562: "staging and ignition", "ignition confirmed, thrust is go" (GET + 5663).
  { name: 'radioStaging2', source: `${JSC_TAPES}155-AAA.mp3`, from: 6203, to: 6225 },
  // GET 688 to 712: "shutdown", the orbit read out (GET + 5661).
  { name: 'radioOrbit', source: `${JSC_TAPES}155-AAA.mp3`, from: 6349, to: 6373 },
  // 2:44:00 to 2:44:38: the burn out of Earth orbit, "ignition", "we confirm ignition and the thrust
  // is go" (later on the same tape: tape second = GET + 1268.5).
  { name: 'radioTli', source: `${JSC_TAPES}155-AAA.mp3`, from: 11108.5, to: 11146.5 },
  // 102:38:15 to 102:39:15: the 1202 program alarm, "we're go on that alarm" (tape second = GET - 368034.7).
  { name: 'radioAlarm', source: `${JSC_TAPES}550-AAG.mp3`, from: 1460.3, to: 1520.3 },
  // 102:43:45 to 102:46:17: "60 seconds", "contact light", "the Eagle has landed", "breathing again".
  { name: 'radioLanding', source: `${JSC_TAPES}550-AAG.mp3`, from: 1790.3, to: 1942.3 },
  // The moonwalk's air-to-ground (tape 175-AAA: tape second = GET - 393867, "beautiful view" at
  // 109:43:19): the ground "fine and powdery", no difficulty in moving around (109:24:43)...
  { name: 'radioSurface', source: `${JSC_TAPES}175-AAA.mp3`, from: 16, to: 100, bytes: MOONWALK_BYTES },
  // ...Aldrin's last rungs, "beautiful view", "magnificent desolation" (109:42:42)...
  { name: 'radioDesolation', source: `${JSC_TAPES}175-AAA.mp3`, from: 1095, to: 1146, bytes: MOONWALK_BYTES },
  // ...the plaque read out (109:52:42)...
  { name: 'radioPlaque', source: `${JSC_TAPES}175-AAA.mp3`, from: 1695, to: 1737, bytes: MOONWALK_BYTES },
  // ...Aldrin on how to move (110:13:07)...
  { name: 'radioMobility', source: `${JSC_TAPES}175-AAA.mp3`, from: 2920, to: 2996, bytes: MOONWALK_BYTES },
  // ...the President's call from the White House (110:16:07)...
  { name: 'radioPresident', source: `${JSC_TAPES}175-AAA.mp3`, from: 3100, to: 3240, bytes: MOONWALK_BYTES },
  // ...and the seismometer levelled "by eyeball" (111:04:22).
  { name: 'radioLevel', source: `${JSC_TAPES}175-AAA.mp3`, from: 5995, to: 6056, bytes: MOONWALK_BYTES },
  // 124:21:50 to 124:22:50 ("Apollo 11 Onboard Audio Highlight Clip 5": clip second = GET - 447634.29).
  { name: 'radioMoonLiftoff', source: `${JSC_TAPES}Apollo11OnboardAudioHighlightClip5.mp3`, from: 75.71, to: 135.71, gain: -5 },
  // 194:49:00 to 194:49:30: the command module off the service module, Apollo Control "we're awaiting
  // confirmation of separation" (tape 313-AAA, second 2922): the tape's clock not known to the second
  // here, the words laid some 9 s after the separation.
  { name: 'radioEntry', source: `${JSC_TAPES}313-AAA.mp3`, from: 2900, to: 2930, bytes: 48_000_000 },
]
