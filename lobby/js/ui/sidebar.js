import { $ } from '../core/dom.js';
import { getText, setText } from '../core/storage.js';
import { tr } from '../i18n/index.js';

export function initSidebar() {
  const app = $('app');
  const collapse = $('collapse');
  if (app && collapse) {
    if (getText('rolive.sidebarCollapsed', '0') === '1') app.classList.add('collapsed');
    collapse.addEventListener('click', () => {
      const collapsed = app.classList.toggle('collapsed');
      collapse.setAttribute('aria-label', tr(collapsed ? 'expandSidebar' : 'collapseSidebar'));
      setText('rolive.sidebarCollapsed', collapsed ? '1' : '0');
    });
  }

  document.querySelectorAll('[data-toggle]').forEach((button) => {
    button.addEventListener('click', () => {
      const panel = $(button.dataset.toggle);
      if (!panel) return;
      const open = panel.classList.toggle('open');
      button.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });
}
