  // The coast: islands, the sea (its glitter: a `sea` band), headlands, a lighthouse, gulls.
  biome('coast', {
    weight: 1,
    far: 'islands', mid: 'none', band: 'sea', hills: 'headlands', near: 'none', nearer: 'lighthouse', side: 'clifftop',
    fore: 'stones', rail: 'rail', verge: 'grass', clouds: 1.2,
    tint: [-8, 8, 16],
    sign: 'COAST ROAD',
    pieces: {tunnel: {at: 0.45, through: 'cliff'}},
    parts: {birds: 'gulls'},
    glitchAlt: true,
  });
