import { de } from '../../app/src/narration/scripts/de'
import { en } from '../../app/src/narration/scripts/en'

// What the narrator says on the grand tour, by stop.
export const narrationFor = (locale: string): Record<string, { approach: string; orbit: string }> => (locale === 'de' ? de : en)
