# Apollo 11 tour: launch and ascent - design

Roadmap: Apollo step 10. Written 2026-12-17 while the owner was away ("mach Punkt 2 unattended, so
lange es geht"); the calls below are mine, marked as such, for the owner to check.

## Intent

The tour began in Earth orbit. Now it begins where the mission did: on pad 39A, seconds before
the engines light - and flies the whole ascent to orbit, every stage dropping away. It should feel
like the launch films: the engineering cameras on the tower, the long lenses on the beach, the
camera in the interstage looking aft as the ring falls away from five burning J-2s (the owner's
wish, 2026-11-23).

## Goals

- Two stations in front of `earthOrbit`:
  - `launch`: from 15 s before range zero to 1:15, in real time. Ignition (-8.9 s), the arms
    swinging, the hold-down arms letting go, the climb past the tower, the roll and pitch, Mach 1.
  - `ascent`: 1:15 to orbit insertion (11:49), sped up, in real time round the first staging
    (2:42), the interstage ring and the escape tower (3:12, 3:18), the second staging (9:09) and
    the cutoff (11:39).
- The path as measured, not drawn: the postflight trajectory's table, second by second.
- The place at true scale from the deck to orbit without a visible swap: pad, coast, ocean, sky.
- Everything a function of mission time alone - exhaust, smoke, falling stages - so jog, shuttle
  and links work as in the rest of the tour.

## Non-goals

- Sound (the tour has none of its own yet); the countdown before -15 s; the crew's walk and ride.
- The launch control centre's inside; spectators; the mobile service structure (it stood parked
  2 km off).

## Anti-goals

- A toy: a flat green plane with a cone of fire. A launch that could be any rocket's.
- Presenting today's Cape as 1969's without saying so.

## Sources

- D5-15560-6, "Apollo/Saturn V Postflight Trajectory - AS-506" (Boeing for NASA/MSFC, 1969;
  archive.org item `nasa_techdoc_19920075301`, public domain): table B-I, earth-fixed launch site
  positions, velocities and accelerations.
- ABTN, "Apollo by the Numbers" (NASA SP-4029): the timeline, and the weather (cumulus 1/10 at
  2,400 ft, altocumulus 2/10 at 15,000 ft, cirrostratus 9/10; wind from the south, 6 knots).
- USGS/USDA NAIP orthophotos (The National Map; public domain): the pad and the Cape as they are
  today, the buildings of later decades painted out.
- NASA GIBS, MODIS true colour (NASA open data): Florida and the Atlantic with a real day's clouds.
- Project Apollo - NASSP's mobile launcher, already in the launch tower lesson.

## Approach (my calls)

1. **Path.** The table transcribed at chosen times (position, velocity, acceleration); between
   them cubic Hermite. The first 15 s, where the table rounds to a metre, integrated from its
   velocities. The thrust's direction (acceleration less gravity) gives the attitude as flown.
   Kept relative to the pad, in metres (`ascent.bin`); the app turns it with Earth. Joined to the
   parking orbit at the third stage's first cutoff.
2. **World.** One full-screen pass draws ground, sea, sky and clouds from 2 m to 190 km up, while
   the launch stations run; the app's globe is left out then. Four nested images, from 1.5 m to
   about 1 km a pixel.
3. **Pad.** The mound, flame trench, deflector and pedestals as a mesh joined to the launcher's, so
   tower and rocket cast their shadows on it.
4. **Rocket.** The Saturn V once more with its interstage ring as a part of its own, and what the
   stagings lay open (the first stage's dome, the second stage's heat shield).
5. **Fire and smoke.** The first stage's flame as a raymarched volume, widening as the air thins;
   the smoke and steam from the trench, and the trail, as lit puffs placed by mission time.
6. **Cameras.** The camera language of 2026-12-06; judged on the storyboard.

## Left to the builder

Shot list, lengths, the exact images and their retouching, the flame's look.

## Results

- Path (2026-12-17): the table's ground track ends at the third stage's cutoff over 32.48646 N,
  53.45864 W - the record (ABTN) says 32.4865 N, 53.4588 W. Its height there, 99.8 n mi over a
  sphere of 3,443.934 n mi, is the record's 103.2 n mi over the ellipsoid: ABTN counts that cutoff's
  altitude from the ellipsoid, while the parking orbit (step 5) took it over the sphere and so starts
  6 km high. Started from the ellipsoid height instead, the orbit reaches the second burn 1.5
  degrees off the recorded longitude (174.0 against 172.55; the sphere's: 172.43) - so the parking
  orbit stays as it was, and the measured climb is eased into it over its last 280 s.
- The attitude from the accelerations: upright to 13 s, 68.5 degrees over at the first stage's
  cutoff, the second stage's guidance pitching it up to 60 degrees and over again to 95; the
  felt acceleration peaks at 3.94 g at the first cutoff, as recorded.
