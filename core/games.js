'use strict';
const fs = require('fs');
const path = require('path');

const { cleanDefs } = require('./gamesettings');

const ID = /^[a-z0-9-]{1,40}$/;

function str(v, max) { return typeof v === 'string' ? v.slice(0, max) : ''; }

function validEntry(e) {
  return typeof e === 'string' && e.length < 100 && !e.startsWith('/') && !e.split(/[\\/]/).includes('..');
}

function scan(dirs) {
  const found = new Map();
  for (const dir of dirs) {
    let names = [];
    try { names = fs.readdirSync(dir); } catch (e) { continue; }
    for (const name of names) {
      const folder = path.join(dir, name);
      let m;
      try { m = JSON.parse(fs.readFileSync(path.join(folder, 'manifest.json'), 'utf8')); } catch (e) { continue; }
      if (!m || !ID.test(m.id || '') || found.has(m.id)) continue;
      const type = m.type === 'roblox' ? 'roblox' : 'web';
      if (type === 'web' && !validEntry(m.entry)) continue;
      found.set(m.id, {
        dir: folder,
        manifest: {
          id: m.id,
          name: str(m.name, 60) || m.id,
          description: str(m.description, 240),
          version: str(m.version, 20) || '0.0.0',
          type,
          entry: type === 'web' ? m.entry : '',
          url: type === 'roblox' && /^https:\/\//.test(m.url || '') ? m.url : '',
          thumb: validEntry(m.thumb) ? m.thumb : '',
          aspect: str(m.aspect, 10) || '9:16',
          capabilities: m.capabilities && typeof m.capabilities === 'object'
            ? {
                ai: m.capabilities.ai === true,
                tts: m.capabilities.tts === true,
                voicePresets: Array.isArray(m.capabilities.voicePresets)
                  ? m.capabilities.voicePresets.filter((v) => typeof v === 'string').slice(0, 10)
                  : [],
              }
            : { ai: false, tts: false, voicePresets: [] },
          tags: Array.isArray(m.tags) ? m.tags.slice(0, 5).map((t) => str(t, 20)) : [],
          settings: cleanDefs(m.settings),
          events: Array.isArray(m.events) ? m.events.filter((e) => ['chat', 'gift', 'follow', 'like'].includes(e)) : [],
          actions: Array.isArray(m.actions)
            ? m.actions.filter((a) => a && ID.test(a.id || '')).slice(0, 20).map((a) => ({
              id: a.id,
              label: str(a.label, 40) || a.id,
              default: {
                gift: str(a.default && a.default.gift, 40),
                minDiamonds: Math.max(0, parseInt(a.default && a.default.minDiamonds, 10) || 0),
              },
            }))
            : [],
        },
      });
    }
  }
  return found;
}

module.exports = { scan };
