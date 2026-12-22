import { $ } from '../core/dom.js';
import { api } from '../core/api.js';

function simulatedUser() {
  const name = $('simulateUser').value.trim() || 'penonton1';
  return { senderUid: name, sender: name };
}

export function initSimulate() {
  if ($('simulateForm')) {
    $('simulateForm').onsubmit = (event) => {
      event.preventDefault();
      const message = $('simulateMessage').value.trim();
      if (!message) return;
      api('POST', '/api/simulate', { type: 'chat', ...simulatedUser(), message })
        .then(() => { $('simulateMessage').value = ''; })
        .catch(() => {});
    };
  }

  if ($('simulateGiftButton')) {
    $('simulateGiftButton').onclick = () => {
      const parts = $('simulateGift').value.split('|');
      api('POST', '/api/simulate', {
        type: 'gift',
        ...simulatedUser(),
        giftName: parts[0],
        count: 1,
        diamonds: parseInt(parts[1], 10),
        isFinal: true,
      }).catch(() => {});
    };
  }
}
