import type { EntryKey } from './catalog'

// What else is worth seeing after a lesson or a tour, most closely related first: the lessons on
// the craft a tour flies (the Saturn V, the crawler and its pad, Columbia, Eagle), the tour of the
// mission a lesson explains, and on from there. Shown at the end of each (see further.ts).
export const RELATED: Partial<Record<EntryKey, EntryKey[]>> = {
  'tour:apollo11': ['lesson:saturnV', 'lesson:launcher', 'lesson:columbia', 'lesson:eagle', 'lesson:apollo11', 'tour:apollo11Film'],
  'tour:apollo11Film': ['tour:apollo11', 'lesson:apollo11', 'lesson:saturnV', 'lesson:launcher', 'lesson:columbia', 'lesson:eagle'],
  'lesson:apollo11': ['tour:apollo11', 'tour:apollo11Film', 'lesson:eagle', 'lesson:columbia', 'lesson:saturnV', 'lesson:launcher'],
  'lesson:saturnV': ['lesson:launcher', 'lesson:columbia', 'lesson:apollo11', 'tour:apollo11'],
  'lesson:launcher': ['lesson:saturnV', 'lesson:apollo11', 'tour:apollo11'],
  'lesson:columbia': ['lesson:columbiaCabin', 'lesson:eagle', 'lesson:apollo11', 'tour:apollo11'],
  'lesson:eagle': ['lesson:eagleCabin', 'lesson:columbia', 'lesson:apollo11', 'tour:apollo11', 'lesson:moonPhases'],
  'lesson:columbiaCabin': ['lesson:eagleCabin', 'lesson:columbia', 'tour:apollo11'],
  'lesson:eagleCabin': ['lesson:columbiaCabin', 'lesson:eagle', 'tour:apollo11'],
  'tour:voyager1': ['lesson:voyager', 'lesson:voyagerDeepDive', 'tour:voyager2', 'lesson:planetSizes'],
  'tour:voyager2': ['lesson:voyager', 'lesson:voyagerDeepDive', 'tour:voyager1', 'lesson:planetSizes'],
  'lesson:voyager': ['tour:voyager1', 'tour:voyager2', 'lesson:voyagerDeepDive'],
  'lesson:voyagerDeepDive': ['tour:voyager1', 'tour:voyager2', 'lesson:voyager', 'lesson:planetSizes'],
  'lesson:planetSizes': ['tour:grand', 'lesson:voyager', 'tour:voyager2'],
  'lesson:seasons': ['lesson:moonPhases', 'lesson:solarEclipse', 'lesson:planetSizes'],
  'lesson:moonPhases': ['lesson:solarEclipse', 'lesson:seasons', 'lesson:apollo11', 'tour:apollo11'],
  'lesson:solarEclipse': ['lesson:moonPhases', 'lesson:seasons', 'lesson:planetSizes'],
}
