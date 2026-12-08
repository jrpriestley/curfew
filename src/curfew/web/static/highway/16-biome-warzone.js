  // The warzone: a city of dark towers, great laser guns, gunships, searchlights, sandbags.
  biome('warzone', {
    title: 'Future Warzone',
    weight: 1,
    far: 'none', mid: 'none', band: 'scorched', hills: 'bunkers', near: 'none', nearer: 'none', side: 'sandbags',
    fore: 'debris', rail: 'broken', verge: 'ash', clouds: 0.7,
    tint: [-26, -20, -2],
    sign: 'CONFLICT ZONE', signs: 'worn', worn: true, ruin: true,
    pieces: {fires: [0.15, 0.4, 0.65, 0.85]},
    skyline: 'warTowers',
    traffic: null, planes: null,
    rough: 1, dust: 0.8,
    sound: 'war',
    parts: {guns: true, gunships: true, searchlights: true},
  });
