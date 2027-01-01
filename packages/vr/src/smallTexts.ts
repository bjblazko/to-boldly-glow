import type { Messages } from '../../app/src/i18n/messages/en'
import { SMALL_BODIES } from '../../app/src/smallBodies/smallBodyCatalog'

// What there is to read about the comets and the small worlds one can point at in the hologram.

type Locale = 'de' | 'en'

const TEXTS: Record<string, Record<Locale, string>> = {
  halley: {
    de: 'Der berühmteste Komet: Alle 76 Jahre kommt er wieder, das nächste Mal im Sommer 2061. 1986 flog die Sonde Giotto dicht an ihm vorbei.',
    en: 'The most famous comet: it returns every 76 years, next in the summer of 2061. In 1986 the Giotto probe flew close by it.',
  },
  encke: {
    de: 'Er kommt öfter wieder als jeder andere helle Komet: alle 3,3 Jahre. Aus seinem Staub stammen die Tauriden, Sternschnuppen im Herbst.',
    en: 'It returns more often than any other bright comet: every 3.3 years. The Taurids, shooting stars in autumn, come from its dust.',
  },
  'churyumov-gerasimenko': {
    de: 'Zwei Jahre lang begleitete ihn die Sonde Rosetta. Im November 2014 landete dort Philae: die erste Landung auf einem Kometen.',
    en: 'The Rosetta probe kept it company for two years. In November 2014 Philae set down there: the first landing on a comet.',
  },
  'hale-bopp': {
    de: 'Der große Komet von 1997: Anderthalb Jahre lang war er mit bloßem Auge zu sehen, länger als jeder andere, von dem man weiß.',
    en: 'The great comet of 1997: it could be seen with the naked eye for a year and a half, longer than any other on record.',
  },
  'swift-tuttle': {
    de: 'Aus seinem Staub stammen die Perseiden, die Sternschnuppen im August. Zuletzt war er 1992 hier.',
    en: 'The Perseids, the shooting stars of August, come from its dust. It was last here in 1992.',
  },
  'pons-brooks': {
    de: 'Er kommt alle 71 Jahre, zuletzt im Frühjahr 2024. Bei seinen Ausbrüchen sah seine Hülle aus, als hätte sie Hörner.',
    en: 'It comes every 71 years, last in the spring of 2024. During its outbursts its coma looked as if it had horns.',
  },
  neowise: {
    de: 'Der helle Komet vom Sommer 2020. Er kommt erst in mehreren Tausend Jahren wieder.',
    en: 'The bright comet of the summer of 2020. It will not be back for several thousand years.',
  },
  ceres: {
    de: 'Der größte Körper im Asteroidengürtel und der einzige Zwergplanet dort. Die Sonde Dawn fand helle Flecken aus Salz.',
    en: 'The largest body in the asteroid belt and the only dwarf planet there. The Dawn probe found bright spots of salt.',
  },
  vesta: {
    de: 'Der hellste Asteroid, manchmal gerade noch mit bloßem Auge zu sehen. Die Sonde Dawn umkreiste ihn 2011 und 2012.',
    en: 'The brightest asteroid, at times just visible to the naked eye. The Dawn probe orbited it in 2011 and 2012.',
  },
  pallas: {
    de: 'Einer der größten Asteroiden. Seine Bahn ist stark geneigt, darum war noch keine Sonde dort.',
    en: 'One of the largest asteroids. Its orbit is steeply tilted, so no probe has been there yet.',
  },
  pluto: {
    de: 'Ein Zwergplanet im Kuipergürtel. Die Sonde New Horizons flog im Juli 2015 vorbei und fand Berge aus Wassereis und eine Ebene aus Stickstoffeis.',
    en: 'A dwarf planet in the Kuiper belt. The New Horizons probe flew by in July 2015 and found mountains of water ice and a plain of nitrogen ice.',
  },
}

const LABELS = {
  de: { diameter: 'Durchmesser', near: 'Sonnennächster Punkt', far: 'Sonnenfernster Punkt', round: 'Umlauf', years: 'Jahre', au: 'AE' },
  en: { diameter: 'Diameter', near: 'Closest to the Sun', far: 'Farthest from the Sun', round: 'One orbit', years: 'years', au: 'AU' },
}

export function smallTexts(m: Messages, locale: Locale) {
  const say = LABELS[locale]
  const number = (value: number) => value.toLocaleString(locale, { maximumSignificantDigits: 3 })
  return Object.fromEntries(SMALL_BODIES.map(({ id, radiusKm, orbit: { semiMajorAxisAu: a, eccentricity: e } }) => {
    const facts = [
      [say.diameter, `${number(radiusKm * 2)} km`],
      [say.near, `${number(a * (1 - e))} ${say.au}`],
      [say.far, `${number(a * (1 + e))} ${say.au}`],
      [say.round, `${number(a ** 1.5)} ${say.years}`],
    ]
    return [`small-${id}`, { title: (m.scene.bodies as Record<string, string>)[id], text: TEXTS[id][locale], facts, clip: '' }]
  }))
}
