import { $ } from '../core/dom.js';
import { getText, setText } from '../core/storage.js';

const root = document.documentElement;

function apply(mode) {
  root.setAttribute('data-theme', mode);
  const icon = $('themeIcon');
  if (icon) icon.setAttribute('href', mode === 'dark' ? '#sun' : '#moon');
}

export function initTheme() {
  const saved = getText('rolive.theme', '');
  if (saved === 'light' || saved === 'dark') apply(saved);
  const button = $('theme');
  if (!button) return;
  button.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    apply(next);
    setText('rolive.theme', next);
  });
}
