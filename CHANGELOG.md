# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.10.0-beta.3] - 2027-01-01

### Added

- To Boldly Glow VR, a first test version as an app of its own for the Pico Neo 3 (Link): the tours, lessons and
  the Apollo 11 film as places to be in - above Earth, at the planets, on pad 39A, in Eagle, on the Moon
  (`packages/vr`; released separately).
- A start screen: the logo above the solar system, seen obliquely from above with its orbits and names,
  its planets on their way at twelve days a second - and one button into the grand tour. It opens every
  time (not for links into a lesson or tour, nor with `?tour=off`).
- A new logo: a total eclipse whose corona glows in the app's colors.
- Guided tours on board Eagle and Columbia, on the web and in the VR app: 20 and 18 stops, each control or
  piece of equipment framed and explained - the hand controllers, abort buttons, computer, engine switches
  and breakers, oxygen, water, food, toilet and sleeping places, and why the landing scale is on both panes
  of Eagle's window. In English and German, read aloud by Lyra and Orion.
- `?scale=compact` opens with the whole Solar System at the compact scale.

### Changed

- The menu (the bar's Start) is laid out by subject, each with its 3D model and the ways to experience
  it, told apart by name, color and a sentence: guided tour, film, lesson. The three layouts of the start
  page, their switch in More and the lessons' own search box are gone; Search in the bar finds lessons.
- Exploring starts beside Earth at true scale and in real time, no longer in the compact view.
- The grand tour flies at true scale and in real time (it ran an hour a second, at either scale); it takes
  about 13 minutes, and now says so.
- The grand tour shows the planets without orbit paths and names; both can be switched on in Display on the
  way, and come back after it as they were. In the VR app the moons' names are off there, too (Settings).
- "Experience Apollo 11" on the start screen shows Apollo 11 alone - its tour, film and lesson large, the
  craft below - instead of the whole menu.
- After a lesson or a mission tour the camera follows the body it followed before.

### Fixed

- The Moon stands where it really is on its orbit, so its phase is right for the date to about half a day
  (it was some 140 degrees off), on the web and in the VR app.
- Earth's day and night lie where they really are: the globe was turned about an hour too far, in the
  Apollo 11 tour about 5 degrees of longitude.
- The time controls show the rate and the pause as they are after a tour or coming back to Earth has
  set the clock.
- The narrator no longer stays silent after skipping on quickly, or after a link straight to a stop of the
  Apollo 11 tour.
- Facts: the planets' spacing in light-minutes to light-hours; Titan's air pressure (not its density) 1.5
  times Earth's; Apollo 11's powered descent 12 min 36 s and orbit after 11 min 49 s; who lay where in
  Columbia at the launch; new moon every 29.5 days (an orbit takes 27.3); about two hours for the
  longest-lived lander on Venus. The narrators say the corrected texts.
- Grand tour: skipping to the next stop while the ship was speeding off elsewhere could send it round its
  target in a wide arc, never arriving (at true scale). It now goes no faster than it can curve.
- "Licenses and thanks" names Dave Hoskins' "Hash without Sine" (MIT), which the shaders of the Sun, the
  aurora and the launch's clouds follow, and links its license text.

## [0.10.0-beta.2] - 2026-12-26

### Fixed

- The download that runs from the disk: the Apollo 11 tour's sounds are heard there too (its files
  could not be loaded without a web server).
- The download's README names the license the app has had since 0.7.0, GPL-3.0-or-later (it still said
  MIT), and links to this version's source code.

## [0.10.0-beta.1] - 2026-12-26

A test version: complete to use, still being polished.

### Added

