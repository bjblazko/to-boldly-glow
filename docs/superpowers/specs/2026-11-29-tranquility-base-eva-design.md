# Tranquility Base: the moonwalk in the Apollo 11 tour

Date: 2026-11-29. Owner's decisions in chat: a station of its own for the moonwalk (EVA), the two
astronauts as simple posed figures (no character animation).

## Intent

The tour lands Eagle on true-scale terrain but the Moon's surface stays empty: no one climbs
out, nothing is set up. The moonwalk is the mission's best-known picture. It has to be in the
tour, true to the record in time and, as far as it is documented, in place.

## Goals

- Armstrong on the ladder and the footpad, then the first step (station `firstStep`, as now).
- A new station `moonwalk` between `firstStep` and `columbiaAlone`, about 1:40, as takes in real
  time cut together. The takes: Aldrin climbs down (109:43:47), the flag goes up (~110:10),
  both by the flag for the President's call (110:16:30), the laser reflector set down
  (~110:59).
- On the ground, from the moment each is set out to the end of the tour's surface scenes:
  - the flag (3 x 5 ft on its crossbar, which would not pull out all the way);
  - the TV camera on its tripod;
  - the solar wind collector (foil on a staff);
  - the seismometer (PSEP, with its two solar panels);
  - the laser reflector (LRRR).
- Footprints: they appear where and when the astronauts walk. At liftoff the ground round
  Eagle is trodden.
- The figures: white suit, backpack (PLSS), helmet with the gold visor down. A few poses
  (climbing, standing, walking, carrying, bending) with a cut or soft change between them,
  placed and turned by a timeline in GET.
- Their shadows on the ground, as Eagle's (flattened copies).

## Non-goals

- Character animation (a rig, walk cycles). Placed poses only.
- Armstrong's run to Little West crater, the core tubes, the documented sample bags.
- The flag falling at liftoff. Platoff (NASA CR 188251, 1993) calls it uncertain, and there is
  no film of the liftoff. It stays standing.
- The plaque, the Apollo 1 and cosmonaut mementos.

## Anti-goals

- Changing the record. Times are from the Apollo Lunar Surface Journal (facts only, its text is
  copyright Eric M. Jones) and NASA's reports. Places not documented in metres are plausible
  and marked APPROX.
- Logos or insignia. The suits get no mission patch, no NASA meatball. The US flag (public
  domain) is drawn by our own code.

## Facts used (sources)

- The ladder is on the west strut; -Y footpad south, -Z east (ALSJ a11.step, a11.clsout).
- Hatch open 109:07:33, porch 109:19:16, first step 109:24:15 (Mission Report), Aldrin on the
  surface ~109:43:47, TV on its tripod ~109:59, SWC ~110:03, flag ~110:09 to 110:11 (Platoff:
  110:09), Nixon 110:16:30, SEQ bay open 110:53:38, PSEP 110:55:42, LRRR set ~110:59:15,
  Aldrin in ~111:27, Armstrong in ~111:38:30, hatch closed 111:39:13.
- Positions:
  - LRRR about 18 m (60 ft) south of the -Y footpad, PSEP about 24 m (80 ft): Pustynski's
    photogrammetric map, cited by the ALSJ. The PAO report says 70 and 80 ft south.
  - TV camera some 12 to 18 m (40 to 60 ft) northwest.
  - The flag a few metres in front (west) of Eagle, toward the TV camera: APPROX.
  - SWC just north of the MESA: APPROX.
- Flag 3 x 5 ft nylon; the pole about an inch thick, pushed only 6 to 9 inches in (Platoff).

## Approaches

1. **Chosen:** meshes from the data pipeline, placed at runtime.
   - The data pipeline builds the item meshes and the figure's poses (`build-tranquility`).
   - The tour places the items on the terrain at their spots, as it does the boulders.
   - Each item and each pose is an assembly, shown or hidden by GET.
   - Footprints are generated at runtime from the walked paths.
2. Everything generated at runtime in the app. One step less, but it puts mesh building into
   the app, which the project keeps in the pipeline.
3. Scanned or downloaded models (NASA 3D Resources). They have no figure in the right poses,
   their licences need a check each, and their look differs from the own-built craft.

## Left to the builder

The exact poses, the walked paths between the documented spots, the shots of the new station.
