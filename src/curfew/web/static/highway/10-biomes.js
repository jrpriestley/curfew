  // ---------------------------------------------------------------- scenery --
  // The slots, far to near. Heights are over the road's top (from `from` up to `to`); rate is
  // the share of the road's scroll; `fine` is pixels a unit for their tiles (far ones softer);
  // `change` is how much of a tile two biomes share as one gives way to the next. Tile
  // outlines come down to nothing at both ends, so one biome's meets the next's anywhere,
  // except `band` (solid to its floor) and `side` (the verge).
  // The nearer the faster, from the far layer to the road, with nothing drawn between two of them
  // at a rate outside theirs: else what's behind slides past what's in front. The skyline's
  // towers (RISE_RATE) stand between the mid layer and the band's farthest row.
  var RISE_RATE = 0.06;
  var SLOTS = [
    {key: 'far', from: 160, to: 70, rate: 0.05, haze: 0.62, fine: 1.5},
    {key: 'mid', from: 130, to: 70, rate: 0.055, haze: 0.48, fine: 2},
    {key: 'band', from: 70, to: 0, rate: 0.1, haze: 0.4, fine: 2, rows: [0.064, 0.158]},
    {key: 'hills', from: 76, to: 0, rate: 0.16, haze: 0.3, fine: 2.5},
    {key: 'near', from: 64, to: 0, rate: 0.25, haze: 0.2, fine: 3},
    {key: 'nearer', from: 70, to: 0, rate: 0.4, haze: 0.1, fine: 3.5},
    {key: 'side', from: 36, to: 0, rate: 0.62, haze: 0, fine: 4},
  ];
  // Every biome, by name: one file each (16-biome-*.js), a call of `biome` saying what it's
  // made of. Everything else is shared: the kinds of scenery its layers are drawn with
  // (20-kinds), and the parts (`parts`: guns, tanks, smoke columns, birds...) that look up
  // whether the biome they're in has them (`has`) rather than which biome it is.
  //   Layers (far, mid, band, hills, near, nearer, side: a kind of KINDS each; fore: of
  //   FORE; rail; verge: a STUFF colour), lamps (true, 'slim' or false), clouds (how many).
  //   tint: the sky's shift by day. sign: the words on its sign; signs: 'worn' (rusted),
  //   'hologram', 'billboard' (its NOW sign), or plain. road: 'light' (the future's lines of
  //   light and guide strips), 'neon' (pink and cyan dashes by night), or plain. worn: its
  //   kerbs broken. ruin: nothing built stands beside it (a gap where they meet).
  //   pieces: set pieces at shares of its span (tunnel {at, through: 'hill' or 'cliff'},
  //   overpasses, tube, bridge, station, fires). skyline: its towers' style (RISES), skylineRuined: theirs once hit or bombed.
  //   traffic: its fleet (FLEETS) or null for none; planes: 'airliners', 'drones' or null.
  //   rough: how broken its road (0 to 1); dust: how dusty our car gets (0 to 1).
  //   sound: what's heard there ('war', 'front'). weight: how often it comes, against the
  //   others (0 never, as the aftermath, which only the atomic city's bombs make). tour:
  //   false to leave it out of the biome keys' round. glitchAlt: what the glitch may flip to.
  var BIOMES = {};
  var BIOME_DEFAULTS = {
    lamps: false, clouds: 1, tint: [0, 0, 0], signs: 'plain', road: 'plain', worn: false, ruin: false, pieces: {},
    skyline: null, skylineRuined: null, traffic: 'everyday', planes: 'airliners', rough: 0, dust: 0, sound: null,
    weight: 1, tour: true, glitchAlt: false, parts: {},
  };
  function biome(name, def) {
    BIOMES[name] = Object.assign({name: name}, BIOME_DEFAULTS, def);
  }
  // The biome's part of that name (its settings, or true), or undefined if it hasn't it.
  function has(name, part) {
    return BIOMES[name].parts[part];
  }
  // The biome whose bombs make this one, or itself.
  function homeOf(name) {
    var home = Object.keys(BIOMES).filter(function (b) { return has(b, 'blast') && has(b, 'blast').into === name; })[0];
    return home || name;
  }
  // Each span of the road (SPAN units) is a biome drawn by its weight, never the one before
  // again. The atomic city turns to its `blast.into` (the aftermath) when the bombs fall,
  // BLAST of the way along.
  var BLAST = 0.42;
  var luck = Math.floor(Math.random() * 1e6) + Math.floor(Math.random() * 1e6) * 1e6, spanOf = {};
  function spanBiome(n) {
    if (!spanOf[n]) {
      spanOf[n] = pickBiome(n, n > 0 ? spanBiome(n - 1) : null);
    }
    return spanOf[n];
  }
  // 0 to 1 for span n, evenly spread. flow.hash runs too alike over neighbouring keys: by it
  // the first and last biome came half as often as the rest.
  function mixed(n) {
    var h = Math.imul((n ^ (luck % 2147483647)) | 0, 0x9e3779b1);
    h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function pickBiome(n, before) {
    var names = Object.keys(BIOMES).sort().filter(function (b) { return BIOMES[b].weight > 0 && b !== before; });
    var total = names.reduce(function (sum, b) { return sum + BIOMES[b].weight; }, 0);
    var pick = mixed(n) * total;
    for (var i = 0; i < names.length - 1; i += 1) {
      if ((pick -= BIOMES[names[i]].weight) < 0) {
        return names[i];
      }
    }
    return names[names.length - 1];
  }
  // The span a piece of a layer at `at` is of. Every layer changes over at the same place,
  // passing mid-screen as the road's does, so the layers there are always of one biome.
  function spanOver(at, rate) {
    return spanAt((at - cols / 2) / rate - cols / 2);
  }
  // Where in a layer span `n` begins.
  function spanEdge(n, rate) {
    return (n * SPAN + cols / 2) * rate + cols / 2;
  }
  function spanNow(n) {
    var biome = spanBiome(n);
    return has(biome, 'blast') && boomed[n] ? has(biome, 'blast').into : biome;
  }
  function biomeAt(at, rate) {
    return spanNow(spanOver(at, rate));
  }

  // Where one biome gives way to the next a tile of each is drawn, thinned toward the edge:
  // the old one's outlines sinking and its things fewer, the new one's rising. `thin(x)` is
  // how much of the kind being drawn is kept at x (0 to 1), or null when all of it is.
  var thin = null;
  function kept(x) {
    return !thin || flow.hash('kept' + Math.round(x)) < thin(x);
  }
  // A tile's skyline: heights 0 to 1 at each unit, down to nothing over `ends` at both ends.
  function outline(random, low, high, spacing, ends) {
    var big = noise(random, spacing), small = noise(random, spacing / 4), out = [];
    for (var x = 0; x <= TILE; x += 1) {
      var h = low + (high - low) * (0.78 * big(x) + 0.22 * small(x));
      var edge = Math.min(x, TILE - x) / ends;
      var eased = edge >= 1 ? h : h * (edge * edge * (3 - 2 * edge));
      out.push(eased * (thin ? thin(x) : 1));
    }
    return out;
  }
  // The area under an outline, down to the tile's floor, as the current path.
  function outlinePath(p, line, h) {
    p.beginPath();
    p.moveTo(0, h);
    for (var x = 0; x <= TILE; x += 2) {
      p.lineTo(x, h - line[x] * h);
    }
    p.lineTo(TILE, h);
    p.closePath();
  }
  function shape(p, line, h, fill) {
    outlinePath(p, line, h);
    p.fillStyle = fill;
    p.fill();
  }
  function rect(p, x, y, w, h, fill) {
    p.fillStyle = fill;
    p.fillRect(x, y, w, h);
  }
  function circle(p, x, y, r, fill) {
    p.fillStyle = fill;
    p.beginPath();
    p.arc(x, y, r, 0, 6.2832);
    p.fill();
  }
  // A block, for the underworld: speckled 4 by 4, seams, a lit top. An ember block glows
  // from within, so keeps its own colours by night.
  function cube(p, random, x, y, s, key, haze) {
    var glowing = key === 'ember', base = glowing ? [236, 190, 90] : tone(key, haze, true), px = s / 4;
    rect(p, x, y, s, s, css(base));
    for (var i = 0; i < 5; i += 1) {
      var shade = random();
      var speckle = shade < 0.5 ? [0, 0, 0] : glowing ? [255, 250, 210] : [255, 220, 200];
      var speckleX = x + Math.floor(random() * 4) * px, speckleY = y + Math.floor(random() * 4) * px;
      rect(p, speckleX, speckleY, px, px, css(blend(base, speckle, 0.18 + 0.12 * shade)));
    }
    rect(p, x, y, s, Math.max(0.3, px * 0.5), css(blend(base, [255, 230, 210], 0.15)));
    p.strokeStyle = css(blend(base, [0, 0, 0], 0.4));
    p.lineWidth = Math.min(0.4, s * 0.06);
    p.strokeRect(x + 0.1, y + 0.1, s - 0.2, s - 0.2);
  }
  function tree(p, random, x, bottom, size, haze, round) {
    if (!kept(x)) {
      return;
    }
    rect(p, x - 0.6, bottom - size * 0.3, 1.2, size * 0.3, stuff('earth', haze));
    if (round) {
      var r = size * 0.38, cy = bottom - size * 0.3 - r * 0.9;
      var leaves = p.createRadialGradient(x - r * 0.4, cy - r * 0.4, r * 0.2, x, cy, r * 1.1);
      leaves.addColorStop(0, stuff('treeLight', haze));
      leaves.addColorStop(0.6, stuff('tree', haze));
      leaves.addColorStop(1, stuff('treeDark', haze));
      circle(p, x, cy, r, leaves);
      return;
    }
    var w = size * 0.32, base = bottom - size * 0.2, top = bottom - size;
    p.beginPath();
    p.moveTo(x, top);
    p.lineTo(x - w, base);
    p.lineTo(x + w, base);
    p.closePath();
    // Pines are evergreen: not toned by the season.
    var needles = p.createLinearGradient(x - w, 0, x + w, 0);
    needles.addColorStop(0, stuff('pine', haze));
    needles.addColorStop(1, stuff('pineDark', haze));
    p.fillStyle = needles;
    p.fill();
  }
  var NEON_SIGNS = ['#ff4890', '#48e8ff', '#f8f048', '#a0ff60'];
  // `flat`: no mast on its roof, as in the band's rows.
  function building(p, random, x, w, h, bottom, haze, near, flat) {
    if (!kept(x + w / 2)) {
      return;
    }
    var face = ['city', 'cityDark', 'cityPale'][Math.floor(random() * 3)];
    var foot = face === 'cityPale' ? 'city' : 'cityDark';
    p.fillStyle = vertical(p, bottom - h, bottom, [[0, stuff(face, haze - 0.05)], [1, stuff(foot, haze)]]);
    p.fillRect(x, bottom - h, w, h);
    var sideWidth = Math.max(1, w * 0.12);
    rect(p, x + w - sideWidth, bottom - h, sideWidth, h, stuff('cityDark', haze, 0.6));
    if (random() < 0.3 && !flat) {
      rect(p, x + w * 0.5, bottom - h - 5, 0.6, 5, stuff('rail', haze));
    }
    var lit = light.night > 0.35, gapX = near ? 3 : 2.2, gapY = near ? 4 : 3;
    var unlit = stuff(lit ? 'cityDark' : 'window', haze + (lit ? 0 : 0.2), lit ? 1 : 0.7);
    for (var wy = bottom - h + 2.5; wy < bottom - 2; wy += gapY) {
      for (var wx = x + 1.6; wx < x + w - 1.6; wx += gapX) {
        // Every window draws the same three numbers lit or not, so the layout holds as
        // they come on one by one at dusk.
        var used = random(), when = random(), warm = random();
        var on = used < 0.4 && light.night > 0.2 + when * 0.4;
        var glass = on ? (warm < 0.7 ? '#f8d888' : '#cfe0fa') : unlit;
        rect(p, wx, wy, near ? 1.5 : 1, near ? 2 : 1.2, glass);
      }
    }
    var neon = random() < 0.35, which = random();
    if (near && lit && neon) {
      rect(p, x + 1.4, bottom - h * 0.7 - 0.8, Math.max(3, w - 2.8), 3.2, css([255, 255, 255], 0.12));
      rect(p, x + 2, bottom - h * 0.7, Math.max(3, w - 4), 1.6, NEON_SIGNS[Math.floor(which * 4)]);
    }
  }
  // One of the future's lights: dim by day, bright by night.
  function neon(which, alpha, haze) {
    var on = 0.45 + 0.55 * Math.min(1, light.night * 1.6);
    return css(blend(tone('steelPale', haze), NEON[which], on), alpha);
  }
  // A building gone to ruin: its top broken off ragged, floors open to the sky with their
  // slabs and bars showing, windows black and scorched above, sometimes a hole blown
  // through, sometimes leaning.
  function ruin(p, random, x, w, h, bottom, haze, near) {
    if (!kept(x + w / 2)) {
      return;
    }
    var face = random() < 0.5 ? 'concrete' : 'ash';
    var left = h * (0.75 + 0.25 * random()), right = h * (0.45 + 0.4 * random());
    var shell = new Path2D();
    shell.moveTo(x, bottom);
    shell.lineTo(x, bottom - left);
    for (var sx = x + 1 + random() * 2; sx < x + w - 1; sx += 1 + random() * (near ? 3 : 2)) {
      var top = left + (right - left) * ((sx - x) / w);
      shell.lineTo(sx, bottom - top * (0.86 + 0.14 * random()));
    }
    shell.lineTo(x + w, bottom - right);
    shell.lineTo(x + w, bottom);
    shell.closePath();
    p.save();
    if (random() < 0.25) {
      p.translate(x + w / 2, bottom);
      p.rotate((random() - 0.5) * 0.12);
      p.translate(-x - w / 2, -bottom);
    }
    p.fillStyle = vertical(p, bottom - h, bottom, [[0, stuff(face, haze - 0.05)], [1, stuff('concreteDark', haze)]]);
    p.fill(shell);
    p.save();
    p.clip(shell);
    var sideWidth = Math.max(1, w * 0.12);
    rect(p, x + w - sideWidth, bottom - h, sideWidth, h, stuff('scorch', haze, 0.45));
    var gapX = near ? 3 : 2.2, gapY = near ? 4 : 3, windowWidth = near ? 1.5 : 1;
    for (var wy = bottom - left + 2.5; wy < bottom - 2; wy += gapY) {
      for (var wx = x + 1.6; wx < x + w - 1.6; wx += gapX) {
        if (random() < 0.12) {
          continue;
        }
        rect(p, wx, wy, windowWidth, near ? 2 : 1.2, stuff('scorch', haze * 0.6));
        if (random() < 0.15) {
          var scorch = vertical(p, wy - gapY * 0.8, wy, [[0, stuff('scorch', haze, 0)], [1, stuff('scorch', haze, 0.55)]]);
          rect(p, wx - 0.2, wy - gapY * 0.8, windowWidth + 0.4, gapY * 0.8, scorch);
        }
      }
    }
    if (w > 12 && random() < 0.5) {
      blowHole(p, random, x, w, h, bottom, haze);
    }
    p.restore();
    // The broken floors sticking out at the top, and their bars.
    p.strokeStyle = stuff('concreteDark', haze);
    p.lineWidth = near ? 0.5 : 0.4;
    p.beginPath();
    for (var fy = bottom - right + gapY; fy < bottom - left * 0.5 && fy < bottom - 4; fy += gapY * (1 + Math.floor(random() * 2))) {
      if (random() < 0.5) {
        p.moveTo(x + w, fy);
        p.lineTo(x + w + 1 + random() * (near ? 3 : 2), fy + random() * 0.6);
      }
    }
    p.stroke();
    if (near) {
      p.strokeStyle = stuff('rustDark', haze);
      p.lineWidth = 0.25;
      p.beginPath();
      for (var b = 0; b < 4; b += 1) {
        var bx = x + 1 + random() * (w - 2);
        var by = bottom - (left + (right - left) * (bx - x) / w) * 0.88;
        p.moveTo(bx, by);
        p.lineTo(bx + (random() - 0.5) * 2, by - 2 - random() * 3);
      }
      p.stroke();
    }
    p.restore();
  }
  function blowHole(p, random, x, w, h, bottom, haze) {
    var hx = x + w * (0.2 + 0.5 * random()), hy = bottom - h * (0.3 + 0.35 * random()), hr = w * (0.12 + 0.12 * random());
    p.fillStyle = stuff('scorch', haze * 0.6);
    p.beginPath();
    for (var a = 0; a < 6.2832; a += 0.8) {
      var r = hr * (0.6 + 0.5 * random());
      p[a ? 'lineTo' : 'moveTo'](hx + Math.cos(a) * r, hy + Math.sin(a) * r * 1.2);
    }
    p.closePath();
    p.fill();
  }
  // The band is drawn as rows, far to near, each deeper than the last and scrolling at its
  // own rate (between SLOTS band's `rows`), so the land in front of the hills slides by in
  // perspective. Nothing drawn in a row may cross into the next: it would tear as they drift.
  var rowsOf = {};
  // The rate of the band's ground at `y`.
  function bandRate(y) {
    var band = SLOTS.filter(function (slot) { return slot.rows; })[0], down = (y - RT + band.from) / (band.from - band.to);
    return band.rows[0] + (band.rows[1] - band.rows[0]) * Math.max(0, Math.min(1, down));
  }
  function bandRows(h) {
    if (!rowsOf[h]) {
      var rows = [];
      for (var y = 0; y < h - 0.5;) {
        var deep = Math.min(2 + y * 0.16, h - y);
        rows.push([y, y + deep]);
        y += deep;
      }
      rowsOf[h] = rows;
    }
    return rowsOf[h];
  }
