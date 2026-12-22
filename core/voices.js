'use strict';
// Location: core/voices.js
const LANGS = ['id', 'en'];
const PRESETS = {
  ardi: { lang: 'id', label: 'Ardi (pria)', voice: 'id-ID-ArdiNeural', rate: '+0%', pitch: '+0%' },
  ardi_berat: { lang: 'id', label: 'Ardi berat', voice: 'id-ID-ArdiNeural', rate: '-6%', pitch: '-18%' },
  ardi_ceria: { lang: 'id', label: 'Ardi ceria', voice: 'id-ID-ArdiNeural', rate: '+8%', pitch: '+8%' },
  ardi_tegas: { lang: 'id', label: 'Ardi tegas', voice: 'id-ID-ArdiNeural', rate: '+12%', pitch: '-8%' },
  gadis: { lang: 'id', label: 'Gadis (wanita)', voice: 'id-ID-GadisNeural', rate: '+0%', pitch: '+0%' },
  gadis_ceria: { lang: 'id', label: 'Gadis ceria', voice: 'id-ID-GadisNeural', rate: '+10%', pitch: '+10%' },
  guy: { lang: 'en', label: 'Guy (male)', voice: 'en-US-GuyNeural', rate: '+0%', pitch: '+0%' },
  guy_deep: { lang: 'en', label: 'Guy deep', voice: 'en-US-GuyNeural', rate: '-6%', pitch: '-18%' },
  guy_cheerful: { lang: 'en', label: 'Guy cheerful', voice: 'en-US-GuyNeural', rate: '+8%', pitch: '+8%' },
  guy_firm: { lang: 'en', label: 'Guy firm', voice: 'en-US-GuyNeural', rate: '+12%', pitch: '-8%' },
  jenny: { lang: 'en', label: 'Jenny (female)', voice: 'en-US-JennyNeural', rate: '+0%', pitch: '+0%' },
  jenny_cheerful: { lang: 'en', label: 'Jenny cheerful', voice: 'en-US-JennyNeural', rate: '+10%', pitch: '+10%' },
};
const ROLES = {
  guard: { label: 'Penjaga gerbang', labelEn: 'Gate guard', defs: { id: 'ardi_berat', en: 'guy_deep' } },
  seller: { label: 'Penjual pentol', labelEn: 'Meatball seller', defs: { id: 'ardi_ceria', en: 'guy_cheerful' } },
  cop: { label: 'Polisi', labelEn: 'Police officer', defs: { id: 'ardi_tegas', en: 'guy_firm' } },
};
const FALLBACK_PRESET = { id: 'ardi', en: 'guy' };

const cleanLang = (l) => (LANGS.includes(l) ? l : 'id');

function resolveRoles(saved, lang) {
  const l = cleanLang(lang);
  const out = {};
  Object.keys(ROLES).forEach((r) => { out[r] = ROLES[r].defs[l]; });
  Object.keys(saved || {}).forEach((r) => {
    const p = PRESETS[saved[r]];
    if (p && p.lang === l) out[r] = saved[r];
  });
  return out;
}

function catalog() {
  return {
    langs: LANGS.slice(),
    presets: Object.keys(PRESETS).map((id) => ({ id, lang: PRESETS[id].lang, label: PRESETS[id].label })),
    roles: Object.keys(ROLES).map((id) => ({
      id, label: ROLES[id].label, labelEn: ROLES[id].labelEn, defs: Object.assign({}, ROLES[id].defs),
    })),
  };
}

function aiLangNote(lang) {
  if (cleanLang(lang) !== 'en') return '';
  return '\n\nLANGUAGE: Write every spoken line and any free text in casual, natural English, ignoring any instruction above to use Indonesian. ' +
    'Keep JSON keys and fixed decision words exactly as specified above, unchanged.';
}

module.exports = { LANGS, PRESETS, ROLES, FALLBACK_PRESET, cleanLang, resolveRoles, catalog, aiLangNote };