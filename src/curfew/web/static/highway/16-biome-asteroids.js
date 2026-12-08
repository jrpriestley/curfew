  // The asteroid field: rocks falling on a city (`impacts`), which is left in ruins.
  biome('asteroids', {
    weight: 1,
    far: 'none', mid: 'none', band: 'scorched', hills: 'none', near: 'none', nearer: 'rocks', side: 'junk',
    fore: 'debris', rail: 'broken', verge: 'ash', clouds: 0.5,
    tint: [16, -10, -6],
    sign: 'ASTEROID FIELD', signs: 'worn', worn: true, ruin: true,
    pieces: {fires: [0.15, 0.4, 0.65, 0.85]},
    skyline: 'towers', skylineRuined: 'towersHit',
    traffic: null, planes: null,
    rough: 0.9, dust: 0.7,
    parts: {impacts: true},
  });
