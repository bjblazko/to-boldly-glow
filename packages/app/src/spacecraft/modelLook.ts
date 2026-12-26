// Which look the models are drawn with, chosen when the app is built
// (docs/superpowers/specs/2026-12-15-used-look-design.md): the used look (rounded, rubbed edges and
// dirt in the folds, from <name>-used.* beside a model that has it) unless built with
// VITE_MODEL_LOOK=clean, which draws the models as they were.

export const USED_LOOK = import.meta.env.VITE_MODEL_LOOK !== 'clean'

// The model file's name for this build's look: its used variant where it has one.
export function lookedName(name: string, hasUsed: boolean): string {
  return USED_LOOK && hasUsed ? `${name}-used` : name
}

// How strongly a model in its used look is mottled all over (modelRenderer's light.wear).
export const USED_SURFACE_WEAR = 0.5
