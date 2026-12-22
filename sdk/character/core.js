(function () {
  var T = window.THREE;
  var mats = {};
  var geos = {};
  var logoTex = null;
  var core = { T: T, S: 0.46 };

  core.M = function (c) {
    return mats[c] || (mats[c] = new T.MeshLambertMaterial({ color: c, flatShading: true }));
  };
  core.cl = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  core.css = function (n) { return '#' + ('000000' + n.toString(16)).slice(-6); };
  core.hash = function (s) {
    var h = 2166136261;
    s = String(s);
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  };
  core.rng = function (seed) {
    var s = seed >>> 0;
    return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  };
  core.pick = function (R, list) { return list[Math.floor(R() * list.length)]; };

  core.rbox = function (w, h, d, r) {
    var key = [w, h, d, r].join('|');
    if (geos[key]) return geos[key];
    var g = new T.BoxGeometry(w, h, d, 4, 4, 4);
    var p = g.attributes.position, v = new T.Vector3(), c = new T.Vector3(), q = new T.Vector3();
    var hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r;
    for (var i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      c.set(core.cl(v.x, -hx, hx), core.cl(v.y, -hy, hy), core.cl(v.z, -hz, hz));
      q.copy(v).sub(c);
      if (q.lengthSq() > 1e-9) { q.normalize().multiplyScalar(r); v.copy(c).add(q); }
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    geos[key] = g;
    return g;
  };

  core.box = function (w, h, d, color, x, y, z, parent, r) {
    var rad = r == null ? Math.min(0.07, Math.min(w, h, d) / 3) : r;
    var m = new T.Mesh(core.rbox(w, h, d, rad), core.M(color));
    m.position.set(x, y, z);
    m.castShadow = true;
    parent.add(m);
    return m;
  };

  core.cone = function (color, r, h, seg, x, y, z, rx, ry, rz, parent) {
    var m = new T.Mesh(new T.ConeGeometry(r, h, seg), core.M(color));
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = true;
    parent.add(m);
    return m;
  };

  core.ball = function (color, r, detail, x, y, z, parent, sx, sy, sz) {
    var m = new T.Mesh(new T.IcosahedronGeometry(r, detail), core.M(color));
    m.position.set(x, y, z);
    m.scale.set(sx || 1, sy || 1, sz || 1);
    m.castShadow = true;
    parent.add(m);
    return m;
  };

  core.logo = function () {
    if (logoTex) return logoTex;
    var cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    var g = cv.getContext('2d');
    g.fillStyle = '#f3f3f8';
    g.font = 'bold 52px Arial';
    g.textAlign = 'center';
    g.fillText('R', 32, 50);
    logoTex = new T.CanvasTexture(cv);
    return logoTex;
  };

  window.RoChar = { core: core, faces: {}, overlays: {}, hairs: {}, hats: {}, extras: {}, poses: {}, roles: {} };
})();