import { $, el, say } from '../core/dom.js';
import { state } from '../core/state.js';
import { tr, getLocale } from '../i18n/index.js';

function describe(ev) {
  const who = ev.sender || ev.senderUid || tr('someone');
  if (ev.type === 'chat') return who + ': ' + ev.message;
  if (ev.type === 'gift') return who + ' ' + tr('evGift') + ' ' + ev.giftName + ' x' + (ev.count || 1);
  if (ev.type === 'follow') return who + ' ' + tr('evFollow');
  if (ev.type === 'like') return who + ' ' + tr('evLike');
  return who + ' ' + ev.type;
}

function stamp() {
  return new Date().toLocaleTimeString(getLocale(), { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function initialOf(ev) {
  const name = String(ev.sender || ev.senderUid || '?').trim();
  return (Array.from(name)[0] || '?').toUpperCase();
}

function avatarNode(ev) {
  const holder = el('span', 'av');
  const fallback = () => {
    holder.textContent = initialOf(ev);
    holder.classList.add('ph');
  };
  if (!ev.avatar) {
    fallback();
    return holder;
  }
  const image = el('img');
  image.alt = '';
  image.loading = 'lazy';
  image.referrerPolicy = 'no-referrer';
  image.onerror = () => {
    image.remove();
    fallback();
  };
  image.src = ev.avatar;
  holder.appendChild(image);
  return holder;
}

function pushRow(list, ev, text, max) {
  const row = el('li');
  row.appendChild(avatarNode(ev));
  row.appendChild(el('span', 'row-main', text));
  row.appendChild(el('time', '', stamp()));
  list.prepend(row);
  while (list.children.length > max) list.lastElementChild.remove();
}

export function feedAdd(ev) {
  const text = describe(ev);
  const feed = $('eventFeed');
  if (feed) {
    const placeholder = feed.querySelector('.empty');
    if (placeholder) placeholder.remove();
    pushRow(feed, ev, text, 40);
  }
  const log = $('log');
  if ($('empty')) $('empty').hidden = true;
  if (log) {
    log.hidden = false;
    pushRow(log, ev, text, 30);
  }
  if (ev.type === 'like') {
    state.likes += Number(ev.count) || 1;
    say('likes', state.likes.toLocaleString(getLocale()));
  }
}