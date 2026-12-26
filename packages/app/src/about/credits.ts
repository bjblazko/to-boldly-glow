// Everything the app ships that others made, for the About dialog's "Licenses and thanks". A test
// (test/credits.test.ts) keeps it complete: every runtime package and every file in public/ is
// covered by an entry, and every license text an entry names is shipped. CREDITS.md has the long
// form, with file lists and sources.

import { msg } from '../i18n/i18n'

export interface Credit {
  name: string
  // One line: what it does in this app.
  use: string
  license: string
  home: string
  // The shipped license text (`licenses/…`, next to the app) or, for a license not shipped, its URL.
  text?: string
  // How we changed it, where a license asks to say so (CC BY).
  changes?: string
  // The npm package this entry covers, if it is one.
  package?: string
  // Files in public/ this entry covers (exact paths, or a folder ending in /).
  files?: string[]
}

export interface CreditGroup {
  title: string
  credits: Credit[]
}

const TEXT = msg.credits
const CC_BY_4 = 'https://creativecommons.org/licenses/by/4.0/'

const SOLAR_SYSTEM_SCOPE_FILES = ['sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'].map((id) => `textures/${id}.jpg`)

export const CREDIT_GROUPS: CreditGroup[] = [
  {
    title: TEXT.groups.builtIn,
    credits: [
      {
        name: 'gl-matrix',
        use: TEXT.uses.glMatrix,
        license: 'MIT',
        home: 'https://glmatrix.net/',
        text: 'licenses/gl-matrix.txt',
        package: 'gl-matrix',
      },
      {
        name: 'AssemblyScript',
        use: TEXT.uses.assemblyScript,
        license: 'Apache-2.0',
        home: 'https://www.assemblyscript.org/',
        text: 'licenses/assemblyscript.txt',
        package: 'assemblyscript',
      },
      {
        name: 'Rolldown',
        use: TEXT.uses.rolldown,
        license: 'MIT',
        home: 'https://rolldown.rs/',
        text: 'licenses/rolldown.txt',
        package: 'rolldown',
      },
      {
        name: 'Inter Tight',
        use: TEXT.uses.interTight,
        license: 'OFL-1.1',
        home: 'https://github.com/rsms/inter-tight',
        text: 'licenses/inter-tight.txt',
        package: '@fontsource-variable/inter-tight',
      },
      {
        name: 'IBM Plex Mono',
        use: TEXT.uses.ibmPlexMono,
        license: 'OFL-1.1',
        home: 'https://github.com/IBM/plex',
        text: 'licenses/ibm-plex-mono.txt',
        package: '@fontsource/ibm-plex-mono',
      },
    ],
  },
  {
    title: TEXT.groups.picturesAndData,
    credits: [
      {
        name: 'Solar System Scope',
        use: TEXT.uses.solarSystemScope,
        license: 'CC BY 4.0',
        home: 'https://www.solarsystemscope.com/textures/',
        text: CC_BY_4,
        changes: TEXT.changes.solarSystemScope,
        files: [...SOLAR_SYSTEM_SCOPE_FILES, 'textures/saturn_ring.png', ...['jupiter', 'saturn', 'uranus', 'neptune'].map((id) => `textures/${id}_bump.png`)],
      },
      {
        name: 'NASA’s Scientific Visualization Studio, CGI Moon Kit',
        use: TEXT.uses.cgiMoonKit,
        license: TEXT.licenses.publicDomain,
        home: 'https://svs.gsfc.nasa.gov/4720',
        files: ['textures/moon.jpg', 'textures/moon_bump.jpg', 'textures/moon-8k.jpg', 'textures/moon_bump-4k.jpg', 'data/apollo11/moon-region.jpg', 'data/apollo11/moon-region-heights.bin', 'data/apollo11/moon-region-relief.jpg', 'data/apollo11/moon-region.json'],
      },
      {
        name: 'NASA / JPL / USGS',
        use: TEXT.uses.nasaMoonMaps,
        license: TEXT.licenses.publicDomain,
        home: 'https://photojournal.jpl.nasa.gov/',
        files: ['textures/io.jpg', 'textures/europa.jpg', 'textures/ganymede.jpg', 'textures/callisto.jpg', 'textures/titan.jpg'],
      },
      {
        name: 'NASA Earth Observatory, “Earth at Night” 2012',
        use: TEXT.uses.earthAtNight,
        license: TEXT.licenses.publicDomain,
        home: 'https://earthobservatory.nasa.gov/images/79765/night-lights-2012-map',
        files: ['textures/earth_night.png'],
      },
      {
        name: 'NASA 3D Resources, “Voyager Probe (B)”',
        use: TEXT.uses.voyagerModel,
        license: TEXT.licenses.publicDomain,
        home: 'https://github.com/nasa/NASA-3D-Resources',
        changes: TEXT.changes.voyagerModel,
        files: ['models/voyager/voyager.bin', 'models/voyager/voyager.json', 'models/voyager/voyager-color.jpg', 'models/voyager/voyager-grey.jpg'],
      },
      {
        name: 'NASA/JPL, “The Sounds of Earth” (GPN-2000-001976, GPN-2000-001978)',
        use: TEXT.uses.goldenRecord,
        license: TEXT.licenses.publicDomain,
        home: 'https://commons.wikimedia.org/wiki/File:The_Sounds_of_Earth_Record_Cover_-_GPN-2000-001978.jpg',
        changes: TEXT.changes.cropped,
        files: ['models/voyager/record-cover.jpg', 'models/voyager/record-label.jpg'],
      },
      {
        name: 'NASA/JPL-Caltech, Voyager photos (Photojournal: PIA00024, PIA00042, PIA00379, PIA00459, PIA01383, PIA01384, PIA01486, PIA01492, PIA02246, PIA18182, PIA21744, PIA21747, PIA23645)',
        use: TEXT.uses.voyagerPhotos,
        license: TEXT.licenses.publicDomain,
        home: 'https://photojournal.jpl.nasa.gov/',
        changes: TEXT.changes.resized,
        files: ['images/voyager/'],
      },
      {
        name: 'NASA: “Saturn V News Reference” (1968), “Saturn V Flight Manual SA-506”, “Saturn V Launch Vehicle Flight Evaluation Report AS-506”, “Apollo 11 Mission Report”, “Stages to Saturn” (SP-4206)',
        use: TEXT.uses.saturnVModel,
        license: TEXT.licenses.publicDomain,
        home: 'https://archive.org/details/saturn-v-news-reference',
        changes: TEXT.changes.saturnVModel,
        files: ['models/saturnV/', 'models/launcher/saturnV-paint.jpg', 'models/launcher/saturnV-palette.png'],
      },
      {
        name: 'NASA (HQ, MSFC, KSC, JSC), Apollo photos (NASA Image and Video Library: 6901000, KSC-69P-372, 9903405, 6758331, 6861994, 0100806, 372772main_GPN-2000-001212_full, S69-40758, S69-38317, as11-40-5927, as11-44-6581, as11-40-5863, as11-44-6642, 6902077, as11-37-5458, 6902073, as11-44-6626, 8903695, S69-21365, s67-19620, KSC-69PC-399, S69-35316, KSC-72PC-0610, KSC-69P-168, KSC-64-3716, S69-39961, S69-39963, S69-39958, 6902078, as11-36-5355, as11-36-5390, as11-44-6552, as11-37-5437, as11-40-5878, as11-40-5903, as11-40-5875, as11-40-5948, as11-37-5445, as11-44-6667, 6902072)',
        use: TEXT.uses.saturnVPhotos,
        license: TEXT.licenses.publicDomain,
        home: 'https://images.nasa.gov/',
        changes: TEXT.changes.resized,
        files: ['images/apollo/'],
      },
      {
        name: 'NASA, Apollo 11 recordings (NASA Historical Sounds; Johnson Space Center’s Apollo 11 audio, Internet Archive “Apollo11Audio”: tapes 155-AAA, 550-AAG, 175-AAA and 313-AAA, Onboard Audio Highlight Clip 5) and a Saturn V’s launch (JSC, Internet Archive “NasaAudioHighlightReels”: Launch-Sound_Saturn-V)',
        use: TEXT.uses.apollo11Audio,
        license: TEXT.licenses.publicDomain,
        home: 'https://archive.org/details/Apollo11Audio',
        changes: TEXT.changes.apollo11Audio,
        files: ['audio/apollo11/'],
      },
      {
        name: 'KevinSonger (Freesound), “Crimson Mallow & Black Needlerush Marsh Wildlife Audio, 15 hours from dusk to late morning, SMNWR”',
        ...{ use: TEXT.uses.marsh, license: 'CC BY 4.0', home: 'https://freesound.org/s/687335/', text: CC_BY_4 },
        ...{ changes: TEXT.changes.marsh, files: ['audio/apollo11/sound/marsh.webm', 'audio/apollo11/sound/marsh.mp3'] },
      },
      {
        name: 'North American Rockwell for NASA, “Apollo Spacecraft News Reference” (1968)',
        use: TEXT.uses.csmModel,
        license: TEXT.licenses.publicDomain,
        home: 'https://archive.org/details/apollo-spacecraft-news-reference-1968',
        changes: TEXT.changes.csmModel,
        files: ['models/columbia/csm.bin', 'models/columbia/csm.json', 'models/columbia/csm-used.bin', 'models/columbia/csm-used.json', 'models/columbia/csm-used.edges.bin', 'models/columbia/csm-palette.png', 'models/columbia/sm-paint.jpg'],
      },
      {
        name: 'Smithsonian National Air and Space Museum, “Command Module Apollo 11: Interior” (3D scan)',
        use: TEXT.uses.columbiaCabin,
        license: 'CC0 1.0',
        home: 'https://3d.si.edu/object/3d/command-module-apollo-11:d8c63e8a-4ebc-11ea-b77f-2e728ce88125',
        changes: TEXT.changes.columbiaCabin,
        files: ['models/columbia/cabin.bin', 'models/columbia/cabin.json', 'models/columbia/cabin-hull.jpg', 'models/columbia/cabin-panels.jpg', 'models/columbia/cabin-seats.jpg', 'models/columbia/cabin-notes.jpg'],
      },
      {
        name: 'Grumman Aircraft Engineering Corporation for NASA, “Apollo Lunar Module News Reference” (1968)',
        use: TEXT.uses.lmModel,
        license: TEXT.licenses.publicDomain,
        home: 'https://archive.org/details/apollo-lunar-module-news-reference-1968',
        changes: TEXT.changes.lmModel,
        files: ['models/eagle/lm-palette.png'],
      },
      {
        name: 'Project Apollo – NASSP (orbiternassp/NASSP, commit ddba501), lunar module, command module cockpit, mobile launcher and crawler meshes and textures',
        use: TEXT.uses.nassp,
        license: 'GPL-2.0-or-later',
        home: 'https://github.com/orbiternassp/NASSP',
        text: 'licenses/nassp.txt',
        changes: TEXT.changes.nassp,
        files: ['models/eagle/lm.bin', 'models/eagle/lm.json', 'models/eagle/lm-used.bin', 'models/eagle/lm-used.json', 'models/eagle/lm-used.edges.bin', 'models/eagle/cockpit.bin', 'models/eagle/cockpit.json', 'models/eagle/cockpit-used.bin', 'models/eagle/cockpit-used.json', 'models/eagle/cockpit-used.edges.bin', 'models/eagle/nassp/', 'models/launcher/launcher.bin', 'models/launcher/launcher.json', 'models/launcher/crawler.bin', 'models/launcher/crawler.json', 'models/launcher/nassp/', 'models/columbia/cockpit.bin', 'models/columbia/cockpit.json', 'models/columbia/cockpit-used.bin', 'models/columbia/cockpit-used.json', 'models/columbia/cockpit-used.edges.bin', 'models/columbia/nassp/'],
      },
      {
        name: 'NASA/JPL Horizons (Giorgini & JPL Solar System Dynamics Group)',
        use: TEXT.uses.horizons,
        license: TEXT.licenses.publicDomain,
        home: 'https://ssd.jpl.nasa.gov/horizons/',
        files: ['data/voyager/voyager1.trajectory.bin', 'data/voyager/voyager2.trajectory.bin', 'data/voyager/speeds.json', 'data/voyager/encounters/', 'data/apollo11/moon.bin'],
      },
      {
        name: 'Richard W. Orloff, “Apollo by the Numbers” (NASA SP-4029, 2000), and NASA, “Apollo 11 Mission Report” (MSC-00171, 1969)',
        use: TEXT.uses.apollo11Trajectory,
        license: TEXT.licenses.publicDomain,
        home: 'https://archive.org/details/apollo-by-the-numbers',
        changes: TEXT.changes.apollo11Trajectory,
        files: ['data/apollo11/translunar.bin', 'data/apollo11/lunar.bin', 'data/apollo11/eagle.bin', 'data/apollo11/transearth.bin'],
      },
      {
        name: 'The Boeing Company for NASA MSFC, “Saturn V Launch Vehicle AS-506 Postflight Trajectory” (D5-15560-6, 1969)',
        use: TEXT.uses.as506Trajectory,
        license: TEXT.licenses.facts,
        home: 'https://ntrs.nasa.gov/citations/19920075301',
        changes: TEXT.changes.as506Trajectory,
        files: ['data/apollo11/ascent.bin'],
      },
      {
        name: 'USDA Farm Service Agency, National Agriculture Imagery Program (NAIP), via the USGS National Map',
        use: TEXT.uses.naip,
        license: TEXT.licenses.publicDomain,
        home: 'https://www.usgs.gov/centers/eros/science/usgs-eros-archive-aerial-photography-national-agriculture-imagery-program-naip',
        changes: TEXT.changes.launchImagery,
        files: ['data/apollo11/launch-pad.jpg', 'data/apollo11/launch-cape.jpg', 'data/apollo11/launch-region.jpg', 'data/apollo11/launch-imagery.json'],
      },
      {
        name: 'NASA Global Imagery Browse Services (GIBS), MODIS Terra Corrected Reflectance, 16 July 2019 (NASA EOSDIS)',
        use: TEXT.uses.modis,
        license: TEXT.licenses.publicDomain,
        home: 'https://www.earthdata.nasa.gov/engage/open-data-services-software/earthdata-developer-portal/gibs-api',
        files: ['data/apollo11/launch-coast.jpg', 'data/apollo11/launch-cape.jpg'],
      },
      {
        name: 'NASA Earth Observatory, Blue Marble: Next Generation, July (Reto Stöckli; via NASA GIBS)',
        use: TEXT.uses.blueMarble,
        license: TEXT.licenses.publicDomain,
        home: 'https://earthobservatory.nasa.gov/features/BlueMarble',
        changes: TEXT.changes.blueMarble,
        files: ['textures/earth.jpg', 'textures/earth-8k.jpg', 'data/apollo11/launch-ocean.jpg'],
      },
      {
        name: 'NASA/GSFC, GRAIL lunar gravity field GRGM660PRIM (Lemoine et al. 2013, NASA Planetary Data System)',
        use: TEXT.uses.grail,
        license: TEXT.licenses.publicDomain,
        home: 'https://pds-geosciences.wustl.edu/grail/grail-l-lgrs-5-rdr-v1/grail_1001/shadr/',
        files: ['data/apollo11/lunar.bin', 'data/apollo11/eagle.bin'],
      },
      {
        name: 'NASA/GSFC/Arizona State University, LROC NAC terrain model and orthophoto of the Apollo 11 site (NAC_DTM_APOLLO11; Henriksen et al. 2017, NASA Planetary Data System)',
        use: TEXT.uses.lrocTranquility,
        license: TEXT.licenses.publicDomain,
        home: 'https://pds.lroc.im-ldi.com/data/LRO-L-LROC-5-RDR-V1.0/LROLRC_2001/DATA/SDP/NAC_DTM/APOLLO11/',
        files: ['data/apollo11/terrain/tranquility-heights.bin', 'data/apollo11/terrain/tranquility-albedo.jpg', 'data/apollo11/terrain/tranquility.json'],
      },
      {
        name: 'NASA Space Physics Data Facility, Voyager 1 and 2 merged data (CRS, MAG)',
        use: TEXT.uses.spdf,
        license: TEXT.licenses.publicDomain,
        home: 'https://spdf.gsfc.nasa.gov/pub/data/voyager/voyager1/merged/',
        files: ['data/voyager/heliopause-voyager1.json', 'data/voyager/heliopause-voyager2.json'],
      },
      {
        name: 'Yale Bright Star Catalogue, 5th ed.',
        use: TEXT.uses.brightStarCatalogue,
        license: TEXT.licenses.publicDomain,
        home: 'https://cdsarc.cds.unistra.fr/viz-bin/cat/V/50',
        files: ['stars/starCatalog.bin'],
      },
      {
        name: 'astronomia',
        use: TEXT.uses.astronomia,
        license: 'MIT',
        home: 'https://github.com/commenthol/astronomia',
        text: 'licenses/astronomia.txt',
      },
      {
        name: 'IAU WGCCRE, JPL Small-Body Database, IAU Minor Planet Center',
        use: TEXT.uses.orbitalData,
        license: TEXT.licenses.facts,
        home: 'https://ssd.jpl.nasa.gov/',
      },
      {
        name: 'Qwen3-TTS (Qwen team, Alibaba Cloud)',
        use: TEXT.uses.qwenTts,
        license: 'Apache-2.0',
        home: 'https://github.com/QwenLM/Qwen3-TTS',
        text: 'https://www.apache.org/licenses/LICENSE-2.0',
        files: ['narration/'],
      },
      {
        name: 'Minimal AgX (Benjamin Wrensch, after Troy Sobotka’s AgX)',
        use: TEXT.uses.agx,
        license: TEXT.licenses.ownMethod,
        home: 'https://iolite-engine.com/blog_posts/minimal_agx_implementation',
      },
    ],
  },
  {
    title: TEXT.groups.ownWork,
    credits: [
      {
        name: 'To Boldly Glow',
        use: TEXT.uses.toBoldlyGlow,
        license: 'GPL-3.0-or-later',
        home: 'https://github.com/bjblazko/to-boldly-glow',
        text: 'licenses/to-boldly-glow.txt',
        files: ['logo.svg', 'sky/milkyWay.jpg', 'licenses/', 'data/apollo11/terrain/regolith-detail.png', 'models/eva/', 'models/eagle/dsky.bin', 'models/eagle/dsky.json', 'models/eagle/dsky/'],
      },
    ],
  },
]
