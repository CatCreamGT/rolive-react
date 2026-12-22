// Location: lobby/js/features/notify.js
import { tr, getLocale } from '../i18n/index.js';
import { toast } from '../ui/toast.js';
const KEY = 'rolive.notifications';
const GAMES_KEY = 'rolive.knownGames';
const MAX = 50;

/** @typedef {{ id: string, type: string, title: string, text: string, time: number, read: boolean }} Note */

/** @returns {Note[]} */
function load() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? v : [];
  } catch (e) { return []; }
}

/** @type {Note[]} */
let items = load();

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(items.slice(0, MAX))); } catch (e) { /* penyimpanan diblokir atau penuh */ }
}

function plain(text) {
  return String(text || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|li|h[1-6]|div)>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, 1200);
}

function h(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

function ensurePage() {
  let page = document.getElementById('page-alert');
  if (page) return page;
  const sibling = document.querySelector('.tool-page');
  const host = sibling ? sibling.parentElement : document.querySelector('.content');
  if (!host) return null;
  page = document.createElement('section');
  page.id = 'page-alert';
  page.className = 'tool-page';
  page.hidden = true;
  host.appendChild(page);
  return page;
}

function unreadCount() { return items.filter((n) => !n.read).length; }

function renderBadge() {
  const nav = document.getElementById('navAlert');
  if (!nav) return;
  const count = unreadCount();
  let badge = nav.querySelector('.badge');
  if (count === 0) {
    if (badge) badge.remove();
    return;
  }
  if (!badge) { badge = h('span', 'badge'); nav.appendChild(badge); }
  badge.textContent = count > 99 ? '99+' : String(count);
  badge.title = count + ' ' + tr('unreadSuffix');
}

export function refreshNotify() { render(); }

function render() {
  renderBadge();
  const page = ensurePage();
  if (!page) return;
  page.replaceChildren();

  const head = h('div', 'alert-head');
  head.appendChild(h('h2', '', tr('notifTitle')));
  const clear = h('button', 'alert-clear', tr('clearAll'));
  clear.addEventListener('click', () => { items = []; save(); render(); });
  head.appendChild(clear);
  page.appendChild(head);

  if (!items.length) {
    page.appendChild(h('p', 'alert-empty', tr('noNotif')));
    return;
  }
  const list = h('div', 'alert-list');
  for (const n of items) {
    const card = h('div', 'alert-card' + (n.read ? '' : ' unread'));
    card.appendChild(h('strong', '', n.title));
    if (n.text) card.appendChild(h('p', 'alert-text', n.text));
    card.appendChild(h('small', '', new Date(n.time).toLocaleString(getLocale())));
    list.appendChild(card);
  }
  page.appendChild(list);
}

function markAllRead() {
  let changed = false;
  for (const n of items) if (!n.read) { n.read = true; changed = true; }
  if (changed) { save(); render(); }
}

export function notify(item) {
  const text = plain(item.text);
  const i = items.findIndex((n) => n.id === item.id);
  if (i !== -1 && items[i].title === item.title && items[i].text === text) return;
  const page = document.getElementById('page-alert');
  const viewing = !!page && !page.hidden;
  const entry = { id: item.id, type: item.type || 'info', title: item.title, text, time: Date.now(), read: viewing };
  if (i === -1) {
    items.unshift(entry);
  } else {
    entry.time = items[i].time;
    items[i] = entry;
  }
  save();
  render();
  if (!viewing) toast('bell', text.slice(0, 140), item.title);
}

export function checkNewGames(games) {
  if (!Array.isArray(games)) return;
  let known = null;
  try { known = JSON.parse(localStorage.getItem(GAMES_KEY) || 'null'); } catch (e) { known = null; }
  if (Array.isArray(known)) {
    for (const g of games) {
      if (!known.includes(g.id)) {
        notify({ id: 'game-' + g.id, type: 'game', title: tr('newGame') + (g.name || g.id), text: g.description || '' });
      }
    }
  }
  try { localStorage.setItem(GAMES_KEY, JSON.stringify(games.map((g) => g.id))); } catch (e) { /* abaikan */ }
}

export function initNotify() {
  ensurePage();
  render();
  const nav = document.getElementById('navAlert');
  if (nav) nav.addEventListener('click', markAllRead);
}