import { $, el } from '../core/dom.js';
import { api } from '../core/api.js';
import { state } from '../core/state.js';
import { tr } from '../i18n/index.js';
import { toast } from '../ui/toast.js';

function currentMapping() {
  return (state.settings && state.settings.mapping) || {};
}

function selectedGame() {
  const select = $('mappingGame');
  return select ? state.games.find((game) => game.id === select.value) : null;
}

function inputCell(type, value) {
  const cell = el('td');
  const input = el('input');
  input.type = type;
  if (type === 'checkbox') input.checked = value;
  else input.value = value;
  cell.appendChild(input);
  return cell;
}

function renderMapping() {
  const tbody = document.querySelector('#mappingTable tbody');
  const game = selectedGame();
  if (!tbody) return;
  tbody.textContent = '';
  if (!game) return;
  const saved = currentMapping()[game.id] || {};
  (game.actions || []).forEach((action) => {
    const override = saved[action.id] || {};
    const row = el('tr');
    row.dataset.id = action.id;
    row.appendChild(el('td', '', action.label));
    row.appendChild(inputCell('text', override.gift !== undefined ? override.gift : (action.default.gift || '')));
    row.appendChild(inputCell('number', override.minDiamonds !== undefined ? override.minDiamonds : (action.default.minDiamonds || 0)));
    row.appendChild(inputCell('checkbox', override.enabled !== undefined ? override.enabled : true));
    tbody.appendChild(row);
  });
}

export function fillMapping() {
  const select = $('mappingGame');
  if (!select) return;
  select.textContent = '';
  state.games.filter((game) => game.type === 'web').forEach((game) => {
    const option = el('option', '', game.name);
    option.value = game.id;
    select.appendChild(option);
  });
  renderMapping();
}

function persist(mapping, message, after) {
  api('PUT', '/api/settings', { mapping }).then((settings) => {
    state.settings = settings;
    if (after) after();
    toast('ok', tr(message));
  }).catch((error) => toast('error', error.message));
}

export function initMapping() {
  if ($('mappingGame')) $('mappingGame').onchange = renderMapping;

  if ($('mappingSave')) {
    $('mappingSave').onclick = () => {
      const game = selectedGame();
      if (!game) return;
      const mapping = JSON.parse(JSON.stringify(currentMapping()));
      mapping[game.id] = {};
      document.querySelectorAll('#mappingTable tbody tr').forEach((row) => {
        const inputs = row.querySelectorAll('input');
        mapping[game.id][row.dataset.id] = {
          gift: inputs[0].value,
          minDiamonds: parseInt(inputs[1].value, 10) || 0,
          enabled: inputs[2].checked,
        };
      });
      persist(mapping, 'saved');
    };
  }

  if ($('mappingReset')) {
    $('mappingReset').onclick = () => {
      const game = selectedGame();
      if (!game) return;
      const mapping = JSON.parse(JSON.stringify(currentMapping()));
      delete mapping[game.id];
      persist(mapping, 'restored', renderMapping);
    };
  }
}