  // The underworld: a blocky world of lava, fortresses, mine carts, embers and spirits.
  biome('underworld', {
    weight: 1,
    far: 'none', mid: 'none', band: 'lavaSea', hills: 'blockCliffs', near: 'none', nearer: 'blockRocks', side: 'blockWall',
    fore: 'cinders', rail: 'posts', verge: 'hellDark', clouds: 0,
    tint: [70, -40, -60],
    sign: 'THE UNDERWORLD', ruin: true,
    skyline: 'fortresses',
    traffic: null, planes: null,
    rough: 0.6,
    parts: {hellSky: true, spirits: true, carts: true},
  });
