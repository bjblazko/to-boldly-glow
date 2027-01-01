// The tour on board Eagle: its stops' words and what each frame is called (learn/apollo/cabinStops.ts).
export const eagleCabin = {
  title: 'On board Eagle: the guided tour',
  note:
    "The cockpit is Project Apollo - NASSP's model of the lunar module (GPL). Not everything that was on " +
    "board is modelled: the frame around the urine system only shows where NASA's report places it.",
  chapters: {
    welcome: {
      title: 'Welcome aboard',
      text:
        'Two people lived in this cabin on the Moon for almost a day, in about four and a half cubic metres. ' +
        'There are no seats. Neil Armstrong, the commander, stood on the left, Buzz Aldrin on the right. See ' +
        'one by one what they flew with and what kept them alive. A glowing frame shows you what it is about.',
    },
    windowScale: {
      title: 'The scale in the window',
      text:
        'This scale showed Armstrong where Eagle would land. It is there twice, on the inner and on the outer ' +
        'pane. That is on purpose: only when the two cover each other is the eye in the right place, like the ' +
        'sights of a rifle. Then Aldrin read out a number from the computer, 35 for example. Armstrong looked ' +
        'for 35 on the scale, and what he saw behind it was the landing site the computer was heading for. If ' +
        'he did not like the place, he could move it with the right-hand controller.',
    },
    attitudeController: {
      title: 'Right hand: turning',
      text:
        'With this grip the commander turned the lander. Tilted forward or back, it pitched. Tilted sideways, ' +
        'it rolled. Twisted, it turned left or right. When he let go, the computer held it steady. During the ' +
        'approach the grip had a second job: each short nudge forward or back moved the landing point by half ' +
        'a degree, each nudge sideways by two degrees. Aldrin had the same grip on his side.',
    },
    thrustController: {
      title: 'Left hand: moving and throttle',
      text:
        'The T-shaped handle moved the lander without turning it: forward and back, left and right, up and ' +
        'down. The small thrusters fired for that. During the descent it became the throttle: up and down ' +
        'then set the thrust of the big engine. A small lever on its side switched between the two.',
    },
    attitudeBall: {
      title: 'The attitude ball',
      text:
        'Out there is no up or down, and often no horizon to be seen. This ball shows how the lander lies in ' +
        'space. It turns in every direction, like the artificial horizon in an aircraft. The needles at its ' +
        'edge show how fast the lander is turning, and how far it is from the attitude the computer wants.',
    },
    tapeMeter: {
      title: 'Height, descent rate and the blue light',
      text:
        'These moving tapes showed how high Eagle was and how fast she was sinking. Aldrin called the numbers ' +
        'out to Armstrong, who could keep his eyes on the window. The small light beside them glowed blue as ' +
        'soon as one of the long probes on the feet touched the ground. Then Aldrin called: "Contact light!"',
    },
    computer: {
      title: 'The guidance computer',
      text:
        'On this keyboard the crew talked to the computer, in numbers: a verb for what it should do, a noun ' +
        'for what to do it with. It flew most of the landing itself. The number for the scale in the window ' +
        'appeared here. And here, during the descent, came the 1202 alarm: the computer was overloaded, ' +
        'dropped what was less important, and flew on.',
    },
    abort: {
      title: 'The abort buttons',
      text:
        'Two buttons for an emergency. "Abort" broke off the landing and took the whole lander back to orbit ' +
        'on the descent engine. "Abort Stage" went further: the lower half was cut loose and the ascent ' +
        'engine fired. That button lies under a cover, so that nobody presses it by mistake. Armstrong and ' +
        'Aldrin needed neither.',
    },
    engine: {
      title: 'Engine armed, start, stop',
      text:
        'First the small switch: it armed either the descent or the ascent engine. Only then could the engine ' +
        'be lit, normally by the computer. The start button did it by hand. The stop button shut the engine ' +
        'down, right after touchdown. Aldrin had a stop button of his own.',
    },
    warningLights: {
      title: 'The warning lights',
      text:
        'High up, where one saw them at once: two fields of lights, one for every important system. On the ' +
        'left are the warnings that called for action immediately, on the right the cautions that left a ' +
        'little time. An alarm sounded as well. So the crew knew at a glance what was wrong: power, oxygen, ' +
        'propellant, radar or computer.',
    },
    breakers: {
      title: 'Circuit breakers - and a felt-tip pen',
      text:
        'Rows of circuit breakers cover both side walls. Pushed in, they give a device power; pulled out, ' +
        'they switch it off. The small frame shows the most famous one: it powered the arming of the ascent ' +
        'engine. After the moonwalk its knob was found broken off, probably by Aldrin’s backpack. Before ' +
        'liftoff Aldrin pushed it in with a felt-tip pen.',
    },
    telescope: {
      title: 'The star telescope',
      text:
        'Through this telescope they looked at the stars. They sighted on known stars, and from that the ' +
        'computer worked out how the lander lay in space. In this way the navigation was lined up anew before ' +
        'the descent and before the liftoff.',
    },
    hoses: {
      title: 'The suit hoses',
      text:
        'The spacesuits were connected to these hoses. Fresh, cooled oxygen flowed in through them, and the ' +
        'used air came back. So that the two would not float away in weightlessness, cables pulled them ' +
        'gently down at the hips, and Velcro held their boots to the floor.',
    },
    oxygen: {
      title: 'Oxygen',
      text:
        'With these rotary valves the crew chose which tank the oxygen came from: the large one in the ' +
        'descent stage or one of the two small ones in the ascent stage. Other valves set the pressure in the ' +
        'suits, filled the cabin again and topped up the backpacks. They breathed pure oxygen at about a ' +
        'third of the air pressure on Earth.',
    },
    air: {
      title: 'Clean air',
      text:
        'Breathing out gives off carbon dioxide, and too much of it is poisonous. These two containers held ' +
        'cartridges of lithium hydroxide, which binds carbon dioxide. The air from the suits passed through ' +
        'and came back clean. One cartridge was in use, the second stood by as a spare.',
    },
    water: {
      title: 'Water and food',
      text:
        'Water came from a kind of pistol on a hose. It was three things in one: drinking bottle, kitchen and ' +
        'fire extinguisher. There was no hot water in Eagle. The food was dried and packed in bags, red for ' +
        'breakfast, white for lunch, blue for snacks. One squirted water in, kneaded it for three minutes and ' +
        'squeezed the food into the mouth. The valves beside it shared out the water, also for cooling the ' +
        'equipment.',
    },
    toilet: {
      title: 'The toilet that was not there',
      text:
        'Eagle had no toilet. A container inside the suit collected urine. From there it could be led through ' +
        'a hose into a bag that hung here behind the commander, because nothing was to get outside on the ' +
        'Moon. For everything else there were plastic bags with something to kill germs. One stuck them on, ' +
        'sealed them afterwards, kneaded them and stowed them away.',
    },
    sleep: {
      title: 'Sleeping',
      text:
        'There were no beds either. Armstrong lay on this round cover, with the ascent engine underneath, and ' +
        'hung his legs in a loop made from a strap. Aldrin curled up on the floor at the front. It was cold ' +
        'and noisy, and light came through the window shades. Neither of them slept much.',
    },
    backpack: {
      title: 'Backpack and storage',
      text:
        'This backpack turned the spacesuit into a small spacecraft of its own. It supplied oxygen, cooling ' +
        'water and radio. There were two on board. After the moonwalk the two men threw them out of the hatch ' +
        'to save weight. The bags beside it held what one needed close at hand.',
    },
    forwardHatch: {
      title: 'The hatch to the Moon',
      text:
        'Through this hatch they went out: backwards, on their knees, feet first onto the small porch in ' +
        'front of the ladder. It opens inwards. As long as there is air in the cabin, the pressure holds it ' +
        'firmly shut. So before going out, the air had to be let out through a valve.',
    },
    overheadHatch: {
      title: 'The hatch to Columbia',
      text:
        'The second hatch is in the ceiling. Here Eagle and Columbia were docked, and one floated from one ' +
        'spacecraft to the other through the tunnel above. This is the way Armstrong and Aldrin came aboard, ' +
        'and the way they left Eagle again, with the Moon rocks in their luggage.',
    },
  },
  frames: {
    windowScale: 'Landing scale',
    attitudeController: 'Turning',
    thrustController: 'Moving and thrust',
    attitudeBall: 'Attitude ball',
    tapeMeter: 'Height and descent rate',
    contactLight: 'Ground contact',
    computer: 'Guidance computer',
    abort: 'Abort',
    abortStage: 'Abort and separate',
    engineArm: 'Arm the engine',
    engineStart: 'Start',
    engineStop: 'Stop',
    warningLights: 'Warning lights',
    breakers: 'Circuit breakers',
    engineArmBreaker: 'The broken one',
    telescope: 'Star telescope',
    hoses: 'Suit hoses',
    oxygenValves: 'Oxygen',
    canisters: 'Air cleaning',
    waterGun: 'Water pistol',
    waterValves: 'Water valves',
    rearBags: 'Bags',
    engineCover: "Armstrong's bed",
    backpack: 'Backpack',
    forwardHatch: 'Hatch to the outside',
    overheadHatch: 'Hatch to Columbia',
    wasteArea: 'The urine system was here',
  },
}
