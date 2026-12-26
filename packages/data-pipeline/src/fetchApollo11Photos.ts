import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { fetchNasaPhotos } from './nasaPhotos'

// The Apollo 11 lesson's own photos, NASA, public domain, each caption checked for another credit
// (none): Marshall's sketches of July 1969 of the transposition and docking (6902077) and of the
// liftoff from the Moon and the rendezvous (6902073); the ground beside Eagle through its right-hand
// window (as11-37-5458) and the ascent stage coming up to Columbia from below (as11-44-6626), JSC.
// `npm run fetch-apollo11-photos`; the output is committed.
// The crew's official portrait (8903695, MSFC) and President Nixon at the quarantine trailer's
// window on the USS Hornet (S69-21365, JSC); President Kennedy at Rice University, 12 September 1962
// (s67-19620, JSC).
export const APOLLO11_PHOTOS = ['6902077', 'as11-37-5458', '6902073', 'as11-44-6626', '8903695', 'S69-21365', 's67-19620'] as const
// The tour's stations' (app/src/missions/apollo11/apollo11StationMedia.ts), NASA/JSC unless named:
// liftoff from a camera on the tower (S69-39963), the first staging from an Air Force tracking
// aircraft (S69-39958), Marshall's sketches of the first steps (6902078, NASA/MSFC), Earth from
// 98,000 n mi (as11-36-5355), Aldrin inside Eagle (as11-36-5390), earthrise (as11-44-6552), the way in
// to the landing site (as11-37-5437), a bootprint in the dust (as11-40-5878), Aldrin
// beside Eagle (as11-40-5903), Aldrin beside the flag (as11-40-5875), the experiments set out (as11-40-5948), Columbia from Eagle (as11-37-5445), the full Moon on the way home
// (as11-44-6667), Marshall's sketches of the way home (6902072, NASA/MSFC). The others are the lessons' own.
export const APOLLO11_TOUR_PHOTOS = ['S69-39963', 'S69-39958', '6902078', 'as11-36-5355', 'as11-36-5390', 'as11-44-6552', 'as11-37-5437', 'as11-40-5878', 'as11-40-5903', 'as11-40-5875', 'as11-40-5948', 'as11-37-5445', 'as11-44-6667', '6902072'] as const

if (import.meta.url === `file://${process.argv[1]}`) {
  const only = process.argv.slice(2)
  await fetchNasaPhotos(only.length ? only : [...APOLLO11_PHOTOS, ...APOLLO11_TOUR_PHOTOS], join(dirname(fileURLToPath(import.meta.url)), '../../app/public/images/apollo'))
}
