import type { moonStations as English } from '../en/apollo11TourMoon'

// Die Stationen der Apollo-11-Tour auf dem Mond nach dem ersten Schritt (siehe en/apollo11TourMoon.ts).
export const moonStations: typeof English = {
  moonwalk: {
    title: 'Großartige Öde',
    text:
      'Zwanzig Minuten nach Armstrong steigt Aldrin die Leiter herunter, Armstrong fotografiert ihn von unten. ' +
      'Aldrin schaut sich um: „Großartige Öde.“ Die beiden probieren aus, wie man sich bei einem Sechstel ' +
      'der Erdschwere bewegt: Hüpfend laufen geht besser als gehen, man lehnt sich in die Richtung, in die ' +
      'man will, und zum Anhalten braucht man ein paar Schritte. Armstrong liest die Plakette an Eagles Bein ' +
      'vor: „Hier setzten Menschen vom Planeten Erde zum ersten Mal den Fuß auf den Mond, Juli 1969 nach Christus. ' +
      'Wir kamen in Frieden für die ganze Menschheit.“ Dann trägt er die Fernsehkamera an ihrem Kabel hinaus, ' +
      'damit die Welt sie beide sehen kann.',
    caption: 'Buzz Aldrin geht neben Eagles Bein, fotografiert von Neil Armstrong.',
    facts: [
      { label: 'Aldrin auf dem Mond', value: '109 h 43 min' },
      { label: 'Plakette unterschrieben von', value: 'der Crew und Präsident Nixon' },
      { label: 'Schwerkraft', value: 'ein Sechstel der Erde' },
    ],
  },
  flag: {
    title: 'Die Flagge und der Präsident',
    text:
      'Aldrin hängt eine Folie aus Aluminium an einem Stab zur Sonne hin auf: Sie fängt Teilchen des ' +
      'Sonnenwinds und fliegt mit ihnen heim. Dann drücken die beiden den Stab der Flagge in den Boden - ' +
      'kaum 20 Zentimeter tief, darunter ist er härter, als er aussieht - und ziehen die Querstange heraus, ' +
      'die das Tuch hält, wo keine Luft es bewegt. Aldrin salutiert. Präsident Nixon ruft aus dem Weißen ' +
      'Haus an: „Für einen unbezahlbaren Augenblick in der ganzen Geschichte der Menschheit sind alle ' +
      'Menschen auf dieser Erde wirklich eins.“ Danach zeigt Aldrin der Kamera, wie man auf dem Mond ' +
      'läuft, wendet und hüpft.',
    caption: 'Buzz Aldrin neben der Flagge, fotografiert von Neil Armstrong; links Eagle.',
    facts: [
      { label: 'Flagge', value: '90 × 150 cm' },
      { label: 'Sonnenwind-Folie draußen', value: '77 min' },
      { label: 'Anruf des Präsidenten', value: 'etwa 2 min' },
    ],
  },
  experiments: {
    title: 'Experimente auf dem Mond',
    text:
      'Dann die Wissenschaft. Aldrin trägt ein Seismometer hinaus, das zwei Solarpaneele speisen, um auf ' +
      'Mondbeben und einschlagende Meteoriten zu horchen. Armstrong stellt einen Spiegel aus hundert Prismen ' +
      'auf, der Laserlicht von der Erde genau zurückschickt - bis heute, und misst so den Abstand zum Mond auf ' +
      'Zentimeter genau. Dazwischen fotografieren sie, treiben zwei Bohrkerne in den Boden und füllen Kisten ' +
      'mit Gestein und Staub. Armstrongs weitester Weg führt ihn 60 Meter von Eagle weg, zu einem Krater von ' +
      '33 Metern. Nach zweieinhalb Stunden steigen sie wieder ein.',
    caption: 'Buzz Aldrin beim Seismometer, dahinter der Laserspiegel, die Flagge und Eagle; fotografiert von Neil Armstrong.',
    facts: [
      { label: 'Draußen', value: '2 h 31 min' },
      { label: 'Gestein und Staub', value: '21,55 kg' },
      { label: 'Laserspiegel', value: '100 Prismen' },
    ],
  },
}
