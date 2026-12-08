  // The city: a skyline, towers and shops, lamps, taxis among the traffic, a billboard.
  biome('city', {
    weight: 1,
    far: 'skyline', mid: 'skyline', band: 'sprawl', hills: 'towers', near: 'towers', nearer: 'blocks', side: 'shops',
    fore: 'bollards', rail: 'barrier', verge: 'pavement', lamps: true, clouds: 0.8,
    tint: [-8, -4, -8],
    sign: 'CITY LIMITS', signs: 'billboard',
    pieces: {overpasses: [0.3, 0.7]},
    traffic: 'cabs',
    glitchAlt: true,
  });