- Apollo 11 tour from the launch: two new stations before Earth orbit. Liftoff - pad 39A on the
  morning of 16 July 1969 (aerial photographs of the pad and the Cape with what was built after
  1969 taken out, Florida and the Atlantic from MODIS, a sky with the day's cloud layers), the
  mobile launcher with its arms swinging back, the F-1s lighting, fire and steam rolling out of the
  flame trench, the Saturn V rising past its tower, rolling onto its course and leaning out over
  the ocean, filmed from the deck, the tower's top, the press site and the beach. Up to orbit - the
  climb as measured (the AS-506 postflight trajectory), the first stage falling away seen from the
  second, the ring between them dropping off past the J-2s with Earth below, the escape tower
  pulled away, the second staging, the third stage's cutoff in orbit. The tour now runs about 30
  minutes.
- Apollo 11 tour: rendezvous as flown - the terminal phase initiation an intercept burn, Eagle
  coming up to Columbia from below, its front at Columbia; the last approach slowed to 15 times
  real time with shots of its own.
- Apollo 11 as a film: the tour's cinema cut beside the tour on the start page, some 20 minutes, with
  subtitles that can be switched off.
- Apollo 11 tour: sound - the marsh before the launch, the Saturn V's roar, the cabins, thrusters and
  latches, and the radio from the time on the mission clock (NASA's recordings); a switch for it in the
  settings.
- Apollo 11 tour: the moonwalk told in three stations, the astronauts at their work, moving as their
  suits let them.
- Start page: a drawing for every lesson and tour, three layouts to choose from in the settings
  (classic, by subject, journey); "Explore further" at the end of each lesson and mission tour.

### Changed

- The launch tower lesson: the Saturn V on the launcher as the lesson's own now (the S-IVB's closed
  aft end, the interstage with the S-II); the Saturn V's ring between the first and second stages
  a part of its own, the S-IC's top and the S-II's base closed.

- Used look (Eagle's cockpit, Columbia's cockpit and outside): its hard edges rounded off in the light (no geometry added), paint rubbed in patches along outer edges, dirt along folds, a little mottling all over; edges between faces narrower than 12 mm left sharp (a lever's facets) - a variant built beside the model (`*-used.*`, the pipeline's wornEdges.ts), chosen at build time (`VITE_MODEL_LOOK=clean` for the models as they were).
- Apollo 11 tour and lesson: Columbia and Eagle docked nose to tunnel rim, no longer nearly a metre apart (Eagle was docked at the antenna on its roof); Columbia standing on the adapter, not 1.2 m above it.
- Apollo 11 tour and lesson: the adapter comes apart at the separation - its four panels swing out about their feet and are thrown off at some 8 km/h, tumbling, its ring left on the third stage (a small model of its own, built from the Saturn V's dimensions and paint) - instead of dissolving into a dotted screen.
- Apollo 11 tour: Columbia's and Eagle's thrusters puff as they start and stop a move or a turn (transposition and docking, pulling Eagle out, the undocking) - drawn for the look, larger than life, from the quads where they sit.
- Apollo 11 tour: Columbia no longer jumps up and down beside Eagle at the undocking - Eagle's own path took up with a slope from one neighbour alone, missing the orbit's bend by up to 6 m for the first seconds; a path's ends now bend as it does (a parabola through three evenly spaced points).
- Apollo 11 tour, transposition and docking: the adapter's panels gone at once at the separation, at a cut, instead of dissolving into a dotted screen; Columbia's turn round and its way back in to Eagle slowed to twelve times real time (40 s instead of a few seconds). A station's windows can now run at a rate of their own.
- Eagle's footpads in gold foil all over (NASSP mapped half of each onto the black patch of its foil sheet, a hard line through every pad); the close-up of a footpad aims at the forward one, close, not at the empty space between two legs.
- Apollo 11 tour: a cut to a craft from nearly the same angle and at nearly the same size is turned round it at least 50° apart (judged along the craft's length, as round hulls look the same from either side); the coast's opening move is answered by a reverse shot.
- Apollo 11 tour: Earth orbit and the burn to the Moon shot as a film - cameras placed by the Sun,
  the light raking along the stack or coming against it, the edges toward the Sun alight, the
  Saturn V's white paint with a sheen and its stages in relief (stringers down the skirts, the weld
  seams, the tunnel along the third stage, the adapter's panels); Earth's light from below turned
  down, so the shadow side models the hull instead of filling it flat.
- Apollo 11 tour, the burn out of Earth orbit: in Earth's shadow day for night (a dim key from the
  Sun's side instead of a flat fill), and with the Sun nearly along the stack - which lit it an even
  grey from every side - the light cheated off its length, across the camera's view, so light and
  shade run down the stack; a camera placed by the Sun keeps its angle to it in space, the Sun far
  out of the orbit's plane as it is there.
- Apollo 11 tour: shots composed in the part of the picture the viewer sees - beside the panel,
  above the bar (all of it with the interface hidden) - and a craft seen whole kept whole there:
  moved toward the middle, or the camera backed off, instead of half out of the picture.
- Apollo 11 tour: times as a reader counts them - "4 d 6 h 33 min after launch" on the station's
  card, the running mission time to the second as the jog panel's big figure (the tour's own place
  small beside it), the timeline's marks in hours and days - instead of NASA's ground elapsed time
  (GET 102:33:00) next to an unexplained tour timecode.
- Apollo 11 tour: the light on the craft never changes all at once within a shot - the cheated key
  turns smoothly as the camera moves and the Sun moves (it flipped sides where the camera crossed
  the Sun's side, as in the coast at about 24 h 30 min).
- Apollo 11 tour, the coast out: the craft small over Earth no longer just stays - the camera moves
  in to it on the same lens (a move, not a zoom) and ends beside it, its side in the raking light.
- Apollo 11 tour, every station: a camera beside a craft takes the side the light rakes across it
  from, no longer the one lit from the camera's side (flat) - and never one looking mostly at its
  dark side while the other does not. Eagle coming in to dock, filling the picture past reading from
  Columbia's window 11 m off, is seen from the side on a long lens.
- Earth's map: NASA's Blue Marble instead of Solar System Scope's, up to 8192 x 4096 in the Apollo 11
  tour; the Moon's sharper there too.

## [0.9.0] - 2026-12-09

### Added

- Apollo 11 tour: the shots inside the cabins are held by hand - a slow sway of a fraction of a
  degree, as if someone stood there - and look round: from the instruments out of the window, about
  outside and back (Armstrong's window on the landing and the liftoff, Columbia's side window on
  Earth's and the Moon's horizon, Collins alone looking out at the Moon, then up at the stars).
  Each in its own way: leaning in to the window, face near the glass (in Earth orbit, in lunar
  orbit, Eagle climbing off the Moon), across the cabin to the other window during the burn out of
  Earth orbit, from the window overhead on the way home.
- Mission tours: pointing at the timeline shows every station's name above its dot, so one can
  see what happens where, not only at which hour.
- Links straight into every lesson and tour, down to the chapter or station:
  `#lesson/apollo11/landing`, `#tour/voyager1/jupiter`, `#tour/grand/saturn`. The address bar
  follows along, so it always holds a link to where one is.
- The seasons lesson: two chapters on polar day and polar night - Earth from above the north at
  the June solstice, the cap inside the Arctic Circle all on the day side and washed warm, a place
  at Svalbard's latitude going round the pole in daylight all day; then at the December solstice,
  the axis swung round, the same cap all on the night side, washed cool, the place going round in
  the dark.
- Apollo 11 tour: the landing told shot by shot along its beats (descent, the displays, the first
  alarm, the pitch-over, a tracking camera on the ground, Armstrong at his window in real time, the
  last hundred feet, contact) instead of a loop of shots; shots composed off-centre, cameras that
  move during a shot, ground cameras that zoom to keep Eagle in the picture.
- Apollo 11 tour: the flight out of Earth orbit (TLI) told the same way - the whole stack over
  Earth's limb, the J-2 lighting, the burn from behind with Earth below, inside Columbia, from
  beside to cutoff, Earth falling away, and from ahead with Earth's limb rising behind it.
- Apollo 11 tour: every station told the same way - 95 shots where there were 204, none under
  3 seconds, the craft composed off the middle with the body it flies over in the picture: the
  parting from the third stage, the turn and docking over Columbia's shoulder, Earth falling away
  and the Moon coming on, the engine lighting behind the Moon, Eagle's legs from below, the
  ascent stage rising out of the picture from a camera standing still, the heat shield ahead into
  Earth's air. Where a station's time is capped, each take is one shot; a gap between two
  real-time moments too short for a take of its own is jumped over.
- `npm run storyboard` (packages/app): every shot of the Apollo 11 tour rendered at its start,
  middle and end as contact sheets, with where the subject sits and how big it is.

### Security

- Development tooling updated within its version ranges (Vite 8.4, Vitest 5.1, Playwright 1.65,
  ESLint 10.16, typescript-eslint 8.74, sharp 0.35.6, AssemblyScript 0.28.21, the two fonts' patch
  releases): no known vulnerabilities left in the npm dependencies (cross-spawn, minimatch, both only
  in the linter). The narration's Python environment takes filelock 4.3.3.

### Fixed

- Apollo 11 tour: no seam where Tranquility Base's own ground meets the Moon round it. The ground
  round it now reaches right to the edge of the site's terrain (a ring of bare, flat ground lay
  between them), the terrain's photo is brought to the brightness of the Moon's map there, and
  across its last few hundred metres the terrain takes on the look of the ground round it; that
  ground's made-up craters, close up, are fewer and mostly worn down, as on the maria.
- Apollo 11 tour: from low Earth orbit the air no longer stands over the horizon as a second,
  faceted horizon (the craft seemed to fly through a tube) and no longer veils the whole ground:
  close to Earth its atmosphere is drawn as much as the line of sight crosses - a thin haze hugging
  the horizon, thinning upward - on the fine sphere; the tour's craft take their materials' '*'
  settings as the lessons do.
- Apollo 11 tour: the Moon round Tranquility Base was flat and blurred from lunar orbit and on the
  way down. Its heights had been read as 8-bit colour, so the region of true heights lay smooth
  10 km under the ground and only the whole Moon's map (2.7 km a pixel) showed. The region now
  stands at LOLA's heights and is shaded from a relief map at 474 m, with long shadows under the
  low Sun, small made-up craters that sharpen as the camera comes near, and the same maps on the
  ground round the site.
- The Moon's ground under a low Sun no longer goes black when seen at a slant (the tour's descent,
  the far ground from near it): lunar ground now scatters light as regolith does
  (Lommel-Seeliger), as the Apollo photographs show it.
- Cameras standing on the ground round Tranquility Base out toward the terrain's edge stood up to
  20 m under the drawn ground (the height they asked for left out where the terrain runs out to the
  ground round it).

## [0.8.0] - 2026-11-22

### Added

- Apollo 11, the tour at true scale: from Earth orbit to entry on the reconstructed path, with
  cameras that cut between lenses and sides, a jog and shuttle to move through it, and
  Tranquility Base on NASA's terrain. The moonwalk has a station of its own:
  - Armstrong climbs down and steps off; Aldrin follows.
  - The flag goes up, and both stand by it for the President's call.
  - The TV camera, the solar wind collector, the seismometer and the laser reflector are set out
    where and when the record has them, and footprints spread round Eagle.
  - From inside the cabins: through Armstrong's window as he looks for a place to land, past
    the boulders, and as the ground falls away at liftoff; at Eagle's displays and keyboard; from
    Columbia's couch at its console and out of its window as it docks.
  - Eagle's DSKY through the landing: P63, P64, P66 and P68 as they came, and the program
    alarms - the first 1202 at 102:38:26 in real time, seen over Aldrin's shoulder.
  - Eagle closes in on Columbia along the docking axis, and after the docking it is cast off and
    drifts away before the way home.
- Apollo, the lesson "The Launch Tower and the Crawler": the Saturn V on its mobile launcher beside
  the 121 m umbilical tower, its nine service arms and the crew access arm, the hold-down arms that
  held it 8.9 s after ignition, the crawler-transporter that carried it all to the pad - and at
  liftoff the arms swing away. Project Apollo - NASSP's models (GPL), our Saturn V on them;
  narrated in English and German.
- Apollo: the lesson "Apollo 11: to the Moon and Back" - the whole mission, launch to splashdown,
  on a drawn route between Earth and the Moon: the parking orbit, the figure eight of the free
  return, lunar orbit, Eagle's descent and ascent, the way home; each chapter with its moment's
  date and mission time, figures from NASA's "Apollo by the Numbers" and the Mission Report. Six
  close-ups play the moments the route can only name with the vehicle lessons' models - the
  transposition and docking, Eagle letting go, the landing (with its long shadow), the liftoff from
  the Moon, docking again, the service module cast off before entry - with NASA's photos and
  sketches of them. At five moments the people who were there speak after the narrator - the
  launch, "You are go for TLI", "The Eagle has landed", the first step, the liftoff from the Moon -
  NASA's own recordings, subtitled in English and German. It opens with the race to the Moon and
  the crew, and ends with the quarantine - President Nixon at the trailer's window.
- The launch tower lesson: the White Room at the hatch, the way out (the slide wire, in the model,
  and the rubber room under the pad), the launch platform, how the crawler works - with NASA's
  photos.
- Columbia: the cabin as it flew, switch by switch (Project Apollo - NASSP's cockpit), for the
  chapters inside; the Smithsonian's scan for a new chapter, Columbia today, and the crew's notes.

### Changed

- Planets' atmospheres are drawn to scale: Earth's to the Kármán line (100 km), Venus's haze, the
  giants' hazes over their cloud tops.
- Narration spells out units everywhere (tonnes, degrees Celsius, metres per second ...), and says
  names and the Saturns' numerals as in their own language (the German voice says "Eagle" as an
  English speaker would).
- The lesson camera's flights between shots pass over planets instead of through them.
- The grand tour always flies at 1 hr/s, and has back, next and pause in the bar.
- The interface can be hidden in lessons and tours too (More, or H).
- The Saturn V's paint shows wear: an uneven white, streaks, soot at the base; the lesson says what
  the black-and-white pattern was for. The escape tower stands on the capsule's cover.
- Columbia's outside as in the photos: the command module's foil a mirror, the service module bare
  aluminium with its white radiators; small RCS quads on flush panels.
- Eagle's braces fold with its legs; the probes are stowed while folded.
- Vehicle lessons: light from all round, matte paint, less depth-of-field blur; Columbia's cockpit
  lit like a film set.
- Apollo 11 close-ups hold Earth still; the entry is seen from Earth's side looking out.
- Apollo 11's events in mission time, and its path reconstructed from the documented state vectors
  (for the coming tour).

### Fixed

- The grand tour came home short of Earth when the clock ran fast at Realistic scale: it gave up on
  the last stop and never arrived.
- Flicker where Columbia's command module meets the service module, and on Eagle's top deck.

## [0.7.0] - 2026-11-21

### Changed

- To Boldly Glow is now licensed under the GNU General Public License, version 3 or later
  (GPL-3.0-or-later), so that GPL-licensed work - such as Project Apollo - NASSP's lunar module
  models - can become part of it. Releases up to 0.6.0 stay available under the MIT License.

### Added

- Apollo, first step: the lesson "The Saturn V, Taken Apart" - Apollo 11's rocket to scale in an
  open blueprint room, its stack taken apart, each stage cut open (tanks, engines), with photos and
  figures checked against NASA's flight reports; narrated in English and German.
- Apollo, second step: the lesson "Columbia, Inside and Out" - the command and service module to
  scale, the service module cut open sector by sector, and inside the Smithsonian's 3D scan of the
  real capsule, lit by its floodlights with shadows; with NASA photos; narrated in English and German.
- Apollo, third step: the lesson "Eagle, the Lunar Module" - Project Apollo - NASSP's detailed
  lunar module and cockpit (GPL): the legs fold up as for the ride in the Saturn V and unfold, the
  stages come apart and the ascent stage lifts off its descent stage, both cut open (tanks and
  engines from Grumman's LM News Reference); inside one crawls in through the front hatch and stands
  where Armstrong and Aldrin stood, before every switch, breaker and meter of the real panels, lit by
  cabin floodlights with shadows; narrated in English and German.
- Models can fold parts about a hinge (the lunar module's legs), in the picture, its shadows, double
  clicks and walking alike.
- The vehicle lessons look like film: soft lamplight with shadows, materials that shine or don't,
  contact shadows in creases, depth of field, a vignette, fine grain and a warm grade.
- Inside Columbia one walks: the camera flies in through the side hatch and lies down as the crew
  lay; a wide lens; drag (or two fingers) to look every way round, W/S or the wheel to move, Q/E to
  tilt the head, a double click to go up to a spot - the walls stop you. After the last chapter the
  camera settles on the middle couch, looking up at the main display console.
- Vehicle lessons: a double click on the model glides the camera to that spot and circles it.

### Changed

- Lessons and mission tours on wide screens: the text, facts and photos stand in a column on the
  right, one piece with the bar - the scene gets the rest of the screen. Upright and narrow screens
  keep the panel above the bar.
- A mission tour's bar works like a lesson's: back, the timeline, Next, then Pause/Play.

### Fixed

- Depth of field focuses on what the shot looks at, not the screen's middle: the Saturn V no longer
  blurs beside the lesson panel.

### Security

- Narration environment (build time only): Pillow 13; dev tools: npm audit fix.

## [0.6.0] - 2026-11-17

Voyager, a calmer interface with everything in one bar, and a camera you can steer like the
3D apps you know.

### Added

- Voyager: two lessons (the mission, and the probe and its Golden Record up close), two narrated
  tours along Voyager 1's and Voyager 2's real paths, and both probes where they are today in the
  explore view.
- A start page (the bar's Start button, and by itself on a first visit): explore on your own, the
  narrated grand tour with its language and narrator, the Voyager tours and the lessons.
- The camera's controls as keycaps and gestures, shown on switching camera mode, on opening the
  first lesson, and with ? (More › Show the controls); a held key lights up.
- "Voice loading …" while the narrator's next clip is still on its way; the tour and lessons wait
  for it instead of running on in silence, and the next clip is fetched ahead.

### Changed

- One bar at the bottom holds every control: Start, Search, Camera, Time, View and More. In a
  lesson or tour the same bar becomes its player, with Leave or End tour. The welcome card, the
  Explore/Learn/Tours switch, the top-right buttons, the Camera panel and the lesson zoom buttons
  are gone; More holds the settings, About and hiding the interface.
- The orbit camera's pivot moves: drag with two fingers (or the right mouse button, or Shift-drag)
  to slide the view, and scrolling or pinching zooms toward the pointer. Lessons can be looked at
  from all around (the Voyager probe and its record) or further than before.
- Free flight steers like a spaceship: the arrow keys turn the nose, Q/E roll, W/S give thrust
  that builds up and dies away with weight.
- One search for everything (Ctrl+K or Search): bodies, tours, lessons and settings; a planet's
  name finds its moons too.
- Lessons play as they open, turning their pages by themselves.
- Nothing flies before a click, so the narrated tour is never silent; Ctrl/Cmd shortcuts no longer
  stop it.

### Removed

- The silent flyby loop (the narrated grand tour covers it) and the Find tree (the search finds
  the same bodies).

### Fixed

- The download carries the Voyager model and mission data, and opened from the disk it no longer
  tries to fetch narration ahead (which a browser does not allow there).

## [0.5.0] - 2026-10-26

The first numbered release: the Solar System to explore at true or compact scale, lessons on
seasons, Moon phases, eclipses and planet sizes, a narrated grand tour in English and German,
background music, and a download that runs from the disk without a web server.

### Added

- A browser that isn't Chrome-based gets a small hint, closed for good with one click: Safari runs
  the app more slowly, Firefox only on Windows and Macs with Apple silicon; Chrome, Edge, Chromium
  and Helium run it fastest. No hint on iPhone and iPad, where every browser is Safari underneath.
  Without WebGPU the start-up message now says which browsers have it.
- Version numbers (Semantic Versioning); the About dialog shows the app's.
- A download that runs from the disk: unzip, open index.html - no web server needed
  (`npm run build:offline` in packages/app).
- A third mode, Tours, beside Explore and Learn: its library holds the narrated grand tour (and
  room for more). The Camera panel's tour button now flies the silent loop. One menu at a time:
  opening Tours closes the lesson library, and the other way round.

- The tour flies its legs in powers of ten: the planet left behind shrinks steadily instead of
  vanishing, the long middle of a Realistic leg passes at warp speed, and the ship slows into the
  next loop just as gradually. The narrator's words for the next stop now start so they end about
  as the ship arrives, not as it leaves.

- The welcome card has a close button. Set up the view first – open a dock, switch to Realistic – and it
  shrinks to a small "Start the tour" button, so the tour starts in the view you chose.

- Initial design specification for the MVP (see `docs/superpowers/specs/2026-07-17-to-boldly-glow-mvp-design.md`).
- Roadmap document naming deferred features (see `docs/roadmap.md`).
- Render all 8 planets (Mercury through Neptune), not just Earth, orbiting the Sun.
- 4x MSAA antialiasing on all rendered spheres.
- Toggleable orbit-path overlay showing each planet's full orbit.
- Realistic ⇄ Explorer visual scale slider, blending between true-to-scale distances/sizes and a
  compressed, exaggerated view suited for exploration.
- Toggleable name labels over the Sun and each planet.
- The scene now fills the browser window and adapts its resolution (including render targets and
  camera aspect ratio) when the window is resized, instead of rendering into a fixed 800x600 box.
- Real 2K albedo textures for the Sun and all 8 planets, replacing flat-color shading (see
  `CREDITS.md` for sourcing).
- A real starfield background (~9,100 stars from the Yale Bright Star Catalogue, converted
  offline by the new `packages/data-pipeline` package), toggleable via a "Show stars" control.
- HDR bloom post-processing around the Sun, toggleable via a "Show bloom" control. Falls back to
  the pre-bloom direct rendering path if the required texture format isn't available.
- Anamorphic-style lens-flare sprites (aperture-blade polygon "ghosts" and a horizontal streak)
  along the camera-to-Sun screen axis, occluded correctly when a planet passes in front, toggleable
  independently via a "Show lens flares" control.
- Saturn's rings, alpha-blended and correctly occluded against the planet itself.
- A subtle specular highlight on lit planets, in addition to diffuse shading.
- Every body now rotates on its own axis at its real sidereal rotation rate (retrograde for Venus
  and Uranus).
- 9 major moons — the Moon, Jupiter's 4 Galilean moons (Io, Europa, Ganymede, Callisto), Titan,
  Titania, Oberon, and Triton — orbiting their parent planet on a simplified circular path (real
  orbital period and distance, no orbital inclination modeled), toggleable via a "Show moons"
  control. Triton orbits retrograde, matching the real body. Titania, Oberon, and Triton render as
  a flat illustrative color rather than a texture (see `CREDITS.md`).
- A filter-as-you-type search box for the Sun, planets, and moons. Selecting a result flies the
  camera to it with an eased transition, then locks the orbit camera's target onto the entity's
  live position every frame — following it through its orbit and rotation — while still allowing
  free manual drag-orbit/zoom around it.
- The camera now also reorients toward a Sun-relative framing angle as part of flying to a search
  result, so the starfield visibly (and correctly) rotates during the flight instead of staying
  frozen.
- The orbit camera now rebases "up" on the scene's true ecliptic north instead of a hardcoded world
  axis, and reorients toward a followed entity's own real pole during fly-to — e.g. Earth's actual
  north now reads top-of-screen when followed, instead of a generic or arbitrary direction.
- Mip chains for all body textures, plus anisotropic texture filtering, so small/distant spheres no
  longer alias or shimmer under minification.
- A Realistic ⇄ Compact scale toggle (renamed from "Explorer"), replacing the continuous slider with
  an animated two-state transition between true-to-scale and a compressed exploration-friendly view.
- Soft shadow casting: moons on their planets, planets on their moons, and Saturn's rings on Saturn
  itself.
- Atmospheric rim/limb glow for Earth, Venus, and the four gas giants.
- Smooth analytic fading for lens flares as they pass behind an occluding body, plus a new
  corona/halo flare around the Sun.
- Raised the shared sphere mesh from 32x32 to 64x64 segments, reducing visible polygon faceting on
  planet/moon silhouettes.
- Bump mapping and ambient occlusion for lit bodies, driven by an optional per-body/per-moon height
  map. Synthetic "pseudo-bump" maps for the four gas giants (Jupiter, Saturn, Uranus, Neptune),
  derived from their own already-licensed color textures via a new offline data-pipeline script (see
  `CREDITS.md`) — no real rocky/icy body currently ships with a bump map, since no licensable
  height-map source was found for any of them after checking Solar System Scope and USGS
  Astrogeology.
- A translucent, Fresnel-driven cloud shell around the four gas giants, giving a soft
  atmosphere-seen-from-space haze toward the limb.
- Redesigned control overlay: a bottom dock (Camera / Time / Display) raising one contextual sheet
  at a time, replacing eight scattered floating boxes. The time-shuttle slider now shows a fixed
  center tick with a fill that grows outward from it, making "center is stopped, left rewinds, right
  fast-forwards" visible instead of implicit in a number.
- Expanded the README with a screenshot, a fuller project description, and "For users"/"For
  developers" chapters.
- A "How big are the planets?" Learn-mode lesson: the Sun and all 8 planets rendered at their true
  real-scale relative sizes in a single largest-to-smallest lineup (no orbital distances involved),
  with one page per planet giving its diameter, circumference, and average distance to the Sun in
  km and AU. Now the first item in the lesson picker.
- Each lesson now shows a short note on what is and isn't to scale (the seasons lesson: sizes,
  distances and speeds are exaggerated, all angles are true).
- The Milky Way behind the stars: its band of star clouds split by dark dust lanes, the glowing
  bulge toward Sagittarius, nebulae (Orion, Lagoon, Carina, North America, the Veil and more), dark
  clouds like the Coalsack, the Andromeda Galaxy and the Magellanic Clouds - all at their real
  places among the catalog stars. It is painted once by the data pipeline (`npm run paint-sky`)
  into a galactic-coordinate panorama, so drawing it costs one texture lookup per pixel. A Milky
  Way switch in the Display panel turns it off.
- The asteroid belts: about 40,000 bodies on Keplerian orbits solved on the GPU each frame - the
  main belt with its Kirkwood gaps, the Hildas tracing their triangle in step with Jupiter,
  Jupiter's two swarms of Trojans, and the Kuiper belt with its plutinos - plus Ceres, Vesta, Pallas
  and Pluto on their real orbits. From afar they are sunlit dots (brightest at full phase); up close
  they become lit, lumpy rocks. An Asteroids switch turns them off.
- Comets on their real orbits - Halley, Encke (back at perihelion in February 2027), 67P,
  Hale-Bopp, Swift-Tuttle, Pons-Brooks and NEOWISE - waking up as they near the Sun: a green coma, a
  thin blue ion tail pointing straight away from the Sun, and a broader dust tail curving back
  along the orbit. A Comets switch turns them off.
- Comets, Ceres, Vesta, Pallas and Pluto are camera targets: search for them (or double-click
  them) to fly there and follow them, with labels next to them. Their orbits have their own switch
  ("Comet & dwarf orbits"), separate from the planets'.
- Double-click or double-tap any body to fly there and follow it.
- The README lists where every texture, catalog and data set comes from, and under which license,
  and its screenshot shows the current look.
- Free flight on touch screens: a thumbstick to fly and strafe, buttons to rise, sink and boost,
  drag to look, pinch to set the speed. Orbit mode zooms with a pinch.
- The Sun is a glowing ball instead of a flat disc: limb darkening dims its edge and turns it redder
  (per color, from the measured solar values), and up close its granulation shows - convection
  cells about 1,300 km across that boil up and fade within ten minutes of simulated time. When the
  clock runs so fast that granules come and go within a frame, they average out instead of
  flickering. As the Sun's disc fills the view, the camera stops down like a solar filter, so its
  surface no longer burns out to white.
- A "Filmic look" switch in the Display panel (off by default): AgX tonemapping instead of
  Reinhard, so very bright light burns out toward white the way it does on film instead of staying
  saturated, with deeper blacks.
- The Sun's corona: a pearly glow falling off steeply away from the Sun (Baumbach's K-corona
  profile), combed into helmet streamers with long thin stalks, fine radial rays and fainter polar
  regions, fixed to the Sun so it turns with it. Beside the bright disc it shows only faintly; when
  a planet or moon covers the Sun - fly behind Earth until it eclipses the Sun - the exposure opens
  up and the corona shows in full, with the red chromosphere and prominences standing out at the
  limb. A partial eclipse keeps it faint: the last sliver of the disc still outshines it.
- Earth's city lights on its night side, from NASA's Black Marble 2012 ("Earth at Night"): they come
  on after sunset, shine warm like sodium and LED street lighting, and are dimmed under clouds.
- Earth's aurora: green curtains with red tops ringing both geomagnetic poles on the night side,
  reaching farther from the poles around midnight than around noon, folded and combed into vertical
  rays, breathing with substorms. Looking down they are faint bands over the night side; at the limb
  they rise above the horizon as a bright glow, as seen from the space station.
- A "What happens in a solar eclipse?" Learn-mode lesson in eight chapters, first from space, then
  from the ground. From space: the Sun, the Moon and Earth lined up at new moon, with the edges of
  the Moon's umbra and penumbra drawn in; the Moon's tilted orbit lifting its shadow clear of Earth
  at most new moons; and a close-up of Earth's day side with the Moon's real shadow (a dark core in
  a soft smudge, outlined in the same colors) sweeping across it. From the ground, in the path of
  totality, under a new sky with hills on the horizon: the dazzling Sun in a blue sky with the
  eclipse already under way; the crescent through eclipse glasses; the diamond ring; totality - the
  corona and prominences around the black Moon, the sky deep blue with a sunset glow all around the
  horizon and the real stars around the Sun coming out; and an annular "ring of fire". The Moon
  slides smoothly from one stage to the next. The texts cover eye safety (ISO 12312-2 glasses, and
  when it is safe to look) and name the next total eclipse, 2 August 2027.
- A "Why does the Moon have phases?" Learn-mode lesson in seven chapters. From above: the Moon
  circling Earth with sunlight arriving from one side, the four main phases named around its orbit
  and a card showing the Moon as seen from Earth at every moment; from the side, Earth's shadow
  pointing away from the Sun with the full Moon passing below it (the phases are not Earth's
  shadow); and a marker showing the Moon always turning the same side to Earth. Then from the
  ground, the sky turning with the Moon: the evening crescent low over the dusk glow with
  earthshine on its dark part, first quarter at sunset, the full Moon rising opposite the setting
  Sun under the pink Belt of Venus, and last quarter at dawn. The Moon's shape comes from the real
  lighting, not a drawing.
- Earthshine: a lesson can light the Moon's night side with the sunlight Earth reflects, brightest
  around new moon.
- The "Get to know the planets" lesson flies the camera to each planet in turn, close enough to
  fill the view (Saturn with its rings), turned toward the Sun so most of its face is lit. Each
  planet's page lists its facts as bullet points with pictograms: diameter, circumference, mass,
  rocky / gas giant / ice giant, atmosphere, temperatures (coldest and hottest on the rocky planets,
  the cloud tops on the giants), distance from the Sun, how long it takes to spin once, and its year.
- "Get to know the planets": the planet in focus turns slowly on its axis, the way it really
  spins (Venus and Uranus backwards) but every planet equally fast, one turn in 30 seconds.
- "Get to know the planets" has a Sort button in its dock: the planets line up out from the Sun
  (the default), by size, mass, rock / gas / ice, speed around the Sun, length of a day (sunrise to
  sunrise) or of a year, average temperature, density, gravity or axial tilt. They move to their
  new places in an arc around the planet in focus, which the camera follows; the chapters follow
  the same order, and each planet's label shows its value. The order is remembered with the
  lesson's progress.
- Hide the interface in Explore: the eye button at the top right, H, or "Hide interface" in the
  search leaves only the scene and its labels; one quiet button in the same spot, H, Esc or
  Ctrl/Cmd+K bring it back.
- The planet tour starts on its own 2 seconds after the scene first shows, unless the user acts
  first; `?tour=off` in the address keeps the camera still.
- An FPS counter switch in Settings (off by default), shown in the lower left corner.
- A "Beta version" note, always visible in the top left corner.
- An info button at the top right (beside search and settings) opens an About dialog: who
  makes the app, links to the project page, the source code, the imprint and the privacy notice,
  what data leaves the browser (none), the MIT license and no-warranty note, and "Licenses and
  thanks" for every library, font, image and data set the app ships, with the license texts now
  shipped alongside the app (`licenses/`). A test keeps the list complete.
- German: the whole app - controls, body names, lessons, numbers - speaks English or German. It
  follows the browser's language, a link can ask for one with `?lang=de`, and the Settings panel
  has a language switch that is remembered in the browser. Texts live in per-language catalogs
  (`packages/app/src/i18n/messages/`) shaped after the English one, so a missing translation fails
  the type check; French and Spanish can follow the same way.

- A narrated tour: a welcome card offers it on load (with the language and the narrator, Lyra or
  Orion, to pick), and Start flies from the Sun out to Neptune and home to Earth while the narrator
  tells the most striking facts of each world - on the way there and while circling it - with
  subtitles. The flight takes as long as the narration and waits for it at each stop. Settings
  keep the narrator, and switches for its voice and for the subtitles (off at first: plain text on
  a dark, see-through band). Opens with "Space: the
  final frontier" ("Der Weltraum - unendliche Weiten"). Left alone for 10 seconds, the card steps
  aside for the silent endless tour.
- The narration is synthetic speech, made on our own machine when the narration texts change, by
  Qwen3-TTS (Apache-2.0; `packages/data-pipeline/narration/`), each voice designed per language so
  German sounds German. The clips ship as Opus (WebM) and MP3, and each browser loads the one it
  plays. A test fails while a text has no up-to-date clip.
- The narrator reads the lessons out too: each chapter as it comes up (the units spelled out, as
  a voice says them), each planet in the planets lesson in the tour's words for it, and a new
  order of the planets when they are sorted. The narrator's voice switch in Settings silences it.
- Background music, off until chosen in Settings: three lo-fi tracks with 8-bit touches - Drift
  (slow pads, record crackle), Nova (lo-fi house with a sub-bass on the downbeats) and Pixel
  (chiptune) - played live by a small synthesizer in the browser (Web Audio; no recordings),
  varied bar by bar, with a volume slider.
  It plays anywhere in the app, and steps back while the narrator speaks.
- Settings are in tabs: General (language), Video (graphics) and Audio (narration and music).

### Changed

- While the scale is Compact, the beta note adds that sizes and distances are not true to scale,
  and a click on it opens View to change it.
- Explore starts with the orbit paths and labels off; "Explore on my own" on the welcome card turns
  them on.
- The tour leaves a planet calmly: it circles on until it heads for the next stop, slips out of
  the loop along the circle, and its gaze lets go of the planet over ten seconds - the gaze now
  turns at a third of the old top rate there, and the ship hardly banks. A loop takes 14 instead
  of 10 seconds. Leaving a big loop (the Sun's) fast, the ship can still brake for a close stop.
- The Start Tour button flies a set route - the Sun, then Mercury to Neptune in order, then home
  to Earth, where it stays circling - instead of the nearest planet next. Left alone, the app
  starts the old endless nearest-planet loop after 10 seconds (was 2).
- CREDITS.md: AssemblyScript is Apache-2.0 (not MIT), and its runtime is part of the built app;
  Rolldown's module runtime is credited too.
- AgX ("Filmic look") is now the only tonemapping: the Reinhard path and the Settings switch for
  it are gone.
- "How big are the planets?" is now "Get to know the planets", as each planet's page tells more
  than its size.
- "Get to know the planets" lines the planets up out from the Sun by default, no longer largest
  to smallest.
- The HUD is organized around two modes, switched at the top of the screen: **Explore** and
  **Learn**. Explore's dock has Find, Camera, Time and View. Find is a searchable tree of every body
  by kind - the Sun, planets with their moons under them, dwarf planets, asteroids, comets - that
  narrows down as you type (Enter flies to the first match). View holds what the scene shows (scale,
  orbits, labels, bodies, sky); how the picture is rendered (bloom, lens flares, the filmic look)
  moved to a Settings popover. Learn opens a lesson library with the lessons on topic shelves,
  searchable, and remembers where each lesson was left; in a lesson its own dock has the library,
  back, a chapter counter that lists every chapter to jump to, next, and View, and the text card
  folds down to its title. Lesson scenes from space can be zoomed and turned a little (scroll,
  pinch, drag, or the buttons on the right), with a button back to the lesson's own view. Ctrl+K
  (Cmd+K) or the search button searches everything: objects, lessons and settings.
- Search and Settings at the top right, and a lesson's zoom buttons, sit on small glass slabs like
  the dock and the mode switch, as flat keys, instead of floating with hard white edges; open
  Settings lights up like an open dock panel. On narrow phones the mode switch moves to the left
  so it no longer overlaps them.
- A new look for the HUD, "Dichroic Slab": the dock, its panels, the lesson panel and picker and
  the Moon-phase card are thick slabs of smoked glass with sharp corners, a facet split across each
  face and an edge that glows cyan, violet, magenta and gold. Buttons are glass keys that press in,
  the main action of each panel has a dichroic face, the Display settings are on/off switches
  whose track lights up in the edge colors, and the time slider has a gold-edged cube for a thumb.
  Every dock panel has a title and a close button.
  The HUD and the labels in the scene are set in Inter Tight, readouts in IBM Plex Mono, bundled
  with the app instead of loaded from a font service. Mock-ups of this and five other directions
  are in `docs/design/glass-concepts/`.
- The Learn-mode sky and horizon are shared by every lesson that shows the view from the ground:
  at dusk and dawn the sky glows only on the Sun's side, with the pink band opposite. The camera
  hint about dragging and zooming no longer shows during a lesson, which steers the camera itself.
- The free-fly camera flies like a spaceship in a game instead of a plane: thrust and strafe with
  `W`/`A`/`S`/`D` or the arrow keys, rise and sink with `R`/`F`, roll with `Q`/`E`, boost with
  `Shift`, look around by dragging, set the speed with the mouse wheel. It eases in and out of
  motion, slows down near planets and speeds up in open space, stops at surfaces instead of flying
  through them, and levels itself with the ecliptic when you stop rolling. The orbit camera got
  weight too: a released drag keeps turning a little, zoom glides, and the keyboard turns and zooms
  it. A short hint recalls the controls whenever the camera mode changes.
- The stars sit in the scene's real (ecliptic) frame - the planets pass through the zodiac
  constellations - and shine in their own colors, derived from each star's B−V color index, with a
  soft point spread and diffraction spikes on the brightest few.
- A subtle lens flare is on by default (and was toned down).
- Every planet and moon reflects sunlight like its own kind of surface instead of one shared matte
  sphere with the same small highlight. Earth's oceans show the Sun's glint - brighter toward the
  limb, broken into glitter by waves - and its ice a broad sheen; the Moon, Mercury and Callisto
  scatter like dusty regolith, evenly bright out to the limb; Mars is matte dust with shiny polar
  ice; the gas giants have no hard highlight but darken toward the limb; Venus and Titan show a
  soft haze. Water and ice are read from each body's own albedo texture, and craters and mountain
  ranges stand out as slightly exaggerated relief read from it too. Color textures are shown in
  their own colors instead of being multiplied by each body's flat label color (grayscale ones
  still take it), and night sides are darker.
- Earth has a light, procedural cloud cover that turns with the planet, drifts with the trade winds
  and westerlies, and casts shadows on the ground; a Clouds switch in the Display panel turns it
  off, and lessons hide it like the other explore-mode extras.
- Earth's atmosphere reaches past its limb, turns sunset-colored along the terminator, and - like
  Venus's and the gas giants' - lights up as a reddened ring when the planet is in front of the Sun.
  The gas giants' cloud shells became per-planet atmosphere shells (`atmosphereShell/`).

- Lens flares look like a film camera's: a blue anamorphic streak, the aperture's starburst, a
  faint rainbow halo, six-bladed aperture ghosts with colored fringes along the line through the
  screen center, and lens dirt that lights up near the Sun - in HDR, so bloom catches the streak.
  They fade out as the Sun leaves the frame instead of switching off at the edge. Sizes follow the
  window, not fixed pixels. They draw in one instanced call in a camera-effects pass of their own,
  onto the finished scene image (one sample per pixel, no depth buffer), with tight quads and each
  shape's geometry computed once for all color channels - cheap enough for software WebGPU.

- The camera tour now flies like a heavy spaceship: it starts from rest, accelerates and brakes
  within an engine limit, with thrust that builds up and dies down instead of switching between
  full throttle and full brake, and eases into each new speed. Its heading and gaze turn with
  inertia - every turn eases in and out, also when it leaves one planet for the next - and it banks
  into turns. The final approach zooms in on the planet at a steady pace at any scale, and the
  flyby lap is a little more leisurely (10 s). Stopping it hands the view to free-fly with the same
  roll instead of levelling it with a jolt.
- The app's source is grouped by subject instead of by technique: each visible feature (bodies,
  Saturn's ring, cloud shells, starfield, orbit paths, lens flares, bloom, labels) keeps its shader,
  pipeline, uniforms and drawing together; lessons supply their own scene layout instead of being
  special-cased inside one 600-line frame function. ESLint now enforces clean-code limits
  (complexity, function length, parameters, nesting, file size) and type-aware rules, and tests are
  type-checked too. Rendering is unchanged, verified pixel by pixel on 20 reference scenes.
- Toolchain upgraded after reviewing each release's migration notes: Vite 6 → 8 (Rolldown/Oxc),
  Vitest 3 → 5, TypeScript 5 → 6, ESLint 9 → 10, AssemblyScript 0.27 → 0.28,
  Playwright 1.47 → 1.63. Node.js 22.12+ is now required (`.nvmrc` pins 24, which CI reads too).
  The production build renders pixel-identical scenes before and after.

### Fixed

- On phones the steering hint no longer covers the beta note.
- On windows narrower than about 820px the three mode buttons ran under the top right buttons, and
  up to about 1080px the beta note reached under the mode switch; the top bar now takes a second
  row sooner, the beta note ends short of the switch, and the smallest phones drop the mode icons.

- "Get to know the planets" looked at the lineup along the ecliptic's axis, so the planets
  showed a pole instead of their equator. The camera now looks across the row from the side, with
  ecliptic north up, and each planet's axis is tipped sideways by its real axial tilt, as in a
  picture book: Earth leans by 23°, Uranus lies on its side and Venus stands on its head.
- On phones the whole interface rendered at desktop size and tiny (the page had no viewport meta
  tag); it now fits the screen, and taps on the HUD no longer trigger the browser's double-tap zoom.
- The Display panel scrolls instead of growing past the top of a short window.
- The camera tour works at Realistic scale: it matches its target planet's orbital motion, so it
  catches even Mercury, Venus and Earth, which used to outrun it at loop speed until it gave up on
  them. Switching the scale mid-tour no longer throws it out of step: near its target the ship
  keeps its place relative to the planet (so the view of it stays the same), farther out it moves
  with the solar system, and the leg is re-planned for the new distances. Jumps in the simulated
  time no longer fling it off either.
- Lens flares no longer disappear behind planets: each flare element was depth-tested at the Sun's
  depth, so any planet anywhere in the picture cut a hole into the ghosts it overlapped. A flare
  now lies over the whole picture, and only a body actually in front of the Sun dims it.

- A lost GPU device (driver reset, GPU process crash) no longer leaves a silently frozen picture:
  the app says so and offers a reload.
- The canvas now follows changes of its own size and of the device pixel ratio (moving the window
  to another screen), not only window resizes.
- With labels re-enabled during the seasons lesson, planets the lesson hides no longer show their
  name labels at their real positions, and they no longer dim the lens flare.
- CI never got past type-checking (it ran before the engine build the app's types come from), so
  the e2e suite never ran on GitHub. `npm run lint` and `npm run typecheck` now build the engine
  first, so they work on a fresh checkout too, the actions moved to their Node 24
  releases, and Chromium is allowed to fall back to software WebGPU on GPU-less runners.
- Pixel-level e2e tests no longer queue up frames faster than software WebGPU can render them,
  which stalled the browser for the next test (a reproducible timeout in CI).

- Every body (Sun, planets, moons) now has a real axial tilt and rotation axis, sourced from IAU
  pole-orientation data — previously every body spun around the scene's vertical axis, which for
  planets lay *inside* their own orbital plane rather than roughly perpendicular to it. Uranus now
  visibly rolls onto its side; Saturn's ring shares the sphere's own real tilt instead of a
  separate hardcoded angle; moons' orbital planes now track their parent's real tilted equator
  (most visibly for Titan, Titania/Oberon, and Triton) instead of a fixed flat plane.
- Moons were spinning with the same sign as their orbital angle, which — given how their rotation
  and orbital-position math compose — made them sweep through two extra full rotations per orbit
  instead of staying tidally locked, so every side was visible over an orbit rather than one face
  staying toward the parent.
- Camera-follow snapped exactly to the followed entity's position every frame; for a close/fast
  orbiting moon (e.g. Europa) under time acceleration, this whipped the camera through the moon's
  own fast orbital motion, making everything else in view swing wildly rather than moving smoothly.
  The camera now eases toward the live position each frame instead of snapping to it.
- The sphere and ring mesh generators used local +Y as the polar axis while the tilt/spin rotation
  math assumed local +Z, an exact 90-degree misalignment for every body at every tilt value.
- The orbit camera orbited/rendered "up" relative to world Y instead of the scene's real ecliptic
  plane, which only looked correct by coincidence at azimuth 0.
- The fly-to camera tween used linear interpolation instead of a spherical one for near-antipodal
  up-axis transitions (e.g. flying to Venus), producing a visible "whippy roll" mid-flight.
- Body and moon motion was quantized to whole-hour steps because the Julian Day conversion discarded
  minutes/seconds/milliseconds from its input, most visible at the "1 hr/s" time-scale preset.
- Realistic-scale body radii and moon-orbit radii collapsed to Explorer-mode proportions almost
  immediately off the low end of the scale slider, from a linear (rather than geometric)
  interpolation between the two endpoints.
- The camera's closest possible zoom and its near-clip plane were both tuned for Explorer-scale body
  sizes, making it impossible to zoom in on anything at Realistic scale.
- A shader-side pole-magnification artifact — ordinary texture noise near a sphere's poles becoming
  visibly swirled/magnified under near-polar viewing, most visible on Saturn — fixed with a mip-blend
  fade near the poles.
- Saturn's ring shadow, and the ring's own lighting, used the wrong local axis for the ring plane's
  normal, producing a shadow band at the wrong orientation relative to the visible rings.
- The bump-mapping tangent-basis calculation had its cross-product operands swapped, inverting
  surface relief (raised terrain shaded as pits and vice versa); bump/height-map textures were also
  being gamma-decoded as if they were color data instead of raw height values.
- Venus spun prograde: its pole was stored as the right-hand-rule pole (RA 92.76°, Dec -67.16°)
  while its negative rotation period also encoded retrograde spin, cancelling out. It now uses IAU's
  published north pole (RA 272.76°, Dec 67.16°), the same pole-plus-signed-period pairing Uranus uses.
- Titania and Oberon orbited against Uranus's own spin, and Triton orbited prograde (its negative
  period undid the retrograde sense its 157° inclination already encodes). Moons now orbit in their
  parent's rotation sense, and Triton's period is positive.
- Every body texture rendered as its own mirror image (the sphere mesh's longitude ran clockwise
  seen from north). Tidally locked moons now also keep their longitude-0 face, rather than the
  90° meridian, toward their parent.
- The far clip plane (1000 units) cut off the far side of Neptune's orbit at Realistic scale when
  zoomed out; it is now 2000 units.
- The camera tour teleported up to half a loop radius on every loop entry, flipped its roll by
  ~95° within a frame while looping over each planet's pole, and whipped its view around when a loop
  ended. Loops now start where the camera arrives and circle level around the planet, and the gaze
  turns smoothly. The tour also starts from the current view instead of inside the Sun, and hands
  back to the free-fly camera without a roll jump.
- Fly-to framing computed its Sun-facing azimuth for the starting up-axis but applied it after
  turning to the target's pole, missing the sunlit side when flying on from a tilted body (e.g.
  Uranus). Fly-to also now aims at the target's live position, instead of where it was when the
  flight began, so time acceleration no longer leaves the camera lurching after it.
- Camera motion and tweens no longer integrate a whole hidden-tab gap in one frame; fly keys no
  longer stay stuck after the window loses focus or fire while typing in the search box or using the
  time slider; a second touch no longer makes the orbit drag jump; the fly camera's orientation no
  longer drifts from unit length.
- Pressing Enter/Space on the focused tour button restarted the tour instead of stopping it, and
  picking a search result during the tour left the tour on screen.
- Opening a lesson while following a body, touring, or in free-fly mode showed the wrong camera
  (the follow dragged the lesson camera away; the tour or fly camera kept rendering instead of the
  lesson framing). Leaving a lesson now also restores the explore-mode camera and its zoom limits —
  after the sizes lesson the camera was left inside the Sun with a near plane ~4000x too small.
- The e2e suite was failing against the current UI (flares now default off, the dock stays visible
  in learn mode, and Earth's label visibility depended on the day the test ran).
- The seasons lesson's staged chapters flattened Earth's axis so its tilt against the orbit shrank
  to 0° at the equinoxes, contradicting the orbit chapter. The axis now keeps its true 23.4° all
  year and points sideways at the equinoxes; the reference line and arc follow it in 3D, and the
  angle label says how far the axis leans toward or away from the Sun (the Sun's declination). The
  location markers stay on the sunlit, camera-facing side in every chapter.
- Lessons no longer follow the Realistic/Compact toggle: at Realistic scale the seasons scene showed
  a speck-sized Sun and its overlay lines flickered or vanished behind Earth.
- Lesson scenes are framed into the space above the lesson panel, which used to cover Location B
  and Earth's southern hemisphere (and the planet-size lineup) on common screen sizes; the panel
  itself no longer runs under the dock.
- In the Moon phases lesson the sky seen from the ground no longer flips around the Moon for a few
  frames on the way to full moon (or back from it): with the Sun nearly opposite the Moon its
  altitude no longer decides how the sky leans, so the view turns smoothly and comes to rest
  upright.
- The planet-size lesson's facts were half German, half English; they are English throughout.
- Seen from close to the Sun, its corona no longer ends in a hard-edged band across the sky; it
  fades out to the side.
- The Moon phases lesson's "seen from Earth" card no longer hides under the top bar on narrow
  screens.

### Security

- Resolved 11 open Dependabot alerts by upgrading vite (5.4 → ^6.4.3) and vitest (2.1 → ^3.2.6)
  across all workspace packages, including a critical arbitrary-file-read alert in vitest's UI
  server. All dev-only tooling, never shipped to users.

[Unreleased]: https://github.com/bjblazko/to-boldly-glow/compare/v0.10.0-beta.3...HEAD
[0.10.0-beta.3]: https://github.com/bjblazko/to-boldly-glow/compare/v0.10.0-beta.2...v0.10.0-beta.3
[0.10.0-beta.2]: https://github.com/bjblazko/to-boldly-glow/compare/v0.10.0-beta.1...v0.10.0-beta.2
[0.10.0-beta.1]: https://github.com/bjblazko/to-boldly-glow/compare/v0.9.0...v0.10.0-beta.1
[0.9.0]: https://github.com/bjblazko/to-boldly-glow/compare/v0.8.0...v0.9.0
[0.8.0]: https://github.com/bjblazko/to-boldly-glow/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/bjblazko/to-boldly-glow/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/bjblazko/to-boldly-glow/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/bjblazko/to-boldly-glow/releases/tag/v0.5.0
