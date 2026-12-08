  // The atomic city: a fifties future of googie towers and diners, until the bombs fall
  // (`blast`) and it's the aftermath.
  biome('atomic', {
    weight: 1,
    far: 'none', mid: 'none', band: 'suburb', hills: 'googie', near: 'none', nearer: 'diner', side: 'picket',
    fore: 'tufts', rail: 'rail', verge: 'grass', lamps: true, clouds: 0.8,
    tint: [8, 6, -6],
    sign: 'ATOMIC CITY',
    pieces: {fires: [0.5, 0.62, 0.76, 0.9]},
    skyline: 'atomTowers', skylineRuined: 'ruins',
    traffic: 'atoms',
    parts: {blast: {into: 'aftermath'}},
  });
