  // ---------------------------------------------------------- the battlefield --
  // A front of every war at once: tanks of three of them rolling across the middle distance
  // (at the hills' rate), now and then firing; observation balloons on their tethers far
  // off; biplanes droning over and jets tearing past; by night star shells drifting down.
  // Its ground, trenches and wire are kinds (mud, front, stumps, trenches, wire).

  // The first war's tank as a wreck's outline (20-kinds): a lozenge with its track running
  // all the way round, nose high. Its foot at 0, facing +x, 26 long.
  function lozenge(p) {
    p.beginPath();
    p.moveTo(-12, 0);
    p.lineTo(8, 0);
    p.lineTo(13, -6);
    p.lineTo(11, -10);
    p.lineTo(-9, -10);
    p.lineTo(-13, -5);
    p.closePath();
  }

  var tanks = [], tankDue = 0.5, TANK_RATE = 0.16, TANK_KINDS = ['markFour', 'sherman', 'challenger'];
  // Each kind is drawn as the road's are (13.5 units a metre: the Challenger is the road's,
  // 70-cars) and shrunk to TANK_SCALE: its drawer, hull length, paint, where its gun fires
  // from and its exhaust (from its back and foot).
  var TANK_SIZE = 1.3, TANK_SCALE = 0.3 / TANK_SIZE;
  var TANK_SPECS = {
    markFour: {draw: markFour, hull: 108, paint: [120, 102, 72], muzzle: [84, 17.6], exhaust: 32},
    sherman: {draw: sherman, hull: 78, paint: [92, 94, 58], muzzle: [78, 30], exhaust: 26},
    challenger: {draw: challenger, hull: 112, paint: [86, 96, 64], muzzle: [158, 26.6], exhaust: 22},
  };
  function drawTanks(time, seconds) {
    var layer = odometer * TANK_RATE, dim = light.night * 0.92, t = time / 1000, edge = layer + cols + 40;
    if ((tankDue -= seconds) <= 0) {
      tankDue = 3 + Math.random() * 6;
      if (tanks.length < 3 && has(biomeAt(edge, TANK_RATE), 'tanks')) {
        tanks.push({
          pos: edge, way: Math.random() < 0.5 ? -1 : 1, kind: TANK_KINDS[Math.floor(Math.random() * 3)],
          speed: 2 + Math.random() * 3, rolled: 0, fire: 2 + Math.random() * 6, recoil: 0, lane: Math.random(), seed: Math.random(),
        });
      }
    }
    tanks = tanks.filter(function (tank) { return tank.pos - layer > -60 && tank.pos - layer < cols + 80; });
    tanks.forEach(function (tank) {
      // It stops at its biome's edge rather than roll on into the next.
      var step = has(biomeAt(tank.pos + tank.way * 30, TANK_RATE), 'tanks') ? tank.way * tank.speed * seconds : 0;
      tank.pos += step;
      tank.rolled += Math.abs(step);
      var x = tank.pos - layer, foot = RT - 2 - tank.lane * 4;
      tank.recoil = Math.max(0, tank.recoil - seconds * 2.5);
      if ((tank.fire -= seconds) <= 0) {
        tank.fire = 5 + Math.random() * 9;
        if (x > 10 && x < cols - 10) {
          tank.recoil = 1;
          if (flow.sound) {
            flow.sound.shot('cannon', 0.3 * heardAt(x), 0, x / cols * 2 - 1);
          }
          smallFlash = Math.max(smallFlash, 0.04);
        }
      }
      drawTank(tank, x, foot, dim, t);
    });
  }
  function drawTank(tank, x, foot, dim, t) {
    var spec = TANK_SPECS[tank.kind], size = TANK_SCALE * TANK_SIZE, half = spec.hull / 2 * size;
    var smoke = smokeColour(blend([64, 60, 56], [12, 12, 16], dim));
    for (var s = 0; s < 3; s += 1) {
      var age = (t * 0.7 + s / 3 + tank.seed) % 1;
      glow(x - tank.way * (half + age * 6), foot - spec.exhaust * size - age * 10, 1.5 + age * 4, smoke, 0.35 * (1 - age));
    }
    ctx.save();
    ctx.translate(x, foot);
    ctx.scale(tank.way * size, size);
    ctx.rotate(Math.sin(tank.rolled * 0.25 + tank.seed * 9) * 0.025);
    tankRecoil = tank.recoil;
    var paint = tank.kind === 'challenger' && tank.seed > 0.5 ? [178, 160, 116] : spec.paint;
    spec.draw(ctx, -spec.hull / 2, 0, blend(paint, [12, 12, 16], dim), tank.rolled / size / 5);
    tankRecoil = 0;
    ctx.restore();
    var mx = x + tank.way * (spec.muzzle[0] - spec.hull / 2) * size, my = foot - spec.muzzle[1] * size;
    if (tank.recoil > 0.6) {
      ctx.globalCompositeOperation = 'lighter';
      glow(mx + tank.way * 2, my, 7 * tank.recoil, [255, 200, 120], tank.recoil);
      ctx.globalCompositeOperation = 'source-over';
    }
    if (tank.recoil > 0) {
      glow(mx + tank.way * (4 + (1 - tank.recoil) * 6), my - (1 - tank.recoil) * 4,
        3 + (1 - tank.recoil) * 7, smokeColour(blend([150, 146, 140], [26, 26, 30], dim)), 0.6 * tank.recoil);
    }
  }
  // A track's links round a closed run of points (`loop`, its bottom run going forward
  // along it): each a tread plate, those on the ground lying still as it rolls over them.
  function loopLinks(p, loop, travel, pitch, size, colour) {
    var lengths = [], whole = 0;
    for (var i = 0; i < loop.length; i += 1) {
      var a = loop[i], b = loop[(i + 1) % loop.length], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      lengths.push(long);
      whole += long;
    }
    var start = ((-travel % pitch) + pitch) % pitch;
    p.fillStyle = colour;
    for (var d = start, at = 0, run = 0; d < whole; d += pitch) {
      while (run + lengths[at] < d) {
        run += lengths[at];
        at += 1;
      }
      var from = loop[at], to = loop[(at + 1) % loop.length], f = (d - run) / lengths[at];
      var angle = Math.atan2(to[1] - from[1], to[0] - from[0]);
      p.save();
      p.translate(from[0] + (to[0] - from[0]) * f, from[1] + (to[1] - from[1]) * f);
      p.rotate(angle);
      p.fillRect(-size * 0.3, -size / 2, size * 0.6, size);
      p.restore();
    }
  }
  // Points round an arc, for a loop: centre, radius, from and to (radians, the way it runs).
  function arcPoints(cx, cy, r, from, to, steps) {
    var points = [];
    for (var i = 0; i <= steps; i += 1) {
      var a = from + (to - from) * i / steps;
      points.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    return points;
  }

  // The first war's tank, a British Mark IV, at the cars' scale (13.5 units a metre): 8 m
  // long, 2.5 m high. Its track runs right round the rhomboid hull, the front horn high to
  // climb out of shell holes; on its side the sponson with its six-pounder, a door behind;
  // the driver's cab on the front of the roof; the unditching beam on its rails and the
  // exhaust along the top; rivets everywhere. Its foot at `ground`, its back at x.
  var MARK_IV_G = 34;
  var MARK_IV_LOOP = [[28, 33.5], [72, 33.5], [96, 21]].concat(arcPoints(100, 10, 8, 1.1, -1.57, 7))
    .concat([[26, 2]]).concat(arcPoints(24, 10, 8, -1.8, -2.9, 3)).concat([[14, 20], [20, 28]]);
  var MARK_IV_SIDE = new Path2D();
  MARK_IV_LOOP.forEach(function (point, i) {
    // The side plate inside the track: the loop drawn in toward its middle.
    var px = 60 + (point[0] - 60) * 0.93, py = 18 + (point[1] - 18) * 0.8;
    MARK_IV_SIDE[i ? 'lineTo' : 'moveTo'](px, py);
  });
  MARK_IV_SIDE.closePath();
  function markFour(p, x, ground, paint, turn) {
    var travel = turn * 5, dark = css(blend(paint, [10, 8, 4], 0.6)), deep = css(blend(paint, [0, 0, 0], 0.75));
    p.save();
    p.translate(x, ground - MARK_IV_G);
    // The track round it all: its band, then its plates moving round.
    p.strokeStyle = '#26241e';
    p.lineWidth = 3.4;
    p.lineJoin = 'round';
    p.beginPath();
    MARK_IV_LOOP.forEach(function (point, i) { p[i ? 'lineTo' : 'moveTo'](point[0], point[1] - 1.5); });
    p.closePath();
    p.stroke();
    p.lineJoin = 'miter';
    loopLinks(p, MARK_IV_LOOP.map(function (point) { return [point[0], point[1] - 1.5]; }), travel, 3.2, 3.6, '#121210');
    // The exhaust's pipe and the beam's rails along the roof, the beam on them.
    rect(p, 30, -2.2, 30, 1.4, deep);
    rect(p, 32, -0.9, 60, 0.8, dark);
    rect(p, 42, -4.6, 22, 2.6, css(blend([120, 84, 48], [12, 12, 16], 0.4)));
    p.fillStyle = vertical(p, 3, 32, [[0, css(blend(paint, [255, 255, 255], 0.15))], [1, css(blend(paint, [0, 0, 0], 0.2))]]);
    p.fill(MARK_IV_SIDE);
    // The driver's cab, its slits; the sponson and its gun; the door behind it.
    rect(p, 80, -3.6, 13, 6, css(paint));
    rect(p, 80, -3.6, 13, 0.8, css(blend(paint, [255, 255, 255], 0.2)));
    rect(p, 84, -1.6, 6, 0.7, deep);
    var back = tankRecoil * 3;
    rect(p, 72 - back, 15.4, 12, 1.8, dark);
    rect(p, 82 - back, 15.1, 2, 2.4, dark);
    p.fillStyle = css(blend(paint, [0, 0, 0], 0.1));
    p.beginPath();
    p.moveTo(48, 10);
    p.lineTo(70, 10);
    p.lineTo(74, 14);
    p.lineTo(74, 20);
    p.lineTo(68, 25);
    p.lineTo(50, 25);
    p.lineTo(46, 20);
    p.closePath();
    p.fill();
    circle(p, 72.5, 16.3, 2.2, dark);
    rect(p, 51, 13, 6, 9, dark);
    rect(p, 51.6, 13.6, 4.8, 7.8, css(blend(paint, [0, 0, 0], 0.25)));
    // Rivets along its plates' edges.
    for (var r = 22; r < 98; r += 3) {
      rect(p, r, 5.4, 0.45, 0.45, 'rgba(255, 255, 255, 0.25)');
      rect(p, r, 29.4, 0.45, 0.45, 'rgba(0, 0, 0, 0.3)');
    }
    p.strokeStyle = 'rgba(0, 0, 0, 0.3)';
    p.lineWidth = 0.3;
    p.beginPath();
    [32, 42, 80, 90].forEach(function (seam) { segment(p, seam, 5, seam, 30); });
    p.stroke();
    p.restore();
  }

  // The second war's tank, an American Sherman, at the same scale: 5.8 m long, 2.7 m high.
  // Three bogies a side, each two road wheels on their springs and a return roller on top;
  // the drive sprocket at the front, the idler behind; the high hull with its sloped glacis
  // and rounded nose, the driver's hoods on it; the cast turret, round, its short 75 mm gun
  // in its mantlet, the machine gun on the roof; the white star on the side.
  var SHERMAN_G = 37, SHERMAN_BOGIES = [18, 38, 58], SHERMAN_SPROCKET = [73, 30, 4.2], SHERMAN_IDLER = [6, 31, 3.6];
  var SHERMAN_HULL = traced([['M', 1.5, 13], ['L', 2, 11.4], ['L', 56, 11.4], ['L', 74, 19.6], ['Q', 78.6, 21.6, 77, 24.6],
    ['L', 72, 25.4], ['L', 3, 25.4]]);
  var SHERMAN_TURRET = traced([['M', 23, 11.4], ['Q', 19.6, 9, 22.6, 4.6], ['Q', 26, 1.2, 36, 1], ['Q', 47.6, 1, 50.6, 5.6],
    ['L', 51, 9.6], ['L', 47, 11.4]]);
  function sherman(p, x, ground, paint, turn) {
    var travel = turn * 5, G = SHERMAN_G, dark = css(blend(paint, [10, 10, 4], 0.6)), deep = css(blend(paint, [0, 0, 0], 0.75));
    var s = SHERMAN_SPROCKET, d = SHERMAN_IDLER;
    p.save();
    p.translate(x, ground - G);
    // The track: along the ground, up round the sprocket, back over the return rollers,
    // down round the idler.
    var loop = [[8, G - 0.6], [68, G - 0.6]].concat(arcPoints(s[0], s[1], s[2] + 0.6, 1.9, -1.57, 5))
      .concat([[56, 24.6], [20, 24.6]]).concat(arcPoints(d[0], d[1], d[2] + 0.6, -1.57, -4.4, 5));
    p.strokeStyle = '#26241e';
    p.lineWidth = 1.2;
    p.lineJoin = 'round';
    p.beginPath();
    loop.forEach(function (point, i) { p[i ? 'lineTo' : 'moveTo'](point[0], point[1]); });
    p.closePath();
    p.stroke();
    p.lineJoin = 'miter';
    loopLinks(p, loop, travel, 1.9, 1.3, '#121210');
    tankWheel(p, s[0], s[1], s[2], travel, 10, true);
    tankWheel(p, d[0], d[1], d[2], travel, 5, false);
    SHERMAN_BOGIES.forEach(function (b) {
      tankWheel(p, b - 5, G - 3.9, 3.4, travel, 5, false);
      tankWheel(p, b + 5, G - 3.9, 3.4, travel, 5, false);
      // The bogie's frame and spring between its wheels, the return roller on top.
      rect(p, b - 4, G - 9, 8, 4.4, deep);
      rect(p, b - 1.4, G - 8.2, 2.8, 3.4, dark);
      circle(p, b + 1.6, G - 10.6, 1.3, '#3a3830');
    });
    p.fillStyle = gloss(p, 11.4, 25.4, paint);
    p.fill(SHERMAN_HULL);
    // The driver's hoods, the headlight's guard, the tools on the side.
    rect(p, 60, 12.4, 4, 2.4, css(paint));
    rect(p, 65, 14.6, 4, 2.4, css(paint));
    rect(p, 74, 20, 1.6, 1.4, deep);
    p.strokeStyle = deep;
    p.lineWidth = 0.4;
    p.beginPath();
    segment(p, 6, 14.4, 22, 14.4);
    segment(p, 48, 14.2, 58, 14.2);
    p.stroke();
    rect(p, 2, 23.4, 70, 0.6, 'rgba(0, 0, 0, 0.25)');
    whiteStar(p, 36, 18.6, 3.2, css(blend([236, 236, 230], paint, 0.25)));
    // The gun in its mantlet, slammed back as it fires; the turret over it.
    var back = tankRecoil * 3;
    rect(p, 50 - back, 6.4, 28, 1.5, dark);
    rect(p, 76.4 - back, 6.1, 1.8, 2.1, dark);
    rect(p, 49, 4.6, 4, 5.4, css(blend(paint, [0, 0, 0], 0.2)));
    p.fillStyle = gloss(p, 1, 11.4, paint);
    p.fill(SHERMAN_TURRET);
    rect(p, 28, -0.6, 6, 1.8, css(paint));
    p.strokeStyle = deep;
    p.lineWidth = 0.45;
    p.beginPath();
    segment(p, 30, -0.4, 38, -1.4);
    p.stroke();
    p.restore();
  }
  function whiteStar(p, cx, cy, r, colour) {
    p.fillStyle = colour;
    p.beginPath();
    for (var i = 0; i < 10; i += 1) {
      var a = -Math.PI / 2 + i * Math.PI / 5, reach = i % 2 ? r * 0.4 : r;
      p[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * reach, cy + Math.sin(a) * reach);
    }
    p.closePath();
    p.fill();
  }

  // Observation balloons, far off over the front, swaying a little on their tethers.
  function drawBalloons(time) {
    var rate = RISE_RATE, layer = odometer * rate, t = time / 1000, dim = light.night * 0.92;
    var skin = css(blend([176, 166, 136], [26, 26, 32], dim)), shade = css(blend([126, 118, 96], [16, 16, 22], dim));
    var line = css(blend([70, 70, 74], [14, 14, 20], dim), 0.7);
    for (var m = Math.floor((layer - 40) / 260); m <= Math.floor((layer + cols + 40) / 260); m += 1) {
      var seed = seeded(m * 7919 + 131)(), at = m * 260 + seed * 150;
      if (seed > 0.55 || !has(biomeAt(at, rate), 'balloons')) {
        continue;
      }
      var x = at - layer + Math.sin(t * 0.3 + seed * 7) * 1.5, y = 30 + seed * 50 + Math.sin(t * 0.5 + seed * 3), ground = RT - 70;
      ctx.strokeStyle = line;
      ctx.lineWidth = 0.3;
      ctx.beginPath();
      ctx.moveTo(x, y + 6);
      ctx.quadraticCurveTo(x - 3, (y + ground) / 2, x - 2 + seed * 4, ground);
      ctx.moveTo(x - 3, y + 2);
      ctx.lineTo(x - 0.6, y + 5);
      ctx.moveTo(x + 3, y + 2);
      ctx.lineTo(x + 0.6, y + 5);
      ctx.stroke();
      ellipse(ctx, x - 8, y - 2.4, 2.4, 1.3, skin);
      ellipse(ctx, x - 8, y + 2.4, 2.4, 1.3, skin);
      ellipse(ctx, x, y, 9, 3.6, skin);
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.ellipse(x, y, 9, 3.6, 0, 0.15, Math.PI - 0.15);
      ctx.fill();
      rect(ctx, x - 0.8, y + 5, 1.6, 1.3, line);
    }
  }

  // Biplanes droning over, jets tearing past and leaving trails, now and then. Drawn over the
  // middle distance (90-frame's band), not with the sky: in front of the balloons, the smoke
  // and the far places, under the hills. A biplane the walker shoots (`shootDown`) burns,
  // dives and crashes on the mud there, an explosion and a crater (the beam's, smaller).
  var warbirds = [], warbirdDue = 2, TRAIL = 1.4;
  function shootDown(b, from) {
    b.down = {age: 0, vy: -4, ground: WALKER_FOOT + 4 + Math.random() * 12};
    b.smoke = [];
    if (flow.sound) {
      flow.sound.shot('bolt', 0.4 * heardAt(b.x), 0, b.x / cols * 2 - 1);
    }
  }
  // Down: nose down more and more, falling faster, trailing fire and smoke, till it hits.
  function falling(b, seconds) {
    var d = b.down;
    d.age += seconds;
    d.vy += 34 * seconds;
    b.y += d.vy * seconds;
    b.x += b.way * b.speed * 0.5 * seconds;
    var last = b.smoke[b.smoke.length - 1];
    if (!b.crashed && (!last || Math.hypot(b.x - last.x, b.y - last.y) > 1.5)) {
      b.smoke.push({x: b.x - b.way * 3, y: b.y, age: 0});
    }
    b.smoke.forEach(function (puff) { puff.age += seconds; puff.y -= 2 * seconds; });
    b.smoke = b.smoke.filter(function (puff) { return puff.age < 3; });
    if (!b.crashed && b.y >= d.ground) {
      b.crashed = true;
      var rate = bandRate(d.ground), at = b.x + odometer * rate;
      impact({rate: rate, at: at, y: d.ground, size: 0.8, depth: 0.5});
      scorches.push({at: at, rate: rate, y: d.ground, age: 0, size: 0.45});
      if (flow.sound) {
        flow.sound.shot('blast', 0.45 * heardAt(b.x), 0, b.x / cols * 2 - 1);
      }
    }
  }
  function drawSmoke(b, dim) {
    var smoke = smokeColour(blend([60, 56, 52], [16, 16, 20], dim));
    b.smoke.forEach(function (puff) {
      glow(puff.x, puff.y, 1.5 + puff.age * 3, smoke, 0.5 * (1 - puff.age / 3));
    });
  }
  function drawWarbirds(seconds, time) {
    var here = has(biomeAt(odometer + cols * 0.5, 1), 'warbirds'), dim = light.night * 0.8, t = time / 1000;
    if (here && (warbirdDue -= seconds) <= 0 && warbirds.length < 3) {
      warbirdDue = 4 + Math.random() * 9;
      var right = Math.random() < 0.5, jet = Math.random() < 0.45;
      warbirds.push({
        x: right ? cols + 30 : -30, y: jet ? 14 + Math.random() * 30 : 26 + Math.random() * 40, way: right ? -1 : 1, jet: jet,
        speed: jet ? 150 + Math.random() * 60 : 16 + Math.random() * 8, trail: [], seed: Math.random(),
      });
      if (jet && flow.sound) {
        flow.sound.shot('jet', 0.4, 0, right ? 0.6 : -0.6);
      }
    }
    warbirds = warbirds.filter(function (b) {
      return (b.x > -80 && b.x < cols + 80 && !b.crashed) || b.trail.length || (b.smoke && b.smoke.length);
    });
    warbirds.forEach(function (b) {
      if (b.down) {
        falling(b, seconds);
        drawSmoke(b, dim);
        if (b.crashed) {
          return;
        }
      } else {
        b.x += b.way * b.speed * seconds;
      }
      var y = b.y + (b.jet || b.down ? 0 : Math.sin(t * 1.3 + b.seed * 9) * 1.2);
      b.drawY = y;
      if (b.jet) {
        contrail(b, y, seconds, dim);
      }
      if (b.x > -40 && b.x < cols + 40) {
        ctx.save();
        ctx.translate(b.x, y);
        ctx.scale(b.way, 1);
        if (b.down) {
          ctx.rotate(Math.min(1.2, b.down.age * 0.8));
        }
        (b.jet ? jetFighter : biplane)(dim, t);
        ctx.restore();
        if (b.down) {
          ctx.globalCompositeOperation = 'lighter';
          glow(b.x, y, 3 + Math.sin(t * 30) * 0.5, [255, 140, 50], 0.8);
          ctx.globalCompositeOperation = 'source-over';
        }
      }
    });
  }
  // Its trail, by day, widening and fading behind it over TRAIL seconds: one stroke a
  // stretch of it, not a dab a frame (those overlapped into beads).
  function contrail(b, y, seconds, dim) {
    b.trail.forEach(function (bit) { bit.age += seconds; });
    b.trail = b.trail.filter(function (bit) { return bit.age < TRAIL; });
    var last = b.trail[b.trail.length - 1];
    if (b.x > -40 && b.x < cols + 40 && (!last || Math.abs(b.x - b.way * 10 - last.x) > 12)) {
      b.trail.push({x: b.x - b.way * 10, y: y, age: 0});
    }
    if (dim > 0.5 || b.trail.length < 2) {
      return;
    }
    for (var i = 1; i < b.trail.length; i += 1) {
      var bit = b.trail[i], before = b.trail[i - 1];
      ctx.strokeStyle = css([240, 242, 248], 0.45 * (1 - bit.age / TRAIL) * (1 - dim * 2));
      ctx.lineWidth = 0.8 + bit.age * 2;
      ctx.beginPath();
      ctx.moveTo(before.x, before.y);
      ctx.lineTo(bit.x, bit.y);
      ctx.stroke();
    }
  }
  // Facing +x: wings one over the other on struts, a propeller's blur, wheels under.
  function biplane(dim, t) {
    var cloth = css(blend([176, 152, 98], [16, 16, 22], dim)), dark = css(blend([70, 60, 44], [8, 8, 12], dim));
    ctx.fillStyle = cloth;
    ctx.beginPath();
    ctx.moveTo(6, -1);
    ctx.lineTo(6, 1);
    ctx.lineTo(-8, 0.2);
    ctx.lineTo(-8, -0.9);
    ctx.closePath();
    ctx.fill();
    rect(ctx, -2.5, -4, 6.5, 0.8, cloth);
    rect(ctx, -2, 0.8, 6, 0.7, cloth);
    rect(ctx, -9, -0.9, 3, 0.6, cloth);
    ctx.beginPath();
    ctx.moveTo(-8, -0.9);
    ctx.lineTo(-6.4, -0.9);
    ctx.lineTo(-8, -3.4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = dark;
    ctx.lineWidth = 0.3;
    ctx.beginPath();
    segment(ctx, -1.4, -3.2, -1.4, 0.8);
    segment(ctx, 3, -3.2, 3, 0.8);
    segment(ctx, 1.5, 1.5, 1, 3);
    segment(ctx, 2.5, 1.5, 3, 3);
    ctx.stroke();
    circle(ctx, 1, 3.2, 0.7, dark);
    circle(ctx, 3, 3.2, 0.7, dark);
    circle(ctx, 0.5, -1.5, 0.6, dark);
    ellipse(ctx, 6.6, 0, 0.4, 3 + Math.sin(t * 40) * 0.3, css(blend([90, 90, 90], [10, 10, 14], dim), 0.4));
  }
  // Facing +x: a long nose, a swept wing, a fin; its afterburner and, by night, its lights.
  function jetFighter(dim, t) {
    var skin = css(blend([136, 142, 152], [16, 16, 24], dim)), dark = css(blend([70, 76, 86], [8, 8, 14], dim));
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.moveTo(13, 0);
    ctx.lineTo(6, -1.3);
    ctx.lineTo(-9, -1.4);
    ctx.lineTo(-10, 0.7);
    ctx.lineTo(6, 0.9);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-6, -1.3);
    ctx.lineTo(-10, -1.4);
    ctx.lineTo(-11.2, -5.4);
    ctx.lineTo(-9.2, -5.4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(3, 0.3);
    ctx.lineTo(-6, 0.5);
    ctx.lineTo(-7.5, 2.2);
    ctx.lineTo(-4, 2.2);
    ctx.closePath();
    ctx.fill();
    ellipse(ctx, 5, -1.4, 2.4, 0.9, css(blend([40, 60, 80], [4, 6, 12], dim)));
    ctx.globalCompositeOperation = 'lighter';
    glow(-11, -0.3, 2.6 + Math.sin(t * 30) * 0.3, [255, 160, 80], 0.8);
    ctx.globalCompositeOperation = 'source-over';
    if (dim > 0.3 && Math.floor(t * 1.6) % 2) {
      circle(ctx, -1, -1.5, 0.5, '#ff4040');
      circle(ctx, -11, -5.4, 0.5, '#f0f0f0');
    }
  }

  // Star shells by night: a flare drifting down on its parachute, lighting the mud under it.
  var flares = [], flareDue = 1, FLARE_RATE = 0.1;
  function drawFlares(seconds) {
    var layer = odometer * FLARE_RATE, edge = layer + cols * (0.2 + 0.7 * Math.random());
    if (light.night > 0.3 && (flareDue -= seconds) <= 0) {
      flareDue = 2 + Math.random() * 5;
      if (flares.length < 3 && has(biomeAt(edge, FLARE_RATE), 'flares')) {
        flares.push({pos: edge, y: 20 + Math.random() * 30, age: 0, life: 7 + Math.random() * 4, sway: Math.random() * 9});
      }
    }
    flares = flares.filter(function (f) { return f.age < f.life; });
    ctx.globalCompositeOperation = 'lighter';
    flares.forEach(function (f) {
      f.age += seconds;
      var x = f.pos - layer + Math.sin(f.age * 0.8 + f.sway) * 2, y = f.y + f.age * 3.5;
      var bright = Math.min(1, f.age * 3, (f.life - f.age) / 1.5) * (0.85 + 0.15 * Math.sin(f.age * 31));
      glow(x, RT - 50, 50, [255, 236, 190], 0.18 * bright);
      glow(x, y, 12, [255, 240, 200], 0.6 * bright);
      circle(ctx, x, y, 0.8, css([255, 255, 240], bright));
    });
    ctx.globalCompositeOperation = 'source-over';
    flares.forEach(function (f) {
      var x = f.pos - layer + Math.sin(f.age * 0.8 + f.sway) * 2, y = f.y + f.age * 3.5;
      ctx.strokeStyle = 'rgba(40, 40, 46, 0.6)';
      ctx.lineWidth = 0.3;
      ctx.beginPath();
      ctx.arc(x, y - 5, 2.4, Math.PI, 0);
      segment(ctx, x - 2.4, y - 5, x, y - 1);
      segment(ctx, x + 2.4, y - 5, x, y - 1);
      ctx.stroke();
    });
  }
