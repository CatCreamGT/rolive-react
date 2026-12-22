// Location: lobby/js/ui/router.js
import { $, say } from '../core/dom.js';
import { tr } from '../i18n/index.js';

const ROUTES = {
  dashboard: 'dashboard',
  events: 'events',
  mapping: 'mapping',
  settings: 'settings',
  game: 'games',
  alert: 'alert',
};

const PAGES = {
  events: 'page-events',
  mapping: 'page-mapping',
  settings: 'page-settings',
  games: 'page-games',
  alert: 'page-alert',
  placeholder: 'page-placeholder',
};

export function navigate(route, item, name) {
  const wrap = document.querySelector('.wrap');
  if (wrap) wrap.hidden = route !== 'dashboard';
  document.querySelectorAll('.tool-page').forEach((page) => { page.hidden = true; });
  const page = PAGES[route] && $(PAGES[route]);
  if (page) page.hidden = false;
  if (route === 'placeholder') {
    say('placeholderTitle', name);
    say('placeholderText', tr('placeholderText'));
  }
  document.querySelectorAll('.side .item.active').forEach((node) => node.classList.remove('active'));
  if (item) item.classList.add('active');
  const content = document.querySelector('.content');
  if (content) content.scrollTop = 0;
}

export function openGames() {
  const item = Array.from(document.querySelectorAll('#new .item')).find((node) => {
    const label = node.querySelector('.lbl');
    return label && label.dataset.i18n === 'game';
  });
  navigate('games', item || null, tr('game'));
}

export function initRouter() {
  const side = document.querySelector('.side');
  if (!side) return;
  side.addEventListener('click', (event) => {
    const item = event.target.closest('.item');
    if (!item || item.dataset.toggle) return;
    const label = item.querySelector('.lbl');
    const key = label ? label.dataset.i18n : '';
    const name = label ? label.textContent.trim() : '';
    navigate(ROUTES[key] || 'placeholder', item, name);
  });
}