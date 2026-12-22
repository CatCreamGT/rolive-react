import id from './id.js';
import en from './en.js';
import STATIC_EN from './static-en.js';
import { getText, setText } from '../core/storage.js';

const DICT = { id, en };
const listeners = [];
let language = getText('rolive.language', 'id');
if (!DICT[language]) language = 'id';

export function tr(key) {
  return (DICT[language] && DICT[language][key]) || DICT.id[key] || key;
}

export function getLanguage() {
  return language;
}

export function getLocale() {
  return language === 'en' ? 'en-US' : 'id-ID';
}

const TEXT_REC = new WeakMap();
const ATTR_REC = new WeakMap();
const ATTRS = ['placeholder', 'aria-label', 'title'];

function pick(rec) { return language === 'en' ? rec.en : rec.id; }

function syncValue(current, rec, write) {
  if (rec && current === rec.written) {
    const next = pick(rec);
    if (next !== current) write(next);
    rec.written = next;
    return rec;
  }
  if (language !== 'en') return rec && null;
  const trimmed = current.trim();
  const english = trimmed && STATIC_EN[trimmed];
  if (!english || english === trimmed) return null;
  const lead = current.slice(0, current.indexOf(trimmed));
  const tail = current.slice(lead.length + trimmed.length);
  const fresh = { id: current, en: lead + english + tail, written: lead + english + tail };
  write(fresh.en);
  return fresh;
}

function translateStatic(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const texts = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) texts.push(n);
  texts.forEach((node) => {
    const parent = node.parentNode;
    if (!parent || /^(SCRIPT|STYLE)$/.test(parent.nodeName)) return;
    const rec = syncValue(node.nodeValue, TEXT_REC.get(node), (v) => { node.nodeValue = v; });
    if (rec) TEXT_REC.set(node, rec); else TEXT_REC.delete(node);
  });
  root.querySelectorAll('[placeholder],[aria-label],[title]').forEach((element) => {
    const all = ATTR_REC.get(element) || {};
    ATTRS.forEach((attr) => {
      if (!element.hasAttribute(attr)) return;
      const rec = syncValue(element.getAttribute(attr), all[attr], (v) => element.setAttribute(attr, v));
      if (rec) all[attr] = rec; else delete all[attr];
    });
    ATTR_REC.set(element, all);
  });
}

export function applyLanguage() {
  document.documentElement.lang = language;
  document.querySelectorAll('[data-i18n]').forEach((node) => {
    const key = node.dataset.i18n;
    if (DICT[language][key]) node.textContent = DICT[language][key];
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((node) => {
    const key = node.dataset.i18nPlaceholder;
    if (DICT[language][key]) node.placeholder = DICT[language][key];
  });
  translateStatic(document.body);
}

export function setLanguage(next) {
  if (!DICT[next] || next === language) return;
  language = next;
  setText('rolive.language', language);
  applyLanguage();
  listeners.forEach((fn) => fn(language));
}

export function onLanguageChange(fn) {
  listeners.push(fn);
}