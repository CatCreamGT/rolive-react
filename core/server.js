// Location: core/server.js
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');
const { catalog, aiLangNote } = require('./voices');
const { cleanValues } = require('./gamesettings');
const auth = require('./auth.json');

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
  '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.ico': 'image/x-icon',
};
const GAME_ID = /^[a-z0-9-]{1,40}$/;
const TT_NAME = /^[A-Za-z0-9_.]{2,24}$/;

function inside(root, target) {
  const rel = path.relative(root, target);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

function createServer(ctx) {
  const server = http.createServer();
  const wss = new WebSocketServer({ noServer: true, maxPayload: 8 * 1024 });
  const clients = new Set();
  let origin = '';
  const capability = crypto.randomBytes(32).toString('hex');
  const sessionCookie = 'rolive_session=' + capability;

  function cookieOk(req) {
    const cookies = String(req.headers.cookie || '').split(';');
    return cookies.some((c) => c.trim() === sessionCookie);
  }

  function csp() {
    const p = server.address().port;
    return "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; media-src 'self' data:; " +
      'connect-src \'self\' ' + auth.url + ' ws://127.0.0.1:' + p + ' ws://localhost:' + p + "; object-src 'none'; base-uri 'none'; frame-ancestors 'self'";
  }

  function originOk(req) {
    const o = req.headers.origin;
    if (!o) return true;
    const p = server.address().port;
    return o === 'http://127.0.0.1:' + p || o === 'http://localhost:' + p;
  }

  function hostOk(req) {
    const p = server.address().port;
    const h = req.headers.host;
    return h === '127.0.0.1:' + p || h === 'localhost:' + p;
  }

  function send(res, code, body, type, extra) {
    res.writeHead(code, Object.assign({
      'Content-Type': type || 'text/plain; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    }, extra || {}));
    res.end(body);
  }
  const json = (res, code, obj) => send(res, code, JSON.stringify(obj), MIME['.json']);

  function serveFile(req, res, root, rel) {
    let target;
    try { target = path.resolve(root, decodeURIComponent(rel)); } catch (e) { return send(res, 400, 'Bad request'); }
    if (!inside(root, target)) return send(res, 403, 'Forbidden');
    fs.stat(target, (err, st) => {
      if (err) return send(res, 404, 'Not found');
      if (st.isDirectory()) target = path.join(target, 'index.html');
      fs.readFile(target, (e2, buf) => {
        if (e2) return send(res, 404, 'Not found');
        const ext = path.extname(target).toLowerCase();
        const extra = ext === '.html'
          ? {
              'Content-Security-Policy': csp(),
              'Set-Cookie': sessionCookie + '; HttpOnly; SameSite=Strict; Path=/',
            }
          : {};
        send(res, 200, buf, MIME[ext] || 'application/octet-stream', extra);
      });
    });
  }

  function readBody(req) {
    return new Promise((resolve, reject) => {
      let n = 0; const parts = [];
      req.on('data', (c) => { n += c.length; if (n > 16 * 1024) { reject(new Error('Terlalu besar')); req.destroy(); } else parts.push(c); });
      req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(parts).toString('utf8') || '{}')); } catch (e) { reject(new Error('JSON tidak valid')); } });
      req.on('error', reject);
    });
  }

  async function api(req, res, pathname) {
    if (!originOk(req)) return json(res, 403, { error: 'Origin ditolak' });
    try {
      if (req.method === 'GET' && pathname === '/api/state') {
        return json(res, 200, {
          version: ctx.version,
          update: ctx.updater ? ctx.updater.state() : { status: 'unsupported' },
          games: [...ctx.games().values()].map((g) => ({ ...g.manifest, locked: !ctx.license.allows(g.manifest.id) })),
          license: ctx.license.view(),
          settings: ctx.settings.publicView(),
          status: ctx.status(),
          voiceCatalog: catalog(),
          url: origin,
        });
      }
      if (!cookieOk(req)) return json(res, 403, { error: 'Sesi aplikasi tidak valid' });
      if (req.method !== 'POST' && req.method !== 'PUT') return json(res, 404, { error: 'Tidak ada' });
      if (!/^application\/json/.test(req.headers['content-type'] || '')) return json(res, 415, { error: 'Harus JSON' });
      const body = await readBody(req);
      if (pathname === '/api/settings' && req.method === 'PUT') {
        const view = ctx.settings.update(body, gameDefs);
        await ctx.settings.flush();
        if (body.voice) broadcast(() => ({ t: 'status', status: ctx.status() }));
        if (body.gameSettings && typeof body.gameSettings === 'object') {
          for (const gid of Object.keys(body.gameSettings)) broadcast((c) => (c.game === gid ? gameValuesMsg(gid) : null));
        }
        return json(res, 200, view);
      }
      if (pathname === '/api/license/session') { await ctx.license.setSession(body.refreshToken); return json(res, 200, ctx.license.view()); }
      if (pathname === '/api/license/redeem') return json(res, 200, await ctx.license.redeem(body.code));
      if (pathname === '/api/license/logout') { await ctx.license.logout(); return json(res, 200, ctx.license.view()); }
      if (pathname === '/api/tiktok/connect') {
        const name = String(body.username || ctx.settings.get().tiktok.username || '').replace(/^@/, '').trim();
        if (!name) throw new Error('Isi username TikTok dulu');
        if (!TT_NAME.test(name)) throw new Error('Username TikTok tidak valid');
        ctx.settings.update({ tiktok: { username: name } });
        await ctx.settings.flush();
        ctx.tiktok.connect(name).catch(() => { });
        return json(res, 200, { ok: true });
      }
      if (pathname === '/api/tiktok/disconnect') { await ctx.tiktok.disconnect(); return json(res, 200, { ok: true }); }
      if (pathname === '/api/simulate') return json(res, 200, { ok: ctx.simulate(body) });
      if (pathname === '/api/tts') {
        const audio = body.preset !== undefined
          ? await ctx.tts.synthPreset(body.text, String(body.preset))
          : await ctx.tts.synth(body.text, body.voice, body.rate, body.pitch);
        return send(res, 200, audio, 'audio/mpeg');
      }
      if (pathname === '/api/ai/test') {
        const en = ctx.settings.get().voice.lang === 'en';
        const t = await ctx.ai.complete(en ? 'Reply with one short sentence in English.' : 'Balas satu kalimat pendek dalam bahasa Indonesia.', en ? 'Greet the live audience.' : 'Sapa penonton live.');
        return json(res, 200, { ok: true, text: t, provider: ctx.ai.provider });
      }
      if (pathname === '/api/update/check') {
        if (!ctx.updater) throw new Error('Update tidak tersedia');
        return json(res, 200, await ctx.updater.check());
      }
      if (pathname === '/api/update/install') {
        if (!ctx.updater) throw new Error('Update tidak tersedia');
        ctx.updater.install();
        return json(res, 200, { ok: true });
      }
      return json(res, 404, { error: 'Tidak ada' });
    } catch (e) {
      return json(res, 400, { error: String(e.message || e).slice(0, 200) });
    }
  }

  server.on('request', (req, res) => {
    if (!hostOk(req)) return send(res, 403, 'Forbidden');
    const url = new URL(req.url, 'http://x');
    const p = url.pathname;
    if (req.method === 'GET' && p === '/') return send(res, 302, '', 'text/plain', { Location: '/app/' });
    if (p.startsWith('/api/')) return api(req, res, p);
    if (req.method !== 'GET') return send(res, 405, 'Method not allowed');
    if (p === '/app') return send(res, 302, '', 'text/plain', { Location: '/app/' });
    if (p.startsWith('/app/')) return serveFile(req, res, path.join(ctx.appRoot, 'ui', 'dist'), p.slice(5));
    if (p.startsWith('/sdk/')) return serveFile(req, res, path.join(ctx.appRoot, 'sdk'), p.slice(5));
    const m = p.match(/^\/games\/([^/]+)\/(.*)$/);
    if (m && GAME_ID.test(m[1])) {
      const g = ctx.games().get(m[1]);
      if (!g) return send(res, 404, 'Not found');
      if (!ctx.license.allows(m[1]) && m[2] !== g.manifest.thumb) return send(res, 403, 'Game ini perlu berlangganan');
      return serveFile(req, res, g.dir, m[2] || g.manifest.entry);
    }
    return send(res, 404, 'Not found');
  });

  server.on('upgrade', (req, socket, head) => {
    if (!hostOk(req) || new URL(req.url, 'http://x').pathname !== '/ws' || !originOk(req)) { socket.destroy(); return; }
    wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws));
  });

  wss.on('connection', (ws) => {
    const client = { ws, game: '' };
    clients.add(client);
    ws.send(JSON.stringify({ t: 'status', status: ctx.status() }));
    ws.on('close', () => clients.delete(client));
    ws.on('error', () => clients.delete(client));
    ws.on('message', async (raw) => {
      let m;
      try { m = JSON.parse(raw.toString('utf8')); } catch (e) { return; }
      if (!m || typeof m !== 'object') return;
      if (m.t === 'hello') {
        client.game = GAME_ID.test(m.game || '') ? m.game : '';
        const gm = client.game ? gameValuesMsg(client.game) : null;
        if (gm) ws.send(JSON.stringify(gm));
      } else if (m.t === 'simulate') {
        ctx.simulate(m.ev);
      } else if (m.t === 'ai') {
        const id = Number(m.id) || 0;
        try {
          const text = await ctx.ai.complete(String(m.system || '') + aiLangNote(ctx.settings.get().voice.lang), m.user);
          ws.send(JSON.stringify({ t: 'ai', id, ok: true, text }));
        } catch (e) {
          ws.send(JSON.stringify({ t: 'ai', id, ok: false, error: String(e.message).slice(0, 300) }));
        }
      }
    });
  });

  function gameDefs(gid) {
    const g = ctx.games().get(gid);
    return g ? g.manifest.settings : null;
  }
  function gameValuesMsg(gid) {
    const defs = gameDefs(gid);
    if (!defs || !defs.length) return null;
    return { t: 'gamesettings', game: gid, values: cleanValues(defs, ctx.settings.get().gameSettings[gid]) };
  }

  function broadcast(fn) {
    for (const c of clients) {
      if (c.ws.readyState !== 1) continue;
      const msg = fn(c);
      if (msg) c.ws.send(JSON.stringify(msg));
    }
  }

  function listen(port) {
    return new Promise((resolve, reject) => {
      let tries = 0;
      const attempt = (p) => {
        server.once('error', (e) => {
          if (e.code === 'EADDRINUSE' && tries++ < 20) attempt(p + 1); else reject(e);
        });
        server.listen(p, '127.0.0.1', () => {
          server.removeAllListeners('error');
          origin = 'http://127.0.0.1:' + server.address().port;
          resolve(origin);
        });
      };
      attempt(port);
    });
  }

  function close() {
    for (const c of clients) { try { c.ws.terminate(); } catch (e) { /* sudah tertutup */ } }
    wss.close();
    return new Promise((r) => server.close(() => r()));
  }

  return { listen, close, broadcast, server };
}

module.exports = { createServer };