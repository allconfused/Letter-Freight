// A carry route reuses the first outbound parcel as its next inbound word.
export const shifts = [
  {
    name: 'The Morning Run',
    routes: [
      { station: 'Harbor', inbound: ['COAT', 'BELL'], outbound: ['BOAT', 'CELL'], clues: ['A small vessel', 'A tiny unit of life'] },
      { station: 'Junction', inbound: ['RING', 'WASH'], outbound: ['WING', 'RASH'], clues: ['A bird’s flight surface', 'An itchy skin reaction'] },
      { station: 'Orchard', inbound: [null, 'SAND'], outbound: ['SING', 'WAND'], clues: ['Carry a tune', 'A magician’s stick'] },
      { station: 'Foundry', inbound: ['CROWN', 'GLOVE'], outbound: ['GROWN', 'CLOVE'], clues: ['Fully developed', 'One piece of a garlic bulb'] },
      { station: 'Terminus', inbound: [null, 'FATE'], outbound: ['FROWN', 'GATE'], clues: ['A look of displeasure', 'A hinged barrier'] },
    ],
  },
  {
    name: 'The Twilight Run',
    routes: [
      { station: 'Harbor', inbound: ['COLD', 'BELL'], outbound: ['BOLD', 'CELL'], clues: ['Daring and confident', 'A tiny unit of life'] },
      { station: 'Junction', inbound: [null, 'MEND'], outbound: ['MOLD', 'BEND'], clues: ['A form for a casting', 'A curve in the road'] },
      { station: 'Orchard', inbound: ['SALT', 'WIRE'], outbound: ['SILT', 'WARE'], clues: ['Fine river sediment', 'An article sold by a merchant'] },
      { station: 'Foundry', inbound: [null, 'TAME'], outbound: ['TILT', 'SAME'], clues: ['Lean to one side', 'Identical'] },
      { station: 'Terminus', inbound: ['BEAST', 'SOWER'], outbound: ['BOAST', 'SEWER'], clues: ['Brag', 'An underground drain'] },
    ],
  },
];
