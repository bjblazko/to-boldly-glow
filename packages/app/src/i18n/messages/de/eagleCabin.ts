import type { Messages } from '../en'

export const eagleCabin: Messages['lessons']['eagleCabin'] = {
  title: 'An Bord von Eagle: der Rundgang',
  note:
    'Das Cockpit ist das Modell der Mondfähre aus Project Apollo – NASSP (GPL). Nicht alles, was an Bord ' +
    'war, ist darin nachgebaut: Der Rahmen um die Urinanlage zeigt nur, wo sie nach dem NASA-Bericht saß.',
  chapters: {
    welcome: {
      title: 'Willkommen an Bord',
      text:
        'In dieser Kabine lebten zwei Menschen fast einen Tag lang auf dem Mond, auf etwa viereinhalb ' +
        'Kubikmetern. Sitze gibt es nicht. Links stand Neil Armstrong, der Kommandant, rechts Buzz Aldrin. ' +
        'Schau dir der Reihe nach an, womit sie flogen und wovon sie lebten. Ein leuchtender Rahmen zeigt ' +
        'dir, worum es gerade geht.',
    },
    windowScale: {
      title: 'Die Skala im Fenster',
      text:
        'Diese Skala zeigte Armstrong, wo Eagle landen würde. Sie ist zweimal da, auf der inneren und auf der ' +
        'äußeren Scheibe. Das ist Absicht: Erst wenn sich beide decken, ist das Auge am richtigen Platz, so ' +
        'wie bei Kimme und Korn. Dann las Aldrin vom Computer eine Zahl vor, zum Beispiel 35. Armstrong ' +
        'suchte die 35 auf der Skala, und was er dahinter sah, war der Landeplatz, den der Computer ' +
        'ansteuerte. Gefiel ihm die Stelle nicht, konnte er sie mit dem rechten Steuergriff verschieben.',
    },
    attitudeController: {
      title: 'Rechte Hand: drehen',
      text:
        'Mit diesem Griff drehte der Kommandant die Fähre. Nach vorn oder hinten gekippt, nickte sie. Zur ' +
        'Seite gekippt, rollte sie. Um die eigene Achse gedreht, drehte sie sich nach links oder rechts. Ließ ' +
        'er los, hielt der Computer die Lage. Beim Anflug hatte der Griff noch eine zweite Aufgabe: Jeder ' +
        'kurze Ruck nach vorn oder hinten verschob den Landepunkt um ein halbes Grad, jeder Ruck zur Seite um ' +
        'zwei Grad. Aldrin hatte den gleichen Griff auf seiner Seite.',
    },
    thrustController: {
      title: 'Linke Hand: schieben und Gas geben',
      text:
        'Der T-förmige Griff bewegte die Fähre, ohne sie zu drehen: vor und zurück, nach links und rechts, ' +
        'hoch und runter. Dafür zündeten die kleinen Steuerdüsen. Beim Abstieg wurde er zum Gashebel: Hoch ' +
        'und runter regelte dann den Schub des großen Triebwerks. Ein kleiner Hebel an der Seite schaltete ' +
        'zwischen beidem um.',
    },
    attitudeBall: {
      title: 'Die Lagekugel',
      text:
        'Draußen gibt es weder oben noch unten, und der Horizont ist oft nicht zu sehen. Diese Kugel zeigt, ' +
        'wie die Fähre im Raum liegt. Sie dreht sich in alle Richtungen, wie ein künstlicher Horizont im ' +
        'Flugzeug. Die Zeiger am Rand zeigen, wie schnell sich die Fähre dreht und wie weit sie von der Lage ' +
        'entfernt ist, die der Computer haben will.',
    },
    tapeMeter: {
      title: 'Höhe, Sinkrate und das blaue Licht',
      text:
        'Auf diesen laufenden Bändern las man, wie hoch Eagle war und wie schnell sie sank. Aldrin rief ' +
        'Armstrong die Zahlen zu, damit der aus dem Fenster schauen konnte. Das kleine Licht daneben ' +
        'leuchtete blau, sobald einer der langen Fühler an den Füßen den Boden berührte. Dann rief Aldrin: ' +
        '„Contact light!“',
    },
    computer: {
      title: 'Der Bordcomputer',
      text:
        'Mit dieser Tastatur sprach die Besatzung mit dem Computer, in Zahlen: ein Verb für das, was er tun ' +
        'soll, ein Nomen für das, womit. Er flog den größten Teil der Landung selbst. Hier stand auch die ' +
        'Zahl für die Skala im Fenster. Und hier erschien beim Abstieg der Alarm 1202: Der Computer war ' +
        'überlastet, ließ Unwichtiges weg und flog weiter.',
    },
    abort: {
      title: 'Die Abbruchtasten',
      text:
        'Zwei Tasten für den Notfall. „Abort“ brach die Landung ab und brachte die ganze Fähre mit dem ' +
        'Abstiegstriebwerk zurück in die Umlaufbahn. „Abort Stage“ ging weiter: Die untere Hälfte wurde ' +
        'abgesprengt, und das Aufstiegstriebwerk zündete. Diese Taste liegt unter einer Klappe, damit sie ' +
        'niemand aus Versehen drückt. Armstrong und Aldrin brauchten keine von beiden.',
    },
    engine: {
      title: 'Triebwerk scharf, Start, Stopp',
      text:
        'Erst der kleine Schalter: Er machte entweder das Abstiegs- oder das Aufstiegstriebwerk scharf. Erst ' +
        'danach ließ es sich zünden, normalerweise vom Computer. Mit der Starttaste ging es auch von Hand. ' +
        'Mit der Stopptaste schaltete man es ab, gleich nach dem Aufsetzen. Aldrin hatte eine eigene ' +
        'Stopptaste.',
    },
    warningLights: {
      title: 'Die Warnlampen',
      text:
        'Ganz oben, wo man sie sofort sah: zwei Felder mit Lampen, eine für jedes wichtige System. Links ' +
        'stehen die Warnungen, bei denen man sofort handeln musste, rechts die Hinweise, die etwas Zeit ' +
        'ließen. Dazu ertönte ein Alarm. So wusste die Besatzung auf einen Blick, was nicht stimmte: Strom, ' +
        'Sauerstoff, Treibstoff, Radar oder Computer.',
    },
    breakers: {
      title: 'Sicherungen – und ein Filzstift',
      text:
        'An beiden Seitenwänden sitzen Reihen von Sicherungen. Man drückt sie hinein, um ein Gerät mit Strom ' +
        'zu versorgen, und zieht sie heraus, um es abzuschalten. Der kleine Rahmen zeigt die berühmteste: Sie ' +
        'gab den Strom, um das Aufstiegstriebwerk scharf zu machen. Nach dem Ausstieg war ihr Knopf ' +
        'abgebrochen, wahrscheinlich von Aldrins Rucksack. Vor dem Start drückte Aldrin sie mit einem ' +
        'Filzstift hinein.',
    },
    telescope: {
      title: 'Das Sternfernrohr',
      text:
        'Durch dieses Fernrohr schauten sie nach den Sternen. Sie peilten bekannte Sterne an, und der ' +
        'Computer rechnete daraus aus, wie die Fähre im Raum lag. So wurde die Navigation vor dem Abstieg und ' +
        'vor dem Rückstart neu ausgerichtet.',
    },
    hoses: {
      title: 'Die Schläuche der Anzüge',
      text:
        'An diesen Schläuchen hingen die Raumanzüge. Durch sie strömte frischer, gekühlter Sauerstoff hinein, ' +
        'und die verbrauchte Luft kam zurück. Damit die beiden in der Schwerelosigkeit nicht davonschwebten, ' +
        'zogen Seile sie an der Hüfte sanft nach unten, und Klettband hielt ihre Stiefel am Boden.',
    },
    oxygen: {
      title: 'Sauerstoff',
      text:
        'Mit diesen Drehventilen wählte die Besatzung, aus welchem Tank der Sauerstoff kam: aus dem großen in ' +
        'der Abstiegsstufe oder aus einem der beiden kleinen in der Aufstiegsstufe. Weitere Ventile regelten ' +
        'den Druck in den Anzügen, füllten die Kabine wieder auf und betankten die Rucksäcke. Geatmet wurde ' +
        'reiner Sauerstoff bei etwa einem Drittel des Luftdrucks auf der Erde.',
    },
    air: {
      title: 'Saubere Luft',
      text:
        'Wer ausatmet, gibt Kohlendioxid ab, und zu viel davon ist giftig. In diesen beiden Behältern ' +
        'steckten Patronen mit Lithiumhydroxid, das Kohlendioxid bindet. Die Luft aus den Anzügen lief ' +
        'hindurch und kam sauber zurück. Eine Patrone war in Betrieb, die zweite stand als Ersatz bereit.',
    },
    water: {
      title: 'Wasser und Essen',
      text:
        'Das Wasser kam aus einer Art Pistole an einem Schlauch. Sie war dreierlei: Trinkflasche, Küche und ' +
        'Feuerlöscher. Warmes Wasser gab es in Eagle nicht. Das Essen war getrocknet und in Beuteln verpackt, ' +
        'rot fürs Frühstück, weiß fürs Mittagessen, blau für zwischendurch. Man spritzte Wasser hinein, ' +
        'knetete drei Minuten lang und drückte sich das Essen in den Mund. Die Ventile daneben verteilten das ' +
        'Wasser, auch zum Kühlen der Geräte.',
    },
    toilet: {
      title: 'Die Toilette, die es nicht gab',
      text:
        'Eine Toilette hatte Eagle nicht. Urin sammelte ein Behälter im Anzug. Von dort ließ er sich über ' +
        'einen Schlauch in einen Beutel leiten, der hier hinter dem Kommandanten hing, denn auf dem Mond ' +
        'sollte nichts nach draußen gelangen. Für alles andere gab es Plastikbeutel mit einem Mittel gegen ' +
        'Keime. Man klebte sie fest, verschloss sie danach, knetete sie durch und verstaute sie.',
    },
    sleep: {
      title: 'Schlafen',
      text:
        'Betten gab es auch nicht. Armstrong legte sich auf diese runde Abdeckung, unter der das ' +
        'Aufstiegstriebwerk sitzt, und hängte seine Beine in eine Schlinge aus einem Gurt. Aldrin rollte sich ' +
        'vorn auf dem Boden zusammen. Es war kalt, laut und durch die Rollos drang Licht. Viel geschlafen hat ' +
        'keiner von beiden.',
    },
    backpack: {
      title: 'Rucksack und Stauraum',
      text:
        'Dieser Rucksack machte aus dem Raumanzug ein eigenes kleines Raumschiff. Er lieferte Sauerstoff, ' +
        'Kühlwasser und Funk. Zwei davon waren an Bord. Nach dem Ausstieg warfen die beiden sie aus der Luke, ' +
        'um Gewicht zu sparen. In den Taschen daneben steckte, was man griffbereit brauchte.',
    },
    forwardHatch: {
      title: 'Die Luke zum Mond',
      text:
        'Durch diese Luke stiegen sie aus: rückwärts, auf Knien, die Füße voran auf die kleine Plattform vor ' +
        'der Leiter. Sie öffnet sich nach innen. Solange Luft in der Kabine ist, presst der Druck sie fest ' +
        'zu. Vor dem Ausstieg musste die Luft deshalb durch ein Ventil nach draußen.',
    },
    overheadHatch: {
      title: 'Die Luke zu Columbia',
      text:
        'Die zweite Luke ist in der Decke. Hier waren Eagle und Columbia aneinandergekoppelt, und durch den ' +
        'Tunnel darüber schwebte man von einem Raumschiff ins andere. Auf diesem Weg kamen Armstrong und ' +
        'Aldrin an Bord, und auf diesem Weg verließen sie Eagle wieder, mit den Mondsteinen im Gepäck.',
    },
  },
  frames: {
    windowScale: 'Landeskala',
    attitudeController: 'Drehen',
    thrustController: 'Schieben und Schub',
    attitudeBall: 'Lagekugel',
    tapeMeter: 'Höhe und Sinkrate',
    contactLight: 'Bodenkontakt',
    computer: 'Bordcomputer',
    abort: 'Abbruch',
    abortStage: 'Abbruch mit Trennung',
    engineArm: 'Scharf schalten',
    engineStart: 'Start',
    engineStop: 'Stopp',
    warningLights: 'Warnlampen',
    breakers: 'Sicherungen',
    engineArmBreaker: 'Die abgebrochene',
    telescope: 'Sternfernrohr',
    hoses: 'Anzugschläuche',
    oxygenValves: 'Sauerstoff',
    canisters: 'Luftreinigung',
    waterGun: 'Wasserpistole',
    waterValves: 'Wasserventile',
    rearBags: 'Taschen',
    engineCover: 'Armstrongs Bett',
    backpack: 'Rucksack',
    forwardHatch: 'Luke nach draußen',
    overheadHatch: 'Luke zu Columbia',
    wasteArea: 'Hier saß die Urinanlage',
  },
}
