import { EasedTween } from '../math/easedTween'

export const REALISTIC = 0
export const COMPACT = 1

// The Realistic/Compact scale switch: a pair of buttons, each asserting its own mode (with
// aria-pressed saying which is active) rather than one ambiguous checkbox. The scene's scale blend
// eases between the two over a moment, so bodies and orbits visibly grow or shrink together.
export class ScaleModeSwitch {
  blend: number
  private tween: EasedTween
  private jumped = false

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly buttons: { realistic: HTMLButtonElement; compact: HTMLButtonElement },
    initial: number,
  ) {
    this.blend = initial
    this.tween = new EasedTween(initial)
    buttons.realistic.addEventListener('click', () => this.select(REALISTIC))
    buttons.compact.addEventListener('click', () => this.select(COMPACT))
    this.showPressed(initial)
    this.showMode()
  }

  // Advances the transition; true when the blend changed this frame.
  update(deltaSeconds: number): boolean {
    if (this.jumped) return !(this.jumped = false)
    if (!this.tween.isAnimating) return false
    this.blend = this.tween.update(deltaSeconds)
    this.canvas.dataset.scaleBlend = String(this.blend)
    if (!this.tween.isAnimating) this.showMode()
    return true
  }

  select(target: number): void {
    this.tween.retarget(target, this.blend)
    this.showPressed(target)
  }

  // At once, where nobody is to watch the scene change its scale.
  jump(target: number): void {
    if (this.blend === target && !this.tween.isAnimating) return
    this.tween = new EasedTween(target)
    this.blend = target
    this.jumped = true
    this.canvas.dataset.scaleBlend = String(target)
    this.showPressed(target)
    this.showMode()
  }

  private showMode(): void {
    this.canvas.dataset.scaleMode = this.tween.target === COMPACT ? 'compact' : 'realistic'
  }

  private showPressed(target: number): void {
    this.buttons.realistic.setAttribute('aria-pressed', String(target === REALISTIC))
    this.buttons.compact.setAttribute('aria-pressed', String(target === COMPACT))
  }
}
