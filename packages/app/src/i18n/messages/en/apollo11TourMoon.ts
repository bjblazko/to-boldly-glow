import type { StationText } from './missions'

// The Apollo 11 tour's stations on the Moon after the first step (apollo11Tour.ts): the moonwalk
// told in three.
export const moonStations: Record<'moonwalk' | 'flag' | 'experiments', StationText> = {
  moonwalk: {
    title: 'Magnificent desolation',
    text:
      'Twenty minutes after Armstrong, Aldrin comes down the ladder, Armstrong photographing him from below. ' +
      'Aldrin looks round: “Magnificent desolation.” The two try out how to move in a sixth of Earth’s ' +
      'gravity: a lope goes better than steps, leaning the way they want to go, and stopping takes a few ' +
      'steps. Armstrong reads out the plaque on Eagle’s leg: “Here men from the planet Earth first set foot ' +
      'upon the Moon, July 1969 A.D. We came in peace for all mankind.” Then he carries the television ' +
      'camera out on its cable, so that the world can see them both.',
    caption: 'Buzz Aldrin walks beside Eagle’s leg, photographed by Neil Armstrong.',
    facts: [
      { label: 'Aldrin on the Moon', value: '109 h 43 min' },
      { label: 'Plaque signed by', value: 'the crew and President Nixon' },
      { label: 'Gravity', value: 'a sixth of Earth’s' },
    ],
  },
  flag: {
    title: 'The flag and the President',
    text:
      'Aldrin hangs a sheet of aluminium foil on a staff toward the Sun: it catches particles of the solar ' +
      'wind and goes home with them. Then the two push the flag’s staff into the ground - barely 20 ' +
      'centimetres, the ground is harder below than it looks - and pull out the crossbar that holds the ' +
      'cloth out where no air moves it. Aldrin salutes. President Nixon calls from the White House: “For ' +
      'one priceless moment in the whole history of man, all the people on this Earth are truly one.” ' +
      'Afterwards Aldrin shows the camera how to run, turn and hop on the Moon.',
    caption: 'Buzz Aldrin beside the flag, photographed by Neil Armstrong; Eagle on the left.',
    facts: [
      { label: 'Flag', value: '90 × 150 cm' },
      { label: 'Solar wind sheet out', value: '77 min' },
      { label: 'The President’s call', value: 'about 2 min' },
    ],
  },
  experiments: {
    title: 'Experiments on the Moon',
    text:
      'Then the science. Aldrin carries out a seismometer powered by two solar panels, to listen for ' +
      'moonquakes and meteorites striking. Armstrong sets up a mirror of a hundred prisms that sends laser ' +
      'light from Earth straight back - it still does, measuring the distance to the Moon to within ' +
      'centimetres. In between they take photographs, drive two core tubes into the ground and fill boxes ' +
      'with rock and dust. Armstrong’s longest walk takes him 60 metres from Eagle, to a crater 33 metres ' +
      'across. After two and a half hours they climb back in.',
    caption: 'Buzz Aldrin by the seismometer, the laser mirror beyond it, the flag and Eagle behind; photographed by Neil Armstrong.',
    facts: [
      { label: 'Outside', value: '2 h 31 min' },
      { label: 'Rock and dust', value: '21.55 kg' },
      { label: 'Laser mirror', value: '100 prisms' },
    ],
  },
}
