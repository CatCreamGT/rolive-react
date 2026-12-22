import { $ } from '../core/dom.js';
import { getLanguage, setLanguage } from '../i18n/index.js';

function markSelected(menu, button) {
  const current = getLanguage();
  menu.querySelectorAll('[data-lang]').forEach((item) => {
    const on = item.dataset.lang === current;
    item.setAttribute('aria-checked', on ? 'true' : 'false');
    if (item.lastElementChild) item.lastElementChild.textContent = on ? '\u2713' : '';
  });
  const flag = button.querySelector('.flag');
  if (flag) flag.dataset.flag = current;
}

export function initLanguageMenu() {
  const button = $('langBtn');
  const menu = $('langPop');
  if (!button || !menu) return;

  const close = () => {
    menu.classList.remove('open');
    button.setAttribute('aria-expanded', 'false');
  };

  markSelected(menu, button);
  button.addEventListener('click', (event) => {
    event.stopPropagation();
    const open = menu.classList.toggle('open');
    button.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  menu.addEventListener('click', (event) => {
    const choice = event.target.closest('[data-lang]');
    if (!choice) return;
    setLanguage(choice.dataset.lang);
    markSelected(menu, button);
    close();
  });
  document.addEventListener('click', close);
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') close(); });
}