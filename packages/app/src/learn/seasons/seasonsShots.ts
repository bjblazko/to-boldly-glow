import { ECLIPTIC_NORTH } from '../../solarSystem/poleOrientation'
import type { CameraPreset } from '../lessonShot'
import { EARTH_STAGED_POSITION } from './seasonsScene'

// The seasons lesson's camera framings (lessonCamera.ts picks them by chapter kind).

// Staged chapters: a true side profile. With world Y as the screen's up axis - exactly the axis
// Earth's tilt leans away from - the tilt reads as an honest left/right lean in every chapter, and
// elevation 0 keeps the view level instead of looking down on the equator. The target sits a few
// units toward the Sun so Earth moves left, clearing its southern hemisphere of the lesson panel,
// at the price of a slight (deliberately accepted) skew of the day/night line.
export const STAGED_PRESET: CameraPreset = {
  target: [EARTH_STAGED_POSITION[0] - 4, 0, 0],
  radius: 13,
  azimuth: Math.PI / 2,
  elevation: 0,
  upAxis: [0, 1, 0],
}

// The polar chapters: Earth alone at a solstice, seen from high above its northern side, the Sun
// off to the right and the camera turned a little toward the night side - the line between day and
// night runs across the globe, and the cap inside the Arctic circle lies all on its day side in
// June, all on its night side in December.
export const POLAR_PRESET: CameraPreset = {
  target: [EARTH_STAGED_POSITION[0], 0.4, 0],
  radius: 8,
  azimuth: Math.PI / 2 - 0.25,
  elevation: 0.9,
  upAxis: [0, 1, 0],
}

// Orbit chapter: a fixed, shallow side view centered on the Sun, with the app's normal ecliptic-north
// up. The camera stays still while Earth visibly glides around (a camera tracking Earth made it look
// as if only the axis turned). The fixed axis leans within the world X-Z plane, so azimuth -PI/2
// (looking along Y) shows its lean undistorted at every point of the orbit, and the low elevation
// keeps the mostly-vertical axis from being foreshortened. Earth passes behind the Sun once a lap.
export const ORBIT_PRESET: CameraPreset = {
  target: [0, 0, 0],
  radius: 22,
  azimuth: -Math.PI / 2,
  elevation: 0.18,
  upAxis: [...ECLIPTIC_NORTH],
}
