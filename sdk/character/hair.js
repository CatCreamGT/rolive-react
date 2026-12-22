(function () {
  var C = RoChar.core;
  var H = RoChar.hairs;

  function kit(head, o, R) {
    var cols = o.hairs;
    var h = { head: head, R: R, H0: cols[0], crown: !o.hatOn };
    h.col = function () { return cols[Math.floor(R() * cols.length)]; };
    h.box = function (w, hh, d, c, x, y, z, r) { return C.box(w, hh, d, c, x, y, z, head, r); };
    h.sp = function (r, len, seg, x, y, z, rx, ry, rz) { return C.cone(h.col(), r, len, seg, x, y, z, rx, ry, rz, head); };
    h.cap = function () { h.box(0.96, 0.3, 0.92, h.H0, 0, 0.33, 0, 0.14); };
    h.fringe = function (n, len) {
      if (!h.crown) return;
      for (var j = 0; j < n; j++) h.sp(0.09, len, 3, -0.36 + j * (0.72 / (n - 1)), 0.14, 0.46, Math.PI, 0, 0);
    };
    return h;
  }

  H.messy = function (h, o) {
    var R = h.R, i, j;
    h.cap();
    h.box(0.96, 0.7, 0.3, h.H0, 0, 0.05, -0.36, 0.12);
    h.box(0.2, 0.55, 0.8, h.H0, 0.45, 0.12, 0, 0.08);
    h.box(0.2, 0.55, 0.8, h.H0, -0.45, 0.12, 0, 0.08);
    if (h.crown) {
      for (i = 0; i < 28; i++) {
        var a = R() * 6.28, u = R();
        h.sp(0.1 + R() * 0.07, 0.3 + R() * 0.26, 4, Math.cos(a) * 0.44 * (0.4 + u * 0.6), 0.46 + R() * 0.1, Math.sin(a) * 0.42 * (0.4 + u * 0.6), (R() - 0.5) + Math.sin(a) * 0.5, R() * 3, (R() - 0.5) - Math.cos(a) * 0.5);
      }
    }
    for (j = 0; j < 9; j++) h.sp(0.075, 0.3 + R() * 0.2, 3, -0.4 + j * 0.1, 0.3, 0.44, Math.PI + (R() - 0.5) * 0.4, R() * 3, (R() - 0.5) * 0.5);
  };

  H.short = function (h) {
    var R = h.R, i, j;
    h.cap();
    h.box(0.96, 0.6, 0.3, h.H0, 0, 0.1, -0.34, 0.12);
    h.box(0.16, 0.4, 0.8, h.H0, 0.46, 0.18, 0, 0.06);
    h.box(0.16, 0.4, 0.8, h.H0, -0.46, 0.18, 0, 0.06);
    for (j = 0; j < 7; j++) h.sp(0.09, 0.22 + R() * 0.12, 3, -0.33 + j * 0.11, 0.32, 0.46, Math.PI + (R() - 0.5) * 0.3, R() * 3, (R() - 0.5) * 0.3);
    if (h.crown) for (i = 0; i < 6; i++) h.sp(0.1, 0.2 + R() * 0.15, 4, (R() - 0.5) * 0.8, 0.5, (R() - 0.5) * 0.7, (R() - 0.5) * 0.8, R() * 3, (R() - 0.5) * 0.8);
  };

  H.long = function (h) {
    h.cap();
    h.box(1.0, 1.55, 0.3, h.H0, 0, -0.35, -0.4, 0.14);
    h.box(0.2, 1.0, 0.5, h.H0, 0.48, -0.1, -0.1, 0.08);
    h.box(0.2, 1.0, 0.5, h.H0, -0.48, -0.1, -0.1, 0.08);
    h.box(0.96, 0.14, 0.14, h.H0, 0, 0.2, 0.43, 0.06);
    h.fringe(6, 0.22);
  };

  H.pony = function (h, o) {
    h.cap();
    h.box(0.96, 0.5, 0.3, h.H0, 0, 0.15, -0.36, 0.12);
    h.box(0.16, 0.4, 0.7, h.H0, 0.46, 0.2, -0.05, 0.06);
    h.box(0.16, 0.4, 0.7, h.H0, -0.46, 0.2, -0.05, 0.06);
    h.box(0.96, 0.14, 0.14, h.H0, 0, 0.2, 0.43, 0.06);
    h.fringe(6, 0.22);
    C.ball(o.band || 0xe8506e, 0.2, 0, 0, 0.3, -0.55, h.head);
    h.box(0.26, 0.9, 0.26, h.H0, 0, -0.2, -0.68, 0.1);
    C.cone(h.H0, 0.14, 0.4, 5, 0, -0.85, -0.68, Math.PI, 0, 0, h.head);
  };

  H.bob = function (h) {
    h.cap();
    h.box(1.0, 0.95, 0.32, h.H0, 0, -0.08, -0.38, 0.14);
    h.box(0.2, 0.8, 0.7, h.H0, 0.48, -0.05, -0.05, 0.08);
    h.box(0.2, 0.8, 0.7, h.H0, -0.48, -0.05, -0.05, 0.08);
    h.box(0.98, 0.16, 0.14, h.H0, 0, 0.2, 0.43, 0.06);
    h.box(0.2, 0.3, 0.1, h.H0, 0.4, 0, 0.43, 0.05);
  };

  H.slick = function (h) {
    h.cap();
    h.box(0.96, 0.6, 0.3, h.H0, 0, 0.1, -0.34, 0.12);
    h.box(0.16, 0.4, 0.8, h.H0, 0.46, 0.18, 0, 0.06);
    h.box(0.16, 0.4, 0.8, h.H0, -0.46, 0.18, 0, 0.06);
    var q = h.box(0.76, 0.16, 0.34, h.H0, 0.06, 0.5, 0.32, 0.07);
    q.rotation.x = -0.35;
  };

  H.afro = function (h) {
    var m = C.ball(h.H0, 0.64, 1, 0, 0.36, -0.12, h.head, 1.12, 0.92, 1.0);
    m.rotation.y = 0.4;
    h.box(0.2, 0.5, 0.7, h.H0, 0.46, 0.05, -0.08, 0.08);
    h.box(0.2, 0.5, 0.7, h.H0, -0.46, 0.05, -0.08, 0.08);
  };

  H.bald = function () {};

  H.hijab = function (h, o) {
    var c = o.hijab != null ? o.hijab : o.shirt;
    h.box(1.0, 0.5, 1.0, c, 0, 0.3, -0.04, 0.18);
    h.box(1.0, 1.0, 0.34, c, 0, -0.25, -0.38, 0.15);
    h.box(0.2, 0.95, 0.5, c, 0.46, -0.1, 0.12, 0.1);
    h.box(0.2, 0.95, 0.5, c, -0.46, -0.1, 0.12, 0.1);
    h.box(0.9, 0.14, 0.3, c, 0, -0.4, 0.3, 0.06);
    h.box(1.14, 0.3, 0.82, c, 0, -0.62, -0.04, 0.12);
  };

  RoChar.buildHair = function (head0, o, R) {
    var head = new C.T.Group();
    head.scale.setScalar(1.08);
    head0.add(head);
    var fn = H[o.style] || H.short;
    fn(kit(head, o, R), o);
  };
})();