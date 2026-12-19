import type { apollo11Tour as English } from '../en/apollo11Tour'

// Die Worte der Apollo-11-Tour (siehe en/apollo11Tour.ts).

export const apollo11Tour: typeof English = {
  title: 'Apollo 11: zum Mond und zurück, im echten Maßstab',
  meta: 'Vom Start bis zur Wasserung auf der echten Bahn · 16 Stationen · etwa 35 Minuten',
  film: {
    tour: 'Tour',
    tourHint: 'erzählt, mit Text und Bildern · etwa 35 Minuten',
    film: 'Film',
    filmHint: 'die Kinofassung: nur Ton und Funk der Zeit · etwa 20 Minuten',
    keys: 'Leertaste Pause · C Untertitel · Esc Ende',
    end: 'Film beenden',
  },
  time: { day: 'Tg.', decimal: ',', afterLaunch: 'nach dem Start', tour: 'Tour' },
  stations: {
    launch: {
      title: 'Der Start',
      text:
        'Startrampe 39A, Kennedy Space Center, 16. Juli 1969, 9:32 Uhr morgens. Neun Sekunden vor dem Start ' +
        'laufen die fünf Triebwerke der ersten Stufe an, eines nach dem anderen; vier Haltearme halten die ' +
        'Saturn V auf der Rampe fest, bis alle fünf vollen Schub geben. Dann lassen die Arme los, die letzten ' +
        'Versorgungsarme schwenken zurück, und die Rakete steigt – anfangs so langsam, dass sie mehr als zehn ' +
        'Sekunden braucht, nur um an ihrem eigenen Turm vorbeizukommen. Sie dreht sich auf ihren Kurs, 72 Grad ' +
        'östlich von Nord, und neigt sich hinaus über den Atlantik. Nach 66 Sekunden ist sie schneller als der ' +
        'Schall; nach 83 Sekunden, 13,6 Kilometer hoch, fliegt sie durch den größten Druck der Luft.',
      caption: 'Apollo 11 hebt ab, gesehen von einer Kamera an ihrem Startturm, 16. Juli 1969.',
      facts: [
        { label: 'Start', value: '16. Juli 1969, 13:32 UTC' },
        { label: 'Masse beim Start', value: '2.938 t' },
        { label: 'Schub', value: 'etwa 34 MN' },
      ],
    },
    ascent: {
      title: 'Hinauf in den Orbit',
      text:
        'Zwei Minuten und 42 Sekunden nach dem Abheben hat die erste Stufe 2.100 Tonnen Treibstoff verbrannt ' +
        'und schaltet ab, 66 Kilometer hoch. Kleine Raketen stoßen sie zurück, andere drücken den Treibstoff ' +
        'der zweiten Stufe nach unten, und deren fünf Triebwerke zünden; die leere Stufe stürzt 660 Kilometer ' +
        'draußen in den Atlantik. Eine halbe Minute später fällt der Ring zwischen den Stufen ab, dann zündet ' +
        'der Rettungsturm seinen eigenen Motor und zieht sich davon – die Crew braucht ihn nicht mehr. Die ' +
        'zweite Stufe brennt fast sechseinhalb Minuten, die dritte noch zweieinhalb. Nach 11 Minuten 39 ' +
        'Sekunden schaltet sie ab: Apollo 11 ist im Orbit, 191 Kilometer hoch, mit 7,8 Kilometern pro Sekunde.',
      caption: 'Die ausgebrannte erste Stufe fällt hinter der zweiten und dritten zurück, fotografiert aus einem Beobachtungsflugzeug der US Air Force.',
      facts: [
        { label: 'Erste Stufe aus', value: '2 min 42 s, 66 km hoch' },
        { label: 'Zweite Stufe aus', value: '9 min 08 s, 187 km hoch' },
        { label: 'Im Orbit', value: '11 min 39 s, 7,8 km/s' },
      ],
    },
    earthOrbit: {
      title: 'Im Erdorbit',
      text:
        'Columbia, Eagle und die dritte Stufe umkreisen die Erde in etwa 185 Kilometern Höhe, alle 88 ' +
        'Minuten einmal. Anderthalb Umläufe lang – zweieinhalb Stunden – prüfen Crew und Houston jedes ' +
        'System, die Navigationsplattform wird an den Sternen ausgerichtet, und was für den Start verstaut ' +
        'war, wird ausgepackt. Alle anderthalb Stunden fliegen sie einmal durch Tag und Nacht. Die ganze Zeit ' +
        'bläst die dritte Stufe ihren siedenden Wasserstoff nach hinten ab, ein sanfter Schub, der die Bahn ' +
        'um einige Kilometer anhebt. Dann kommt aus Houston das Wort: „Apollo 11, this is Houston. You are go ' +
        'for TLI.“',
      caption: 'Skizzen der NASA vom Juli 1969: das Einsteigen, der Systemcheck, die Stufentrennung, der Schub zum Mond.',
      facts: [
        { label: 'Bahn', value: '183 mal 186 km' },
        { label: 'Ein Umlauf', value: '88 min' },
        { label: 'Neigung zum Äquator', value: '32,5°' },
      ],
    },
    tli: {
      title: 'Auf zum Mond',
      text:
        'Über dem Pazifik, 2 Stunden 44 Minuten nach dem Start, zündet die dritte Stufe ein zweites Mal: der ' +
        'Einschuss in die Mondbahn. Fünf Minuten und 47 Sekunden lang schiebt sie, und Apollo 11 wird um drei ' +
        'Kilometer pro Sekunde schneller, auf 10,8 – schnell genug, um bis dorthin zu gleiten, wo der Mond ' +
        'drei Tage später sein wird. „We confirm ignition and the thrust is go“, funkt Houston. Binnen Stunden ' +
        'ist die Erde eine Kugel, die ins Fenster passt: Am nächsten Tag fotografiert die Crew sie aus ' +
        '181.000 Kilometern.',
      caption: 'Die Erde am nächsten Tag, aus 181.000 km: Afrika, Europa und Asien.',
      facts: [
        { label: 'Brenndauer', value: '5 min 47 s' },
        { label: 'Schneller um', value: '3,05 km/s' },
        { label: 'Danach', value: '10,8 km/s' },
      ],
    },
    docking: {
      title: 'Umsetzen und Ankoppeln',
      text:
        'Fünfundzwanzig Minuten nach dem Schub trennt Michael Collins Columbia von der dritten Stufe. Die vier ' +
        'Verkleidungsplatten des Adapters klappen auf und treiben davon, und darin sitzt Eagle, die Beine ' +
        'angelegt. Collins dreht Columbia um, kommt mit der Spitze voran zurück und koppelt an, 3 Stunden 24 ' +
        'Minuten nach dem Start; zwölf Riegel schließen die beiden zusammen. Nach 4 Stunden 17 Minuten stoßen ' +
        'Federn das verbundene Raumschiff aus der Stufe. Die leere Stufe wird am Mond vorbeigeschickt, 3.400 ' +
        'Kilometer von ihm entfernt, in eine Bahn um die Sonne.',
      caption: 'Skizzen der NASA vom Juli 1969: das Umsetzen, Eagle aus der dritten Stufe gezogen, eine Navigationsmessung, das Bremsen in die Mondumlaufbahn.',
      facts: [
        { label: 'Angekoppelt', value: '3 h 24 min' },
        { label: 'Eagle herausgezogen', value: '4 h 17 min' },
        { label: 'Riegel', value: '12' },
      ],
    },
    coast: {
      title: 'Drei Tage Flug',
      text:
        'Drei Tage lang gleitet das Raumschiff dahin und dreht sich dabei langsam um seine Längsachse, dreimal ' +
        'pro Stunde – die „Grillrotation“, damit die Sonne jede Seite gleichmäßig wärmt. Hinten schrumpft die ' +
        'Erde, vorn wächst der Mond. Die Erde bremst sie den ganzen Weg, von 10,8 Kilometern pro Sekunde auf ' +
        'weniger als einen, bis nach etwa 62 Stunden, 345.000 Kilometer von der Erde, der Mond stärker zieht. ' +
        'Eine einzige Kurskorrektur von 6,4 Metern pro Sekunde genügt. Die Crew sendet Fernsehbilder nach ' +
        'Hause, und Armstrong und Aldrin schweben zum ersten Mal hinüber in Eagle, um ihn zu prüfen.',
      caption: 'Buzz Aldrin in Eagle, fotografiert von Neil Armstrong.',
      facts: [
        { label: 'Kurskorrektur', value: '6,4 m/s, nach 26 h 45 min' },
        { label: 'Am langsamsten', value: 'unter 1 km/s' },
        { label: 'Unterwegs', value: '73 Stunden' },
      ],
    },
    loi: {
      title: 'Hinter dem Mond',
      text:
        'Nach 75 Stunden 50 Minuten, 160 Kilometer über der Rückseite des Mondes und ohne Funkkontakt, zündet ' +
        'Columbias Haupttriebwerk gegen die Flugrichtung. Fast sechs Minuten lang bremst es sie um 889 Meter ' +
        'pro Sekunde, in eine Bahn von 111 mal 314 Kilometern. Ob es geklappt hat, erfährt Houston erst, als ' +
        'das Raumschiff pünktlich hinter dem Mond hervorkommt. Zwei Umläufe später rundet ein kurzer zweiter ' +
        'Schub die Bahn auf 101 mal 122 Kilometer. Von hier aus geht die Erde alle zwei Stunden über dem ' +
        'Mondrand auf.',
      caption: 'Die Erde geht über dem Mondhorizont auf, gesehen von Apollo 11 in der Mondumlaufbahn.',
      facts: [
        { label: 'Bremsschub', value: '5 min 58 s' },
        { label: 'Langsamer um', value: '889 m/s' },
        { label: 'Bahn', value: '101 mal 122 km, 2 h pro Umlauf' },
      ],
    },
    undocking: {
      title: 'Der Adler hat Flügel',
      text:
        'Im dreizehnten Umlauf, nach 100 Stunden 12 Minuten, löst sich Eagle von Columbia. „The Eagle has ' +
        'wings“, funkt Armstrong und dreht die Fähre langsam vor Columbias Fenster, damit Collins ihre Beine ' +
        'begutachten kann. Dann entfernen sich die beiden voneinander. Hinter dem Mond, nach 101 Stunden 36 ' +
        'Minuten, zündet Eagles Abstiegstriebwerk für 30 Sekunden und senkt die Bahn: Sie wird den Mond in ' +
        'etwa 15 Kilometern Höhe streifen, kurz vor dem Landeplatz – dort beginnt der Abstieg.',
      caption: 'Eagle nach dem Abkoppeln, Beine ausgeklappt, die Fühler nach unten gestreckt, fotografiert von Michael Collins.',
      facts: [
        { label: 'Abgekoppelt', value: '100 h 12 min' },
        { label: 'Absenkschub', value: '30 s, 23 m/s' },
        { label: 'Tiefster Punkt', value: 'etwa 15 km' },
      ],
    },
    landing: {
      title: 'Die Landung',
      text:
        'Nach 102 Stunden 33 Minuten, etwa 14 Kilometer hoch, zündet das Abstiegstriebwerk erneut. ' +
        'Zwölfeinhalb Minuten lang bremst es Eagle von 1,7 Kilometern pro Sekunde bis zum Stillstand. Nach ' +
        'fünf Minuten meldet der Computer seinen ersten Alarm, 1202, dann weitere: Er ist überlastet und lässt ' +
        'Nebensächliches liegen, fliegt aber weiter. In Houston wissen die Navigationsingenieure, dass der ' +
        'Alarm harmlos ist – „We’re go on that alarm.“ Unten steuert der Computer auf einen Krater voller ' +
        'Felsbrocken zu. Armstrong übernimmt und fliegt darüber hinweg, auf der Suche nach einem freien Platz, ' +
        'während Aldrin Höhe und Geschwindigkeit ansagt. Um 102:45:40 berührt ein Fühler unter einem Fuß den ' +
        'Boden: „Contact light.“ Dann: „Houston, Tranquility Base here. The Eagle has landed.“ Es war Treibstoff ' +
        'für weniger als eine Minute übrig.',
      caption: 'Der Anflug auf den Landeplatz, fotografiert aus Eagle vor dem Abkoppeln; der Platz liegt nahe am Rand der Dunkelheit, rechts unten der Krater Maskelyne.',
      facts: [
        { label: 'Abstieg', value: '12 min 36 s' },
        { label: 'Landung', value: '20. Juli 1969, 20:17:40 UTC' },
        { label: 'Treibstoff übrig', value: 'etwa 45 s Brenndauer' },
      ],
    },
    firstStep: {
      title: 'Der erste Schritt',
      text:
        'Etwa sechseinhalb Stunden nach der Landung öffnet sich die Luke. Armstrong kriecht rückwärts auf ' +
        'Händen und Knien hinaus, auf die Plattform und die Leiter hinab; unterwegs zieht er an einem Griff, ' +
        'der eine Fernsehkamera ausklappt, und schätzungsweise 600 Millionen Menschen sehen auf der Erde zu. ' +
        'Um 2:56 Uhr Weltzeit am 21. Juli 1969 berührt sein linker Stiefel den Mond: „That’s one small step ' +
        'for man, one giant leap for mankind.“ Der Boden ist fein wie Puder; er sinkt nur wenige Millimeter ' +
        'ein. Zwanzig Minuten später folgt Aldrin.',
      caption: 'Ein Stiefelabdruck im Mondstaub, aus der Nähe fotografiert während des Mondspaziergangs.',
      facts: [
        { label: 'Luke offen', value: '109 h 07 min' },
        { label: 'Erster Schritt', value: '21. Juli 1969, 02:56:15 UTC' },
        { label: 'Stiefel sanken ein', value: 'etwa 3 mm' },
      ],
    },
    moonwalk: {
      title: 'Der Mondspaziergang',
      text:
        'Zweieinhalb Stunden lang arbeiten Armstrong und Aldrin draußen. Sie stellen die Fernsehkamera auf ihr ' +
        'Stativ, spannen ein Segel auf, das den Sonnenwind einfängt, und stellen die Flagge auf; Präsident ' +
        'Nixon ruft sie aus dem Weißen Haus an. Sie probieren aus, wie man sich bei einem Sechstel der ' +
        'Erdschwere am besten bewegt. Dann stellen sie ein Seismometer auf und einen Spiegel für Laser von der ' +
        'Erde, der bis heute antwortet, treiben zwei Bohrkerne in den Boden und sammeln Gestein und Staub. ' +
        'Armstrongs weitester Weg führt ihn 60 Meter von Eagle weg, zu einem Krater von 33 Metern.',
      caption: 'Buzz Aldrin geht neben Eagles Bein, fotografiert von Neil Armstrong.',
      facts: [
        { label: 'Draußen', value: '2 h 31 min' },
        { label: 'Gestein und Staub', value: '21,55 kg' },
        { label: 'Am weitesten von Eagle', value: '60 m' },
      ],
    },
    columbiaAlone: {
      title: 'Columbia allein',
      text:
        'Unterdessen umkreist Michael Collins den Mond allein, etwa 110 Kilometer hoch, alle zwei Stunden ' +
        'einmal. Jedes Mal hinter dem Mond ist er von allen abgeschnitten – kein Funk, keine Erde im Fenster, ' +
        'nur die Sterne. Er schrieb später, er habe keine Einsamkeit gefühlt, sondern Wachheit, Erwartung, ' +
        'Zufriedenheit, fast Jubel. Bei jedem Überflug sucht er das Landegebiet mit seinem Sextanten nach Eagle ' +
        'ab, findet ihn aber nie.',
      caption: 'Columbia über dem Meer der Fruchtbarkeit, fotografiert aus Eagle am 20. Juli.',
      facts: [
        { label: 'Allein', value: '27 h 51 min' },
        { label: 'Hinter dem Mond', value: 'etwa 45 min pro Umlauf' },
        { label: 'Bahn', value: 'etwa 110 km' },
      ],
    },
    liftoff: {
      title: 'Start vom Mond',
      text:
        'Nach 21 Stunden 36 Minuten auf dem Mond ist es Zeit zu gehen. Ein Schutzschalter für das ' +
        'Aufstiegstriebwerk war abgebrochen, als ein Rucksack dagegenstieß; Aldrin drückte ihn mit einem ' +
        'Filzstift hinein. Nach 124 Stunden 22 Minuten zündet das Aufstiegstriebwerk – das einzige, ohne Drossel ' +
        'und ohne Ersatz. Bolzen trennen die Aufstiegsstufe ab, die Abstiegsstufe bleibt als Startrampe zurück, ' +
        'mit der Plakette am Bein; Aldrin sieht, wie der Abgasstrahl die Flagge umwirft. In sieben Minuten und ' +
        '15 Sekunden steigt die Aufstiegsstufe in eine Mondumlaufbahn, 17 mal 89 Kilometer hoch.',
      caption: 'Skizzen der NASA vom Juli 1969: wieder an Bord, der Start der Aufstiegsstufe von der Abstiegsstufe, Rendezvous und Ankoppeln, die Mondfähre abgeworfen.',
      facts: [
        { label: 'Auf dem Mond', value: '21 h 36 min' },
        { label: 'Brenndauer', value: '7 min 15 s' },
        { label: 'Bahn', value: '17 mal 89 km' },
      ],
    },
    rendezvous: {
      title: 'Rendezvous',
      text:
        'Eagles niedrigere Bahn ist die schnellere. In vier Schüben über dreieinhalb Stunden arbeitet sich die ' +
        'Fähre von unten und hinten an Columbia heran, gelenkt von Computer und Radar. Als sie sich zum ' +
        'Ankoppeln dreht, blockiert ihre Navigationsplattform, und sie taumelt kurz; die Crew fängt sie mit dem ' +
        'Reservesystem ab. Nach 128 Stunden 3 Minuten koppeln die beiden wieder an, und Armstrong und Aldrin ' +
        'schweben mit zwei Kisten Gestein und den Filmen durch den Tunnel zurück. Zwei Stunden später wird ' +
        'Eagles Aufstiegsstufe abgeworfen; sie bleibt in der Mondumlaufbahn zurück.',
      caption: 'Eagles Aufstiegsstufe kommt zu Columbia herauf, dahinter die Erde.',
      facts: [
        { label: 'Rendezvous-Schübe', value: '4' },
        { label: 'Angekoppelt', value: '128 h 03 min' },
        { label: 'Eagle abgeworfen', value: '130 h 09 min' },
      ],
    },
    tei: {
      title: 'Der Heimweg',
      text:
        'Noch einmal hinter dem Mond, nach 135 Stunden 24 Minuten und 30 Umläufen, zündet Columbias ' +
        'Haupttriebwerk für zweieinhalb Minuten: der Einschuss in die Bahn zur Erde. Als das Raumschiff ' +
        'hervorkommt, entfernt es sich mit 2,6 Kilometern pro Sekunde. Ein paar Stunden später fotografiert die ' +
        'Crew den ganzen Mond aus 18.500 Kilometern. Der Heimweg geht bergab – zur Erde fallend, erst langsam, ' +
        'dann immer schneller. Eine Korrektur von 1,5 Metern pro Sekunde genügt.',
      caption: 'Der Vollmond vom Heimweg aus, 18.500 km entfernt.',
      facts: [
        { label: 'Brenndauer', value: '2 min 31 s' },
        { label: 'Mondumläufe', value: '30' },
        { label: 'Heimweg', value: '59 h 37 min' },
      ],
    },
    entry: {
      title: 'Wiedereintritt',
      text:
        'Vierzehn Minuten vor Erreichen der Luft trennt sich die Kapsel vom Versorgungsmodul – vom Triebwerk, ' +
        'vom Sauerstoff und von den Brennstoffzellen, die die Crew am Leben gehalten haben – und dreht den ' +
        'Hitzeschild nach vorn. Nach 195 Stunden 3 Minuten, 122 Kilometer hoch, trifft sie mit 11 Kilometern ' +
        'pro Sekunde auf die Atmosphäre; die Luft vor ihr glüht als Plasma, und der Funk verstummt für Minuten. ' +
        'Wegen Unwettern im geplanten Gebiet war der Landepunkt 400 Kilometer weiter verlegt worden. An drei ' +
        'Fallschirmen wassert Columbia am 24. Juli im Pazifik, 24 Kilometer vom Bergungsschiff USS Hornet.',
      caption: 'Skizzen der NASA vom Juli 1969: der Schub für den Heimweg, das Versorgungsmodul abgetrennt, der Wiedereintritt, die Wasserung und die Bergung.',
      facts: [
        { label: 'Eintritt in die Luft', value: '11,0 km/s' },
        { label: 'Wasserung', value: '24. Juli 1969, 16:50 UTC' },
        { label: 'Mission', value: '8 Tg. 3 h 18 min' },
      ],
    },
  },
}
