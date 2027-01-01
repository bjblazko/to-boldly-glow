import type { Messages } from '../en'

export const columbiaCabin: Messages['lessons']['columbiaCabin'] = {
  title: 'An Bord von Columbia: der Rundgang',
  note:
    'Das Cockpit ist das Modell der Kommandokapsel aus Project Apollo – NASSP (GPL). Nicht alles, was an ' +
    'Bord war, ist darin nachgebaut: Der Rahmen um den Schlafplatz zeigt nur, wo der Schlafsack nach dem ' +
    'NASA-Bericht hing.',
  chapters: {
    welcome: {
      title: 'Willkommen an Bord',
      text:
        'Hier lebten drei Menschen acht Tage lang, auf dem Raum eines großen Autos. Beim Start lagen sie auf ' +
        'den drei Liegen, links Neil Armstrong, in der Mitte Buzz Aldrin, rechts Michael Collins, die ' +
        'Instrumente über sich. In der Schwerelosigkeit war dann jede Ecke nutzbar. Schau dir der Reihe nach ' +
        'an, was wofür da war. Ein leuchtender Rahmen zeigt dir, worum es gerade geht.',
    },
    attitudeController: {
      title: 'Rechte Hand: drehen',
      text:
        'Mit diesem Griff an der Armlehne drehte man das Raumschiff: kippen, rollen, wenden, je nachdem, ' +
        'wohin man ihn neigte oder drehte. Er steuerte die kleinen Düsen. Es gab zwei davon, damit nicht nur ' +
        'einer fliegen konnte. Meist flog aber der Computer, und niemand musste den Griff berühren.',
    },
    translationController: {
      title: 'Linke Hand: schieben und abbrechen',
      text:
        'Der T-förmige Griff links schob das Raumschiff vor und zurück, zur Seite, hoch und runter, zum ' +
        'Beispiel beim Ankoppeln an Eagle. Beim Start hatte er eine ernste Aufgabe: Hätte der Kommandant ihn ' +
        'gegen den Uhrzeigersinn gedreht, wäre der Flug abgebrochen worden, und die Rettungsrakete hätte die ' +
        'Kapsel weggerissen.',
    },
    attitudeBall: {
      title: 'Die Lagekugel',
      text:
        'Wie in Eagle zeigt eine Kugel, wie das Raumschiff im Raum liegt. Hier gibt es zwei davon. Die Zeiger ' +
        'am Rand zeigen, wie schnell sich Columbia dreht und wie weit sie von der gewünschten Lage entfernt ' +
        'ist.',
    },
    computer: {
      title: 'Der Bordcomputer',
      text:
        'Columbia hatte den gleichen Computer wie Eagle, mit eigenem Programm. Man tippte ein Verb und ein ' +
        'Nomen, beides als Zahl, und er antwortete mit Zahlen. Er steuerte die Lage, zündete das Triebwerk ' +
        'auf die Sekunde genau und flog die Kapsel am Ende durch die Atmosphäre. Eine zweite Tastatur gibt es ' +
        'unten bei den Fernrohren.',
    },
    engine: {
      title: 'Das Haupttriebwerk',
      text:
        'Mit den beiden Schaltern machte man das große Triebwerk scharf, einer für jeden der zwei ' +
        'Ventilsätze. Normalerweise zündete es der Computer, mit der Taste ging es von Hand. Zweimal kam es ' +
        'ganz darauf an, beide Male hinter dem Mond und ohne Funk: beim Einschwenken in die Mondumlaufbahn ' +
        'und beim Aufbruch nach Hause. Ein Ersatztriebwerk gab es nicht.',
    },
    entryMonitor: {
      title: 'Wache beim Wiedereintritt',
      text:
        'Dieses Gerät wachte über die letzten Minuten. Beim Eintritt in die Atmosphäre zeichnete es auf ein ' +
        'laufendes Band, wie stark die Kapsel gebremst wurde und wie schnell sie noch war. Wich der Strich zu ' +
        'weit ab, hätte die Besatzung von Hand übernommen. Bei Zündungen im All zählte es, um wie viel das ' +
        'Raumschiff schneller wurde.',
    },
    warningLights: {
      title: 'Die Warnlampen',
      text:
        'Mitten über den Liegen, für alle drei zu sehen: Jedes Feld steht für ein System, von den ' +
        'Brennstoffzellen über den Sauerstoff bis zum Computer. Leuchtete eines auf, ertönte im Kopfhörer ein ' +
        'Alarm, und die Besatzung wusste sofort, wo sie suchen musste.',
    },
    fuelCells: {
      title: 'Strom',
      text:
        'Die Zeiger auf dieser Seite gehören zu den Brennstoffzellen und zum Haupttriebwerk. Drei ' +
        'Brennstoffzellen im Servicemodul machten aus Wasserstoff und Sauerstoff Strom, und dabei entstand ' +
        'etwas Kostbares: Wasser. Für die letzten Minuten des Flugs, wenn das Servicemodul abgeworfen war, ' +
        'blieben Batterien.',
    },
    cabinPressure: {
      title: 'Der Druck in der Kabine',
      text:
        'Dieser kleine Zeiger war lebenswichtig: Er zeigt den Druck in der Kabine. Im All waren es etwa ein ' +
        'Drittel des Luftdrucks auf der Erde, dafür fast reiner Sauerstoff. Das reicht zum Atmen, und die ' +
        'Wände durften dünner und leichter sein. Um ihn herum sitzen die Anzeigen für Temperatur, ' +
        'Kohlendioxid und den Strom des Sauerstoffs.',
    },
    oxygen: {
      title: 'Sauerstoff',
      text:
        'Hier wurde der Sauerstoff verteilt. Er kam aus den Tanks im Servicemodul. Ein kleiner Tank in der ' +
        'Kapsel reichte für den Wiedereintritt, ein weiterer Vorrat konnte die Kabine schnell wieder füllen. ' +
        'Mit den Hebeln daneben ließ sich zu hoher Druck nach draußen ablassen. Das Kohlendioxid nahmen zwei ' +
        'Patronen mit Lithiumhydroxid auf. Alle zwölf Stunden wurde eine von beiden gewechselt.',
    },
    suitFlow: {
      title: 'Luft für die Anzüge',
      text:
        'Drei Ventile, eines für jeden: Hier stellte man ein, wie viel Sauerstoff durch die Schläuche in die ' +
        'Raumanzüge strömte. Beim Start trugen alle drei ihre Anzüge. Danach zogen sie sie aus und lebten in ' +
        'leichten Overalls. Die Schläuche hielten dann die Luft in der Kabine in Bewegung.',
    },
    water: {
      title: 'Wasser und Küche',
      text:
        'Die Bordküche besteht aus zwei Hebeln und einem Auslass. Der eine Hebel gab heißes Wasser, der ' +
        'andere kaltes, bei jedem Zug knapp 30 Milliliter. Man spritzte es in Beutel mit getrocknetem Essen ' +
        'und knetete sie durch. Getrunken wurde aus einer Art Pistole an einem Schlauch. Das Wasser stammte ' +
        'aus den Brennstoffzellen und enthielt kleine Gasblasen, die im Bauch ziemlich lästig waren.',
    },
    toilet: {
      title: 'Die Toilette',
      text:
        'Auch Columbia hatte keine richtige Toilette. Für Urin gab es einen Schlauch: Mit dem oberen Ventil ' +
        'ließ man ihn durch eine beheizte Düse ins All ab, wo er sofort zu glitzernden Eiskristallen gefror. ' +
        'Für alles andere klebte man sich einen Beutel an, gab danach ein Mittel gegen Keime hinein, knetete ' +
        'ihn durch und steckte ihn durch die kleine Tür in den Abfallbehälter. Das untere Ventil ließ dessen ' +
        'Gerüche nach draußen. Ein Astronaut von Apollo 7 rechnete dafür mit einer Dreiviertelstunde.',
    },
    sleep: {
      title: 'Schlafen',
      text:
        'Geschlafen wurde in leichten Schlafsäcken. Zwei hingen unter der linken und der rechten Liege, der ' +
        'dritte Mann schlief angeschnallt oben auf einer Liege. Die Säcke hatten Löcher zum Lüften und einen ' +
        'Reißverschluss. Sie hielten nicht nur warm: Ohne sie wäre man im Schlaf durch die Kabine getrieben.',
    },
    navigation: {
      title: 'Fernrohr und Sextant',
      text:
        'Hier unten arbeitete Michael Collins als Navigator. Durch das Fernrohr mit weitem Blick suchte er ' +
        'einen Stern, durch den Sextanten mit 28-facher Vergrößerung peilte er ihn genau an. Aus dem Winkel ' +
        'zwischen Sternen und Erde oder Mond konnte der Computer berechnen, wo Columbia war. Die Tastatur ' +
        'rechts gehört zum selben Computer wie die oben.',
    },
    parachutes: {
      title: 'Die Fallschirme',
      text:
        'Ganz am Ende hing alles an den Fallschirmen. Der Höhenmesser wurde erst in der Atmosphäre gebraucht. ' +
        'In rund sieben Kilometern Höhe kamen zwei kleine Bremsschirme, bei etwa drei Kilometern die drei ' +
        'großen. Das lief automatisch. Hätte die Automatik versagt, hätte die Besatzung die Schirme mit ' +
        'diesen Tasten ausgelöst.',
    },
    sideHatch: {
      title: 'Die Seitenluke',
      text:
        'Durch diese Luke stieg die Besatzung auf dem Startturm ein und nach der Landung im Pazifik wieder ' +
        'aus. Sie geht nach außen auf, mit wenigen Zügen an einem Hebel. Das ist eine Lehre aus dem Unglück ' +
        'von Apollo 1: Damals ließ sich die Luke bei einem Brand nicht schnell genug öffnen, und drei ' +
        'Astronauten starben.',
    },
    forwardHatch: {
      title: 'Die Luke zu Eagle',
      text:
        'Diese Luke sitzt in der Spitze der Kapsel. Dahinter liegt der Tunnel zu Eagle. Nach dem Ankoppeln ' +
        'wurde sie geöffnet, und Armstrong und Aldrin schwebten hinüber. Collins schloss sie hinter ihnen und ' +
        'umkreiste den Mond allein. Gut einen Tag später öffnete er sie wieder, für seine beiden Freunde und ' +
        'die ersten Steine vom Mond.',
    },
  },
  frames: {
    attitudeController: 'Drehen',
    translationController: 'Schieben und Abbruch',
    attitudeBall: 'Lagekugel',
    computer: 'Bordcomputer',
    engineSwitches: 'Scharf schalten',
    thrustOn: 'Zünden',
    entryMonitor: 'Eintrittswächter',
    warningLights: 'Warnlampen',
    fuelCells: 'Brennstoffzellen und Triebwerk',
    cabinPressure: 'Kabinendruck',
    altimeter: 'Höhenmesser',
    parachutes: 'Fallschirme von Hand',
    suitFlow: 'Luft für die Anzüge',
    oxygenValves: 'Sauerstoff',
    cabinRelief: 'Druck ablassen',
    hotWater: 'Heiß',
    coldWater: 'Kalt',
    waterNozzle: 'Auslass',
    telescope: 'Fernrohr',
    sextant: 'Sextant',
    navigatorComputer: 'Zweite Tastatur',
    urineDump: 'Urin ins All',
    wasteDoor: 'Abfall',
    wasteVent: 'Entlüftung',
    sideHatch: 'Seitenluke',
    forwardHatch: 'Luke zu Eagle',
    sleepingPlace: 'Hier hing ein Schlafsack',
  },
}
