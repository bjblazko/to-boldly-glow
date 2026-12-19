// The Apollo 11 tour's words (missions/apollo11/apollo11Stations.ts): each station's title, its text
// the narrator reads, its photo's caption (apollo11StationMedia.ts) and its facts. Times and
// figures from Apollo by the Numbers (NASA SP-4029; heights over Earth's ellipsoid on the climb, the
// orbits' over its 6,378 km sphere) and the Apollo 11 Mission Report; the photos' from NASA's captions.

export const apollo11Tour = {
  title: 'Apollo 11: to the Moon and back, at true scale',
  meta: 'Liftoff to splashdown on the real path · 16 stations · about 35 minutes',
  // The film (the tour's cinema cut, filmScreen.ts): how the start page offers the two, the keys.
  film: {
    tour: 'Tour',
    tourHint: 'narrated, with text and pictures · about 35 minutes',
    film: 'Film',
    filmHint: 'the cinema cut: only the sound and the radio of the time · about 20 minutes',
    keys: 'Space pause · C subtitles · Esc end',
    end: 'End the film',
  },
  // Mission time in days, hours, minutes (missionTime.ts), and where the tour itself is.
  time: { day: 'd', decimal: '.', afterLaunch: 'after launch', tour: 'Tour' },
  stations: {
    launch: {
      title: 'Liftoff',
      text:
        'Pad 39A, Kennedy Space Center, 16 July 1969, 9:32 in the morning. Nine seconds before the launch the ' +
        'five engines of the first stage start up, one after another; four hold-down arms keep the Saturn V on ' +
        'the pad until all five run at full thrust. Then the arms let go, the last service arms swing back, and ' +
        'the rocket rises - so slowly at first that it needs more than ten seconds just to climb past its own ' +
        'tower. It rolls onto its course, 72 degrees east of north, and leans out over the Atlantic. After 66 ' +
        'seconds it is faster than sound; at 83 seconds, 13.6 kilometres up, it flies through the worst of the ' +
        'air’s pressure.',
      caption: 'Apollo 11 lifts off, seen by a camera on its launch tower, 16 July 1969.',
      facts: [
        { label: 'Liftoff', value: '16 July 1969, 13:32 UTC' },
        { label: 'Mass at liftoff', value: '2,938 t' },
        { label: 'Thrust', value: 'about 34 MN' },
      ],
    },
    ascent: {
      title: 'Up to orbit',
      text:
        'Two minutes and 42 seconds after liftoff the first stage has burned 2,100 tonnes of propellant and ' +
        'shuts down, 66 kilometres up. Small rockets push it back, others settle the second stage’s ' +
        'propellants, and its five engines light; the empty stage falls into the Atlantic, 660 kilometres ' +
        'out. Half a minute later the ring between the stages drops off, then the escape tower fires its own ' +
        'motor and pulls itself away - the crew no longer needs it. The second stage burns for almost six and ' +
        'a half minutes, the third for two and a half more. At 11 minutes 39 seconds it shuts down: Apollo 11 ' +
        'is in orbit, 191 kilometres up, at 7.8 kilometres a second.',
      caption: 'The spent first stage falls away behind the second and third, photographed from a US Air Force tracking aircraft.',
      facts: [
        { label: 'First stage off', value: '2 min 42 s, 66 km up' },
        { label: 'Second stage off', value: '9 min 08 s, 187 km up' },
        { label: 'In orbit', value: '11 min 39 s, 7.8 km/s' },
      ],
    },
    earthOrbit: {
      title: 'In Earth orbit',
      text:
        'Columbia, Eagle and the third stage circle Earth some 185 kilometres up, once every 88 minutes. For a ' +
        'turn and a half - two and a half hours - the crew and Houston check every system, the navigation ' +
        'platform is lined up on the stars, and what was stowed for the launch is unpacked. Every hour and a ' +
        'half they pass from day into night and back. All the while the third stage vents its boiling ' +
        'hydrogen aft, a gentle push that lifts the orbit by a few kilometres. Then the word comes from ' +
        'Houston: “Apollo 11, this is Houston. You are go for TLI.”',
      caption: 'NASA’s sketches of July 1969: boarding, the check of the systems, the staging, the burn toward the Moon.',
      facts: [
        { label: 'Orbit', value: '183 by 186 km' },
        { label: 'One turn', value: '88 min' },
        { label: 'Tilted to the equator', value: '32.5°' },
      ],
    },
    tli: {
      title: 'Off to the Moon',
      text:
        'Over the Pacific, 2 hours 44 minutes into the flight, the third stage lights its engine a second ' +
        'time: translunar injection. For five minutes and 47 seconds it pushes, and Apollo 11 gains three ' +
        'kilometres a second, to 10.8 - fast enough to coast all the way out to where the Moon will be three ' +
        'days later. “We confirm ignition and the thrust is go,” Houston radios. Within hours Earth is a ' +
        'globe that fits in the window: the next day the crew photographs it from 181,000 kilometres.',
      caption: 'Earth the next day, from 181,000 km: Africa, Europe and Asia.',
      facts: [
        { label: 'Burn', value: '5 min 47 s' },
        { label: 'Speed gained', value: '3.05 km/s' },
        { label: 'Speed afterwards', value: '10.8 km/s' },
      ],
    },
    docking: {
      title: 'Transposition and docking',
      text:
        'Twenty-five minutes after the burn Michael Collins separates Columbia from the third stage. The four ' +
        'panels of the adapter open and drift away, and there sits Eagle, legs folded. Collins turns Columbia ' +
        'round, comes back nose first and docks, 3 hours 24 minutes into the flight; twelve latches lock the ' +
        'two together. At 4 hours 17 minutes springs push the joined spacecraft out of the stage. The spent ' +
        'stage is sent past the Moon, 3,400 kilometres from it, into an orbit around the Sun.',
      caption: 'NASA’s sketches of July 1969: the transposition, Eagle drawn out of the third stage, a navigation check, braking into lunar orbit.',
      facts: [
        { label: 'Docked', value: '3 h 24 min' },
        { label: 'Eagle pulled free', value: '4 h 17 min' },
        { label: 'Latches', value: '12' },
      ],
    },
    coast: {
      title: 'Three days of coasting',
      text:
        'For three days the spacecraft coast, turning slowly about their long axis three times an hour - the ' +
        '“barbecue roll” that lets the Sun warm every side evenly. Earth shrinks behind, the Moon grows ' +
        'ahead. Earth’s pull slows them all the way, from 10.8 kilometres a second to less than one, until ' +
        'some 62 hours out, 345,000 kilometres from Earth, the Moon’s pull wins. A single course correction ' +
        'of 6.4 metres a second is all they need. The crew sends television home, and Armstrong and Aldrin ' +
        'float over into Eagle for the first time to check it.',
      caption: 'Buzz Aldrin inside Eagle, photographed by Neil Armstrong.',
      facts: [
        { label: 'Course correction', value: '6.4 m/s, after 26 h 45 min' },
        { label: 'Slowest', value: 'under 1 km/s' },
        { label: 'Under way', value: '73 hours' },
      ],
    },
    loi: {
      title: 'Behind the Moon',
      text:
        'At 75 hours 50 minutes, 160 kilometres above the Moon’s far side and out of radio contact, Columbia’s ' +
        'main engine fires against the direction of flight. For almost six minutes it brakes them by 889 ' +
        'metres a second, into an orbit of 111 by 314 kilometres. Houston learns that it worked only when the ' +
        'spacecraft comes out from behind the Moon on time. Two turns later a short second burn rounds the ' +
        'orbit to 101 by 122 kilometres. From here Earth rises over the Moon’s edge every two hours.',
      caption: 'Earth rises over the Moon’s horizon, seen from Apollo 11 in lunar orbit.',
      facts: [
        { label: 'Braking burn', value: '5 min 58 s' },
        { label: 'Slowed by', value: '889 m/s' },
        { label: 'Orbit', value: '101 by 122 km, 2 h a turn' },
      ],
    },
    undocking: {
      title: 'The Eagle has wings',
      text:
        'On the thirteenth turn, 100 hours 12 minutes in, Eagle lets go of Columbia. “The Eagle has wings,” ' +
        'Armstrong radios, and turns it slowly round in front of Columbia’s window so that Collins can look ' +
        'over its legs. Then the two draw apart. Behind the Moon, at 101 hours 36 minutes, Eagle’s descent ' +
        'engine fires for 30 seconds and lowers its path: it will skim the Moon some 15 kilometres up, just ' +
        'short of the landing site - where the descent begins.',
      caption: 'Eagle after undocking, legs out and its probes reaching down, photographed by Michael Collins.',
      facts: [
        { label: 'Undocked', value: '100 h 12 min' },
        { label: 'Descent orbit burn', value: '30 s, 23 m/s' },
        { label: 'Lowest point', value: 'about 15 km' },
      ],
    },
    landing: {
      title: 'The landing',
      text:
        'At 102 hours 33 minutes, some 14 kilometres up, the descent engine lights again. For twelve and a ' +
        'half minutes it brakes Eagle from 1.7 kilometres a second to nothing. Five minutes in, the computer ' +
        'raises its first alarm, 1202, then more: it is overloaded and drops lesser tasks, but keeps flying. ' +
        'In Houston the guidance officers know the alarm is safe - “We’re go on that alarm.” Below, the ' +
        'computer is heading for a crater strewn with boulders. Armstrong takes over and flies on past it, ' +
        'looking for a clear place, while Aldrin reads out height and speed. At 102:45:40 a probe under a ' +
        'footpad touches the ground: “Contact light.” Then: “Houston, Tranquility Base here. The Eagle has ' +
        'landed.” Less than a minute of fuel was left.',
      caption: 'The way in to the landing site, photographed from Eagle before undocking; the site lies near the edge of the dark, the crater Maskelyne lower right.',
      facts: [
        { label: 'Powered descent', value: '12 min 36 s' },
        { label: 'Landing', value: '20 July 1969, 20:17:40 UTC' },
        { label: 'Fuel left', value: 'about 45 s of burning' },
      ],
    },
    firstStep: {
      title: 'The first step',
      text:
        'Some six and a half hours after the landing the hatch opens. Armstrong backs out on hands and knees, ' +
        'onto the porch and down the ladder; on the way he pulls a handle that swings out a television camera, ' +
        'and an estimated 600 million people watch on Earth. At 2:56 Universal Time on 21 July 1969 his left ' +
        'boot touches the Moon: “That’s one small step for man, one giant leap for mankind.” The ground is ' +
        'fine as powder; he sinks in only a few millimetres. Twenty minutes later Aldrin follows.',
      caption: 'A bootprint in the lunar dust, photographed close up during the moonwalk.',
      facts: [
        { label: 'Hatch open', value: '109 h 07 min' },
        { label: 'First step', value: '21 July 1969, 02:56:15 UTC' },
        { label: 'Boots sank in', value: 'about 3 mm' },
      ],
    },
    moonwalk: {
      title: 'The moonwalk',
      text:
        'For two and a half hours Armstrong and Aldrin work outside. They set the television camera on its ' +
        'tripod, unfurl a sheet to catch the solar wind and plant the flag; President Nixon calls them from ' +
        'the White House. They try out how best to move in a sixth of Earth’s gravity. Then they set out a ' +
        'seismometer and a mirror for lasers from Earth, which still answers today, drive two core tubes into ' +
        'the ground and gather rock and dust. Armstrong’s longest walk takes him 60 metres from Eagle, to a ' +
        'crater 33 metres across.',
      caption: 'Buzz Aldrin walks beside Eagle’s leg, photographed by Neil Armstrong.',
      facts: [
        { label: 'Outside', value: '2 h 31 min' },
        { label: 'Rock and dust', value: '21.55 kg' },
        { label: 'Farthest from Eagle', value: '60 m' },
      ],
    },
    columbiaAlone: {
      title: 'Columbia alone',
      text:
        'Meanwhile Michael Collins circles the Moon alone, some 110 kilometres up, once every two hours. Each ' +
        'time he passes behind it he is cut off from everyone - no radio, no Earth in the window, only the ' +
        'stars. He wrote later that he felt not loneliness but awareness, anticipation, satisfaction, almost ' +
        'exultation. On every pass he searches the landing area through his sextant for Eagle, but never ' +
        'finds it.',
      caption: 'Columbia over the Sea of Fertility, photographed from Eagle on 20 July.',
      facts: [
        { label: 'Alone for', value: '27 h 51 min' },
        { label: 'Behind the Moon', value: 'some 45 min a turn' },
        { label: 'Orbit', value: 'about 110 km' },
      ],
    },
    liftoff: {
      title: 'Liftoff from the Moon',
      text:
        'After 21 hours 36 minutes on the Moon it is time to go. A circuit breaker for the ascent engine had ' +
        'broken off when a backpack bumped it; Aldrin pushed it in with a felt-tip pen. At 124 hours 22 ' +
        'minutes the ascent engine fires - the only one, with no throttle and no spare. Bolts cut the ascent ' +
        'stage free, and the descent stage stays behind as its launch pad, the plaque on its leg; Aldrin sees ' +
        'the flag blown over by the exhaust. In seven minutes and 15 seconds the ascent stage climbs into ' +
        'lunar orbit, 17 by 89 kilometres up.',
      caption: 'NASA’s sketches of July 1969: back aboard, the ascent stage launching from the descent stage, the rendezvous and docking, the lunar module cast off.',
      facts: [
        { label: 'On the Moon', value: '21 h 36 min' },
        { label: 'Burn', value: '7 min 15 s' },
        { label: 'Orbit', value: '17 by 89 km' },
      ],
    },
    rendezvous: {
      title: 'Rendezvous',
      text:
        'Eagle’s lower orbit is the faster one. In four burns over three and a half hours it works its way ' +
        'up to Columbia from below and behind, flying by its computer and its radar. While it turns to dock, ' +
        'its guidance platform locks up and it tumbles briefly; the crew steadies it on the backup system. At ' +
        '128 hours 3 minutes the two dock again, and Armstrong and Aldrin float back through the tunnel with ' +
        'two boxes of rock and the film. Two hours later Eagle’s ascent stage is cast off; it stays behind in ' +
        'lunar orbit.',
      caption: 'Eagle’s ascent stage comes up to Columbia, Earth beyond.',
      facts: [
        { label: 'Rendezvous burns', value: '4' },
        { label: 'Docked', value: '128 h 03 min' },
        { label: 'Eagle cast off', value: '130 h 09 min' },
      ],
    },
    tei: {
      title: 'The way home',
      text:
        'Behind the Moon once more, at 135 hours 24 minutes, after 30 orbits, Columbia’s main engine fires ' +
        'for two and a half minutes: transearth injection. When the spacecraft comes round, it is leaving at ' +
        '2.6 kilometres a second. A few hours later the crew photographs the whole Moon from 18,500 ' +
        'kilometres. The way home is downhill - falling toward Earth, slowly at first, then ever faster. One ' +
        'correction of 1.5 metres a second is all it needs.',
      caption: 'The full Moon from the way home, 18,500 km out.',
      facts: [
        { label: 'Burn', value: '2 min 31 s' },
        { label: 'Orbits of the Moon', value: '30' },
        { label: 'Way home', value: '59 h 37 min' },
      ],
    },
    entry: {
      title: 'Entry',
      text:
        'Fourteen minutes before reaching the air the command module casts off its service module - the ' +
        'engine, the oxygen and the fuel cells that kept the crew alive - and turns its heat shield forward. ' +
        'At 195 hours 3 minutes, 122 kilometres up, it meets the atmosphere at 11 kilometres a second; the ' +
        'air ahead of it glows as plasma, and the radio falls silent for minutes. Storms in the planned area ' +
        'had moved the landing point 400 kilometres on. Under three parachutes Columbia splashes down in the ' +
        'Pacific on 24 July, 24 kilometres from the recovery ship USS Hornet.',
      caption: 'NASA’s sketches of July 1969: the burn for home, the service module cast off, the entry, the splashdown and the recovery.',
      facts: [
        { label: 'Entering the air', value: '11.0 km/s' },
        { label: 'Splashdown', value: '24 July 1969, 16:50 UTC' },
        { label: 'Mission', value: '8 d 3 h 18 min' },
      ],
    },
  },
}
