import { $, el } from '../core/dom.js';
import { getJSON, setJSON } from '../core/storage.js';
import { state } from '../core/state.js';
import { tr } from '../i18n/index.js';
import { openGames } from '../ui/router.js';

let favorites = getJSON('rolive.favs', []);
if (!Array.isArray(favorites)) favorites = [];

function gameUrl(game, file) {
  return '/games/' + encodeURIComponent(game.id) + '/' + file;
}

function railState() {
  const rail = $('gcards');
  const prev = $('prev');
  const next = $('next');
  if (!rail || !prev || !next) return;
  prev.disabled = rail.scrollLeft <= 2;
  next.disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 2;
}

function railStep() {
  const rail = $('gcards');
  const first = rail && rail.firstElementChild;
  return first ? first.getBoundingClientRect().width + 14 : 240;
}

function toggleFavorite(id) {
  const index = favorites.indexOf(id);
  if (index >= 0) favorites.splice(index, 1);
  else favorites.push(id);
  setJSON('rolive.favs', favorites);
  renderGames();
}

function gameCard(game) {
  const card = el('article', 'gcard');
  const thumb = el('div', 'thumb');
  thumb.setAttribute('role', 'img');
  thumb.setAttribute('aria-label', game.name);

  const fallback = () => {
    thumb.insertBefore(el('span', 'initial', String(game.name || '?').charAt(0).toUpperCase()), thumb.firstChild);
  };

  if (game.thumb) {
    const image = el('img');
    image.alt = '';
    image.loading = 'lazy';
    image.src = gameUrl(game, game.thumb);
    image.onerror = () => { image.remove(); fallback(); };
    thumb.appendChild(image);
  } else fallback();

  const star = el('button', 'star', '\u2605');
  star.type = 'button';
  star.setAttribute('aria-label', tr('favorite'));
  star.setAttribute('aria-pressed', favorites.includes(game.id) ? 'true' : 'false');
  star.onclick = (event) => {
    event.stopPropagation();
    toggleFavorite(game.id);
  };
  thumb.appendChild(star);
  card.appendChild(thumb);

  const body = el('div', 'gbody');
  body.appendChild(el('strong', '', game.name));
  body.appendChild(el('small', '', game.description || ''));
  const meta = el('div', 'gmeta');
  meta.appendChild(el('span', '', game.version ? 'v' + game.version : ''));
  const play = el('button', 'play', tr('start'));
  play.type = 'button';
  play.onclick = () => window.open(gameUrl(game, game.entry || 'index.html'), '_blank');
  meta.appendChild(play);
  body.appendChild(meta);
  card.appendChild(body);
  return card;
}

function addCard(hasGames) {
  const add = el('button', 'gcard gadd');
  add.type = 'button';
  add.innerHTML = '<svg class="i"><use href="#spark"/></svg><strong></strong><small></small>';
  add.querySelector('strong').textContent = tr(hasGames ? 'addFavorite' : 'noGames');
  add.querySelector('small').textContent = tr(hasGames ? 'pickGame' : 'dropGames');
  add.onclick = openGames;
  return add;
}

export function renderGames() {
  const rail = $('gcards');
  const grid = $('gameGrid');
  const games = state.games;
  if (rail) rail.textContent = '';
  if (grid) grid.textContent = '';

  if (rail) {
    games.filter((game) => favorites.includes(game.id)).forEach((game) => rail.appendChild(gameCard(game)));
    rail.appendChild(addCard(games.length > 0));
  }
  if (grid) {
    if (!games.length) grid.appendChild(el('p', 'empty', tr('noGames')));
    games.forEach((game) => grid.appendChild(gameCard(game)));
  }
  railState();
}

export function initGames() {
  const rail = $('gcards');
  const prev = $('prev');
  const next = $('next');
  if (!rail || !prev || !next) return;
  prev.addEventListener('click', () => rail.scrollBy({ left: -railStep() * 2 }));
  next.addEventListener('click', () => rail.scrollBy({ left: railStep() * 2 }));
  rail.addEventListener('scroll', railState, { passive: true });
  window.addEventListener('resize', railState);
}
