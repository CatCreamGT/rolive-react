(function () {
  var T = RoChar.core.T;
  var C = RoChar.core;

  function normalize(o) {
    var opt = {};
    for (var k in o) opt[k] = o[k];
    opt.gender = opt.gender === 'f' ? 'f' : 'm';
    opt.skin = opt.skin == null ? 0xf1c9a0 : opt.skin;
    opt.shirt = opt.shirt == null ? 0x61afef : opt.shirt;
    opt.pants = opt.pants == null ? 0x2c3e5a : opt.pants;
    opt.acc = opt.acc == null ? 0xf3f3f8 : opt.acc;
    opt.style = opt.style || 'short';
    opt.bottomType = opt.bottomType || 'pants';
    opt.hairs = opt.hairs || (opt.hair != null ? [opt.hair, opt.hair, opt.hair] : [0x2a1d14, 0x3a291c, 0x1c140e]);
    if (opt.hat != null && !opt.hatType) opt.hatType = opt.brim != null ? 'police' : 'cap';
    opt.hatOn = opt.hat != null;
    opt.shoe = opt.shoe == null ? (opt.hatOn ? 0x15151d : 0xf3f3f8) : opt.shoe;
    opt.baseFace = opt.baseFace || 'neutral';
    return opt;
  }

  RoChar.make = function (o) {
    var opt = normalize(o || {});
    var R = C.rng(opt.seed || C.hash(JSON.stringify([opt.skin, opt.shirt, opt.pants, opt.style, opt.hairs[0]])));
    var f = opt.gender === 'f';
    var d = { tw: f ? 0.84 : 1.0, td: f ? 0.5 : 0.56 };

    var inner = new T.Group();
    inner.scale.setScalar(C.S);
    var outer = new T.Group();
    outer.rotation.order = 'YXZ';
    outer.add(inner);

    var torso = new T.Group();
    torso.position.y = 1.5;
    inner.add(torso);
    C.box(d.tw, 1.0, d.td, opt.shirt, 0, 0, 0, torso, 0.1);
    C.box(d.tw + 0.03, 0.1, d.td + 0.03, opt.acc, 0, -0.48, 0, torso, 0.04);
    if (opt.hood == null) C.box(0.34, 0.12, 0.06, opt.skin, 0, 0.5, d.td / 2 - 0.03, torso, 0.04);
    RoChar.EXTRA_ORDER.forEach(function (name) {
      if (opt[name] && RoChar.extras[name]) RoChar.extras[name](torso, opt, d);
    });

    var head = new T.Group();
    head.position.y = 1.03;
    head.scale.setScalar(1.3);
    torso.add(head);
    var cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    var tex = new T.CanvasTexture(cv);
    RoChar.drawFace(cv, opt, opt.baseFace);
    tex.needsUpdate = true;
    var skinMat = C.M(opt.skin);
    var hm = new T.Mesh(C.rbox(0.86, 0.8, 0.8, 0.2), [skinMat, skinMat, skinMat, skinMat, new T.MeshLambertMaterial({ map: tex }), skinMat]);
    hm.castShadow = true;
    head.add(hm);
    RoChar.buildHair(head, opt, R);
    if (opt.hatOn) RoChar.buildHat(head, opt);

    var arms = [];
    [-1, 1].forEach(function (s) {
      var arm = new T.Group();
      arm.position.set(s * (d.tw / 2 + 0.24), 0.4, 0);
      torso.add(arm);
      var aw = f ? 0.38 : 0.46;
      C.box(aw, 0.5, aw + 0.02, opt.shirt, 0, -0.2, 0, arm, 0.1);
      C.box(aw + 0.02, 0.07, aw + 0.04, opt.acc, 0, -0.34, 0, arm, 0.03);
      C.box(aw - 0.06, 0.52, aw - 0.06, opt.skin, 0, -0.7, 0, arm, 0.1);
      arms.push(arm);
    });

    var legs = [];
    var lw = f ? 0.44 : 0.5;
    [-1, 1].forEach(function (s) {
      var leg = new T.Group();
      leg.position.set(s * (f ? 0.22 : 0.26), 1.0, 0);
      inner.add(leg);
      if (opt.bottomType === 'pants') C.box(lw, 0.76, 0.52, opt.pants, 0, -0.38, 0, leg, 0.1);
      else if (opt.bottomType === 'shorts') {
        C.box(lw + 0.02, 0.4, 0.54, opt.pants, 0, -0.2, 0, leg, 0.1);
        C.box(lw - 0.08, 0.4, 0.42, opt.skin, 0, -0.6, 0, leg, 0.08);
      } else C.box(lw - 0.08, 0.76, 0.42, opt.skin, 0, -0.38, 0, leg, 0.1);
      C.box(lw + 0.04, 0.34, 0.62, opt.shoe, 0, -0.83, 0.07, leg, 0.15);
      legs.push(leg);
    });
    if (opt.bottomType === 'skirt') {
      var sk = new T.Mesh(new T.CylinderGeometry(0.38, 0.62, 0.5, 8), C.M(opt.pants));
      sk.position.y = 0.95;
      sk.castShadow = true;
      inner.add(sk);
    }

    var timer = 0;
    var current = opt.baseFace;
    function face(kind, ms) {
      clearTimeout(timer);
      if (kind !== current) {
        current = kind;
        RoChar.drawFace(cv, opt, kind);
        tex.needsUpdate = true;
      }
      if (ms && kind !== opt.baseFace) timer = setTimeout(function () { face(opt.baseFace); }, ms);
    }

    outer.userData = {
      legL: legs[0], legR: legs[1], armL: arms[0], armR: arms[1],
      head: head, inner: inner, torso: torso, face: face, opt: opt, act: null,
      dispose: function () { clearTimeout(timer); tex.dispose(); },
    };
    return outer;
  };
})();