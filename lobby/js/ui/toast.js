import { el } from '../core/dom.js';
import { tr } from '../i18n/index.js';

const MAX_VISIBLE = 4;
const LIFE = { ok: 3500, info: 3500, bell: 5000, warn: 5000, error: 6500 };
const TITLE = { ok: 'toastOk', info: 'toastInfo', warn: 'toastWarn', error: 'toastError', bell: 'toastBell' };

const ICON = {
  ok: '<circle cx="12" cy="12" r="11" fill="#22c55e"/><path d="M7 12.5l3.2 3.2L17 8.8" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  info: '<circle cx="12" cy="12" r="11" fill="#2f7bff"/><path d="M12 11v6" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="7.6" r="1.4" fill="#fff"/>',
  warn: '<path d="M12 2.8l9.6 17.2H2.4z" fill="#f5b21b" stroke="#f5b21b" stroke-width="2" stroke-linejoin="round"/><path d="M12 9.6v4.6" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="17.2" r="1.25" fill="#fff"/>',
  error: '<circle cx="12" cy="12" r="11" fill="#ef4444"/><path d="M8.5 8.5l7 7M15.5 8.5l-7 7" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>',
  bell: '<path d="M12 2.5a6 6 0 00-6 6c0 5-2 6.5-2 7.5h16c0-1-2-2.5-2-7.5a6 6 0 00-6-6z" fill="#8b5cf6"/><path d="M9.8 18.4a2.4 2.4 0 004.4 0z" fill="#8b5cf6"/>',
};

const CLOSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

let host = null;

function ensureHost() {
  if (host && host.isConnected) return host;
  host = el('div');
  host.id = 'toasts';
  host.setAttribute('aria-live', 'polite');
  document.body.appendChild(host);
  return host;
}

function dismiss(node) {
  if (node.dataset.gone) return;
  node.dataset.gone = '1';
  node.classList.add('leaving');
  setTimeout(() => node.remove(), 260);
}

export function toast(type, text, title) {
  const kind = ICON[type] ? type : 'info';
  const box = ensureHost();
  const body = String(text == null ? '' : text).slice(0, 220);
  const head = title || tr(TITLE[kind]);
  const key = kind + '|' + head + '|' + body;

  Array.from(box.children).forEach((child) => { if (child.dataset.key === key) dismiss(child); });

  const node = el('div', 'toast t-' + kind);
  node.dataset.key = key;
  node.setAttribute('role', kind === 'error' ? 'alert' : 'status');
  node.style.setProperty('--life', LIFE[kind] + 'ms');

  const icon = el('span', 't-ic');
  icon.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[kind] + '</svg>';
  const sep = el('span', 't-sep');
  const main = el('div', 't-body');
  main.appendChild(el('strong', '', head));
  if (body) main.appendChild(el('p', '', body));
  const close = el('button', 't-x');
  close.type = 'button';
  close.setAttribute('aria-label', tr('close'));
  close.innerHTML = CLOSE;
  close.addEventListener('click', () => dismiss(node));
  const bar = el('i', 't-time');
  bar.addEventListener('animationend', () => dismiss(node));

  node.append(icon, sep, main, close, bar);
  box.appendChild(node);

  const live = Array.from(box.children).filter((child) => !child.dataset.gone);
  while (live.length > MAX_VISIBLE) dismiss(live.shift());
}