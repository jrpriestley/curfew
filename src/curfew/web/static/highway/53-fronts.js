  // ------------------------------------------------------------ the fronts --
  // The battlefield's skyline (`skyline: 'fronts'`): the far places of its wars, mashed up as
  // the rest of it is. Each place on it is one of FRONTS, by its seed: Stalingrad's gutted
  // blocks, its grain elevator, a factory's chimneys and Mamayev Kurgan, scarred; Ypres's
  // Cloth Hall and its broken belfry; Monte Cassino's abbey ruined on its hill; the Reichstag
  // with its dome down to its ribs; the Brandenburg Gate; a bluff over Normandy's shore, its bunker and hedgehogs. All drawn here,
  // as sprites (52-skyline), hazed as far things are.
  var FRONT_HAZE = 0.45;
  // Stalingrad's blocks twice: the city most of all.
  var FRONTS = [blocks, blocks, elevator, factory, kurgan, clothHall, cassino, reichstag, gate, bluff];
  RISES.fronts = {gap: 52, empty: 0.12, salt: 233, make: function (p, random) {
    // Not by the generator's first draw: that follows the seed it's made from, and
    // neighbouring places' seeds ran alike, so one place came again and again.
    return FRONTS[Math.floor(random() * 9973) % FRONTS.length](p, random);
  }};
  // A sprite's box: a place `w` wide and `h` high, drawn with its foot at h.
  function front(w, h, draw) {
    return {width: w, height: h, draw: draw};
  }
  // Holes blown through a wall: the sky shows through them.
  function blowThrough(p, random, x, y, w, h, many) {
    p.save();
    p.globalCompositeOperation = 'destination-out';
    for (var i = 0; i < many; i += 1) {
      p.beginPath();
      p.ellipse(x + random() * w, y + random() * h, 0.8 + random() * 1.8, 0.7 + random() * 1.4, random(), 0, 6.2832);
      p.fill();
    }
    p.restore();
  }
  // A top edge broken off ragged, from (x, y) to (x + w, y), down to `deep` below it.
  function ragged(p, random, x, y, w, deep) {
    for (var sx = x; sx <= x + w; sx += 0.8 + random() * 1.6) {
      p.lineTo(sx, y + random() * deep);
    }
    p.lineTo(x + w, y);
  }

  // Stalingrad: a street of gutted blocks of flats, windows empty, tops broken.
  function blocks(p, random) {
    var widths = [], tall = [], many = 2 + Math.floor(random() * 2);
    for (var i = 0; i < many; i += 1) {
      widths.push(10 + random() * 12);
      tall.push(16 + random() * 20);
    }
    var w = widths.reduce(function (a, b) { return a + b + 1; }, 2), h = Math.max.apply(null, tall) + 4;
    return front(w, h, function () {
      var x = 1;
      widths.forEach(function (bw, n) {
        ruin(p, random, x, bw, tall[n], h, FRONT_HAZE, false);
        x += bw + 1;
      });
    });
  }
  // Stalingrad's grain elevator: a great block of concrete silos, ribbed, its working tower
  // standing taller at one end, shelled through.
  function elevator(p, random) {
    var w = 22, h = 46;
    return front(w, h, function () {
      var face = vertical(p, 10, h, [[0, stuff('concrete', FRONT_HAZE - 0.05)], [1, stuff('concreteDark', FRONT_HAZE)]]);
      p.fillStyle = face;
      p.beginPath();
      p.moveTo(1, h);
      p.lineTo(1, 2);
      p.lineTo(8, 2);
      p.lineTo(8, 12);
      ragged(p, random, 8, 12, 13, 2);
      p.lineTo(21, h);
      p.closePath();
      p.fill();
      p.strokeStyle = stuff('concreteDark', FRONT_HAZE);
      p.lineWidth = 0.35;
      p.beginPath();
      for (var rib = 9.6; rib < 21; rib += 2.2) {
        segment(p, rib, 14, rib, h);
      }
      p.stroke();
      for (var row = 4; row < 40; row += 4) {
        rect(p, 3, row, 3, 1, stuff('scorch', FRONT_HAZE * 0.6));
      }
      blowThrough(p, random, 2, 6, 18, 30, 7);
    });
  }
  // A tractor works: a long hall, its saw-tooth roof stripped, three chimneys, one broken.
  function factory(p, random) {
    var w = 46, h = 42;
    return front(w, h, function () {
      var tops = [4, 0, 20 + random() * 8];
      [8, 18, 32].forEach(function (cx, n) {
        rect(p, cx, tops[n], 2.4, h - tops[n], stuff('brick', FRONT_HAZE + 0.1));
        rect(p, cx - 0.3, tops[n], 3, 1, stuff('brickDark', FRONT_HAZE));
      });
      p.fillStyle = vertical(p, h - 14, h, [[0, stuff('ash', FRONT_HAZE)], [1, stuff('concreteDark', FRONT_HAZE)]]);
      p.beginPath();
      p.moveTo(1, h);
      p.lineTo(1, h - 10);
      for (var t = 1; t < 44; t += 5) {
        // A tooth of the roof, or (now and then) only its frame left.
        p.lineTo(t + 4, random() < 0.3 ? h - 10 : h - 14);
        p.lineTo(t + 5, h - 10);
      }
      p.lineTo(45, h);
      p.closePath();
      p.fill();
      for (var wx = 3; wx < 44; wx += 3) {
        rect(p, wx, h - 8, 1.6, 4, stuff('scorch', FRONT_HAZE * 0.6));
      }
      blowThrough(p, random, 2, h - 12, 40, 8, 5);
    });
  }
  // Mamayev Kurgan: the low hill over the city, fought over for months, cratered all over,
  // trenches across it and stumps on top.
  function kurgan(p, random) {
    var w = 70, h = 20;
    return front(w, h, function () {
      p.fillStyle = vertical(p, 2, h, [[0, stuff('mud', FRONT_HAZE)], [1, stuff('mudDark', FRONT_HAZE)]]);
      p.beginPath();
      p.moveTo(0, h);
      p.quadraticCurveTo(35, -10, 70, h);
      p.closePath();
      p.fill();
      for (var c = 0; c < 9; c += 1) {
        var cx = 10 + random() * 50, top = h - (h - 2) * (1 - Math.pow((cx - 35) / 35, 2));
        ellipse(p, cx, top + 1 + random() * (h - top - 2), 1.4 + random(), 0.5, stuff('scorch', FRONT_HAZE, 0.6));
      }
      p.strokeStyle = stuff('deadwood', FRONT_HAZE);
      p.lineWidth = 0.4;
      p.beginPath();
      for (var s = 0; s < 5; s += 1) {
        var sx = 26 + random() * 18;
        segment(p, sx, 3 + Math.abs(sx - 35) * 0.2, sx + (random() - 0.5), -1 + Math.abs(sx - 35) * 0.2);
      }
      p.stroke();
    });
  }
  // Ypres's Cloth Hall: a long hall of pointed windows, the belfry over its middle shot
  // down to a stump, its pinnacles broken.
  function clothHall(p, random) {
    var w = 50, h = 40;
    return front(w, h, function () {
      var stone = vertical(p, 4, h, [[0, stuff('wall', FRONT_HAZE)], [1, stuff('cliffDark', FRONT_HAZE)]]);
      p.fillStyle = stone;
      p.beginPath();
      p.moveTo(1, h);
      p.lineTo(1, h - 10);
      ragged(p, random, 1, h - 12, 19, 3);
      p.lineTo(20, 4);
      ragged(p, random, 20, 4, 10, 6);
      p.lineTo(30, h - 12);
      ragged(p, random, 30, h - 12, 19, 3);
      p.lineTo(49, h);
      p.closePath();
      p.fill();
      p.fillStyle = stuff('scorch', FRONT_HAZE * 0.6);
      for (var ax = 3; ax < 48; ax += 3) {
        if (ax > 19 && ax < 30) {
          continue;
        }
        p.beginPath();
        p.moveTo(ax, h - 3);
        p.lineTo(ax, h - 7);
        p.lineTo(ax + 0.7, h - 8.4);
        p.lineTo(ax + 1.4, h - 7);
        p.lineTo(ax + 1.4, h - 3);
        p.closePath();
        p.fill();
      }
      for (var by = 12; by < h - 6; by += 7) {
        rect(p, 23, by, 1.2, 4.5, stuff('scorch', FRONT_HAZE * 0.6));
        rect(p, 26, by, 1.2, 4.5, stuff('scorch', FRONT_HAZE * 0.6));
      }
      blowThrough(p, random, 4, h - 10, 42, 6, 4);
    });
  }
  // Monte Cassino: the abbey along its hilltop, bombed to shells of walls.
  function cassino(p, random) {
    var w = 64, h = 40;
    return front(w, h, function () {
      p.fillStyle = vertical(p, 14, h, [[0, stuff('rock', FRONT_HAZE)], [1, stuff('rockDark', FRONT_HAZE)]]);
      p.beginPath();
      p.moveTo(0, h);
      p.quadraticCurveTo(14, 18, 24, 16);
      p.lineTo(42, 16);
      p.quadraticCurveTo(52, 18, 64, h);
      p.closePath();
      p.fill();
      p.fillStyle = vertical(p, 4, 16, [[0, stuff('cream', FRONT_HAZE)], [1, stuff('wall', FRONT_HAZE)]]);
      p.beginPath();
      p.moveTo(20, 16.4);
      p.lineTo(20, 8);
      ragged(p, random, 20, 6, 26, 4);
      p.lineTo(46, 16.4);
      p.closePath();
      p.fill();
      // What's left of the church's dome, at the middle.
      p.beginPath();
      p.arc(33, 7, 3, Math.PI, Math.PI * 1.6);
      p.lineTo(33, 7);
      p.closePath();
      p.fill();
      for (var wy = 9; wy < 15; wy += 2.6) {
        for (var wx = 21.5; wx < 45; wx += 2) {
          if (random() < 0.8) {
            rect(p, wx, wy, 0.8, 1.2, stuff('scorch', FRONT_HAZE * 0.6));
          }
        }
      }
      blowThrough(p, random, 21, 8, 24, 7, 5);
    });
  }
  // The Reichstag: its long front, towers at its corners, columns in the middle, and its
  // dome burnt down to the ribs of its frame.
  function reichstag(p, random) {
    var w = 46, h = 32;
    return front(w, h, function () {
      var stone = vertical(p, 10, h, [[0, stuff('concrete', FRONT_HAZE)], [1, stuff('ash', FRONT_HAZE)]]);
      p.fillStyle = stone;
      p.fillRect(2, h - 14, 42, 14);
      p.fillRect(2, h - 19, 7, 19);
      p.fillRect(37, h - 19, 7, 19);
      // The portico: a pediment over its columns.
      p.beginPath();
      p.moveTo(15, h - 14);
      p.lineTo(23, h - 18);
      p.lineTo(31, h - 14);
      p.closePath();
      p.fill();
      for (var c = 16; c < 31; c += 2.4) {
        rect(p, c, h - 13, 0.8, 11, stuff('concreteDark', FRONT_HAZE));
      }
      for (var wx = 4; wx < 43; wx += 2.6) {
        if (wx < 14 || wx > 31) {
          rect(p, wx, h - 11, 1, 2, stuff('scorch', FRONT_HAZE * 0.6));
          rect(p, wx, h - 6, 1, 2, stuff('scorch', FRONT_HAZE * 0.6));
        }
      }
      // The dome's ribs, and the ring at their top.
      p.strokeStyle = stuff('steel', FRONT_HAZE + 0.1);
      p.lineWidth = 0.35;
      p.beginPath();
      for (var r = 0; r <= 6; r += 1) {
        var a = Math.PI + r * Math.PI / 6;
        p.moveTo(23 + Math.cos(a) * 9, h - 18);
        p.quadraticCurveTo(23 + Math.cos(a) * 9, h - 18 - Math.abs(Math.sin(a)) * 8, 23 + Math.cos(a) * 2, h - 27);
      }
      p.moveTo(14, h - 21);
      p.lineTo(32, h - 21);
      p.stroke();
      blowThrough(p, random, 4, h - 13, 38, 10, 5);
    });
  }
  // The Brandenburg Gate: six columns under their beam and attic, the chariot and its four
  // horses on top.
  function gate(p, random) {
    var w = 32, h = 22;
    return front(w, h, function () {
      var stone = stuff('cliff', FRONT_HAZE), shade = stuff('cliffDark', FRONT_HAZE);
      rect(p, 2, h - 14, 28, 3, stone);
      rect(p, 7, h - 17, 18, 3, stone);
      for (var c = 0; c < 6; c += 1) {
        rect(p, 3 + c * 5, h - 11, 1.6, 11, stone);
        rect(p, 3 + c * 5 + 1.1, h - 11, 0.5, 11, shade);
      }
      rect(p, 2, h - 11.6, 28, 0.6, shade);
      // The quadriga: horses abreast, the chariot and its driver behind them.
      p.fillStyle = stuff('oliveDark', FRONT_HAZE);
      p.beginPath();
      p.moveTo(13, h - 17);
      p.lineTo(14, h - 19.4);
      p.lineTo(16.6, h - 20);
      p.lineTo(18, h - 21.4);
      p.lineTo(18.6, h - 19.6);
      p.lineTo(19.4, h - 17);
      p.closePath();
      p.fill();
      rect(p, 15, h - 21.6, 0.6, 2, stuff('oliveDark', FRONT_HAZE));
    });
  }
  // A bluff over the shore: its bunker's slit, wire, the hedgehogs below.
  function bluff(p, random) {
    var w = 56, h = 18;
    return front(w, h, function () {
      p.fillStyle = vertical(p, 4, h, [[0, stuff('grassDark', FRONT_HAZE)], [0.3, stuff('cliff', FRONT_HAZE)], [1, stuff('cliffDark', FRONT_HAZE)]]);
      p.beginPath();
      p.moveTo(0, h);
      p.lineTo(4, 6);
      p.quadraticCurveTo(28, 2, 50, 5);
      p.lineTo(56, h);
      p.closePath();
      p.fill();
      rect(p, 22, 1.4, 10, 3.6, stuff('concrete', FRONT_HAZE));
      rect(p, 24, 3, 6, 0.8, stuff('scorch', FRONT_HAZE * 0.5));
      p.strokeStyle = stuff('rustDark', FRONT_HAZE);
      p.lineWidth = 0.3;
      p.beginPath();
      for (var hx = 4; hx < 54; hx += 3 + random() * 3) {
        segment(p, hx - 0.8, h, hx + 0.8, h - 1.6);
        segment(p, hx + 0.8, h, hx - 0.8, h - 1.6);
      }
      p.stroke();
    });
  }
