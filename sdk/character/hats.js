(function () {
  var C = RoChar.core;
  var Hats = RoChar.hats;

  Hats.cap = function (head, o) {
    C.box(1.0, 0.26, 0.98, o.hat, 0, 0.45, 0, head, 0.1);
    if (o.brim != null) C.box(0.8, 0.06, 0.5, o.brim, 0, 0.34, 0.6, head, 0.03);
  };

  Hats.police = function (head, o) {
    C.box(1.02, 0.3, 1.0, o.hat, 0, 0.47, 0, head, 0.1);
    C.box(1.04, 0.07, 1.02, 0x15151d, 0, 0.36, 0, head, 0.03);
    C.box(0.84, 0.06, 0.5, o.brim == null ? 0x15151d : o.brim, 0, 0.32, 0.62, head, 0.03);
    C.box(0.2, 0.2, 0.05, 0xe0b030, 0, 0.5, 0.5, head, 0.04);
  };

  Hats.peci = function (head, o) {
    C.box(0.94, 0.36, 0.92, o.hat, 0, 0.5, 0, head, 0.1);
  };

  Hats.beanie = function (head, o) {
    C.box(1.02, 0.5, 1.02, o.hat, 0, 0.5, 0, head, 0.2);
    C.box(1.06, 0.14, 1.06, 0x15151d, 0, 0.32, 0, head, 0.05);
    C.ball(o.hat, 0.14, 0, 0, 0.8, 0, head);
  };

  Hats.tophat = function (head, o) {
    C.box(1.3, 0.07, 1.3, o.hat, 0, 0.4, 0, head, 0.03);
    C.box(0.84, 0.75, 0.84, o.hat, 0, 0.8, 0, head, 0.08);
    C.box(0.86, 0.12, 0.86, 0xd9a43a, 0, 0.52, 0, head, 0.03);
  };

  RoChar.buildHat = function (head, o) {
    var fn = Hats[o.hatType] || Hats.cap;
    fn(head, o);
  };
})();