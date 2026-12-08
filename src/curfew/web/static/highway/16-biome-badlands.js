  // The badlands: a megacity of adverts, a wind farm, stalls, a bridge, gangs, neon dashes.
  biome('badlands', {
    weight: 1,
    far: 'mesas', mid: 'dunes', band: 'salt', hills: 'dunes', near: 'none', nearer: 'stalls', side: 'chainlink',
    fore: 'scrub', rail: 'posts', verge: 'sandDark', clouds: 0.3,
    tint: [30, -8, 14],
    sign: 'THE BADLANDS', road: 'neon',
    pieces: {bridge: 0.6},
    skyline: 'megacity',
    traffic: 'gangs',
    rough: 0.35, dust: 0.4,
    parts: {adverts: true, mills: true},
    glitchAlt: true,
  });
