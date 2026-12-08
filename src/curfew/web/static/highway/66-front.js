  // ---------------------------------------------------- the front's stranger ones --
  // More of the battlefield's every war at once, out over the mud: a legion of Rome marching
  // in its block, its standards before it; a walking machine on three tall legs, its eye
  // scanning; a white sphere roaming and bouncing; and, now and then, a beam from orbit
  // that finds its mark with a thin line, charges and burns it away, the legion too, leaving
  // a crater. Each is kept in its depth's own units (`at`, at its `rate`) so it scrolls with
  // the ground it's on (layerX, from the asteroid field).

  // ------------------------------------------------------------------- the legion --
  // A cohort in column, FILES long and RANKS deep, every man in step: the scutum's red, the
  // helmet's glint, the pilum on the shoulder. Before it the centurion with his crest across,
  // the vexillarius with the cohort's flag on its crossbar, the aquilifer with the eagle and
  // the cornicen with his horn round him. The men are drawn from a sprite a step (STRIDES of
  // them, remade as the light changes), so the TV draws a few hundred cheaply.
  var LEGION_FOOT = RT - 22, FILES = 40, RANKS = 8, MAN = 1.3, FILE_GAP = 1.9, RANK_RISE = 1.05, STRIDES = 4;
  var legion = null, legionDue = 4, legionSprites = {};
  function soldierSprite(stride, dim, way) {
    var key = stride + '|' + Math.round(dim * 8) + '|' + way, have = legionSprites[key];
    if (have) {
      return have;
    }
    var scale = k * 2, made = document.createElement('canvas');
    made.width = Math.ceil(5 * scale);
    made.height = Math.ceil(10 * scale);
    var p = made.getContext('2d');
    p.scale(scale * way, scale);
    p.translate(way > 0 ? 2 : -3, 9.6);
    var tunic = css(blend([150, 36, 32], [14, 12, 18], dim)), steel = css(blend([170, 168, 160], [22, 22, 30], dim));
    var shield = css(blend([168, 30, 28], [16, 12, 18], dim)), gold = css(blend([214, 170, 70], [26, 22, 22], dim));
    var leg = css(blend([120, 86, 64], [12, 12, 16], dim)), wood = css(blend([96, 74, 50], [12, 12, 16], dim));
    // Legs apart and together through the step.
    var swing = Math.sin(stride / STRIDES * 6.2832) * 0.55;
    p.strokeStyle = leg;
    p.lineWidth = 0.35;
    p.beginPath();
    segment(p, 0, -1.8, swing, 0);
    segment(p, 0, -1.8, -swing, 0);
    p.stroke();
    rect(p, -0.5, -3.6, 1, 1.9, tunic);
    rect(p, -0.45, -3.4, 0.9, 0.9, steel);
    circle(p, 0.05, -4.05, 0.42, steel);
    rect(p, -0.4, -4.55, 0.8, 0.2, gold);
    // The pilum on the shoulder, its iron shank to the sky; the shield before him.
    p.strokeStyle = wood;
    p.lineWidth = 0.18;
    p.beginPath();
    segment(p, -0.6, -2.4, -0.2, -8.2);
    p.stroke();
    p.strokeStyle = steel;
    p.beginPath();
    segment(p, -0.2, -8.2, -0.05, -9.4);
    p.stroke();
    rect(p, 0.25, -3.7, 0.7, 2.6, shield);
    rect(p, 0.25, -2.6, 0.7, 0.18, gold);
    have = legionSprites[key] = {canvas: made, w: 5, h: 10, left: way > 0 ? 2 : 3};
    return have;
  }
  function drawLegion(time, seconds) {
    var rate = bandRate(LEGION_FOOT), layer = odometer * rate, dim = light.night * 0.9;
    if (!legion && (legionDue -= seconds) <= 0) {
      legionDue = 6 + Math.random() * 10;
      var way = Math.random() < 0.5 ? -1 : 1, at = layer + (way > 0 ? -FILES * FILE_GAP - 20 : cols + 20);
      if (has(biomeAt(at, rate), 'legion') && has(biomeAt(at + way * cols * 0.6, rate), 'legion')) {
        legion = {at: at, rate: rate, way: way, step: 0, killed: false};
        legionBlocks = {};
      }
    }
    if (!legion) {
      return;
    }
    var x = layerX(legion);
    if (legion.killed || x < -FILES * FILE_GAP - 40 || x > cols + FILES * FILE_GAP + 40) {
      legion = null;
      return;
    }
    // A slow march, a pace a second, a little over a unit at this depth: surging a little
    // with each step, as men do.
    legion.at += legion.way * 1.1 * (1 + 0.12 * Math.sin(legion.step * 12.566)) * seconds;
    legion.step += seconds;
    var stride = Math.floor(legion.step * STRIDES) % STRIDES, frame = Math.floor(legion.step * MARCH_FRAMES) % MARCH_FRAMES;
    // The dust it raises, low behind it.
    var dust = smokeColour(blend([140, 122, 98], [20, 20, 26], dim));
    for (var d = 0; d < 4; d += 1) {
      var drift = (time / 3000 + d / 4) % 1;
      glow(x - legion.way * (4 + drift * 10) + (legion.way < 0 ? FILES * FILE_GAP : 0), LEGION_FOOT - 1 - drift * 3, 4 + drift * 4, dust, 0.25 * (1 - drift));
    }
    // The block in groups of files, each rising and falling a little on its own, so the
    // column never moves as one piece.
    var block = legionBlock(frame, dim, legion.way), t = time / 1000, top = LEGION_FOOT - block.h + 0.4;
    for (var g = 0; g < FILES; g += GROUP) {
      var from = 2 * MAN + g * FILE_GAP - FILE_GAP / 2, wide = (g + GROUP >= FILES ? block.w - from : GROUP * FILE_GAP);
      var left = g ? from : 0, lift = Math.sin(t * 2.3 + g * 1.7) * 0.07 + Math.sin(t * 5.1 + g * 0.9) * 0.04;
      wide += from - left;
      ctx.drawImage(block.canvas, left * block.scale, 0, wide * block.scale, block.canvas.height, x - 2 * MAN + left, top + lift, wide, block.h);
    }
    drawStandards(legion, x, stride, dim, time);
  }
  // Before the block, a pace apart: the cornicen, the aquilifer, the vexillarius, and the
  // centurion leading.
  function drawStandards(lg, x, stride, dim, time) {
    var front = lg.way > 0 ? x + FILES * FILE_GAP + 3 : x - 3, y = LEGION_FOOT - RANK_RISE * 3.5;
    var gold = css(blend([226, 180, 70], [26, 22, 22], dim)), red = css(blend([176, 30, 30], [16, 12, 18], dim));
    var wood = css(blend([96, 74, 50], [12, 12, 16], dim)), fringe = css(blend([232, 196, 96], [24, 22, 22], dim));
    var t = time / 1000;
    [0, 1, 2, 3].forEach(function (n) {
      var px = front + lg.way * n * 3;
      ctx.save();
      ctx.translate(px, y + (n === 3 ? RANK_RISE * 2 : 0));
      ctx.scale(lg.way * MAN, MAN);
      var sprite = soldierSprite((stride + n) % STRIDES, dim, 1);
      ctx.drawImage(sprite.canvas, -2, -9.6, sprite.w, sprite.h);
      var sway = Math.sin(t * 1.6 + n) * 0.25;
      ctx.strokeStyle = wood;
      ctx.lineWidth = 0.22;
      if (n === 0) {
        // The cornu, curled round him.
        ctx.strokeStyle = gold;
        ctx.beginPath();
        ctx.arc(0, -3.6, 1.4, -2.6, 1.6);
        ctx.stroke();
      } else if (n === 1) {
        ctx.beginPath();
        segment(ctx, 0.6, -2, 0.6 + sway, -11);
        ctx.stroke();
        // The eagle: wings up on its perch.
        ctx.fillStyle = gold;
        ctx.beginPath();
        ctx.moveTo(sway - 0.6, -11.6);
        ctx.lineTo(sway + 0.6, -13.4);
        ctx.lineTo(sway + 0.9, -12);
        ctx.lineTo(sway + 2.2, -13.2);
        ctx.lineTo(sway + 1.6, -11.2);
        ctx.closePath();
        ctx.fill();
        rect(ctx, sway, -11.2, 1.4, 0.4, gold);
      } else if (n === 2) {
        // The vexillum: a square of red on a crossbar, its gold fringe, swinging.
        ctx.beginPath();
        segment(ctx, 0.6, -2, 0.6 + sway, -13);
        segment(ctx, sway - 1.4, -12.2, sway + 2.6, -12.2);
        ctx.stroke();
        var flap = Math.sin(t * 2.3) * 0.4;
        ctx.fillStyle = red;
        ctx.beginPath();
        ctx.moveTo(sway - 1.2, -12.1);
        ctx.lineTo(sway + 2.4, -12.1);
        ctx.lineTo(sway + 2.4 + flap, -8.6);
        ctx.lineTo(sway - 1.2 + flap, -8.6);
        ctx.closePath();
        ctx.fill();
        rect(ctx, sway - 0.4 + flap * 0.5, -11, 2, 0.35, gold);
        for (var tassel = 0; tassel < 5; tassel += 1) {
          rect(ctx, sway - 1.1 + flap + tassel * 0.85, -8.6, 0.25, 0.7, fringe);
        }
      } else {
        // The centurion's crest, across his helmet: seen side on, a wide fan.
        ctx.fillStyle = red;
        ctx.beginPath();
        ctx.ellipse(0.05, -4.7, 1.2, 0.5, 0, Math.PI, 0);
        ctx.fill();
      }
      ctx.restore();
    });
  }
  // The whole block at a step, drawn once (by the light, quantised) and kept: back rank
  // first, each a little up the field and a little dimmer; each other file a step behind,
  // so the block ripples as it marches.
  // The whole block at one of MARCH_FRAMES moments of a pace, drawn once (by the light,
  // quantised) and kept: back rank first, each a little up the field and a little dimmer;
  // every man a little out of step with the next, and bobbing his own height as he steps,
  // so it's a crowd marching, not a pattern.
  var MARCH_FRAMES = 8, GROUP = 5, legionBlocks = {}, blocksLight = -1;
  function legionBlock(frame, dim, way) {
    var light8 = Math.round(dim * 8), key = frame + '|' + way, have = legionBlocks[key];
    // Only the light now's are kept: a dusk would otherwise keep nine sets of them.
    if (light8 !== blocksLight) {
      legionBlocks = {};
      legionSprites = {};
      blocksLight = light8;
      have = null;
    }
    if (have) {
      return have;
    }
    var w = (FILES - 1) * FILE_GAP + 1 + 5 * MAN, h = (RANKS - 1) * RANK_RISE + 10 * MAN + 1, scale = k * 1.5;
    var made = document.createElement('canvas');
    made.width = Math.ceil(w * scale);
    made.height = Math.ceil(h * scale);
    var p = made.getContext('2d');
    p.scale(scale, scale);
    for (var r = RANKS - 1; r >= 0; r -= 1) {
      var y = h - 0.4 - r * RANK_RISE, far = r / RANKS;
      p.globalAlpha = 1 - 0.25 * far;
      for (var f = 0; f < FILES; f += 1) {
        var own = seeded(r * 131 + f * 7 + 3), lag = (own() - 0.5) * 0.22, bounce = 0.6 + 0.6 * own(), sway = (own() - 0.5) * 0.5;
        var pace = ((frame / MARCH_FRAMES + lag) % 1 + 1) % 1;
        var sprite = soldierSprite(Math.floor(pace * STRIDES) % STRIDES, Math.min(1, dim + far * 0.15), way);
        var fx = 2 * MAN + (way > 0 ? f : FILES - 1 - f) * FILE_GAP + (r % 2) * 0.5 + sway;
        var bob = -Math.abs(Math.sin(pace * 6.2832)) * 0.18 * bounce;
        p.drawImage(sprite.canvas, fx - sprite.left * MAN, y + bob - 9.6 * MAN, sprite.w * MAN, sprite.h * MAN);
      }
    }
    have = legionBlocks[key] = {canvas: made, w: w, h: h, scale: scale};
    return have;
  }
  // The legion's middle, for the beam to find; null if it isn't well on the screen.
  function legionMark() {
    if (!legion || legion.killed) {
      return null;
    }
    var x = layerX(legion), middle = x + FILES * FILE_GAP / 2;
    return middle > cols * 0.15 && middle < cols * 0.85 ? {at: legion.at + FILES * FILE_GAP / 2, rate: legion.rate, y: LEGION_FOOT, legion: legion} : null;
  }

  // ----------------------------------------------------------------- the fountain --
  // Now and then, out on the mud, Stalingrad's fountain: a ring of children dancing hand in
  // hand round a crocodile, in its basin, the square it stood in gone. The back of the ring
  // first, then the crocodile, then the front.
  var FOUNTAIN_FOOT = RT - 16, FOUNTAIN_GAP = 520;
  function drawFountains() {
    var rate = bandRate(FOUNTAIN_FOOT), layer = odometer * rate, dim = light.night * 0.9;
    for (var m = Math.floor((layer - 30) / FOUNTAIN_GAP); m <= Math.floor((layer + cols + 30) / FOUNTAIN_GAP); m += 1) {
      var seed = seeded(m * 7919 + 271)(), at = m * FOUNTAIN_GAP + seed * 200;
      if (seed > 0.35 || !has(biomeAt(at, rate), 'fountain')) {
        continue;
      }
      fountain(at - layer, FOUNTAIN_FOOT, dim);
    }
  }
  function fountain(x, y, dim) {
    var stone = css(blend([176, 168, 150], [20, 20, 26], dim)), shade = css(blend([110, 104, 92], [12, 12, 18], dim));
    var cast = blend([206, 198, 178], [24, 24, 30], dim);
    ellipse(ctx, x, y, 11, 2.2, shade);
    ellipse(ctx, x, y - 0.6, 10, 1.7, stone);
    ellipse(ctx, x, y - 0.5, 8.6, 1.2, css(blend([90, 96, 100], [10, 12, 18], dim)));
    var children = [];
    for (var c = 0; c < 6; c += 1) {
      var a = c / 6 * 6.2832 + 0.3;
      children.push({x: x + Math.cos(a) * 5.4, y: y - 0.6 + Math.sin(a) * 0.9, back: Math.sin(a) < 0});
    }
    var child = function (one) {
      var tone = css(blend(cast, [0, 0, 0], one.back ? 0.12 : 0));
      rect(ctx, one.x - 0.35, one.y - 2.6, 0.7, 1.6, tone);
      circle(ctx, one.x, one.y - 3, 0.45, tone);
      ctx.strokeStyle = tone;
      ctx.lineWidth = 0.25;
      ctx.beginPath();
      segment(ctx, one.x - 0.2, one.y - 1, one.x - 0.5, one.y);
      segment(ctx, one.x + 0.2, one.y - 1, one.x + 0.6, one.y);
      ctx.stroke();
    };
    var hands = function (back) {
      ctx.strokeStyle = css(blend(cast, [0, 0, 0], back ? 0.12 : 0));
      ctx.lineWidth = 0.22;
      ctx.beginPath();
      children.forEach(function (one, i) {
        var next = children[(i + 1) % children.length];
        if (one.back === back || next.back === back) {
          segment(ctx, one.x, one.y - 2.2, next.x, next.y - 2.2);
        }
      });
      ctx.stroke();
    };
    children.filter(function (one) { return one.back; }).forEach(child);
    hands(true);
    // The crocodile, up on its tail in the middle, its jaws to the sky.
    ctx.fillStyle = css(cast);
    ctx.beginPath();
    ctx.moveTo(x - 1.6, y - 0.6);
    ctx.quadraticCurveTo(x - 0.6, y - 3, x - 0.2, y - 5.4);
    ctx.lineTo(x + 0.6, y - 7.2);
    ctx.lineTo(x + 0.7, y - 5.6);
    ctx.quadraticCurveTo(x + 1, y - 3, x + 1.6, y - 0.6);
    ctx.closePath();
    ctx.fill();
    children.filter(function (one) { return !one.back; }).forEach(child);
    hands(false);
  }

  // ------------------------------------------------------------------- the walker --
  // A machine on three tall thin legs, its hood high over the field, its eye beneath
  // turning to search the ground. It walks steadily: each leg a third of a cycle after the
  // one before, its foot planted still on the ground for two thirds of the cycle while the
  // hood goes on over it, then lifted and swung smoothly ahead (a third), so one leg is
  // always in the air and two on the ground. Each knee bends out, away from the others,
  // and stays that way. Far off: its feet a third of the way up the field.
  // Each foot's place about the hood (`STANCE`): one behind, one under, one ahead; how fast
  // it walks (WALK_SPEED, units a second at its depth) and a cycle's length (GAIT, seconds).
  var WALKER_FOOT = RT - 44, HIP = 64, THIGH = 36, SHIN = 40, STANCE = [-14, 0, 14], HIPS = [-4, 0, 4];
  var WALK_SPEED = 10, GAIT = 1.8, WALK_STRIDE = WALK_SPEED * GAIT, LIFT = 7;
  var walker = null, walkerDue = 10;
  function drawWalker(time, seconds) {
    var rate = bandRate(WALKER_FOOT), layer = odometer * rate, dim = light.night * 0.9, t = time / 1000;
    if (!walker && (walkerDue -= seconds) <= 0) {
      walkerDue = 20 + Math.random() * 25;
      var way = Math.random() < 0.5 ? -1 : 1, at = layer + (way > 0 ? -40 : cols + 40);
      if (has(biomeAt(at, rate), 'walker') && has(biomeAt(at + way * cols * 0.6, rate), 'walker')) {
        walker = {at: at, rate: rate, way: way, cycle: 0};
      }
    }
    if (!walker) {
      return;
    }
    var x = layerX(walker);
    if (x < -80 || x > cols + 80) {
      walker = null;
      return;
    }
    walker.at += walker.way * WALK_SPEED * seconds;
    var was = walker.cycle;
    walker.cycle += seconds / GAIT;
    var metal = blend([62, 64, 70], [10, 10, 16], dim), lit = blend([120, 124, 132], [18, 18, 26], dim);
    // The hood dips a little as each foot takes its weight, three times a cycle.
    var hipY = WALKER_FOOT - HIP + Math.cos(walker.cycle * 6.2832 * 3) * 0.5;
    [0, 2, 1].forEach(function (i) {
      var foot = footOf(walker, i, walker.cycle);
      if (footOf(walker, i, was).up && !foot.up) {
        heardFoot(foot.x);
      }
      walkerLeg(x + walker.way * HIPS[i], hipY, foot.x, WALKER_FOOT - foot.lift, i === 1 ? lit : metal, Math.sign(walker.way * STANCE[i]) || walker.way);
    });
    var eye = walkerHood(x, hipY, metal, lit, dim, t);
    walkerShoots(walker, eye, seconds, dim);
  }
  // Now and then it shoots down a biplane going over (not a jet: too quick for it): its eye
  // finds it and holds on it, a thin flickering line (AIM seconds), then the heat ray (ZAP),
  // and the plane goes down burning (`shootDown`, drawWarbirds). Once each SHOT_GAP or so.
  var AIM = 1.4, ZAP = 0.35;
  function walkerShoots(w, eye, seconds, dim) {
    w.shotDue = (w.shotDue === undefined ? 1 + Math.random() * 3 : w.shotDue) - seconds;
    if (!w.target && w.shotDue <= 0) {
      w.target = warbirds.filter(function (b) { return !b.jet && !b.down && b.x > cols * 0.12 && b.x < cols * 0.88; })[0] || null;
      w.aim = 0;
    }
    var b = w.target;
    if (!b) {
      return;
    }
    w.aim += seconds;
    if (w.aim > AIM + ZAP || (b.down && w.aim < AIM) || b.x < -20 || b.x > cols + 20) {
      w.target = null;
      w.shotDue = 5 + Math.random() * 8;
      return;
    }
    ctx.globalCompositeOperation = 'lighter';
    if (w.aim < AIM) {
      var flicker = 0.25 + 0.15 * Math.sin(w.aim * 60) + 0.2 * dim;
      ctx.strokeStyle = css([255, 70, 50], flicker);
      ctx.lineWidth = 0.25;
      ctx.beginPath();
      segment(ctx, eye.x, eye.y, b.x, b.drawY);
      ctx.stroke();
      glow(b.x, b.drawY, 3, [255, 70, 50], flicker);
    } else {
      if (!b.down) {
        shootDown(b, eye.x);
      }
      var burn = 1 - (w.aim - AIM) / ZAP;
      ctx.strokeStyle = css([255, 200, 150], 0.9 * burn);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      segment(ctx, eye.x, eye.y, b.x, b.drawY);
      ctx.stroke();
      ctx.strokeStyle = css([255, 255, 240], burn);
      ctx.lineWidth = 0.5;
      ctx.stroke();
      glow(eye.x, eye.y, 5, [255, 120, 80], burn);
      glow(b.x, b.drawY, 8, [255, 180, 100], burn);
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  // Where leg `i`'s foot is at `cycle`: its phase (0 to a third, swinging; then planted),
  // from which where it lifted and where it lands follow from the hood's steady pace, so
  // nothing is kept and nothing jumps.
  function footOf(w, i, cycle) {
    var phase = ((cycle + i / 3) % 1 + 1) % 1, home = w.at + w.way * STANCE[i];
    var hoodAt = function (later) { return w.at + w.way * WALK_SPEED * GAIT * later; };
    if (phase < 1 / 3) {
      var s = phase * 3, lifted = hoodAt(-s / 3) - w.at + home - w.way * WALK_STRIDE / 3;
      var lands = hoodAt((1 - s) / 3) - w.at + home + w.way * WALK_STRIDE / 3;
      return {x: lifted + (lands - lifted) * flow.smoothstep(s) - odometer * w.rate, lift: Math.sin(s * Math.PI) * LIFT, up: true};
    }
    var planted = hoodAt(-(phase - 1 / 3)) - w.at + home + w.way * WALK_STRIDE / 3;
    return {x: planted - odometer * w.rate, lift: 0, up: false};
  }
  function heardFoot(fx) {
    if (flow.sound && fx > 0 && fx < cols) {
      flow.sound.shot('thump', 0.12 * heardAt(fx), 0, fx / cols * 2 - 1);
    }
  }
  // Hip to knee to foot, the knee bent up and toward `out` (+1 or -1 along x), as a spider's.
  function walkerLeg(hx, hy, fx, fy, colour, out) {
    var dx = fx - hx, dy = fy - hy, reach = Math.min(THIGH + SHIN - 0.5, Math.hypot(dx, dy));
    var along = Math.atan2(dy, dx), bend = Math.acos((THIGH * THIGH + reach * reach - SHIN * SHIN) / (2 * THIGH * reach));
    // Of the two ways the knee can go, the one further toward `out`.
    var turn = Math.cos(along - bend) * out > Math.cos(along + bend) * out ? -bend : bend;
    var kx = hx + Math.cos(along + turn) * THIGH, ky = hy + Math.sin(along + turn) * THIGH;
    ctx.strokeStyle = css(colour);
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    segment(ctx, hx, hy, kx, ky);
    ctx.stroke();
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    segment(ctx, kx, ky, fx, fy);
    ctx.stroke();
    ctx.lineCap = 'butt';
    circle(ctx, kx, ky, 0.9, css(colour));
    rect(ctx, fx - 1, fy - 0.5, 2, 0.5, css(colour));
  }
  function walkerHood(x, y, metal, lit, dim, t) {
    ctx.fillStyle = vertical(ctx, y - 7, y + 2, [[0, css(lit)], [1, css(metal)]]);
    ctx.beginPath();
    ctx.ellipse(x, y - 2, 9, 5, 0, Math.PI, 0);
    ctx.lineTo(x + 7, y + 1.5);
    ctx.lineTo(x - 7, y + 1.5);
    ctx.closePath();
    ctx.fill();
    rect(ctx, x - 6, y + 1.5, 12, 0.6, css(blend(metal, [0, 0, 0], 0.4)));
    // The eye on its neck under the hood's front, turning to look; on a plane it's aiming at.
    var look = walker.target ? Math.atan2(walker.target.drawY - y, walker.target.x - x) : Math.sin(t * 0.7) * 0.6 + Math.sin(t * 1.9) * 0.2;
    var ex = x + walker.way * 6 + Math.cos(look) * 2, ey = y + 2.5 + Math.sin(look) * 1.5;
    ctx.strokeStyle = css(metal);
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    segment(ctx, x + walker.way * 4, y + 1.5, ex, ey);
    ctx.stroke();
    circle(ctx, ex, ey, 1.3, css(metal));
    ctx.globalCompositeOperation = 'lighter';
    glow(ex + walker.way * 0.6, ey, 3, [255, 60, 40], 0.9);
    // Now and then it sweeps the ground with its searching beam.
    var sweep = walker.target ? 0 : Math.sin(t * 0.33);
    if (sweep > 0.6) {
      var gx = ex + walker.way * (20 + 30 * Math.sin(t * 1.3)), strength = (sweep - 0.6) / 0.4 * (0.35 + 0.4 * dim);
      ctx.strokeStyle = css([255, 70, 50], strength);
      ctx.lineWidth = 0.3;
      ctx.beginPath();
      segment(ctx, ex, ey, gx, WALKER_FOOT + 6);
      ctx.stroke();
      glow(gx, WALKER_FOOT + 6, 4, [255, 70, 50], strength);
    }
    ctx.globalCompositeOperation = 'source-over';
    return {x: ex, y: ey};
  }

  // ---------------------------------------------------------------- the infantry --
  // Small squads of today's infantry crossing the middle distance, a little nearer than the
  // legion: four to six in a loose file, helmets, packs, rifles at the ready; now and then
  // they halt, some drop to a knee and fire a few rounds ahead, and go on. The sphere
  // hunts them (and only them). Each man's drawn from a sprite (`trooperSprite`: a pace's
  // STRIDES, and kneeling), kept by the light as the legion's are.
  var SQUAD_FOOT = LEGION_FOOT + 3, squads = [], squadDue = 5, trooperSprites = {}, troopersLight = -1;
  function trooperSprite(stride, dim, way, kneel) {
    var light8 = Math.round(dim * 8);
    if (light8 !== troopersLight) {
      trooperSprites = {};
      troopersLight = light8;
    }
    var key = (kneel ? 'k' : stride) + '|' + way, have = trooperSprites[key];
    if (have) {
      return have;
    }
    var scale = k * 2, made = document.createElement('canvas');
    made.width = Math.ceil(6 * scale);
    made.height = Math.ceil(10 * scale);
    var p = made.getContext('2d');
    p.scale(scale * way, scale);
    p.translate(way > 0 ? 2.5 : -3.5, 9.6);
    var kit = css(blend([104, 108, 78], [12, 12, 16], dim)), dark = css(blend([58, 62, 44], [8, 8, 12], dim));
    var gun = css(blend([30, 30, 32], [6, 6, 10], dim)), skin = css(blend([170, 130, 100], [18, 16, 20], dim));
    var lift = kneel ? 1.3 : 0;
    p.strokeStyle = dark;
    p.lineWidth = 0.42;
    p.beginPath();
    if (kneel) {
      segment(p, 0, -2.2, 0.9, -1.2);
      segment(p, 0.9, -1.2, 0.9, 0);
      segment(p, 0, -2.2, -1, -0.5);
      segment(p, -1, -0.5, -1.6, -0.4);
    } else {
      var swing = Math.sin(stride / STRIDES * 6.2832) * 0.6;
      segment(p, 0, -2.2, swing, 0);
      segment(p, 0, -2.2, -swing, 0);
    }
    p.stroke();
    rect(p, -0.55, -4.4 + lift, 1.1, 2.3, kit);
    rect(p, -1.2, -4.2 + lift, 0.7, 1.5, dark);
    circle(p, 0.05, -4.9 + lift, 0.45, skin);
    p.fillStyle = dark;
    p.beginPath();
    p.ellipse(0, -5.1 + lift, 0.62, 0.42, 0, Math.PI, 0);
    p.fill();
    // The rifle at the ready, or levelled kneeling.
    p.strokeStyle = gun;
    p.lineWidth = 0.28;
    p.beginPath();
    if (kneel) {
      segment(p, -0.2, -3.8 + lift, 2.4, -3.9 + lift);
    } else {
      segment(p, -0.4, -2.8, 1.6, -4.1);
    }
    p.stroke();
    have = trooperSprites[key] = {canvas: made, w: 6, h: 10, left: way > 0 ? 2.5 : 3.5};
    return have;
  }
  function drawSquads(time, seconds) {
    var rate = bandRate(SQUAD_FOOT), layer = odometer * rate, dim = light.night * 0.9;
    if ((squadDue -= seconds) <= 0) {
      squadDue = 8 + Math.random() * 10;
      var way = Math.random() < 0.5 ? -1 : 1, from = way > 0 ? -20 : cols + 20;
      if (squads.length < 2 && has(biomeAt(layer + cols / 2, rate), 'infantry')) {
        var men = [], many = 4 + Math.floor(Math.random() * 3);
        for (var n = 0; n < many; n += 1) {
          men.push({off: -n * (3 + Math.random() * 1.6), y: (Math.random() - 0.5) * 1.6, phase: Math.random(), kneel: false});
        }
        squads.push({at: from + layer, rate: rate, way: way, men: men, step: 0, halt: 0, haltDue: 4 + Math.random() * 6});
      }
    }
    squads = squads.filter(function (sq) {
      var x = layerX(sq);
      return sq.men.length && x > -60 && x < cols + 60;
    });
    squads.forEach(function (sq) {
      // Walking, a brisk pace; halted, some kneel and fire.
      if (sq.halt > 0) {
        sq.halt -= seconds;
        sq.men.forEach(function (man) {
          if (man.kneel && Math.random() < seconds * 0.9) {
            man.flash = 0.08;
            var fx = layerX(sq) + sq.way * man.off;
            if (flow.sound && fx > 0 && fx < cols && Math.random() < 0.5) {
              flow.sound.shot('rattle', 0.06 * heardAt(fx), 0, fx / cols * 2 - 1);
            }
          }
        });
        if (sq.halt <= 0) {
          sq.men.forEach(function (man) { man.kneel = false; });
        }
      } else {
        sq.at += sq.way * 2.4 * seconds;
        sq.step += seconds;
        if ((sq.haltDue -= seconds) <= 0) {
          sq.haltDue = 6 + Math.random() * 8;
          sq.halt = 2.5 + Math.random() * 2;
          sq.men.forEach(function (man) { man.kneel = Math.random() < 0.6; });
        }
      }
      var x = layerX(sq);
      sq.men.forEach(function (man) {
        var stride = Math.floor((sq.step * 1.4 + man.phase) * STRIDES) % STRIDES;
        var sprite = trooperSprite(stride, dim, sq.way, man.kneel), mx = x + sq.way * man.off, my = SQUAD_FOOT + man.y;
        ctx.drawImage(sprite.canvas, mx - sprite.left * MAN, my - 9.6 * MAN, sprite.w * MAN, sprite.h * MAN);
        if (man.flash > 0) {
          man.flash -= seconds;
          ctx.globalCompositeOperation = 'lighter';
          glow(mx + sq.way * 3.4 * MAN, my - 4.5 * MAN, 2.2, [255, 220, 140], 1);
          ctx.globalCompositeOperation = 'source-over';
        }
      });
    });
  }
  // A squad well on the screen and close ahead of the sphere (to its right, the way it
  // goes) for it to hunt, the nearest; none behind it, so it never turns back for them.
  var PREY_AHEAD = 110;
  function squadAhead(from) {
    var found = null, best = PREY_AHEAD;
    squads.forEach(function (sq) {
      var x = squadX(sq), ahead = x - from;
      if (sq.men.length && x > cols * 0.1 && x < cols * 0.9 && ahead > 4 && ahead < best) {
        found = sq;
        best = ahead;
      }
    });
    return found;
  }
  function squadX(sq) {
    var sum = sq.men.reduce(function (total, man) { return total + man.off; }, 0);
    return layerX(sq) + sq.way * sum / Math.max(1, sq.men.length);
  }

  // ------------------------------------------------------------------ the sphere --
  // A great white sphere that comes on from the left of the middle distance, where the legion
  // marches, and bounces across the mud to the right, squashing as it lands
  // and stretching as it leaves; its shadow on the ground shrinks as it rises. Now and then
  // it hunts a squad of the infantry close ahead of it (never the legion): it eases over to
  // hang over them, drops on them and those under it are inside it, seen through its skin;
  // it rises with them, and they're taken apart into specks of light that drift away; then
  // it bounces on.
  var SPHERE_R = 9, SPHERE_FOOT = LEGION_FOOT + 3, STALK_FAST = 22, STALK_BACK = 4, STALK_EASE = 1.2, HOP = 26;
  var sphere = null, sphereDue = 6;
  function drawSphere(time, seconds) {
    var rate = bandRate(SPHERE_FOOT), layer = odometer * rate, dim = light.night * 0.85, foot = SPHERE_FOOT;
    if (!sphere && (sphereDue -= seconds) <= 0) {
      sphereDue = 15 + Math.random() * 20;
      if (has(biomeAt(layer + cols / 2, rate), 'sphere')) {
        sphere = {at: layer - 25, rate: rate, goalX: 45, h: 12, vh: 0, vx: 0, mode: 'bounce',
          squash: 0, appear: 1, huntDue: 4, captives: [], timer: 0};
      }
    }
    if (!sphere) {
      return;
    }
    var x = layerX(sphere);
    if ((x < -40 || x > cols + 40 || !has(biomeAt(sphere.at, rate), 'sphere')) && !sphere.captives.length && sphere.mode !== 'stalk') {
      sphere = null;
      return;
    }
    roam(sphere, layer, seconds);
    x = layerX(sphere);
    var y = foot - sphere.h - SPHERE_R, near = Math.max(0, 1 - sphere.h / 40);
    ctx.fillStyle = 'rgba(0, 0, 0, ' + (0.3 * near * sphere.appear).toFixed(3) + ')';
    ctx.beginPath();
    ctx.ellipse(x, foot, SPHERE_R * (0.6 + 0.6 * near), 1.2, 0, 0, 6.2832);
    ctx.fill();
    var squash = sphere.squash, wobble = Math.sin(time / 140) * 0.03, holding = sphere.captives.length > 0;
    ctx.save();
    ctx.translate(x, y + SPHERE_R * squash * 0.4);
    ctx.scale(1 + squash * 0.35 + wobble, 1 - squash * 0.35 - wobble);
    // With men inside, its skin thins so they're seen through it.
    ctx.globalAlpha = sphere.appear * (holding ? 0.6 : 1);
    var skin = blend([246, 246, 242], [40, 42, 52], dim), shade = blend([176, 180, 186], [18, 20, 28], dim);
    var body = ctx.createRadialGradient(-2.6, -3, 0.4, 0, 0, SPHERE_R);
    body.addColorStop(0, css(blend(skin, [255, 255, 255], 0.6)));
    body.addColorStop(0.55, css(skin));
    body.addColorStop(1, css(shade));
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(0, 0, SPHERE_R, 0, 6.2832);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (holding) {
      drawCaptives(sphere, dim, time);
    }
    // Its skin's sheen, a thin bright rim, as if it were a membrane.
    ctx.strokeStyle = css([255, 255, 255], (holding ? 0.6 : 0.35) * (1 - dim * 0.6));
    ctx.lineWidth = 0.35;
    ctx.beginPath();
    ctx.arc(0, 0, SPHERE_R - 0.5, 3.6, 5.4);
    ctx.stroke();
    ctx.restore();
  }
  // The men inside, turning over in it; as they're taken apart, white, then gone to specks
  // that drift up and out.
  function drawCaptives(s, dim, time) {
    var undone = s.mode === 'dissolve' ? Math.min(1, s.timer / 2) : 0, t = time / 1000;
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, SPHERE_R - 0.3, 0, 6.2832);
    ctx.clip();
    s.captives.forEach(function (man) {
      ctx.save();
      ctx.translate(man.x + Math.sin(t * 1.3 + man.seed * 9) * 1.2, man.y + Math.cos(t * 1.1 + man.seed * 7) * 1.2);
      ctx.rotate(man.turn + t * man.spin);
      ctx.globalAlpha = 1 - undone;
      var sprite = trooperSprite(0, Math.min(1, dim + undone), s.way || 1, false);
      ctx.drawImage(sprite.canvas, -sprite.left * MAN * 0.6, -9.6 * MAN * 0.3, sprite.w * MAN * 0.6, sprite.h * MAN * 0.6);
      ctx.restore();
    });
    ctx.restore();
    if (undone > 0) {
      ctx.globalCompositeOperation = 'lighter';
      glow(0, 0, SPHERE_R * 1.4, [220, 236, 255], 0.5 * Math.sin(undone * Math.PI));
      s.captives.forEach(function (man) {
        for (var b = 0; b < 4; b += 1) {
          var drift = undone * (6 + b * 4), a = man.seed * 20 + b * 1.7;
          circle(ctx, man.x + Math.cos(a) * drift, man.y - drift * 0.8 + Math.sin(a) * drift * 0.4, 0.35, css([255, 255, 255], (1 - undone) * 0.9));
        }
      });
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  // It bounces after its goal, a place on the screen ahead of it (`goalX`, kept on the
  // screen as the ground scrolls, moved on ahead as it nears it, so it never stops or turns
  // back): it falls, lands, squashes and is thrown back up, and hops on.
  // Hunting (now and then, a squad close ahead): over its prey, down on them, up
  // with them, and they're undone (`hunt`).
  function roam(s, layer, seconds) {
    s.appear = Math.min(1, s.appear + seconds / 1.5);
    s.squash = Math.max(0, s.squash - seconds * 4);
    if (hunt(s, seconds)) {
      return;
    }
    if (s.goalX - layerX(s) < 40) {
      s.goalX = layerX(s) + 70 + 50 * Math.random();
    }
    var goal = s.goalX + odometer * s.rate;
    s.vx += ((goal - s.at) * 0.6 - s.vx) * Math.min(1, seconds * 0.8);
    s.vx = Math.max(0, Math.min(28, s.vx));
    s.at += s.vx * seconds;
    s.vh -= 60 * seconds;
    s.h += s.vh * seconds;
    if (s.h <= 0) {
      s.h = 0;
      if (s.vh < -4) {
        s.squash = Math.min(1, -s.vh / 40);
        var x = layerX(s);
        if (flow.sound && x > 0 && x < cols) {
          flow.sound.shot('thump', Math.min(0.2, -s.vh / 300) * heardAt(x), 0, x / cols * 2 - 1);
        }
      }
      s.vh = Math.max(HOP, -s.vh * 0.8);
    }
  }
  // Where its prey are now, in the sphere's own layer: found on the screen, as the two
  // don't scroll at quite the same rate.
  function preyAt(s) {
    return squadX(s.prey) + odometer * s.rate;
  }
  // The hunt, a step of it; false when it isn't hunting.
  function hunt(s, seconds) {
    s.huntDue -= seconds;
    if (s.mode === 'bounce') {
      var prey = squadAhead(layerX(s));
      if (s.huntDue > 0 || !prey) {
        return false;
      }
      s.mode = 'stalk';
      s.prey = prey;
      s.way = prey.way;
    }
    if ((s.mode === 'stalk' || s.mode === 'drop') && !s.prey.men.length) {
      s.mode = 'bounce';
      s.huntDue = 10;
      s.goalX = layerX(s) + 60;
      return false;
    }
    s.timer += seconds;
    if (s.mode === 'stalk' || s.mode === 'drop') {
      // Over them, following as they march; then straight down on them. It eases toward
      // them, gathering and losing speed slowly (STALK_EASE), never quicker than STALK_FAST
      // and back toward the left at a crawl at most (a squad marching left under it):
      // darting at them, it jumped. Once over them it keeps over them.
      var goal = preyAt(s);
      if (s.mode === 'stalk') {
        var want = Math.max(-STALK_BACK, Math.min(STALK_FAST, (goal - s.at) * 0.9));
        s.vx += (want - s.vx) * Math.min(1, seconds * STALK_EASE);
        s.at += s.vx * seconds;
        s.vh += ((18 - s.h) * 3 - s.vh * 2) * seconds;
        if (Math.abs(goal - s.at) < 1.5 && Math.abs(18 - s.h) < 3) {
          s.mode = 'drop';
        }
      } else {
        s.at += (goal - s.at) * Math.min(1, seconds * 10);
        s.vx = 0;
        s.vh -= 110 * seconds;
      }
      s.h += s.vh * seconds;
      if (s.mode === 'drop' && s.h <= 0) {
        s.h = 0;
        s.squash = 1;
        capture(s);
      }
      return true;
    }
    // Up with them, and then they're undone.
    s.vh += ((30 - s.h) * 2.2 - s.vh * 1.8) * seconds;
    s.h = Math.max(0, s.h + s.vh * seconds);
    if (s.mode === 'lift' && s.timer > 2.4) {
      s.mode = 'dissolve';
      s.timer = 0;
      var x2 = layerX(s);
      if (flow.sound && x2 > 0 && x2 < cols) {
        flow.sound.shot('charge', 0.25 * heardAt(x2), 0, x2 / cols * 2 - 1);
      }
    } else if (s.mode === 'dissolve' && s.timer > 2.2) {
      s.captives = [];
      s.mode = 'bounce';
      s.goalX = layerX(s) + 60;
      s.huntDue = 18 + Math.random() * 20;
    }
    return true;
  }
  // Those it came down on, under it, are gone from their squad and inside it.
  function capture(s) {
    var x = layerX(s), sq = s.prey;
    if (flow.sound && x > 0 && x < cols) {
      flow.sound.shot('thump', 0.25 * heardAt(x), 0, x / cols * 2 - 1);
    }
    sq.men = sq.men.filter(function (man) {
      var off = layerX(sq) + sq.way * man.off - x;
      if (Math.abs(off) > SPHERE_R * 1.2) {
        return true;
      }
      s.captives.push({x: off * 0.6, y: man.y + 1.5, turn: Math.random() * 6.3, spin: (Math.random() - 0.5) * 0.8, seed: Math.random()});
      return false;
    });
    s.mode = 'lift';
    s.timer = 0;
    s.vh = 0;
  }

  // ------------------------------------------------------------- the beam from orbit --
  // Now and then something in orbit takes aim at the legion: a thin line finds it, following
  // it as it marches,
  // holds, then thickens as it charges, light gathering where it'll strike; then the full
  // beam, a white column, and the ground under it goes up (the asteroid field's impact:
  // fireball, sparks, dust, smoke), the screen flashing. It leaves a crater, glowing and
  // smoking, then scorched, that scrolls on with the ground. What stood there is gone.
  var RAY_AIM = 2.4, RAY_CHARGE = 1.8, FIRE_FOR = 1.5, RAY_FADE = 0.3, BEAM_WIDE = 16;
  var ray = null, rayDue = 0, scorches = [], DOOMED = 0.7;
  function drawOrbital(time, seconds) {
    var mid = odometer + cols * 0.5, here = has(biomeAt(mid, 1), 'orbital');
    // Each legion, as it comes well into sight, is marked for the beam or let pass (DOOMED of
    // them), and the beam comes for it in a few seconds: it aims at nothing else.
    var mark = legionMark();
    if (mark && !mark.legion.judged) {
      mark.legion.judged = true;
      mark.legion.doomed = Math.random() < DOOMED;
      rayDue = 1 + Math.random() * 3;
    }
    if (!ray && here && mark && mark.legion.doomed && (rayDue -= seconds) <= 0) {
      ray = {at: mark.at, rate: mark.rate, y: mark.y, mark: mark, age: 0};
    }
    if (!ray) {
      return;
    }
    ray.age += seconds;
    if (ray.mark && !ray.mark.legion.killed && ray.age < RAY_AIM + RAY_CHARGE) {
      ray.at = ray.mark.legion.at + FILES * FILE_GAP / 2;
    }
    var x = layerX(ray), y = ray.y, phase = ray.age;
    if (phase >= RAY_AIM && !ray.charged) {
      ray.charged = true;
      if (flow.sound) {
        flow.sound.shot('charge', 0.5 * heardAt(x), 0, x / cols * 2 - 1);
      }
    }
    if (phase >= RAY_AIM + RAY_CHARGE && !ray.fired) {
      ray.fired = true;
      strike(ray, x);
    }
    if (phase > RAY_AIM + RAY_CHARGE + FIRE_FOR + RAY_FADE) {
      ray = null;
      return;
    }
    ctx.globalCompositeOperation = 'lighter';
    if (phase < RAY_AIM + RAY_CHARGE) {
      // The aiming line, flickering; thicker and brighter as it charges.
      var charge = Math.max(0, (phase - RAY_AIM) / RAY_CHARGE), flick = 0.7 + 0.3 * Math.sin(time / 23);
      var wide = 0.25 + charge * charge * 2.2, strength = Math.min(1, phase * 2) * (0.5 + 0.5 * charge) * flick;
      ctx.fillStyle = css([255, 210, 220], 0.55 * strength);
      ctx.fillRect(x - wide / 2, 0, wide, y);
      ctx.fillStyle = css([255, 255, 255], 0.8 * strength);
      ctx.fillRect(x - wide / 6, 0, wide / 3, y);
      // Its mark on the ground, a ring that tightens.
      var ring = 6 - 4 * Math.min(1, phase / RAY_AIM);
      ctx.strokeStyle = css([255, 120, 120], 0.7 * flick);
      ctx.lineWidth = 0.3;
      ctx.beginPath();
      ctx.ellipse(x, y, ring, ring * 0.25, 0, 0, 6.2832);
      ctx.stroke();
      glow(x, y, 3 + charge * 10, [200, 220, 255], 0.3 + 0.7 * charge);
    } else {
      // The ray itself, at full width, then thinning away.
      var on = phase - RAY_AIM - RAY_CHARGE, fade = on < FIRE_FOR ? 1 : Math.pow(Math.max(0, 1 - (on - FIRE_FOR) / RAY_FADE), 2);
      var width = BEAM_WIDE * Math.min(1, on * 6) * (0.4 + 0.6 * fade);
      var column = ctx.createLinearGradient(x - width, 0, x + width, 0);
      column.addColorStop(0, 'rgba(120, 170, 255, 0)');
      column.addColorStop(0.3, css([150, 196, 255], 0.5 * fade));
      column.addColorStop(0.5, css([255, 255, 255], fade));
      column.addColorStop(0.7, css([150, 196, 255], 0.5 * fade));
      column.addColorStop(1, 'rgba(120, 170, 255, 0)');
      ctx.fillStyle = column;
      ctx.fillRect(x - width, 0, width * 2, y);
      // The screen lit by it, held while it burns.
      smallFlash = Math.max(smallFlash, 0.22 * fade);
      glow(x, y - 4, 30 * fade, [255, 246, 220], fade);
      glow(x, y, 60 * fade, [200, 220, 255], 0.5 * fade);
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  // It strikes: the impact, the flash, the sound; the legion gone.
  function strike(b, x) {
    impact({rate: b.rate, at: b.at, y: b.y, size: 1.5, depth: 0.6});
    smallFlash = Math.max(smallFlash, 0.55);
    if (flow.sound) {
      flow.sound.shot('bolt', 0.8 * heardAt(x), 0, x / cols * 2 - 1);
      flow.sound.shot('blast', 0.6 * heardAt(x), 0.15, x / cols * 2 - 1);
    }
    b.mark.legion.killed = true;
    throwLegion(b.mark.legion, b.at);
    scorches.push({at: b.at, rate: b.rate, y: b.y, age: 0, size: 1.5});
  }
  // The legion thrown: those under the beam are gone; the rest are flung up and out from it,
  // turning, with their shields and pila, and fall back to lie on the mud, scorched the
  // nearer they stood, till they fade.
  var fallen = [];
  function throwLegion(lg, at) {
    var many = sharp ? 90 : 45, near = FILES * FILE_GAP * 0.12;
    for (var n = 0; n < many; n += 1) {
      var f = Math.floor(Math.random() * FILES), r = Math.floor(Math.random() * RANKS);
      var from = lg.at + (lg.way > 0 ? f : FILES - 1 - f) * FILE_GAP, off = from - at;
      if (Math.abs(off) < near) {
        continue;
      }
      var push = 1 - Math.min(1, Math.abs(off) / (FILES * FILE_GAP * 0.6)), roll = Math.random();
      fallen.push({
        kind: roll < 0.7 ? 'man' : roll < 0.85 ? 'shield' : 'pilum', at: from, rate: lg.rate,
        ground: LEGION_FOOT - r * RANK_RISE, y: LEGION_FOOT - r * RANK_RISE - 2, way: lg.way,
        vx: Math.sign(off) * (8 + 40 * push * Math.random() + 6 * Math.random()), vy: -(15 + 55 * push + 20 * Math.random()),
        angle: 0, spin: (Math.random() - 0.5) * 14, burnt: Math.min(1, push * 1.4), age: 0, rest: 0,
      });
    }
  }
  function drawFallen(seconds) {
    if (!fallen.length) {
      return;
    }
    var dim = light.night * 0.9;
    fallen = fallen.filter(function (b) {
      b.age += seconds;
      if (b.rest === 0) {
        b.vy += 70 * seconds;
        b.at += b.vx * seconds;
        b.y += b.vy * seconds;
        b.angle += b.spin * seconds;
        if (b.y >= b.ground && b.vy > 0) {
          b.y = b.ground;
          b.rest = b.age;
          // It comes down lying flat, one way or the other.
          b.angle = Math.round(b.angle / Math.PI - 0.5) * Math.PI + Math.PI / 2;
        }
      }
      var x = layerX(b), fade = b.rest ? Math.max(0, 1 - (b.age - b.rest - 8) / 3) : 1;
      if (fade <= 0 || x < -20 || x > cols + 20) {
        return false;
      }
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(x, b.y);
      ctx.rotate(b.angle);
      if (b.kind === 'man') {
        var sprite = soldierSprite(0, Math.min(1, dim + b.burnt * 0.6), b.way);
        ctx.drawImage(sprite.canvas, -sprite.left * MAN, -9.6 * MAN * 0.5, sprite.w * MAN, sprite.h * MAN);
      } else if (b.kind === 'shield') {
        rect(ctx, -0.5, -1.7, 1, 3.4, css(blend(blend([168, 30, 28], [30, 20, 16], b.burnt * 0.7), [16, 12, 18], dim)));
      } else {
        rect(ctx, -0.15, -5, 0.3, 10, css(blend([96, 74, 50], [12, 12, 16], dim)));
      }
      ctx.restore();
      return true;
    });
  }
  // The crater: a black pit in a ring of thrown earth, its floor glowing as it cools.
  function drawScorches(seconds) {
    var dim = light.night * 0.8;
    scorches = scorches.filter(function (c) {
      c.age += seconds;
      var x = layerX(c);
      if (x < -60 || x > cols + 60) {
        return false;
      }
      ellipse(ctx, x, c.y, 26 * c.size, 3.6 * c.size, css(blend([70, 58, 44], [12, 12, 16], dim), 0.8));
      ellipse(ctx, x, c.y + 0.3, 20 * c.size, 2.6 * c.size, css(blend([24, 20, 18], [4, 4, 8], dim)));
      ctx.globalCompositeOperation = 'lighter';
      glow(x, c.y, 18 * c.size, [255, 110, 40], Math.max(0, 0.7 - c.age / 30));
      ctx.globalCompositeOperation = 'source-over';
      return true;
    });
  }
