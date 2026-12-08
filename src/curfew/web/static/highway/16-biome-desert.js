  // The desert: mesas, dunes, buttes and cacti.
  biome('desert', {
    weight: 1,
    far: 'mesas', mid: 'dunes', band: 'sands', hills: 'buttes', near: 'dunes', nearer: 'rocks', side: 'cacti',
    fore: 'scrub', rail: 'posts', verge: 'sandDark', clouds: 0.2,
    tint: [24, 12, -24],
    sign: 'ENTERING THE DESERT',
    pieces: {station: 0.78},
    rough: 0.2, dust: 0.4,
    glitchAlt: true,
  });
