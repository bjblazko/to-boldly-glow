import type { Vec3 } from '../../math/tuples'

// In the cabins (the vehicle lessons' cockpits, their models' frames): in Eagle the Commander
// standing at his window on the right (+X), eyes 5.28 m up - out of it, forward and down, at his
// flight displays; in Columbia the Commander lying on the left couch (-X), as the lesson has him,
// up at the main display console (NASSP's cockpit has no open view out along the nose: what is
// ahead is shown from the window's place, outside).
export const EAGLE_EYE: Vec3 = [0.5, 5.28, 0.95]
export const EAGLE_OUT: Vec3 = [0.8, 4.0, 3.4]
export const EAGLE_DISPLAYS: Vec3 = [0.23, 5.21, 1.72]
// Over Aldrin's shoulder (the LM Pilot stood on the left, -X) at the DSKY's display (its upper half,
// 4.71 m up), close.
export const ALDRIN_SHOULDER: Vec3 = [-0.3, 5.15, 1.05]
export const DSKY_DISPLAY: Vec3 = [0, 4.707, 1.494]
// Looking about out of Armstrong's window: ahead to the horizon, to the right, steeply down.
export const EAGLE_HORIZON: Vec3 = [0.6, 5.4, 3.6]
export const EAGLE_OUT_RIGHT: Vec3 = [1.9, 4.6, 3.0]
export const EAGLE_DOWN: Vec3 = [1.0, 3.7, 3.4]
// Leant in to the window, face near the glass.
export const EAGLE_AT_WINDOW: Vec3 = [0.6, 5.1, 1.4]
// Lying on the couch, up is toward the head - toward the side hatch (+Z).
export const LYING_UP: Vec3 = [0, 0, 1]
export const COLUMBIA_EYE: Vec3 = [-0.5, 8.5, 0.95]
export const COLUMBIA_CONSOLE: Vec3 = [-0.5, 8.82, 0.62]
// From the couch (found on the storyboard): the left side window, low beside the Commander (Earth's
// or the Moon's horizon in it), and the window up toward the head, on the stars.
export const COLUMBIA_SIDE_WINDOW: Vec3 = [-2.4, 8.0, 0.4]
export const COLUMBIA_UP_WINDOW: Vec3 = [-1.4, 9.4, 1.8]
// Leant in to the left side window (as far as the cabin lets one: further is through its wall), and
// looking about outside it - down at the ground, ahead along the horizon; the right side
// window across the cabin from the couch (found on the storyboard).
export const COLUMBIA_AT_WINDOW: Vec3 = [-1.07, 8.35, 0.79]
export const COLUMBIA_OUT_DOWN: Vec3 = [-2.4, 8.1, 0.1]
export const COLUMBIA_OUT_AHEAD: Vec3 = [-2.4, 8.8, 0.5]
// Pressed closer to the left window, and craning down and ahead past its frame at the ground (the owner's
// review: curious as a child, trying to see all of the Moon below).
export const COLUMBIA_PRESSED: Vec3 = [-1.12, 8.45, 0.74]
export const COLUMBIA_OUT_STEEP: Vec3 = [-2.4, 8.9, 0.02]
export const COLUMBIA_ACROSS: Vec3 = [2.4, 8.0, 0.4]
// From Columbia's left rendezvous window, ahead along its nose.
export const COLUMBIA_WINDOW: Vec3 = [0.6, 10.2, 0.4]
