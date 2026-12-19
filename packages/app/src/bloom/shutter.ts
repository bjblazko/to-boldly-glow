// A film camera's shutter over the app's own frames: the picture shown `fps` times a second, each
// one exposed while the shutter stands open - the first half of its frame (a 180 degree shutter) -
// as the mean of the frames drawn meanwhile: movement blurs as on film. A frame drawn while it is
// closed is not needed (none drawn: the screen keeps the last picture); one is always taken if
// none fell in the open half (a slow device).

export interface ShutterStep {
  // Draw the scene this frame and add it to the exposure, with this weight (1 / its count so far:
  // the exposure stays the mean).
  expose: boolean
  weight: number
  // Show the exposure finished before this frame (a new film frame began).
  show: boolean
}

export class Shutter {
  private frame = -1
  private taken = 0

  step(nowSeconds: number, fps: number): ShutterStep {
    const frames = nowSeconds * fps
    const frame = Math.floor(frames)
    const show = frame !== this.frame && this.taken > 0
    if (frame !== this.frame) [this.frame, this.taken] = [frame, 0]
    const expose = frames - frame < 0.5 || this.taken === 0
    if (expose) this.taken++
    return { expose, weight: expose ? 1 / this.taken : 0, show }
  }

  // Off: the next step starts afresh.
  reset(): void {
    this.frame = -1
    this.taken = 0
  }
}
