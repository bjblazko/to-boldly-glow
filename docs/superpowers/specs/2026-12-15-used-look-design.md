# Used look for the Apollo models (design)

## Why

The cockpits and hulls look clinical: knife-sharp edges that never catch the light, no dirt in
folds, no rubbed paint where hands and tools went. The owner wants a "used" variant made at build
time, kept beside the current models, easy to drop or redo.

## Approach (owner's pick, "Weg 3")

Geometry variants from the pipeline plus a layer in the model shader; textures untouched.

1. **Pipeline (`data-pipeline/src/spacecraft/wornEdges.ts`)**: from a written model, finds its hard
   edges - two triangles sharing an edge (positions welded at 0.1 mm) at more than 35 degrees -
   and whether each is convex (an outer edge) or concave (a fold, a joint). Triangles on such an
   edge get vertices of their own carrying their distance to each of their three edges (metres,
   exact under linear interpolation: the altitude at the opposite corner, zero on the edge) and the
   three edges' kinds. Written as `<name>-used.json/.bin` (same format, more vertices) and
   `<name>-used.edges.bin` (float16 x 4 per vertex).
2. **Shader**: within ~4 mm of a convex edge the normal turns over the edge (a rounded edge that
   catches light, no new geometry), its paint rubbed lighter in patches; along a concave edge dirt
   gathers (darker, patchy); the existing surface wear (`wearAt`) on lightly. Fades out where a
   pixel spans more than the rounding (no shimmer from afar). Models without the edge file are
   drawn as before.
3. **Switch at build time**: `VITE_MODEL_LOOK=clean` loads the current models; otherwise a model
   with a used variant loads that one.

## Pilot

Eagle's cockpit first (the DSKY area the owner pointed at); before/after shown to the owner before
it is rolled out to Columbia's cockpit, the cabin scan and the outsides.

## Learned in the pilot

On faces narrower than the rounding (a lever, a switch's facets) every triangle turned its own way:
teeth. An outer edge is rounded only on a face at least 12 mm wide beside it.

## Rolled out (owner: "weiter machen", build with the used ones)

- Eagle's cockpit and outside, Columbia's cockpit and outside (service module and command module),
  the Saturn V. A model seen from metres off gets its edges as much wider (`WORN_SCALE` in
  `usedVariant.ts`: cockpits 1, the craft's outsides 3, the rocket 20): the distances are written
  in those units, the shader reads the scale back from their slope, and an outer edge wants faces
  as much wider beside it.
- The build ships one look (`scripts/onlyChosenLook.ts`, also for the offline download): the files
  of the look not drawn are left out of `dist/`; `public/` keeps both, the clean model as the
  original.
- Left clean: the launch tower and crawler (girders narrower than an edge needs to be rounded, seen
  from a hundred metres: some 17 MB for nearly nothing), the adapter's panels (thin shells, no hard
  edge between two faces), Columbia's cabin scan (a photographed object, worn as it is).

## Not done

Real chamfers (NASSP's meshes are not cleanly joined - T-junctions, open plates); edges with one
triangle only (open borders) are left sharp; no texture repainting.
