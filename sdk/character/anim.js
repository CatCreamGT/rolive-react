(function () {
  var P = RoChar.poses;

  function blank() {
    return { armLx: 0, armRx: 0, armLz: 0, armRz: 0, legLx: 0, legRx: 0, headX: 0, headZ: 0, bodyX: 0, bodyZ: 0, bodyY: 0 };
  }

  P.idle = function (p, t) {
    var s = Math.sin(t * 2);
    p.armLz = 0.05 + s * 0.02;
    p.armRz = -0.05 - s * 0.02;
    p.headX = s * 0.02;
  };

  P.walk = function (p, t, k, ph) {
    var s = Math.sin(ph);
    p.legLx = s * 0.6 * k; p.legRx = -s * 0.6 * k;
    p.armLx = -s * 0.55 * k; p.armRx = s * 0.55 * k;
    p.bodyY = Math.abs(Math.cos(ph)) * 0.04 * k;
    p.headZ = Math.sin(ph) * 0.03 * k;
  };

  P.run = function (p, t, k, ph) {
    var s = Math.sin(ph);
    p.legLx = s * 1.0 * k; p.legRx = -s * 1.0 * k;
    p.armLx = -s * 1.1 * k; p.armRx = s * 1.1 * k;
    p.armLz = 0.12; p.armRz = -0.12;
    p.bodyX = 0.18 * k;
    p.bodyY = Math.abs(Math.cos(ph)) * 0.1 * k;
  };

  P.jump = function (p, t, k) {
    var u = Math.sin(t * 6);
    p.bodyY = Math.max(0, u) * 0.7 * k;
    p.armLx = -2.7; p.armRx = -2.7;
    p.armLz = 0.3 + Math.sin(t * 12) * 0.15; p.armRz = -0.3 - Math.sin(t * 12) * 0.15;
    p.legLx = u > 0 ? -0.5 : 0; p.legRx = u > 0 ? 0.3 : 0;
    p.bodyX = -0.05;
  };

  P.surprised = function (p, t, k) {
    p.bodyY = Math.max(0, Math.sin(t * 14)) * (t < 0.25 ? 0.3 : 0) * k;
    p.armLx = -2.1; p.armRx = -2.1; p.armLz = 0.55; p.armRz = -0.55;
    p.bodyX = -0.2; p.headX = -0.2;
  };

  P.scared = function (p, t, k) {
    var s = Math.sin(t * 30);
    p.armLx = -2.4 + s * 0.2; p.armRx = -2.4 - s * 0.2;
    p.armLz = 0.2; p.armRz = -0.2;
    p.legLx = s * 0.25; p.legRx = -s * 0.25;
    p.bodyZ = s * 0.05; p.bodyX = -0.1;
  };

  P.cheer = function (p, t, k) {
    p.bodyY = Math.abs(Math.sin(t * 9)) * 0.3 * k;
    p.armLx = -2.8; p.armRx = -2.8;
    p.armLz = 0.3 * Math.sin(t * 9); p.armRz = -0.3 * Math.sin(t * 9);
  };

  P.wave = function (p, t) {
    p.armRx = -2.5; p.armRz = -0.4 + Math.sin(t * 8) * 0.4;
  };

  P.sad = function (p) {
    p.headX = 0.5; p.bodyX = 0.12;
    p.armLx = 0.1; p.armRx = 0.1;
  };

  P.cuffed = function (p) {
    p.armLx = -1.25; p.armRx = -1.25; p.headX = 0.35;
  };

  P.dizzy = function (p, t) {
    var s = Math.sin(t * 5);
    p.bodyZ = s * 0.18; p.headZ = Math.sin(t * 5 + 1) * 0.3; p.headX = 0.2;
    p.armLx = 0.4 + s * 0.2; p.armRx = 0.4 - s * 0.2;
    p.legLx = s * 0.1; p.legRx = -s * 0.1;
  };

  function lerp(a, b, k) { return a + (b - a) * k; }

  function apply(g, p, k) {
    var u = g.userData;
    u.armL.rotation.x = lerp(u.armL.rotation.x, p.armLx, k);
    u.armR.rotation.x = lerp(u.armR.rotation.x, p.armRx, k);
    u.armL.rotation.z = lerp(u.armL.rotation.z, p.armLz, k);
    u.armR.rotation.z = lerp(u.armR.rotation.z, p.armRz, k);
    u.legL.rotation.x = lerp(u.legL.rotation.x, p.legLx, k);
    u.legR.rotation.x = lerp(u.legR.rotation.x, p.legRx, k);
    u.head.rotation.x = lerp(u.head.rotation.x, p.headX, k);
    u.head.rotation.z = lerp(u.head.rotation.z, p.headZ, k);
    u.inner.rotation.x = lerp(u.inner.rotation.x, p.bodyX, k);
    u.inner.rotation.z = lerp(u.inner.rotation.z, p.bodyZ, k);
    u.inner.position.y = lerp(u.inner.position.y, p.bodyY, k);
  }

  RoChar.act = function (g, name, ms) {
    var n = performance.now() / 1000;
    g.userData.act = { name: name, t0: n, until: n + ms / 1000 };
  };

  RoChar.pose = function (g, name, phase, k, blend) {
    var u = g.userData;
    var n = performance.now() / 1000;
    var t = n, ph = phase || 0;
    if (u.act && n < u.act.until) {
      name = u.act.name;
      t = n - u.act.t0;
      ph = t * 10;
    }
    var p = blank();
    (P[name] || P.idle)(p, t, k == null ? 1 : k, ph);
    apply(g, p, blend == null ? 0.35 : blend);
  };

  RoChar.reset = function (g) {
    apply(g, blank(), 1);
    g.userData.act = null;
  };
})();