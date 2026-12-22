'use strict';
const FORCE = false;
const enabled = FORCE || process.env.RL_DEBUG === '1' || process.env.RL_TTS_DEBUG === '1';
module.exports = {
  enabled,
  log: (tag, ...args) => { if (enabled) console.log('[' + tag + ']', ...args); },
  warn: (tag, ...args) => { if (enabled) console.warn('[' + tag + ']', ...args); },
};