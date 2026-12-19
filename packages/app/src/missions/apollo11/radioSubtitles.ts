import { RADIO } from './tourSoundEvents'

// The Apollo 11 film's subtitles: the words on the radio and the commentary from the time, as said
// (NASA's air-to-ground and onboard transcripts, and the flight director's loop; set against the
// recordings with a speech recogniser, Whisper small.en, run locally), in English and German. Each
// line at its seconds into its recording (tourSoundEvents.ts's RADIO, and the launch's countdown).
// Only what can be understood is shown; the call signs where they help.

interface Line {
  from: number
  to: number
  en: string
  de: string
}

const COUNTDOWN_GET = -8.3

const LINES: Record<string, Line[]> = {
  countdown: [
    { from: 0, to: 2.2, en: 'Ignition sequence start.', de: 'Zündsequenz läuft.' },
    { from: 2.4, to: 8.3, en: 'Six, five, four, three, two, one, zero.', de: 'Sechs, fünf, vier, drei, zwei, eins, null.' },
    { from: 8.4, to: 10.4, en: 'All engines running.', de: 'Alle Triebwerke laufen.' },
    { from: 10.6, to: 15.8, en: 'Liftoff! We have a liftoff, 32 minutes past the hour.', de: 'Abheben! Wir haben den Start, 32 Minuten nach der vollen Stunde.' },
    { from: 16, to: 18.5, en: 'Liftoff on Apollo 11.', de: 'Start von Apollo 11.' },
  ],
  'sound/radioLaunch': [
    { from: 7.6, to: 11.5, en: 'We’ve got a roll program.', de: 'Rollprogramm läuft.' },
    { from: 57.8, to: 61.5, en: 'Apollo 11, Houston. You’re good at one minute.', de: 'Apollo 11, Houston. Nach einer Minute alles gut.' },
  ],
  'sound/radioStaging': [
    { from: 0, to: 6.5, en: 'Apollo 11, Houston. Thrust is go, all engines. You’re looking good.', de: 'Apollo 11, Houston. Schub ist gut, alle Triebwerke. Sieht gut aus.' },
    { from: 47, to: 49, en: 'We got skirt sep.', de: 'Zwischenring ist ab.' },
    { from: 49, to: 50.5, en: 'Roger, we confirm skirt sep.', de: 'Verstanden, Zwischenring ab bestätigt.' },
    { from: 50.5, to: 52.5, en: 'Tower is gone. – Roger, tower.', de: 'Der Turm ist weg. – Verstanden, Turm.' },
  ],
  'sound/radioStaging2': [{ from: 11.6, to: 19.4, en: 'Ignition confirmed. Thrust is go, 11.', de: 'Zündung bestätigt. Schub ist gut, Elf.' }],
  'sound/radioOrbit': [
    { from: 13.8, to: 20.2, en: 'We are showing 101.4 by 103.6.', de: 'Wir sehen 101,4 zu 103,6.' },
    { from: 21.2, to: 24, en: 'Roger, shutdown. And we copy 101.4.', de: 'Verstanden, Brennschluss. Und wir haben 101,4.' },
  ],
  'sound/radioTli': [{ from: 20, to: 27, en: 'We confirm ignition, and the thrust is go.', de: 'Wir bestätigen die Zündung, der Schub ist gut.' }],
  'sound/radioAlarm': [
    { from: 0, to: 3.2, en: 'Delta H is minus 2,900.', de: 'Delta H ist minus 2900.' },
    { from: 4.3, to: 6.2, en: 'Roger, we copy.', de: 'Verstanden.' },
    { from: 6.5, to: 8.4, en: 'That’s the Earth right out our front window.', de: 'Da ist die Erde, direkt vor unserem Fenster.' },
    { from: 10.2, to: 12.3, en: 'Houston, you’re looking at our Delta H.', de: 'Houston, ihr seht unser Delta H.' },
    { from: 12.3, to: 14.2, en: 'Program alarm.', de: 'Programmalarm.' },
    { from: 14.5, to: 16, en: 'Is he accepting guidance?', de: 'Nimmt er die Steuerung an?' },
    { from: 17.4, to: 20, en: '1202. – 1202.', de: '1202. – 1202.' },
    { from: 24.9, to: 26.8, en: '1202 alarm.', de: 'Alarm 1202.' },
    { from: 29.3, to: 31.2, en: 'Yeah, it’s the same thing we had.', de: 'Ja, dasselbe wie bei uns im Training.' },
    { from: 33.2, to: 34.6, en: 'Throttle down, 6 plus 25.', de: 'Gas zurück bei 6 plus 25.' },
    { from: 35, to: 37.1, en: 'Give us a reading on the 1202 program alarm.', de: 'Sagt uns was zum Programmalarm 1202.' },
    { from: 37.2, to: 38.3, en: 'We’re go on that, Flight.', de: 'Das ist in Ordnung, Flight.' },
    { from: 40, to: 42, en: 'Roger, we got – we’re go on that alarm.', de: 'Verstanden, wir – der Alarm ist in Ordnung.' },
  ],
  'sound/radioLanding': [
    { from: 2.4, to: 4.6, en: 'Down 3½, 47 forward.', de: '3,5 runter, 47 vorwärts.' },
    { from: 7.5, to: 9.5, en: '1½ down.', de: '1,5 runter.' },
    { from: 20, to: 21.3, en: 'Got the shadow out there.', de: 'Da ist der Schatten.' },
    { from: 22.9, to: 25.9, en: '50, down at 2½. 19 forward.', de: '50, sinken mit 2,5. 19 vorwärts.' },
    { from: 31.3, to: 35.6, en: '220 feet, 13 forward.', de: '220 Fuß, 13 vorwärts.' },
    { from: 38.4, to: 39.5, en: '11 forward. Coming down nicely.', de: '11 vorwärts. Kommt schön runter.' },
    { from: 39.8, to: 42.6, en: '200 feet, 4½ down. 5½ down.', de: '200 Fuß, 4,5 runter. 5,5 runter.' },
    { from: 46.4, to: 51, en: '160, 6½ down. 5½ down, 9 forward.', de: '160, 6,5 runter. 5,5 runter, 9 vorwärts.' },
    { from: 55.3, to: 56, en: '120 feet.', de: '120 Fuß.' },
    { from: 60.1, to: 62.5, en: '100 feet, 3½ down, 9 forward.', de: '100 Fuß, 3,5 runter, 9 vorwärts.' },
    { from: 64, to: 64.6, en: 'Five percent.', de: 'Fünf Prozent.' },
    { from: 69.4, to: 71.8, en: '75 feet. Things looking good.', de: '75 Fuß. Sieht gut aus.' },
    { from: 72.1, to: 74.1, en: 'Down a half, 6 forward.', de: 'Halb runter, 6 vorwärts.' },
    { from: 74.8, to: 78, en: '60 seconds.', de: '60 Sekunden.' },
    { from: 79, to: 79.6, en: 'Lights on.', de: 'Lichter an.' },
    { from: 82.8, to: 83.9, en: 'Down 2½.', de: '2,5 runter.' },
    { from: 86.7, to: 88.6, en: 'Forward. Forward.', de: 'Vorwärts. Vorwärts.' },
    { from: 90.6, to: 93.5, en: '40 feet, down 2½.', de: '40 Fuß, 2,5 runter.' },
    { from: 94.1, to: 94.9, en: 'Picking up some dust.', de: 'Wirbelt Staub auf.' },
    { from: 96.2, to: 97.4, en: '30 feet, 2½ down.', de: '30 Fuß, 2,5 runter.' },
    { from: 98.3, to: 99.2, en: 'Faint shadow.', de: 'Schwacher Schatten.' },
    { from: 100.2, to: 102.2, en: '4 forward. 4 forward.', de: '4 vorwärts. 4 vorwärts.' },
    { from: 102.5, to: 103.4, en: 'Drifting to the right a little.', de: 'Driftet etwas nach rechts.' },
    { from: 103.8, to: 106.6, en: '30 seconds.', de: '30 Sekunden.' },
    { from: 112.5, to: 115.6, en: 'Contact light.', de: 'Kontaktlicht.' },
    { from: 118.1, to: 119, en: 'Okay. Engine stop.', de: 'Okay. Triebwerk aus.' },
    { from: 120, to: 120.7, en: 'ACA out of detent.', de: 'Steuerknüppel aus der Raste.' },
    { from: 122.3, to: 123, en: 'Mode control, both auto.', de: 'Betriebsart, beide auf Automatik.' },
    { from: 123.2, to: 125, en: 'Descent engine command override, off.', de: 'Abstiegstriebwerk, Übersteuerung aus.' },
    { from: 125.7, to: 128.4, en: 'Engine arm, off. 413 is in.', de: 'Triebwerk entschärft. 413 ist eingegeben.' },
    { from: 129.9, to: 131.4, en: 'We copy you down, Eagle.', de: 'Wir haben euch unten, Eagle.' },
    { from: 137.8, to: 140.4, en: 'Houston, Tranquility Base here. The Eagle has landed.', de: 'Houston, hier Tranquility Base. Der Adler ist gelandet.' },
    { from: 140.9, to: 143.6, en: 'Roger, Twan… Tranquility, we copy you on the ground.', de: 'Verstanden, Tran… Tranquility, wir haben euch am Boden.' },
    { from: 144, to: 145.7, en: 'You got a bunch of guys about to turn blue.', de: 'Hier laufen gleich ein paar Leute blau an.' },
    { from: 145.9, to: 147.5, en: 'We’re breathing again. Thanks a lot.', de: 'Wir atmen wieder. Vielen Dank.' },
    { from: 149.9, to: 151.5, en: 'Thank you.', de: 'Danke.' },
  ],
  'sound/radioMoonLiftoff': [
    { from: 0, to: 10.6, en: 'Nine, eight, seven, six, five, abort stage, engine arm, ascent, proceed.', de: 'Neun, acht, sieben, sechs, fünf, Abwurf, Triebwerk scharf, Aufstieg, los.' },
    { from: 14.2, to: 17.7, en: 'Look at that stuff go all over the place. Look at that shadow. Beautiful.', de: 'Schau, wie das Zeug überall hinfliegt. Schau dir den Schatten an. Wunderschön.' },
    { from: 18, to: 20.2, en: '26, 36 feet per second up.', de: '26, 36 Fuß pro Sekunde aufwärts.' },
    { from: 32.3, to: 33.3, en: 'Very quiet ride.', de: 'Ganz ruhiger Flug.' },
  ],
  'sound/radioEntry': [{ from: 21.6, to: 24.2, en: 'We’re awaiting confirmation of separation.', de: 'Wir warten auf die Bestätigung der Trennung.' }],
  surface: [{ from: 0.5, to: 12.5, en: 'That’s one small step for man, one giant leap for mankind.', de: 'Das ist ein kleiner Schritt für einen Menschen, ein riesiger Sprung für die Menschheit.' }],
}

// The words on the air at a mission time, in the language asked for (German, or English).
export function radioWords(get: number, language: string): string | null {
  const clips = [{ file: 'countdown', get: COUNTDOWN_GET }, ...RADIO]
  for (const clip of clips) {
    const line = LINES[clip.file]?.find((l) => get >= clip.get + l.from && get < clip.get + l.to)
    if (line) return language === 'de' ? line.de : line.en
  }
  return null
}
