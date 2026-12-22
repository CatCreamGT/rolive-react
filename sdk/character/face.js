(function () {
  var C = RoChar.core;
  var F = RoChar.faces;
  var O = RoChar.overlays;
  var INK = '#1b1a24';

  function eye(g, k, x, rx, ry, y, bare) {
    var w = rx + 4, h = ry + 7;
    g.fillStyle = INK;
    g.beginPath();
    if (g.roundRect) g.roundRect(x - w, y - h, w * 2, h * 2, w * 0.8); else g.ellipse(x, y, w, h, 0, 0, 7);
    g.fill();
    if (!bare) {
      g.fillStyle = '#fff';
      g.beginPath(); g.arc(x - w * 0.3, y - h * 0.42, w * 0.38, 0, 7); g.fill();
      g.beginPath(); g.arc(x + w * 0.35, y + h * 0.45, w * 0.18, 0, 7); g.fill();
    }
  }

  function smile(g, y, r) {
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.beginPath(); g.arc(64, y + 6, r * 0.6, Math.PI * 0.2, Math.PI * 0.8); g.stroke();
  }

  F.neutral = function (g, k) {
    eye(g, k, 36, k.rx, k.ry, 78); eye(g, k, 92, k.rx, k.ry, 78);
    smile(g, 102, 8);
  };

  F.happy = function (g) {
    g.strokeStyle = INK;
    g.lineWidth = 7;
    [38, 90].forEach(function (x) { g.beginPath(); g.arc(x, 84, 11, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); });
    g.fillStyle = '#7a2030';
    g.beginPath(); g.moveTo(50, 100); g.quadraticCurveTo(64, 122, 78, 100); g.closePath(); g.fill();
  };

  F.surprised = function (g, k) {
    eye(g, k, 38, k.rx, k.ry + 2, 78); eye(g, k, 90, k.rx, k.ry + 2, 78);
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.beginPath(); g.ellipse(64, 108, 6, 8, 0, 0, 7); g.stroke();
  };

  F.angry = function (g, k) {
    eye(g, k, 38, k.rx, k.ry - 4, 84); eye(g, k, 90, k.rx, k.ry - 4, 84);
    g.strokeStyle = INK;
    g.lineWidth = 8;
    g.beginPath(); g.moveTo(22, 56); g.lineTo(52, 70); g.moveTo(106, 56); g.lineTo(76, 70); g.stroke();
    g.lineWidth = 5;
    g.beginPath(); g.moveTo(52, 108); g.lineTo(76, 108); g.stroke();
  };

  F.sad = function (g, k) {
    eye(g, k, 38, k.rx, k.ry - 2, 84); eye(g, k, 90, k.rx, k.ry - 2, 84);
    g.strokeStyle = INK;
    g.lineWidth = 6;
    g.beginPath(); g.moveTo(24, 66); g.lineTo(52, 56); g.moveTo(104, 66); g.lineTo(76, 56); g.stroke();
    g.beginPath(); g.arc(64, 118, 10, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
    g.fillStyle = '#6fb6ff';
    g.beginPath(); g.moveTo(26, 98); g.quadraticCurveTo(20, 110, 26, 114); g.quadraticCurveTo(32, 110, 26, 98); g.fill();
  };

  F.scared = function (g) {
    g.fillStyle = '#fff';
    g.strokeStyle = INK;
    [38, 90].forEach(function (x) { g.beginPath(); g.ellipse(x, 78, 14, 19, 0, 0, 7); g.fill(); g.lineWidth = 4; g.stroke(); });
    g.fillStyle = INK;
    [38, 90].forEach(function (x) { g.beginPath(); g.arc(x, 80, 4.5, 0, 7); g.fill(); });
    g.lineWidth = 5;
    g.beginPath(); g.moveTo(22, 48); g.quadraticCurveTo(38, 38, 54, 50); g.moveTo(106, 48); g.quadraticCurveTo(90, 38, 74, 50); g.stroke();
    g.fillStyle = '#5a1522';
    g.beginPath(); g.ellipse(64, 110, 10, 9, 0, 0, 7); g.fill();
  };

  F.smirk = function (g, k) {
    eye(g, k, 38, k.rx, k.ry - 6, 86, true); eye(g, k, 90, k.rx, k.ry - 6, 86, true);
    g.strokeStyle = INK;
    g.lineWidth = 6;
    g.beginPath(); g.moveTo(26, 76); g.lineTo(52, 76); g.moveTo(78, 76); g.lineTo(104, 76); g.stroke();
    g.lineWidth = 5;
    g.beginPath(); g.moveTo(46, 106); g.quadraticCurveTo(68, 112, 86, 94); g.stroke();
  };

  F.dizzy = function (g) {
    g.strokeStyle = INK;
    g.lineWidth = 6;
    [38, 90].forEach(function (x) { g.beginPath(); g.moveTo(x - 12, 68); g.lineTo(x + 12, 92); g.moveTo(x + 12, 68); g.lineTo(x - 12, 92); g.stroke(); });
    g.lineWidth = 5;
    g.beginPath(); g.moveTo(48, 108); g.quadraticCurveTo(56, 100, 64, 108); g.quadraticCurveTo(72, 116, 80, 108); g.stroke();
  };

  function frame(g, cx, cy) {
    var w = 40, h = 34, r = 9, x = cx - w / 2, y = cy - h / 2;
    g.beginPath();
    g.moveTo(x + r, y);
    g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y);
    g.closePath();
    g.stroke();
  }

  O.glasses = function (g, k, kind) {
    var gy = kind === 'happy' ? 82 : kind === 'scared' ? 78 : 80;
    g.strokeStyle = '#2b2b36';
    g.lineWidth = 5;
    frame(g, 38, gy); frame(g, 90, gy);
    g.beginPath(); g.moveTo(58, gy - 4); g.lineTo(70, gy - 4); g.stroke();
    g.fillStyle = 'rgba(190,225,255,.18)';
    g.fillRect(19, gy - 16, 38, 32); g.fillRect(71, gy - 16, 38, 32);
  };

  O.shades = function (g) {
    g.fillStyle = '#12121a';
    g.fillRect(14, 64, 44, 30); g.fillRect(70, 64, 44, 30); g.fillRect(56, 68, 16, 6);
    g.fillStyle = 'rgba(255,255,255,.35)';
    g.fillRect(20, 68, 14, 4); g.fillRect(76, 68, 14, 4);
  };

  O.mask = function (g) {
    g.fillStyle = '#14141c';
    g.fillRect(6, 56, 116, 46);
    g.fillStyle = '#fff';
    [38, 90].forEach(function (x) { g.beginPath(); g.ellipse(x, 80, 11, 9, 0, 0, 7); g.fill(); });
    g.fillStyle = INK;
    [40, 92].forEach(function (x) { g.beginPath(); g.arc(x, 80, 4.5, 0, 7); g.fill(); });
  };

  RoChar.drawFace = function (cv, o, kind) {
    var g = cv.getContext('2d');
    var f = o.gender === 'f';
    var k = { f: f, rx: f ? 10 : 8, ry: f ? 17 : 15 };
    g.clearRect(0, 0, 128, 128);
    g.fillStyle = C.css(o.skin);
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = INK;
    g.strokeStyle = INK;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    if (f) {
      g.fillStyle = 'rgba(255,110,140,.35)';
      g.beginPath(); g.ellipse(20, 102, 10, 6, 0, 0, 7); g.ellipse(108, 102, 10, 6, 0, 0, 7); g.fill();
    }
    (F[kind] || F.neutral)(g, k, kind);
    if (o.mask) O.mask(g, k, kind);
    if (o.glasses) O.glasses(g, k, kind);
    if (o.shades) O.shades(g, k, kind);
  };
})();