import type { Messages } from '../../app/src/i18n/messages/en'
import { MOONS } from '../../app/src/solarSystem/moons'

// What there is to read about each moon: the web app only shows and names them.

type Locale = 'de' | 'en'

const TEXTS: Record<string, Record<Locale, string>> = {
  moon: {
    de: 'Der einzige andere Himmelskörper, auf dem Menschen gestanden haben. Er zeigt der Erde immer dieselbe Seite.',
    en: 'The only other world people have stood on. It always shows Earth the same side.',
  },
  io: {
    de: 'Der vulkanisch aktivste Körper im Sonnensystem: Jupiters Schwerkraft knetet ihn durch und heizt sein Inneres auf.',
    en: "The most volcanic body in the Solar System: Jupiter's gravity kneads it and heats its inside.",
  },
  europa: {
    de: 'Eine glatte Eiskruste voller Risse. Darunter liegt sehr wahrscheinlich ein Ozean aus Salzwasser.',
    en: 'A smooth crust of ice full of cracks. Beneath it there is very probably an ocean of salt water.',
  },
  ganymede: {
    de: 'Der größte Mond des Sonnensystems, größer als der Planet Merkur, und der einzige mit eigenem Magnetfeld.',
    en: 'The largest moon in the Solar System, larger than the planet Mercury, and the only one with a magnetic field of its own.',
  },
  callisto: {
    de: 'Übersät mit Kratern: Seine Oberfläche ist eine der ältesten im Sonnensystem.',
    en: 'Covered with craters: its surface is one of the oldest in the Solar System.',
  },
  titan: {
    de: 'Der einzige Mond mit dichter Atmosphäre. Unter dem Dunst gibt es Flüsse und Seen aus flüssigem Methan.',
    en: 'The only moon with a dense atmosphere. Beneath the haze there are rivers and lakes of liquid methane.',
  },
  titania: {
    de: 'Der größte Mond des Uranus, halb Eis, halb Gestein. Aus der Nähe sah ihn bisher nur Voyager 2, im Januar 1986.',
    en: 'The largest moon of Uranus, half ice, half rock. Only Voyager 2 has seen it up close, in January 1986.',
  },
  oberon: {
    de: 'Der äußerste große Mond des Uranus, alt und voller Krater, manche mit dunklem Boden.',
    en: 'The outermost large moon of Uranus, old and full of craters, some with dark floors.',
  },
  triton: {
    de: 'Er umkreist Neptun rückwärts: vermutlich ein eingefangener Körper aus dem Kuipergürtel. Voyager 2 sah dort Geysire aus Stickstoff.',
    en: 'It circles Neptune backwards: probably a body captured from the Kuiper belt. Voyager 2 saw geysers of nitrogen there.',
  },
}

const LABELS = {
  de: { diameter: 'Durchmesser', from: 'Abstand vom Planeten', round: 'Umlauf', days: 'Tage' },
  en: { diameter: 'Diameter', from: 'Distance from the planet', round: 'One orbit', days: 'days' },
}

export function moonTexts(m: Messages, locale: Locale) {
  const say = LABELS[locale]
  const number = (value: number, digits = 0) => value.toLocaleString(locale, { maximumFractionDigits: digits })
  return Object.fromEntries(MOONS.map(({ id, radiusKm, orbitDistanceKm, siderealOrbitPeriodDays: days }) => {
    const facts = [[say.diameter, `${number(radiusKm * 2)} km`], [say.from, `${number(orbitDistanceKm)} km`], [say.round, `${number(days, 1)} ${say.days}`]]
    return [`moon-${id}`, { title: (m.scene.bodies as Record<string, string>)[id], text: TEXTS[id][locale], facts, clip: '' }]
  }))
}
