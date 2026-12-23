// Location: core/index.js
'use strict';
const fs = require('fs');
const path = require('path');
const { Settings } = require('./settings');
const { sanitize } = require('./events');
const { resolve } = require('./mapping');
const { scan } = require('./games');
const { AI } = require('./ai');
const { TTS } = require('./tts');
const { TikTokSource } = require('./tiktok');
const { createServer } = require('./server');
const { License } = require('./license');
const { resolveRoles } = require('./voices');

function createCore(opts) {
  const appRoot = opts.appRoot;
  const dataDir = opts.dataDir;
  const gameDirs = opts.gameDirs && opts.gameDirs.length ? opts.gameDirs : [path.join(appRoot, 'games')];
  const updater = opts.updater || null;
  let version = '0.0.0';
  try { version = JSON.parse(fs.readFileSync(path.join(appRoot, 'package.json'), 'utf8')).version || version; } catch (e) { /* biarkan default */ }

  const settings = new Settings(path.join(dataDir, 'settings.json'), opts.crypto);
  const ai = new AI(settings);
  const tts = new TTS();
  const license = new License(path.join(dataDir, 'session'), opts.crypto, () => srv && srv.broadcast(() => ({ t: 'license' })));
  const tiktok = new TikTokSource(settings);
  let games = scan(gameDirs);
  let srv = null;

  const status = () => {
    const v = settings.get().voice;
    return { tiktok: tiktok.status(), ai: { provider: ai.provider }, voice: { lang: v.lang, roles: resolveRoles(v.roles, v.lang), fallback: v.fallback }};
  };

  function dispatch(raw) {
    const ev = sanitize(raw);
    if (!ev || !srv) return false;
    srv.broadcast(() => ({ t: 'event', ev }));
    if (ev.type === 'gift') {
      srv.broadcast((c) => {
        const g = c.game && games.get(c.game);
        if (!g) return null;
        const id = resolve(g.manifest, settings.get().mapping, ev);
        return id ? { t: 'action', id, ev } : null;
      });
    }
    return true;
  }

  function simulate(ev) {
    return dispatch(Object.assign({}, ev, { sim: true }));
  }

  tiktok.on('event', dispatch);
  tiktok.on('status', () => srv && srv.broadcast(() => ({ t: 'status', status: status() })));
  if (updater) updater.on('change', (u) => srv && srv.broadcast(() => ({ t: 'update', update: u })));

  async function start(port) {
    await settings.init();
    await license.init();
    srv = createServer({
      appRoot, settings, license, tiktok, ai, tts, simulate, status, version, updater,
      games: () => games,
    });
    const url = await srv.listen(port || 17870);
    return url;
  }

  async function stop() {
    license.stop();
    await tiktok.disconnect();
    if (srv) await srv.close();
    srv = null;
    await settings.flush();
  }

  return { start, stop, settings, tiktok, ai, tts, simulate, rescan: () => { games = scan(gameDirs); return games; } };
}

module.exports = { createCore };