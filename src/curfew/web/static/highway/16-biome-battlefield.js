  // The battlefield: a front of every war at once, its far places too (53-fronts). Mud,
  // trenches, wire; tanks, balloons, biplanes and jets; by night flares and searchlights; a
  // legion marching, squads of today's infantry, a three-legged walker, a roaming white
  // sphere that hunts the infantry, a beam from orbit that burns the legion, now
  // and then Stalingrad's fountain (66-front). On the road, Challengers.
  biome('battlefield', {
    weight: 1,
    far: 'none', mid: 'none', band: 'mud', hills: 'front', near: 'stumps', nearer: 'trenches', side: 'wire',
    fore: 'helmets', rail: 'broken', verge: 'mudDark', clouds: 0.9,
    tint: [22, 6, -26], skyline: 'fronts',
    sign: 'THE FRONT', signs: 'worn', worn: true, ruin: true,
    pieces: {fires: [0.25, 0.55, 0.8]},
    traffic: 'armour', planes: null,
    rough: 0.8, dust: 0.5,
    sound: 'front',
    parts: {
      tanks: true, balloons: true, warbirds: true, flares: true, plumes: true, searchlights: {night: true},
      legion: true, infantry: true, walker: true, sphere: true, orbital: true, fountain: true,
    },
  });
