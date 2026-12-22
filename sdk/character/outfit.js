(function () {
  var C = RoChar.core;
  var E = RoChar.extras;
  var GOLD = 0xe0b030;
  var DARK = 0x15151d;

  E.hood = function (torso, o, d) {
    C.box(d.tw * 0.9, 0.4, 0.34, o.hood, 0, 0.5, -0.3, torso, 0.1);
    [-0.13, 0.13].forEach(function (x) { C.box(0.045, 0.38, 0.03, 0xf3f3f8, x, 0.18, d.td / 2 + 0.03, torso, 0.015); });
  };

  E.stripes = function (torso, o, d) {
    for (var y = -0.3; y <= 0.4; y += 0.2) C.box(d.tw + 0.02, 0.1, d.td + 0.02, o.stripes, 0, y, 0, torso, 0.02);
  };

  E.collar = function (torso, o, d) {
    C.box(0.5, 0.12, 0.06, 0xf3f3f8, 0, 0.46, d.td / 2 + 0.01, torso, 0.03);
    C.box(0.14, 0.5, 0.05, 0xf3f3f8, -0.16, 0.2, d.td / 2 + 0.01, torso, 0.02).rotation.z = -0.35;
    C.box(0.14, 0.5, 0.05, 0xf3f3f8, 0.16, 0.2, d.td / 2 + 0.01, torso, 0.02).rotation.z = 0.35;
  };

  E.tie = function (torso, o, d) {
    C.box(0.14, 0.12, 0.07, o.tie, 0, 0.42, d.td / 2 + 0.04, torso, 0.03);
    C.box(0.1, 0.6, 0.06, o.tie, 0, 0.1, d.td / 2 + 0.04, torso, 0.03);
  };

  E.pocket = function (torso, o, d) {
    C.box(0.26, 0.24, 0.04, o.pocket, 0.2, 0.15, d.td / 2 + 0.02, torso, 0.03);
  };

  E.logo = function (torso, o, d) {
    var T = C.T;
    var lg = new T.Mesh(new T.PlaneGeometry(0.22, 0.22), new T.MeshBasicMaterial({ map: C.logo(), transparent: true }));
    lg.position.set(0.24, 0.2, d.td / 2 + 0.03);
    torso.add(lg);
  };

  E.apron = function (torso, o, d) {
    C.box(d.tw * 0.8, 0.8, 0.04, 0xfff7e6, 0, -0.1, d.td / 2 + 0.03, torso, 0.02);
    C.box(0.06, 0.4, 0.04, 0xfff7e6, -0.2, 0.45, d.td / 2 + 0.03, torso, 0.02);
    C.box(0.06, 0.4, 0.04, 0xfff7e6, 0.2, 0.45, d.td / 2 + 0.03, torso, 0.02);
  };

  E.badge = function (torso, o, d) {
    C.box(0.2, 0.22, 0.04, GOLD, 0.24, 0.2, d.td / 2 + 0.03, torso, 0.03);
  };

  E.belt = function (torso, o, d) {
    C.box(d.tw + 0.04, 0.12, d.td + 0.04, DARK, 0, -0.36, 0, torso, 0.03);
    C.box(0.14, 0.12, 0.05, GOLD, 0, -0.36, d.td / 2 + 0.03, torso, 0.02);
  };

  E.epaulet = function (torso, o, d) {
    [-1, 1].forEach(function (s) {
      C.box(0.3, 0.08, 0.42, o.epaulet, s * (d.tw / 2 - 0.12), 0.52, 0, torso, 0.03);
      C.box(0.3, 0.03, 0.1, GOLD, s * (d.tw / 2 - 0.12), 0.57, 0, torso, 0.01);
    });
  };

  E.holster = function (torso, o, d) {
    C.box(0.2, 0.34, 0.14, DARK, d.tw / 2 - 0.12, -0.4, d.td / 2 + 0.04, torso, 0.04);
  };

  E.chain = function (torso, o, d) {
    C.box(0.42, 0.05, 0.04, GOLD, 0, 0.38, d.td / 2 + 0.03, torso, 0.02);
    C.ball(GOLD, 0.07, 0, 0, 0.26, d.td / 2 + 0.04, torso);
  };

  E.pearls = function (torso, o, d) {
    for (var i = -3; i <= 3; i++) C.ball(0xf6f1e6, 0.035, 0, i * 0.06, 0.4 + 0.1 * (i / 3) * (i / 3), d.td / 2 + 0.03, torso);
  };

  E.bag = function (torso, o, d) {
    C.ball(0xb98a4a, 0.3, 1, 0, -0.05, -(d.td / 2 + 0.28), torso, 1, 1.2, 1);
    C.box(0.14, 0.14, 0.14, 0x8a6430, 0, 0.32, -(d.td / 2 + 0.22), torso, 0.04);
  };

  RoChar.EXTRA_ORDER = ['hood', 'stripes', 'collar', 'tie', 'pocket', 'logo', 'apron', 'badge', 'belt', 'epaulet', 'holster', 'chain', 'pearls', 'bag'];
})();