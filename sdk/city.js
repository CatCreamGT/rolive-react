(function () {
  'use strict';
  var T = window.THREE;
  var cache = {};

  function mulberry(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function canvasTex(w, h, draw, key) {
    if (key && cache[key]) return cache[key];
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    draw(cv.getContext('2d'), w, h);
    var t = new T.CanvasTexture(cv);
    t.generateMipmaps = false; t.minFilter = T.LinearFilter;
    if (key) cache[key] = t;
    return t;
  }

  function shade(hex, k) {
    var r = Math.max(0, Math.min(255, ((hex >> 16) & 255) * k));
    var g = Math.max(0, Math.min(255, ((hex >> 8) & 255) * k));
    var b = Math.max(0, Math.min(255, (hex & 255) * k));
    return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
  }

  function facadeTex(base, cols, floors, shop, seed) {
    var key = ['f', base, cols, floors, shop, seed].join('|');
    return canvasTex(cols * 40, floors * 48, function (x, w, h) {
      var r = mulberry(seed * 97 + cols * 13 + floors);
      x.fillStyle = shade(base, 1); x.fillRect(0, 0, w, h);
      for (var f = 0; f < floors; f++) {
        var y0 = h - (f + 1) * 48;
        x.fillStyle = shade(base, 0.82); x.fillRect(0, y0, w, 3);
        x.fillStyle = shade(base, 1.08); x.fillRect(0, y0 + 3, w, 2);
        if (f === 0 && shop) continue;
        for (var c = 0; c < cols; c++) {
          var x0 = c * 40 + 7;
          x.fillStyle = shade(base, 0.6); x.fillRect(x0 - 2, y0 + 9, 30, 32);
          var lit = r() < 0.28;
          var g = x.createLinearGradient(0, y0 + 11, 0, y0 + 39);
          if (lit) { g.addColorStop(0, '#ffe9a8'); g.addColorStop(1, '#f2b64f'); }
          else { g.addColorStop(0, '#6f9bc4'); g.addColorStop(1, '#27425f'); }
          x.fillStyle = g; x.fillRect(x0, y0 + 11, 26, 28);
          x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(x0, y0 + 11, 26, 5);
          x.fillStyle = shade(base, 0.6); x.fillRect(x0 + 12, y0 + 11, 2, 28); x.fillRect(x0, y0 + 24, 26, 2);
          x.fillStyle = shade(base, 0.7); x.fillRect(x0 - 3, y0 + 39, 32, 4);
          if (!lit && r() < 0.3) { x.fillStyle = 'rgba(240,240,240,.55)'; x.fillRect(x0 + 2, y0 + 12, 9, 26); }
        }
      }
      if (shop) {
        var yb = h - 48;
        x.fillStyle = shade(base, 0.7); x.fillRect(0, yb, w, 48);
        var cw = Math.max(1, Math.floor(cols / 2));
        for (var s = 0; s < cw; s++) {
          var sx = s * (w / cw) + 5, sw = w / cw - 10;
          var stripe = [['#e2554a', '#fff1e0'], ['#2f7fd0', '#fff1e0'], ['#2fa36a', '#fff1e0'], ['#e5a824', '#fff1e0']][(seed + s) % 4];
          for (var i = 0; i < 8; i++) { x.fillStyle = stripe[i % 2]; x.fillRect(sx + i * sw / 8, yb + 4, sw / 8 + 1, 11); }
          x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(sx, yb + 15, sw, 3);
          var gg = x.createLinearGradient(0, yb + 18, 0, yb + 46);
          gg.addColorStop(0, '#ffe9b8'); gg.addColorStop(1, '#b98d4a');
          x.fillStyle = gg; x.fillRect(sx + 2, yb + 19, sw - 4, 27);
          x.fillStyle = 'rgba(40,30,20,.75)'; x.fillRect(sx + sw * 0.62, yb + 19, sw * 0.2, 27);
        }
      }
    }, key);
  }

  var matCache = {};
  function lambert(c, map) {
    var k = c + '|' + (map ? map.uuid : '');
    return matCache[k] || (matCache[k] = new T.MeshLambertMaterial(map ? { map: map } : { color: c }));
  }

  function mesh(w, h, d, color, x, y, z, parent) {
    var m = new T.Mesh(new T.BoxGeometry(w, h, d), lambert(color));
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
    if (parent) parent.add(m);
    return m;
  }

  var PALETTE = [0xd98a6a, 0x8fb0d9, 0xe0c46a, 0xb98ad9, 0xc9a35a, 0x9ac7a6, 0xe3a0a0, 0xa7b4c9, 0xd6b38a];

  /* gedung dengan jendela, toko di lantai dasar, parapet dan perlengkapan atap */
  function building(o) {
    var g = new T.Group();
    var w = o.w, h = o.h, d = o.d, seed = o.seed || 1;
    var r = mulberry(seed * 31 + 7);
    var base = o.color || PALETTE[seed % PALETTE.length];
    var floors = Math.max(2, Math.round(h / 1.4));
    var shop = o.shop !== false;
    var tx = facadeTex(base, Math.max(2, Math.round(d / 1.2)), floors, shop, seed);
    var tz = facadeTex(base, Math.max(2, Math.round(w / 1.2)), floors, shop, seed + 3);
    var roof = new T.MeshLambertMaterial({ color: shade(base, 0.7).replace('rgb', 'rgb') });
    var m = new T.Mesh(new T.BoxGeometry(w, h, d), [
      new T.MeshLambertMaterial({ map: tx }), new T.MeshLambertMaterial({ map: tx }),
      roof, roof,
      new T.MeshLambertMaterial({ map: tz }), new T.MeshLambertMaterial({ map: tz }),
    ]);
    m.position.y = h / 2; m.castShadow = true; m.receiveShadow = true; g.add(m);
    mesh(w + 0.25, 0.3, d + 0.25, shade(base, 0.62) ? 0x6a6256 : 0x6a6256, 0, h + 0.15, 0, g);
    var n = 1 + Math.floor(r() * 3), i;
    for (i = 0; i < n; i++) mesh(0.7 + r() * 0.5, 0.45, 0.7 + r() * 0.4, 0x9aa3ab, (r() - 0.5) * (w - 1.4), h + 0.5, (r() - 0.5) * (d - 1.4), g);
    if (r() < 0.45) {
      var tank = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 0.9, 10), lambert(0x7d5a3c));
      tank.position.set((r() - 0.5) * (w - 1.6), h + 0.75, (r() - 0.5) * (d - 1.6)); tank.castShadow = true; g.add(tank);
    }
    if (r() < 0.4) mesh(0.06, 1.4, 0.06, 0x444a55, (r() - 0.5) * (w - 1), h + 1.0, (r() - 0.5) * (d - 1), g);
    g.position.set(o.x, 0, o.z);
    return g;
  }

  function car(color) {
    var g = new T.Group();
    mesh(1.9, 0.5, 0.9, color, 0, 0.45, 0, g);
    mesh(1.0, 0.4, 0.8, 0x27384f, -0.1, 0.88, 0, g);
    mesh(0.9, 0.06, 0.7, shade(color, 0.8) ? 0x222222 : 0x222222, -0.1, 1.1, 0, g).material = lambert(color);
    var ban = new T.CylinderGeometry(0.22, 0.22, 0.14, 20);
    var velg = new T.CylinderGeometry(0.1, 0.1, 0.16, 12);
    [[0.6, 0.42], [-0.6, 0.42], [0.6, -0.42], [-0.6, -0.42]].forEach(function (p) {
      [[ban, 0x15171c], [velg, 0xb8bec7]].forEach(function (d) {
        var w = new T.Mesh(d[0], lambert(d[1]));
        w.rotation.x = Math.PI / 2; w.position.set(p[0], 0.22, p[1]); w.castShadow = true; g.add(w);
      });
    });
    var hl = new T.MeshBasicMaterial({ color: 0xfff2b0 });
    [0.28, -0.28].forEach(function (z) { var l = new T.Mesh(new T.BoxGeometry(0.06, 0.12, 0.2), hl); l.position.set(0.96, 0.5, z); g.add(l); });
    var tl = new T.MeshBasicMaterial({ color: 0xff3b30 });
    [0.28, -0.28].forEach(function (z) { var l = new T.Mesh(new T.BoxGeometry(0.06, 0.1, 0.2), tl); l.position.set(-0.96, 0.5, z); g.add(l); });
    return g;
  }

  function lamp() {
    var g = new T.Group();
    mesh(0.1, 3.4, 0.1, 0x3b4048, 0, 1.7, 0, g);
    mesh(0.7, 0.07, 0.07, 0x3b4048, 0.3, 3.4, 0, g);
    var l = new T.Mesh(new T.BoxGeometry(0.32, 0.1, 0.2), new T.MeshBasicMaterial({ color: 0xfff2b0 }));
    l.position.set(0.6, 3.34, 0); g.add(l);
    return g;
  }

  function tree(scale) {
    var g = new T.Group(), s = scale || 1;
    mesh(0.36 * s, 1.2 * s, 0.36 * s, 0x7a5232, 0, 0.6 * s, 0, g);
    mesh(1.7 * s, 1.3 * s, 1.7 * s, 0x4f9a5a, 0, 1.8 * s, 0, g);
    mesh(1.1 * s, 0.9 * s, 1.1 * s, 0x5fb06a, 0, 2.7 * s, 0, g);
    return g;
  }

  function pavement(w, d, tile, c1, c2) {
    var t = canvasTex(128, 128, function (x, ww, hh) {
      x.fillStyle = c1; x.fillRect(0, 0, ww, hh);
      x.fillStyle = c2; x.fillRect(0, 0, ww, 3); x.fillRect(0, 0, 3, hh);
      x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(64, 64, 64, 64); x.fillRect(0, 0, 64, 64);
    }, 'p' + c1 + c2);
    var tt = t.clone(); tt.needsUpdate = true;
    tt.wrapS = tt.wrapT = T.RepeatWrapping; tt.repeat.set(w / tile, d / tile);
    var m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshLambertMaterial({ map: tt }));
    m.rotation.x = -Math.PI / 2; m.receiveShadow = true;
    return m;
  }

  function planeSign(t1, w, h, bg, fg) {
    var tex = canvasTex(512, Math.round(512 * h / w), function (x, ww, hh) {
      x.fillStyle = bg; x.fillRect(0, 0, ww, hh);
      x.strokeStyle = fg; x.lineWidth = 6; x.strokeRect(8, 8, ww - 16, hh - 16);
      x.fillStyle = fg; x.font = 'bold ' + Math.round(hh * 0.5) + 'px sans-serif';
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t1, ww / 2, hh / 2 + 3);
    }, 'sg' + t1 + bg + fg);
    return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex }));
  }

  window.RoCity = {
    rnd: mulberry, building: building, car: car, lamp: lamp, tree: tree, pavement: pavement,
    planeSign: planeSign, mesh: mesh, PALETTE: PALETTE,
  };
})();
