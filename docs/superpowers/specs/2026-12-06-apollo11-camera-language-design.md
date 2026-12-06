# Apollo 11 tour: a camera language

2026-12-06. The owner's verdict on the tour's camera work: "gar nicht gut", and it should be
sensible camera work. This document records why it isn't, what the camera has to do instead, and
how each shot gets checked from now on.

## Diagnosis (measured, not guessed)

`npm run storyboard` (packages/app) renders every shot of the tour at its start, middle and end
and measures where the subject sits in the picture and how big it is. The landing station,
before this work:

- **Every outside shot has the subject dead centre and the same size, from first frame to last**
  (screen x 0.00, y 0.00; share of the picture's height unchanged). The camera is bolted to the
  craft. Nothing moves in the frame except the background, so a craft never flies, it hangs.
- **The shot list is a loop, not a story.** Each station plays its six or so shots round and
  round, 6-7 s each, whatever happens. The landing's pitch-over, P66 and the last 30 m get
  whichever shot the loop happens to be on; the same framing comes back two cuts later.
- **No context.** Long lenses against black sky (the descent: a lander in the dark, no Moon in
  the picture), so neither height, speed nor direction can be read. A tele from 400 m and a
  normal lens from 70 m give the same picture when the background is black.
- **Cuts that say nothing.** A loop shot of 2.5-3 s squeezed between two pinned ones; the same
  framing on both sides of a pinned shot (a jump cut).
- **Key moments depend on the clock rate.** A shot pinned to mission time runs as long as the
  tour spends there: Armstrong at his window (planned 50 s) is on screen for 9.5 s, because that
  stretch is not a real-time window.
- **Details without a reason.** A footpad in a long lens, cropped, against black.

## What the camera has to do

Documentary cinematography, the way the Apollo films and the 16 mm footage from the LM window
show it. Rules, each one checkable by the storyboard's numbers:

1. **Shots follow beats.** A station is a sequence of beats (from the event list: ignition,
   alarm, pitch-over, P66, contact light). Each beat gets the shot that shows it, for as long
   as the beat lasts. Between beats: an establishing shot, a following shot, an inside shot. No
   loop; if a station runs longer than its beats, the last shot holds.
2. **Composition, not centring.** The subject on a third (screen x ±0.33), with lead room in the
   direction it moves; the horizon, when in the picture, on the lower or upper third, not through
   the middle.
3. **Context.** In orbit and in the descent, the Moon or Earth is in the picture: a horizon or a
   limb behind the craft (the camera level with the craft or above it, looking a little down).
   Black-sky shots only where black sky is the point (the coast, Earth small and far).
4. **Things move in the frame.** Each shot has one motion: the craft passing a locked-off camera,
   a camera panning to follow it from a fixed place, a slow push-in or pull-out, a slow arc. A
   shot where nothing changes from first frame to last is the exception (inside, at the
   instruments).
5. **Continuity.** Within a sequence the camera stays on one side of the line of travel (the
   craft keeps its screen direction), and two shots in a row differ by more than 30 degrees or
   by a lens size; a cut never shows the same framing again.
6. **Duration by content.** Establishing shots 6-10 s, following shots 8-15 s, details 3-5 s,
   the key moments in real time as long as they last. No cut under 3 s.
7. **Light.** The craft lit from the side or three-quarter behind the camera; not a black
   silhouette unless the shot is about the Sun.

## Rigs (shots.ts)

What the shot kinds need, beyond what they have:

- **compose**: any outside shot can place its subject at a screen point (x, y) instead of the
  middle - the camera turns so the subject lands there.
- **locked**: a camera that stays where it was put when the shot began (in the orbit's frame at
  that moment), while the craft moves through the picture - for real-time windows.
- **pan**: a locked camera that turns to keep the craft in the picture (a ground camera following
  the descent, the liftoff; a camera beside the rendezvous).
- **move**: distance and azimuth from a start to an end value over the shot (push-in, arc), eased.

## Checks

The storyboard writes `storyboard.json` with every frame's numbers. Tests pin the rules that can be
pinned without a GPU (a frame's framing is pure maths over the scene): subject on screen, not
dead centre for outside shots, no shot under 3 s, no two consecutive shots with the same spec,
pinned key moments that fall in real-time windows. The look of the picture is judged on the
contact sheets: by Claude for each change, and by the owner.

## Order of work

1. The storyboard (done) and this document.
2. The rigs above, and the landing station redone as the pilot, with before/after contact sheets.
3. The owner looks at the pilot. Only then the other thirteen stations, one sequence at a time,
   each with its contact sheet.

## Left to the builder

Exact distances and angles per shot: found by looking at contact sheets, not set in advance.
