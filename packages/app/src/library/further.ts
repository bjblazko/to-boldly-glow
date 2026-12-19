import { msg } from '../i18n/i18n'
import { entriesOf, type Entry, type EntryKey } from './catalog'
import { pictogram } from './pictograms'
import { RELATED } from './related'

// "Explore further" at the end of a lesson or a tour: what is related to it, each a link into it
// (the address's link opens it, as any deep link does - see app/deepLink.ts). Empty and hidden
// where there is nothing.
export function showFurther(container: HTMLElement, key: EntryKey | null): void {
  const entries = key ? entriesOf(RELATED[key] ?? []) : []
  container.hidden = entries.length === 0
  if (container.hidden) return container.replaceChildren()
  const heading = Object.assign(document.createElement('h4'), { className: 'hud-further-title', textContent: msg.library.further })
  const list = Object.assign(document.createElement('ul'), { className: 'hud-further-list' })
  list.append(...entries.map(furtherItem))
  container.replaceChildren(heading, list)
}

function furtherItem(entry: Entry): HTMLLIElement {
  const item = document.createElement('li')
  const link = Object.assign(document.createElement('a'), { className: 'hud-further-link', href: entry.href })
  link.dataset.entry = entry.key
  link.append(
    pictogram(entry.key, 'hud-pict hud-pict-small') ?? '',
    Object.assign(document.createElement('span'), { className: 'hud-further-kind', textContent: msg.library.kinds[entry.kind] }),
    Object.assign(document.createElement('span'), { className: 'hud-further-name', textContent: entry.title }),
  )
  item.append(link)
  return item
}
