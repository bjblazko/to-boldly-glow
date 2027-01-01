import { bodyName } from '../i18n/i18n'

export interface MoonDefinition {
  id: string
  name: string
  /** id of the BodyDefinition this moon orbits. */
  parentId: string
  /** Approximate/illustrative color, used as a tint over the texture — or, for moons with no
   * texture, as the entire visible color. Not photometrically calibrated. */
  color: [number, number, number]
  /** True mean radius, kilometers. Source: NASA Planetary Satellite Fact Sheet. */
  radiusKm: number
  /** Hand-picked radius (scene units) at the fully-"compact" end of the scale toggle. */
  compactVisualRadius: number
  /** True orbital semi-major axis around the parent, kilometers. */
  orbitDistanceKm: number
  /** Hand-picked orbit radius (scene units) at the fully-"compact" end of the scale toggle. */
  compactOrbitVisualRadius: number
  /**
   * Sidereal orbital period, days, always positive. Direction of motion isn't encoded here: a moon
   * circles its reference pole in its parent's own rotation sense (see moonOrbitDirectionSign in
   * moonOrbit.ts), and a retrograde orbit is expressed the standard orbital-elements way, as an
   * inclination above 90 degrees - Triton, uniquely among large moons, orbits opposite its
   * parent's rotation (a strong hint it's a captured object rather than one formed in place). A
   * negative period on top of that inclination would flip Triton back to prograde. All moons here
   * are tidally locked, so this also drives rotation: the same face always points toward the
   * parent, rather than spinning at an independent rate.
   */
  siderealOrbitPeriodDays: number
  /**
   * Where on its orbit it was at J2000, degrees (0 if not given: then its place on the orbit is not
   * the real one). For the Moon its mean longitude from the vernal equinox, so that its phase is right
   * to about half a day (its orbit is drawn as a circle). Source: Meeus, Astronomical Algorithms, ch. 47.
   */
  orbitAngleAtEpochDegrees?: number
  /**
   * Real orbital inclination, degrees, relative to the parent's equatorial plane (the Laplace
   * plane, for the regular moons) - EXCEPT for the Moon, whose real orbital plane precesses
   * relative to the ECLIPTIC rather than Earth's equator (see
   * moonOrbit.ts's moonOrbitReferencePoleDirection), so this field holds its ecliptic-relative
   * inclination instead. Source: Wikipedia orbital-elements infoboxes (themselves derived from
   * JPL/IAU data); Triton's value is a representative snapshot since its node precesses with a
   * ~678-year period that isn't modeled.
   */
  orbitInclinationToParentEquatorDegrees: number
  /**
   * Longitude of the ascending node, degrees, defining which direction (within the reference
   * plane) the inclination above tilts toward. Set to 0 for every moon except Triton as a
   * documented simplification: at under half a degree of inclination, the node has no visually
   * perceptible effect for the other 8 moons. Triton's value is illustrative (see the field above).
   */
  orbitAscendingNodeDegrees: number
  /**
   * Path (under public/) to a 2K-ish equirectangular albedo texture. Omitted where no clean
   * full-sphere public-domain map exists — Titania, Oberon, and Triton were each only partially
   * imaged during Voyager 2's brief flybys, leaving large gaps in any equirectangular projection
   * of them. Those moons render as a flat `color` sphere instead of a texture full of black gaps.
   */
  textureUrl?: string
  /**
   * The texture is a grayscale brightness map: its colors come from `color` instead. Color
   * textures already carry the body's real colors and are shown as they are.
   */
  grayscaleTexture?: boolean
  /**
   * Path (under public/) to a grayscale height map used for bump mapping (perturbing the shading
   * normal only — no geometry change). Undefined means no relief. Sourced per-body; see
   * CREDITS.md for provenance once populated.
   */
  bumpMapUrl?: string
  /** Bump-mapping and ambient-occlusion strength, roughly 0-1. Undefined/0 means no effect. */
  bumpIntensity?: number
}

