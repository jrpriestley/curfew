  // The country: mountains, fields, woods and hedges; birds by day, a train alongside.
  biome('country', {
    weight: 1,
    far: 'mountains', mid: 'ridges', band: 'fields', hills: 'downs', near: 'woods', nearer: 'copse', side: 'hedge',
    fore: 'tufts', rail: 'rail', verge: 'grass', clouds: 1,
    sign: 'WELCOME TO THE COUNTRY',
    pieces: {tunnel: {at: 0.45, through: 'hill'}, station: 0.78},
    parts: {birds: 'birds', train: true},
    glitchAlt: true,
  });
