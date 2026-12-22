(function () {
  var C = RoChar.core;
  var Roles = RoChar.roles;

  var SKINS = [0xf3cba7, 0xe0b58c, 0xc98f6a, 0xa86f4c, 0x7c4f35];
  var HAIRS = [
    [0x15151d, 0x1b1b25, 0x232331], [0x15151d, 0x1b1b25, 0x232331], [0x15151d, 0x1b1b25, 0x232331],
    [0x4a2e1c, 0x5a3822, 0x3c2415], [0x4a2e1c, 0x5a3822, 0x3c2415],
    [0xe6b44c, 0xf0c660, 0xd7a23c], [0x8a3a2a, 0x9c4632, 0x7a3022],
    [0x2fb5a8, 0x3cc8ba, 0x249a8e], [0xd96a9a, 0xe681ab, 0xc4547f],
  ];
  var DARKHAIR = [0x15151d, 0x1b1b25, 0x232331];
  var SHIRTS = [0xe06c75, 0x61afef, 0xe5c07b, 0x98c379, 0xc678dd, 0x56b6c2, 0xd19a66, 0xf08fb0, 0xe8e8ee, 0x2f6fd0, 0xe86a9c, 0xf2c230];
  var PANTS = [0x2c3e5a, 0x3b3b4f, 0x5a4a3a, 0x2f5d50, 0x3a7bd5, 0x24242f];
  var HIJABS = [0xf3f3f8, 0xe86a9c, 0x61afef, 0x98c379, 0xc678dd, 0x2c3e5a, 0xd19a66];
  var MALE_STYLES = ['messy', 'short', 'short', 'afro', 'bald'];
  var FEMALE_STYLES = ['long', 'pony', 'bob', 'short', 'hijab', 'afro'];

  Roles.citizen = function (uid) {
    var R = C.rng(C.hash(uid));
    var f = R() < 0.5;
    var o = {
      gender: f ? 'f' : 'm',
      skin: C.pick(R, SKINS),
      hairs: C.pick(R, HAIRS),
      style: C.pick(R, f ? FEMALE_STYLES : MALE_STYLES),
      shirt: C.pick(R, SHIRTS),
      pants: C.pick(R, PANTS),
      glasses: R() < 0.3,
      logo: R() < 0.2,
      seed: C.hash(uid),
    };
    if (o.style === 'hijab') o.hijab = C.pick(R, HIJABS);
    if (o.style === 'afro' || o.style === 'bald') o.hairs = o.style === 'afro' ? [0x15151d, 0x1b1b25, 0x15151d] : o.hairs;
    if (R() < 0.35) o.hood = 0x2a2a36;
    var b = R();
    o.bottomType = f ? (b < 0.4 ? 'skirt' : b < 0.65 ? 'shorts' : 'pants') : (b < 0.75 ? 'pants' : 'shorts');
    if (o.style === 'hijab') o.bottomType = 'pants';
    if (!f && o.style !== 'afro' && R() < 0.12) { o.hat = C.pick(R, [0xd23b3b, 0x2f6fd0, 0x3a3a46]); o.hatType = 'cap'; }
    if (f && o.style === 'pony') o.band = C.pick(R, [0xe8506e, 0xf2c230, 0x61afef]);
    return o;
  };

  Roles.guard = function () {
    return {
      gender: 'm', skin: 0xe0b58c, hairs: [0x2a1d14, 0x3a291c, 0x1c140e], style: 'short',
      shirt: 0x7fb0e8, acc: 0x1b2a5e, pants: 0x1b2540, shoe: 0x15151d,
      hat: 0x1b2a5e, hatType: 'police', brim: 0x15151d,
      collar: true, tie: 0x1b2a5e, pocket: 0x6f9fd6, badge: true, belt: true, epaulet: 0x1b2a5e, seed: 11,
    };
  };

  Roles.cop = function (uid) {
    var R = C.rng(C.hash(uid || 'polisi'));
    return {
      gender: 'm', skin: C.pick(R, SKINS), hairs: [0x15151d, 0x1b1b25, 0x15151d], style: 'short',
      shirt: 0x9a7545, acc: 0x7a5a35, pants: 0x4a3320, shoe: 0x15151d,
      hat: 0x5a3d22, hatType: 'police', brim: 0x15151d,
      collar: true, tie: 0x15151d, pocket: 0x84613a, badge: true, belt: true, epaulet: 0x5a3d22, holster: true, seed: 12,
      baseFace: 'neutral',
    };
  };

  Roles.seller = function () {
    return {
      gender: 'm', skin: 0xd9a67a, hairs: [0x1a1a1a, 0x22222a, 0x1a1a1a], style: 'short',
      shirt: 0xe9e4d6, pants: 0x3b3b4f, shoe: 0x2a2a36, hat: 0x141414, hatType: 'peci', apron: true, seed: 13,
    };
  };

  Roles.criminal = function (uid) {
    var R = C.rng(C.hash(uid || 'jahat'));
    return {
      gender: R() < 0.8 ? 'm' : 'f', skin: C.pick(R, SKINS), hairs: DARKHAIR, style: 'short',
      shirt: 0xe8e8ee, stripes: 0x1b1b22, acc: 0x1b1b22, pants: 0x24242f, shoe: 0x15151d,
      hat: 0x2b2b34, hatType: 'beanie', mask: true, bag: true, baseFace: 'smirk', seed: C.hash(uid || 'jahat'),
    };
  };

  Roles.rich = function (uid) {
    var R = C.rng(C.hash(uid || 'kaya'));
    var f = R() < 0.5;
    var o = {
      gender: f ? 'f' : 'm', skin: C.pick(R, SKINS), seed: C.hash(uid || 'kaya'), shades: true, baseFace: 'smirk',
      shoe: 0x15151d, acc: 0xe0b030,
    };
    if (f) {
      var dress = C.pick(R, [0x7a1f3d, 0x3b2a6e, 0x1f5d50, 0xb8892a]);
      o.hairs = C.pick(R, [DARKHAIR, [0xe6b44c, 0xf0c660, 0xd7a23c], [0x4a2e1c, 0x5a3822, 0x3c2415]]);
      o.style = C.pick(R, ['long', 'bob']);
      o.shirt = dress; o.pants = dress; o.bottomType = 'skirt'; o.pearls = true;
    } else {
      o.hairs = C.pick(R, [DARKHAIR, [0xb9b9c4, 0xc9c9d4, 0xa8a8b4]]);
      o.style = 'slick';
      o.shirt = 0x1a1a24; o.pants = 0x1a1a24; o.collar = true; o.tie = 0xb52a3a; o.chain = true;
      if (R() < 0.5) { o.hat = 0x15151d; o.hatType = 'tophat'; }
    }
    return o;
  };

  Roles.rolive = function () {
    return {
      gender: 'm', skin: 0xf3cba7, hairs: [0x15151d, 0x1b1b25, 0x232331], style: 'messy',
      shirt: 0x1d1d27, acc: 0xf3f3f8, pants: 0x1d1d27, shoe: 0xf3f3f8, hood: 0x2a2a36, logo: true, seed: 7,
    };
  };

  RoChar.role = function (name, uid) {
    return (Roles[name] || Roles.citizen)(uid == null ? name : uid);
  };

  RoChar.look = function (uid, kind) {
    return RoChar.role(Roles[kind] ? kind : 'citizen', uid);
  };

  var CRIME = /mafia|maling|curi|rampok|bom\b|narkoba|bajak|teroris|robber|thief|steal|bomb|drug|hijack|gangster|mob\b|criminal/i;
  var WEALTH = /kaya|sultan|jutawan|miliarder|konglomerat|mewah|rich|millionaire|billionaire|luxury|tycoon/i;

  RoChar.kindOf = function (text) {
    var s = String(text || '');
    if (CRIME.test(s)) return 'criminal';
    if (WEALTH.test(s)) return 'rich';
    return null;
  };

  RoChar.person = function (name, uid) {
    return RoChar.make(RoChar.role(name, uid));
  };
})();