// The ground the Saturn V climbed away from, in four nested pictures round pad 39A (the app's
// launchWorld.ts lays them on the curved ground, the finest on top):
//   pad    3.2 km square, ~0.8 m a pixel  USDA NAIP aerial photographs (USGS NAIP Plus service)
//   cape   25.6 km square, ~6 m           the same
//   region 128 km square, ~31 m           the same: sharp and cloud-free as far as the climb sees
//                                         (the satellite's 250 m smear into blurs seen slantwise)
//   coast  512 km square, 250 m           NASA GIBS, MODIS Terra corrected reflectance, 16 July 2019
//   ocean  48 x 24 degrees, ~1.3 km       NASA GIBS, Blue Marble Next Generation (July, cloud free)
// The ocean is not MODIS's day: over 48 degrees its mosaic is put together from passes some 100
// minutes apart - the clouds jump at their seams, black wedges lie between them, the Sun's glint
// shines in long streaks. The app's own cloud layers lie over it instead (the coast, within one pass,
// keeps the day's clouds).
// The two aerial ones are measured in metres east and north of the pad (a square of the ground at the
// pad's latitude); the two satellite ones in degrees of longitude and latitude (WGS 84). Every one of
// them is public domain (US government works). The day: Terra crossed at about the hour of the launch
// on a summer's day of scattered fair-weather cumulus and a clear peninsula, close to what 16 July
// 1969 had (the launch vehicle report: cumulus 1/10 at 2,400 ft, altocumulus 2/10, thin cirrostratus).

export const PAD = { latitude: 28.608422, longitude: -80.604133 }
// Metres in a degree at the pad's latitude (WGS 84).
export const METRES_PER_DEGREE = { latitude: 110_829.3, longitude: 97_803.9 }

export interface MetreBox {
  kind: 'metres'
  // Its side, m, centred on the pad.
  side: number
  pixels: number
}

export interface DegreeBox {
  kind: 'degrees'
  west: number
  south: number
  east: number
  north: number
  width: number
  height: number
}

export interface Picture {
  name: 'pad' | 'cape' | 'region' | 'coast' | 'ocean'
  box: MetreBox | DegreeBox
  // Of a satellite picture: the GIBS layer and its day (none: a layer of no one day).
  layer?: { name: string; time?: string }
}

const MODIS_DAY = { name: 'MODIS_Terra_CorrectedReflectance_TrueColor', time: '2019-07-16' }

const half = (side: number) => ({ latitude: side / 2 / METRES_PER_DEGREE.latitude, longitude: side / 2 / METRES_PER_DEGREE.longitude })

export const PICTURES: Picture[] = [
  { name: 'pad', box: { kind: 'metres', side: 3200, pixels: 4096 } },
  { name: 'cape', box: { kind: 'metres', side: 25_600, pixels: 4096 } },
  { name: 'region', box: { kind: 'metres', side: 128_000, pixels: 4096 } },
  ...(() => {
    const coast = half(512_000)
    return [{ name: 'coast' as const, box: { kind: 'degrees' as const, west: PAD.longitude - coast.longitude, south: PAD.latitude - coast.latitude, east: PAD.longitude + coast.longitude, north: PAD.latitude + coast.latitude, width: 2048, height: 2048 }, layer: MODIS_DAY }]
  })(),
  { name: 'ocean', box: { kind: 'degrees', west: -92, south: 18, east: -44, north: 42, width: 4096, height: 2048 }, layer: { name: 'BlueMarble_NextGeneration' } },
]

// The aerial service gives at most some 2,000 pixels at once: the big ones come in tiles.
export const TILE = 2048
export function tileCount(box: MetreBox): number {
  return Math.ceil(box.pixels / TILE)
}

// A transverse Mercator projection centred on the pad: metres east and north of it, true there and
// within a part in a million over the pictures (no turn between grid and true north at the pad).
export const PAD_PROJECTION = JSON.stringify({ wkt: `PROJCS["pad 39A",GEOGCS["GCS_WGS_1984",DATUM["D_WGS_1984",SPHEROID["WGS_1984",6378137.0,298.257223563]],PRIMEM["Greenwich",0.0],UNIT["Degree",0.0174532925199433]],PROJECTION["Transverse_Mercator"],PARAMETER["False_Easting",0.0],PARAMETER["False_Northing",0.0],PARAMETER["Central_Meridian",${PAD.longitude}],PARAMETER["Scale_Factor",1.0],PARAMETER["Latitude_Of_Origin",${PAD.latitude}],UNIT["Meter",1.0]]` })

// The picture, or of a metre box its tile in a column (from the west) and row (from the north).
export function pictureUrl({ box, layer = MODIS_DAY }: Picture, column = 0, row = 0): string {
  if (box.kind === 'metres') {
    const n = tileCount(box)
    const side = box.side / n
    const [west, north] = [-box.side / 2 + column * side, box.side / 2 - row * side]
    const query = new URLSearchParams({ bbox: `${west},${north - side},${west + side},${north}`, bboxSR: PAD_PROJECTION, imageSR: PAD_PROJECTION, size: `${box.pixels / n},${box.pixels / n}`, format: 'jpg', compressionQuality: '95', interpolation: 'RSP_BilinearInterpolation', f: 'image' })
    return `https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPPlus/ImageServer/exportImage?${query}`
  }
  const query = new URLSearchParams({ SERVICE: 'WMS', REQUEST: 'GetMap', VERSION: '1.3.0', CRS: 'EPSG:4326', FORMAT: 'image/jpeg', LAYERS: layer.name, ...(layer.time ? { TIME: layer.time } : {}), BBOX: `${box.south},${box.west},${box.north},${box.east}`, WIDTH: String(box.width), HEIGHT: String(box.height) })
  return `https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?${query}`
}
