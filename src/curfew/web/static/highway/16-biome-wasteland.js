  // The wasteland: ruins, wrecks and junk, smoke over the horizon, small fires, raiders.
  biome('wasteland', {
    weight: 1,
    far: 'mesas', mid: 'dunes', band: 'wastes', hills: 'deadTowers', near: 'ruins', nearer: 'wrecks', side: 'junk',
    fore: 'debris', rail: 'broken', verge: 'dustDark', clouds: 0.35,
    tint: [38, 2, -36],
    sign: 'THE WASTELAND', signs: 'worn', worn: true, ruin: true,
    pieces: {fires: [0.1, 0.26, 0.4, 0.55, 0.71, 0.88]},
    skyline: 'ruins',
    traffic: 'wasted',
    rough: 0.85, dust: 1,
    parts: {plumes: true, blazes: true},
    glitchAlt: true,
  });
