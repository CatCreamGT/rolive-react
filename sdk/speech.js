(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RoSpeech = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var ONES = ['nol', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
  var SCALES = [[1e12, 'triliun'], [1e9, 'miliar'], [1e6, 'juta'], [1e3, 'ribu']];
  var SUFFIX = { rb: 'ribu', ribu: 'ribu', k: 'ribu', jt: 'juta', juta: 'juta' };
  var ABBR = { yg: 'yang', dgn: 'dengan', utk: 'untuk', tdk: 'tidak', jgn: 'jangan', krn: 'karena', bgt: 'banget' };
  var MONEY = /\b(?:rp|idr)\.?\s*(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?\s*(rb|ribu|k|jt|juta)?(?![a-z0-9])/gi;
  var SHORT = /\b(\d{1,3}(?:\.\d{3})+|\d+)\s?(rb|ribu|jt|juta)\b/gi;

  function terbilang(n) {
    if (n < 12) return ONES[n];
    if (n < 20) return ONES[n - 10] + ' belas';
    if (n < 100) return ONES[Math.floor(n / 10)] + ' puluh' + (n % 10 ? ' ' + ONES[n % 10] : '');
    if (n < 200) return 'seratus' + (n > 100 ? ' ' + terbilang(n - 100) : '');
    if (n < 1000) return ONES[Math.floor(n / 100)] + ' ratus' + (n % 100 ? ' ' + terbilang(n % 100) : '');
    if (n < 2000) return 'seribu' + (n > 1000 ? ' ' + terbilang(n - 1000) : '');
    for (var i = 0; i < SCALES.length; i++) {
      var size = SCALES[i][0], name = SCALES[i][1];
      if (n >= size) {
        var head = Math.floor(n / size), rest = n % size;
        return terbilang(head) + ' ' + name + (rest ? ' ' + terbilang(rest) : '');
      }
    }
    return String(n);
  }

  function spell(s) {
    return s.split('').map(function (c) { return ONES[Number(c)]; }).join(' ');
  }

  function say(digits) {
    var d = String(digits).replace(/\./g, '');
    if (d.length > 15 || (d.length > 1 && d[0] === '0')) return spell(d);
    return terbilang(Number(d));
  }

  var EN_SUFFIX = { rb: 'thousand', ribu: 'thousand', k: 'thousand', jt: 'million', juta: 'million' };

  /* Bahasa Inggris: angka dibiarkan (suara Inggris membacanya sendiri), hanya uang "Rp10.000" dirapikan. */
  function speakableEn(s) {
    s = s.replace(MONEY, function (m, num, dec, suf) {
      var out = String(num).replace(/\./g, '');
      if (dec && !/^0+$/.test(dec)) out += '.' + dec;
      if (suf) out += ' ' + EN_SUFFIX[suf.toLowerCase()];
      return ' ' + out + ' rupiah ';
    });
    s = s.replace(/[<>&]/g, ' ');
    return s.replace(/\s+/g, ' ').trim();
  }

  /* lang: 'id' (bawaan) atau 'en'. */
  function speakable(input, lang) {
    var s = String(input == null ? '' : input);
    s = s.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, ' ');
    s = s.replace(/[\u0000-\u001f]/g, ' ');
    s = s.replace(/,-/g, '');
    if (lang === 'en') return speakableEn(s);
    s = s.replace(MONEY, function (m, num, dec, suf) {
      var out = say(num);
      if (dec && !/^0+$/.test(dec)) out += ' koma ' + spell(dec);
      if (suf) out += ' ' + SUFFIX[suf.toLowerCase()];
      return ' ' + out + ' rupiah ';
    });
    s = s.replace(SHORT, function (m, num, suf) { return ' ' + say(num) + ' ' + SUFFIX[suf.toLowerCase()] + ' '; });
    s = s.replace(/\b(\d+)k\b/gi, function (m, num) { return ' ' + say(num) + ' ribu '; });
    s = s.replace(/\b\d{1,3}(?:\.\d{3})+\b/g, function (m) { return ' ' + say(m) + ' '; });
    s = s.replace(/\b(\d+),(\d+)\b/g, function (m, a, b) { return ' ' + say(a) + ' koma ' + spell(b) + ' '; });
    s = s.replace(/%/g, ' persen ');
    s = s.replace(/\d+/g, function (m) { return ' ' + say(m) + ' '; });
    s = s.replace(/\b(yg|dgn|utk|tdk|jgn|krn|bgt)\b/gi, function (m) { return ABBR[m.toLowerCase()]; });
    s = s.replace(/[<>&]/g, ' ');
    return s.replace(/\s+/g, ' ').trim();
  }

  return { speakable: speakable, terbilang: terbilang };
});