export const MOONS: MoonDefinition[] = [
  {
    id: 'moon',
    name: bodyName('moon'),
    parentId: 'earth',
    color: [0.75, 0.75, 0.72],
    radiusKm: 1737.4,
    compactVisualRadius: 0.27,
    orbitDistanceKm: 384_400,
    compactOrbitVisualRadius: 1.7,
    siderealOrbitPeriodDays: 27.321661,
    orbitAngleAtEpochDegrees: 218.316,
    orbitInclinationToParentEquatorDegrees: 5.145, // to the ecliptic, not Earth's equator - see field doc
    orbitAscendingNodeDegrees: 0,
    textureUrl: 'textures/moon.jpg',
    grayscaleTexture: true,
    // LOLA's heights (NASA SVS CGI Moon Kit): the maria low, the highlands' craters and mountains.
    bumpMapUrl: 'textures/moon_bump.jpg',
    bumpIntensity: 0.45,
  },
  {
    id: 'io',
    name: bodyName('io'),
    parentId: 'jupiter',
    color: [0.9, 0.8, 0.5],
    radiusKm: 1821.6,
    compactVisualRadius: 0.16,
    orbitDistanceKm: 421_800,
    compactOrbitVisualRadius: 3.0,
    siderealOrbitPeriodDays: 1.769138,
    orbitInclinationToParentEquatorDegrees: 0.050,
    orbitAscendingNodeDegrees: 0,
    textureUrl: 'textures/io.jpg',
  },
  {
    id: 'europa',
    name: bodyName('europa'),
    parentId: 'jupiter',
    color: [0.85, 0.8, 0.75],
    radiusKm: 1560.8,
    compactVisualRadius: 0.14,
    orbitDistanceKm: 671_100,
    compactOrbitVisualRadius: 3.6,
    siderealOrbitPeriodDays: 3.551181,
    orbitInclinationToParentEquatorDegrees: 0.471,
    orbitAscendingNodeDegrees: 0,
    textureUrl: 'textures/europa.jpg',
    grayscaleTexture: true,
  },
  {
    id: 'ganymede',
    name: bodyName('ganymede'),
    parentId: 'jupiter',
    color: [0.7, 0.65, 0.6],
    radiusKm: 2634.1,
    compactVisualRadius: 0.19,
    orbitDistanceKm: 1_070_400,
    compactOrbitVisualRadius: 4.3,
    siderealOrbitPeriodDays: 7.154553,
    orbitInclinationToParentEquatorDegrees: 0.204,
    orbitAscendingNodeDegrees: 0,
    textureUrl: 'textures/ganymede.jpg',
    grayscaleTexture: true,
  },
  {
    id: 'callisto',
    name: bodyName('callisto'),
    parentId: 'jupiter',
    color: [0.55, 0.5, 0.45],
    radiusKm: 2410.3,
    compactVisualRadius: 0.18,
    orbitDistanceKm: 1_882_700,
    compactOrbitVisualRadius: 5.2,
    siderealOrbitPeriodDays: 16.68902,
    orbitInclinationToParentEquatorDegrees: 0.205,
    orbitAscendingNodeDegrees: 0,
    textureUrl: 'textures/callisto.jpg',
    grayscaleTexture: true,
  },
  {
    id: 'titan',
    name: bodyName('titan'),
    parentId: 'saturn',
    color: [0.85, 0.7, 0.4],
    radiusKm: 2574.7,
    compactVisualRadius: 0.2,
    orbitDistanceKm: 1_221_870,
    // Kept clear of Saturn's rings (outer edge at 2.3x Saturn's own compact radius, ~4.37 units —
    // see saturnRing/saturnRing.ts's ring radius factors) rather than using a
    // strictly real-ratio-scaled value, which would put Titan visually inside/through the rings.
    compactOrbitVisualRadius: 5.5,
    siderealOrbitPeriodDays: 15.945,
    orbitInclinationToParentEquatorDegrees: 0.34854,
    orbitAscendingNodeDegrees: 0,
    textureUrl: 'textures/titan.jpg',
    grayscaleTexture: true,
  },
  {
    id: 'titania',
    name: bodyName('titania'),
    parentId: 'uranus',
    color: [0.6, 0.6, 0.65],
    radiusKm: 788.4,
    compactVisualRadius: 0.09,
    orbitDistanceKm: 435_910,
    compactOrbitVisualRadius: 2.0,
    siderealOrbitPeriodDays: 8.706234,
    orbitInclinationToParentEquatorDegrees: 0.114,
    orbitAscendingNodeDegrees: 0,
  },
  {
    id: 'oberon',
    name: bodyName('oberon'),
    parentId: 'uranus',
    color: [0.55, 0.55, 0.6],
    radiusKm: 761.4,
    compactVisualRadius: 0.085,
    orbitDistanceKm: 583_520,
    compactOrbitVisualRadius: 2.6,
    siderealOrbitPeriodDays: 13.463234,
    orbitInclinationToParentEquatorDegrees: 0.125,
    orbitAscendingNodeDegrees: 0,
  },
  {
    id: 'triton',
    name: bodyName('triton'),
    parentId: 'neptune',
    color: [0.85, 0.8, 0.78],
    radiusKm: 1353.4,
    compactVisualRadius: 0.15,
    orbitDistanceKm: 354_759,
    compactOrbitVisualRadius: 2.1,
    siderealOrbitPeriodDays: 5.876854,
    orbitInclinationToParentEquatorDegrees: 157.3, // illustrative snapshot - real value precesses, see field doc
    orbitAscendingNodeDegrees: 0, // illustrative, see field doc
  },
]
