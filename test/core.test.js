'use strict';
const assert = require('assert');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const WebSocket = require('ws');
const { createCore } = require('../core');
const { fromTikTok, sanitize } = require('../core/events');
const { resolve } = require('../core/mapping');

const root = path.join(__dirname, '..');
let passed = 0;
let cookie = '';
async function t(name, fn) {
  try { await fn(); passed++; console.log('  ok   ' + name); }
  catch (e) { console.log('  FAIL ' + name + '\n       ' + (e && e.stack || e)); process.exitCode = 1; }
}

function req(method, url, { headers = {}, body } = {}) {
  return new Promise((res, rej) => {
    const u = new URL(url);
    const h = Object.assign({}, headers);
    if (cookie) h.Cookie = cookie;
    const r = http.request({ method, hostname: u.hostname, port: u.port, path: u.pathname + u.search, headers: h }, (r2) => {
      const parts = []; r2.on('data', (c) => parts.push(c));
      r2.on('end', () => {
        const setCookie = r2.headers['set-cookie'];
        if (setCookie) cookie = String(setCookie[0]).split(';')[0];
        res({ status: r2.statusCode, headers: r2.headers, text: Buffer.concat(parts).toString('utf8') });
      });
    });
    r.on('error', rej);
    if (body) r.write(body);
    r.end();
  });
}
const post = (url, obj, headers) => req('POST', url, { headers: Object.assign({ 'Content-Type': 'application/json' }, headers), body: JSON.stringify(obj) });

function openWs(base, game, origin) {
  return new Promise((res, rej) => {
    const ws = new WebSocket(base.replace('http', 'ws') + '/ws', origin ? { origin } : {});
    ws.inbox = [];
    ws.on('message', (m) => ws.inbox.push(JSON.parse(m.toString())));
    ws.on('open', () => { if (game !== undefined) ws.send(JSON.stringify({ t: 'hello', game })); setTimeout(() => res(ws), 60); });
    ws.on('error', rej);
    ws.on('unexpected-response', (_, r) => rej(new Error('ditolak ' + r.statusCode)));
  });
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const take = (ws, t) => ws.inbox.filter((m) => m.t === t);

(async () => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rolive-'));
  const core = createCore({ appRoot: root, dataDir });
  const base = await core.start(0 + 18100);
  console.log('core di ' + base);

  await t('daftar game dibaca dari manifest', async () => {
    const r = await req('GET', base + '/api/state');
    const j = JSON.parse(r.text);
    const g = j.games.find((x) => x.id === 'gerbang-kota');
    assert(g, 'gerbang-kota tidak ada');
    assert.strictEqual(g.actions.length, 3);
    assert.strictEqual(g.capabilities.ai, true);
    assert.strictEqual(g.capabilities.tts, true);
    assert.deepStrictEqual(g.capabilities.voicePresets, ['guard', 'cop']);
    const pentol = j.games.find((x) => x.id === 'penjual-pentol');
    assert.strictEqual(pentol.capabilities.ai, true);
    assert.strictEqual(pentol.capabilities.tts, true);
  });

  await t('lobby, sdk, dan berkas game tersaji dengan CSP', async () => {
    const a = await req('GET', base + '/app/');
    assert.strictEqual(a.status, 200);
    assert(/script-src 'self'/.test(a.headers['content-security-policy']));
    assert.strictEqual((await req('GET', base + '/sdk/rolive-sdk.js')).status, 200);
    assert.strictEqual((await req('GET', base + '/games/gerbang-kota/game.js')).status, 200);
    assert.strictEqual((await req('GET', base + '/games/gerbang-kota/')).status, 200);
  });

  await t('path traversal ditolak', async () => {
    for (const p of ['/games/gerbang-kota/%2e%2e/%2e%2e/package.json', '/sdk/../package.json', '/app/..%2f..%2fpackage.json', '/games/..%2f/x', '/games/gerbang-kota/..%5c..%5cpackage.json', '/games/GERBANG/manifest.json']) {
      const r = await req('GET', base + p);
      assert(r.status === 404 || r.status === 403 || r.status === 400, p + ' -> ' + r.status);
      assert(!/rolive-app/.test(r.text), 'bocor: ' + p);
    }
  });

  await t('mapping gift -> aksi (nama, batas diamond, non-final)', async () => {
    const ws = await openWs(base, 'gerbang-kota');
    const sim = (name, diamonds, extra) => post(base + '/api/simulate', Object.assign({ type: 'gift', sender: 'a', senderUid: 'a', giftName: name, count: 1, diamonds }, extra));
    await sim('Doughnut', 30);
    await sim('Rose', 1);
    await sim('Lion', 29999);
    await sim('Galaxy', 1000);
    await sim('Heart', 0);
    await sim('Rose', 1, { isFinal: false });
    await wait(150);
    const acts = take(ws, 'action').map((m) => m.id);
    assert.deepStrictEqual(acts, ['permit', 'vip', 'meteor', 'meteor'], JSON.stringify(acts));
    assert.strictEqual(take(ws, 'event').length, 6);
    ws.close();
  });

  await t('klien tanpa game (lobby) menerima event tapi bukan aksi', async () => {
    const ws = await openWs(base, '');
    await post(base + '/api/simulate', { type: 'gift', sender: 'a', senderUid: 'a', giftName: 'Rose', diamonds: 1 });
    await wait(100);
    assert.strictEqual(take(ws, 'event').length, 1);
    assert.strictEqual(take(ws, 'action').length, 0);
    ws.close();
  });

  await t('override mapping dari lobby berlaku dan tersimpan', async () => {
    const r = await req('PUT', base + '/api/settings', { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mapping: { 'gerbang-kota': { permit: { gift: 'Doughnut', minDiamonds: 100, enabled: false }, vip: { gift: 'Finger Heart', minDiamonds: 0, enabled: true } } } }) });
    assert.strictEqual(r.status, 200);
    const ws = await openWs(base, 'gerbang-kota');
    await post(base + '/api/simulate', { type: 'gift', senderUid: 'b', giftName: 'Doughnut', diamonds: 30 });
    await post(base + '/api/simulate', { type: 'gift', senderUid: 'b', giftName: 'Finger Heart', diamonds: 5 });
    await wait(100);
    assert.deepStrictEqual(take(ws, 'action').map((m) => m.id), ['vip']);
    ws.close();
    const disk = JSON.parse(fs.readFileSync(path.join(dataDir, 'settings.json'), 'utf8'));
    assert.strictEqual(disk.mapping['gerbang-kota'].permit.enabled, false);
  });

  await t('mapping: nilai tidak valid dibersihkan', async () => {
    const r = await req('PUT', base + '/api/settings', { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mapping: { '../x': { a: {} }, ok: { 'B D': { gift: 'x' }, good: { gift: 'y'.repeat(100), minDiamonds: -5 } } } }) });
    const m = JSON.parse(r.text).mapping;
    assert(!m['../x']); assert(m.ok.good.gift.length === 40); assert.strictEqual(m.ok.good.minDiamonds, 0); assert(!m.ok['B D']);
    await req('PUT', base + '/api/settings', { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mapping: {} }) });
  });

  await t('pengaturan game: nilai divalidasi, disimpan, dan dikirim ke game', async () => {
    const put = (obj) => req('PUT', base + '/api/settings', { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(obj) });
    const ws = await openWs(base, 'warung-madura');
    const first = take(ws, 'gamesettings')[0];
    assert(first && first.game === 'warung-madura');
    assert.strictEqual(first.values.modal, 1000000);
    assert.strictEqual(first.values.autoRestart, true);
    const r = await put({ gameSettings: { 'warung-madura': { modal: 2500000, biaya: -5, autoRestart: 'ya', hack: 1 }, 'tidak-ada': { x: 1 }, '../x': { a: 1 } } });
    assert.strictEqual(r.status, 200);
    const gs = JSON.parse(r.text).gameSettings;
    assert.deepStrictEqual(gs['warung-madura'], { modal: 2500000, biaya: 0, suntik: 500000, tagihan: 250000, cooldown: 15, autoRestart: true, suaraNpc: true });
    assert(!gs['tidak-ada'] && !gs['../x']);
    await wait(100);
    assert.strictEqual(take(ws, 'gamesettings').pop().values.modal, 2500000);
    const other = await openWs(base, 'gerbang-kota');
    await put({ gameSettings: { 'warung-madura': { modal: 9e15 } } });
    await wait(100);
    assert(take(other, 'gamesettings').every((m) => m.game === 'gerbang-kota'));
    assert.strictEqual(take(ws, 'gamesettings').pop().values.modal, 1000000000);
    const disk = JSON.parse(fs.readFileSync(path.join(dataDir, 'settings.json'), 'utf8'));
    assert.strictEqual(disk.gameSettings['warung-madura'].modal, 1000000000);
    await put({ gameSettings: { 'warung-madura': { modal: 1000000 } } });
    ws.close(); other.close();
  });

  await t('manifest settings: definisi rusak dibuang, batas dan bawaan dibersihkan', async () => {
    const { cleanDefs, cleanValues } = require('../core/gamesettings');
    const defs = cleanDefs([
      { id: 'ok', type: 'number', default: 5, min: 1, max: 10 }, { id: 'Bad-Id', type: 'number' }, { id: 'ok' },
      { id: 'mode', type: 'select', options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }], default: 'zzz' },
      { id: 'kosong', type: 'select', options: [] }, { id: 'flag', type: 'boolean', default: 'true' }, null, 'x',
    ]);
    assert.deepStrictEqual(defs.map((d) => d.id), ['ok', 'mode', 'flag']);
    assert.deepStrictEqual(cleanValues(defs, { ok: 99, mode: 'b', flag: true }), { ok: 10, mode: 'b', flag: true });
    assert.deepStrictEqual(cleanValues(defs, { ok: 'abc', mode: 'q' }), { ok: 5, mode: 'a', flag: false });
  });

  await t('Origin asing dan content-type salah ditolak', async () => {
    const evil = await post(base + '/api/simulate', { type: 'chat', senderUid: 'x', message: 'hai' }, { Origin: 'https://evil.example' });
    assert.strictEqual(evil.status, 403);
    const plain = await req('POST', base + '/api/simulate', { headers: { 'Content-Type': 'text/plain' }, body: '{}' });
    assert.strictEqual(plain.status, 415);
    const evilGet = await req('GET', base + '/api/state', { headers: { Origin: 'https://evil.example' } });
    assert.strictEqual(evilGet.status, 403);
    await assert.rejects(() => openWs(base, 'gerbang-kota', 'https://evil.example'));
    const ok = await openWs(base, 'gerbang-kota', base); ok.close();
  });

  await t('mutasi tanpa sesi aplikasi ditolak meski Origin dan cookie tidak ada', async () => {
    const saved = cookie;
    cookie = '';
    const r = await post(base + '/api/simulate', { type: 'chat', senderUid: 'x', message: 'hai' }, { Origin: base });
    assert.strictEqual(r.status, 403);
    cookie = saved;
  });

  await t('API key tidak pernah keluar lewat API', async () => {
    const put = await req('PUT', base + '/api/settings', { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ai: { provider: 'custom', apiKey: 'sk-rahasia-123' }, tiktok: { signApiKey: 'euler-rahasia' } }) });
    assert(!/rahasia/.test(put.text));
    assert.strictEqual(JSON.parse(put.text).ai.hasApiKey, true);
    const st = await req('GET', base + '/api/state');
    assert(!/rahasia/.test(st.text));
    const file = path.join(dataDir, 'settings.json');
    if (process.platform !== 'win32') assert.strictEqual(fs.statSync(file).mode & 0o077, 0, 'izin berkas terlalu longgar');
  });

  await t('AI: key dipakai di server, bukan di game; antrean dan fallback', async () => {
    let seen = null;
    const mock = http.createServer((rq, rs) => {
      const parts = []; rq.on('data', (c) => parts.push(c));
      rq.on('end', () => {
        seen = { auth: rq.headers.authorization, body: JSON.parse(Buffer.concat(parts).toString()) };
        rs.writeHead(200, { 'Content-Type': 'application/json' });
        rs.end(JSON.stringify({ choices: [{ message: { content: '{"keputusan":"MASUK","ucapan":"Silakan."}' } }] }));
      });
    });
    await new Promise((r) => mock.listen(0, '127.0.0.1', r));
    const port = mock.address().port;
    await req('PUT', base + '/api/settings', { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ai: { provider: 'custom', endpoint: 'http://127.0.0.1:' + port + '/v1/chat/completions', model: 'm1', apiKey: 'sk-rahasia-123' } }) });
    const ws = await openWs(base, 'gerbang-kota');
    ws.send(JSON.stringify({ t: 'ai', id: 7, system: 'sys', user: 'u' }));
    await wait(250);
    const a = take(ws, 'ai')[0];
    assert(a && a.ok && /MASUK/.test(a.text), JSON.stringify(a));
    assert.strictEqual(seen.auth, 'Bearer sk-rahasia-123');
    assert.strictEqual(seen.body.model, 'm1');
    mock.close();
    ws.send(JSON.stringify({ t: 'ai', id: 8, system: 's', user: 'u' }));
    await wait(400);
    const b = take(ws, 'ai').find((m) => m.id === 8);
    assert(b && b.ok === false, 'harus gagal bila endpoint mati: ' + JSON.stringify(b));
    await req('PUT', base + '/api/settings', { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ai: { provider: 'lokal' } }) });
    ws.send(JSON.stringify({ t: 'ai', id: 9, system: 's', user: 'u' }));
    await wait(100);
    const c = take(ws, 'ai').find((m) => m.id === 9);
    assert(c.ok && c.text === null, 'lokal harus null');
    ws.close();
  });

  await t('endpoint tanpa http(s) ditolak', async () => {
    const r = await req('PUT', base + '/api/settings', { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ai: { endpoint: 'file:///etc/passwd' } }) });
    assert.strictEqual(r.status, 400);
  });

  await t('sanitasi event: tag, kata kasar, uid, batas panjang', async () => {
    const e = sanitize({ type: 'chat', senderUid: 'Bu<b>di!!', sender: '<script>x</script>', message: 'halo anjing <img src=x onerror=1> ' + 'a'.repeat(300) });
    assert.strictEqual(e.senderUid, 'bubdi');
    assert(!/[<>]/.test(e.sender + e.message));
    assert(/\*\*\*/.test(e.message));
    assert(e.message.length <= 120);
    assert.strictEqual(sanitize({ type: 'hack', senderUid: 'a' }), null);
    assert.strictEqual(sanitize({ type: 'chat', senderUid: '', message: 'x' }), null);
    assert.strictEqual(sanitize({ type: 'gift', senderUid: 'a', avatar: 'javascript:alert(1)' }).avatar, '');
  });

  await t('normalisasi data TikTok: streak, final, diamond, avatar', async () => {
    const user = { uniqueId: 'Siti_88', nickname: 'Siti', avatarLarge: { urlList: ['https://p16.example/a.jpg'] } };
    const mid = fromTikTok('gift', { user, repeatCount: 3, repeatEnd: false, giftId: 5655, giftDetails: { giftType: 1, giftName: 'Rose', diamondCount: 1 } });
    assert.strictEqual(mid.isFinal, false); assert.strictEqual(mid.count, 3); assert.strictEqual(mid.diamonds, 3);
    const end = fromTikTok('gift', { user, repeatCount: 5, repeatEnd: true, giftDetails: { giftType: 1, giftName: 'Rose', diamondCount: 1 } });
    assert.strictEqual(end.isFinal, true); assert.strictEqual(end.diamonds, 5);
    const big = fromTikTok('gift', { user, repeatCount: 1, repeatEnd: false, giftDetails: { giftType: 2, giftName: 'Lion', diamondCount: 29999 } });
    assert.strictEqual(big.isFinal, true); assert.strictEqual(big.diamonds, 29999);
    assert.strictEqual(big.senderUid, 'siti_88'); assert.strictEqual(big.avatar, 'https://p16.example/a.jpg');
    assert.strictEqual(fromTikTok('chat', { user, comment: 'halo' }).message, 'halo');
    assert.strictEqual(fromTikTok('like', { user, likeCount: 7 }).count, 7);
    assert.strictEqual(fromTikTok('chat', {}), null);
  });

  await t('chat modern dan legacy library dibaca dengan avatar', async () => {
    const modern = fromTikTok('chat', {
      user: {
        displayId: 'Rina88',
        nickname: 'Rina',
        avatarLarge: { urlList: ['https://p16.example/rina.jpg'] },
      },
      content: 'Halo semua',
    });
    assert(modern);
    assert.strictEqual(modern.senderUid, 'rina88');
    assert.strictEqual(modern.sender, 'Rina');
    assert.strictEqual(modern.avatar, 'https://p16.example/rina.jpg');
    assert.strictEqual(modern.message, 'Halo semua');

    const legacy = fromTikTok('chat', {
      uniqueId: 'doni_x',
      nickname: 'Doni',
      profilePictureUrl: 'https://p16.example/doni.jpg',
      comment: 'Saya mau beli',
    });
    assert(legacy);
    assert.strictEqual(legacy.senderUid, 'doni_x');
    assert.strictEqual(legacy.avatar, 'https://p16.example/doni.jpg');
    assert.strictEqual(legacy.message, 'Saya mau beli');
  });

  await t('gambar gift modern dan legacy dibaca dengan aman', async () => {
    const modern = fromTikTok('gift', {
      user: { uniqueId: 'budi', nickname: 'Budi', profilePictureUrl: 'https://p16.example/budi.jpg' },
      giftId: 5655,
      repeatCount: 1,
      giftDetails: {
        giftName: 'Rose',
        diamondCount: 1,
        giftImage: { urlList: ['https://p16.example/rose.png', 'http://unsafe.example/rose.png'] },
      },
    });
    assert.strictEqual(modern.giftImage, 'https://p16.example/rose.png');

    const extended = fromTikTok('gift', {
      user: { uniqueId: 'budi', nickname: 'Budi' },
      giftId: 6062,
      repeatCount: 1,
      giftDetails: { giftName: 'Lion', diamondCount: 29999 },
      giftIconImage: { url: ['https://p16.example/lion.png'] },
    });
    assert.strictEqual(extended.giftImage, 'https://p16.example/lion.png');

    const unsafe = fromTikTok('gift', {
      user: { uniqueId: 'budi', nickname: 'Budi' },
      giftDetails: { giftName: 'Rose', diamondCount: 1, giftImage: { url: ['javascript:alert(1)'] } },
    });
    assert.strictEqual(unsafe.giftImage, '');
  });

  await t('profil sender ditambahkan dan data lama dipakai sebagai cache', async () => {
    const { TikTokSource } = require('../core/tiktok');
    const Settings = require('../core/settings').Settings;
    const temp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'rolive-profile-')), 'settings.json');
    const settings = new Settings(temp);
    await settings.init();
    const source = new TikTokSource(settings);
    const first = sanitize({ type: 'chat', senderUid: 'Siti_88', sender: 'Siti Cantik', avatar: 'https://p16.example/siti.jpg', message: 'halo' });
    source.enrichProfile(first);
    assert.strictEqual(first.profile.nickname, 'Siti Cantik');
    assert.strictEqual(first.profile.avatar, 'https://p16.example/siti.jpg');
    const second = sanitize({ type: 'chat', senderUid: 'Siti_88', sender: 'Siti_88', message: 'lagi' });
    source.enrichProfile(second);
    assert.strictEqual(second.profile.nickname, 'Siti Cantik');
    assert.strictEqual(second.profile.avatar, 'https://p16.example/siti.jpg');

    await settings.cacheStreamer({ uniqueId: 'budi', nickname: 'Budi Live', avatar: 'https://p16.example/budi.jpg' });
    await settings.cacheGift({ id: '5655', name: 'Rose', image: 'https://p16.example/rose.png', diamonds: 1 });
    await settings.flush();
    const reloaded = new Settings(temp);
    await reloaded.init();
    assert.strictEqual(reloaded.get().tiktok.streamer.nickname, 'Budi Live');
    assert.strictEqual(reloaded.get().tiktok.streamer.avatar, 'https://p16.example/budi.jpg');
    assert.strictEqual(reloaded.get().tiktok.gifts[0].name, 'Rose');
    assert.strictEqual(reloaded.get().tiktok.gifts[0].image, 'https://p16.example/rose.png');
  });

  await t('konfigurasi TTS gagal cepat dan tidak menumpuk antrean', async () => {
    const { TTS } = require('../core/tts');
    const tts = new TTS();
    assert.strictEqual(tts.cfg.maxActive, 1);
    assert(tts.cfg.timeoutMs <= 8000);
    assert.strictEqual(tts.cfg.retries, 0);
    assert.strictEqual(tts.failures, 0);
    assert.strictEqual(tts.cooldownUntil, 0);
  });

    await t('suara karakter: disimpan, divalidasi, dan dibaca ulang', async () => {
    const { resolveRoles } = require('../core/voices');
    const { Settings } = require('../core/settings');
    const file = path.join(os.tmpdir(), 'rolive-voice-' + process.pid + '.json');
    const st = new Settings(file);
    await st.init();
    assert.deepStrictEqual(st.publicView().voice, { lang: 'id', roles: {}, fallback: true });
    assert.strictEqual(resolveRoles({}).guard, 'ardi_berat');
    st.update({ voice: { roles: { guard: 'gadis' }, fallback: false } });
    st.update({ voice: { roles: { seller: 'gadis_ceria' } } });
    assert.deepStrictEqual(st.publicView().voice, { lang: 'id', roles: { guard: 'gadis', seller: 'gadis_ceria' }, fallback: false });
    assert.throws(() => st.update({ voice: { roles: { guard: 'ngawur' } } }), /Suara tidak dikenal/);
    assert.throws(() => st.update({ voice: { roles: { 'Bad Role!': 'gadis' } } }), /tidak valid/);
    assert.strictEqual(st.publicView().voice.roles.guard, 'gadis');
    st.update({ voice: { roles: { guard: '' } } });
    assert.strictEqual(st.publicView().voice.roles.guard, undefined);
    await st.flush();
    const again = new Settings(file);
    await again.init();
    assert.deepStrictEqual(again.publicView().voice, { lang: 'id', roles: { seller: 'gadis_ceria' }, fallback: false });
    assert.strictEqual(resolveRoles(again.publicView().voice.roles).seller, 'gadis_ceria');
    fs.unlinkSync(file);
  });

  await t('TTS memakai id suara karakter dan menolak id tidak dikenal', async () => {
    const { TTS } = require('../core/tts');
    const tts = new TTS();
    const seen = [];
    tts.run = async (text, voice, rate, pitch) => { seen.push([voice, rate, pitch]); return Buffer.from('x'); };
    await tts.synthPreset('Halo bro', 'ardi_tegas');
    assert.deepStrictEqual(seen[0], ['id-ID-ArdiNeural', '+12%', '-8%']);
    await assert.rejects(() => tts.synthPreset('Halo', 'ngawur'), /tidak dikenal/);
    assert.strictEqual(seen.length, 1);
  });

  await t('mode Inggris: suara per bahasa, validasi, status, dan prompt AI ikut bahasa', async () => {
    const { resolveRoles, PRESETS, aiLangNote } = require('../core/voices');
    const { TTS, VOICES } = require('../core/tts');
    Object.keys(PRESETS).forEach((id) => assert(VOICES.has(PRESETS[id].voice), 'suara belum diizinkan: ' + id));
    assert.strictEqual(resolveRoles({}, 'en').guard, 'guy_deep');
    assert.strictEqual(resolveRoles({ guard: 'jenny' }, 'en').guard, 'jenny');
    assert.strictEqual(resolveRoles({ guard: 'gadis' }, 'en').guard, 'guy_deep');
    assert.strictEqual(resolveRoles({ guard: 'jenny' }, 'id').guard, 'ardi_berat');
    assert.strictEqual(aiLangNote('id'), '');
    assert(/English/.test(aiLangNote('en')));
    const tts = new TTS(); const seen = [];
    tts.run = async (text, voice) => { seen.push(voice); return Buffer.from('x'); };
    await tts.synthPreset('Hello there', 'jenny_cheerful');
    assert.strictEqual(seen[0], 'en-US-JennyNeural');
    const { speakable } = require('../sdk/speech');
    assert.strictEqual(speakable('Beli 2 Rp10.000', 'id'), 'Beli dua sepuluh ribu rupiah');
    assert.strictEqual(speakable('Buy 2 for Rp10.000 😀', 'en'), 'Buy 2 for 10000 rupiah');

    const bad = await req('PUT', base + '/api/settings', { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ voice: { lang: 'fr' } }) });
    assert.strictEqual(bad.status, 400);

    let sysSeen = '';
    const mock = http.createServer((rq, rs) => {
      const parts = []; rq.on('data', (c) => parts.push(c));
      rq.on('end', () => {
        sysSeen = JSON.parse(Buffer.concat(parts).toString()).messages[0].content;
        rs.writeHead(200, { 'Content-Type': 'application/json' });
        rs.end(JSON.stringify({ choices: [{ message: { content: 'ok' } }] }));
      });
    });
    await new Promise((r) => mock.listen(0, '127.0.0.1', r));
    const port = mock.address().port;
    const H = { 'Content-Type': 'application/json' };
    await req('PUT', base + '/api/settings', { headers: H, body: JSON.stringify({ ai: { provider: 'custom', endpoint: 'http://127.0.0.1:' + port + '/v1/chat/completions', model: 'm1', apiKey: 'sk-x' } }) });
    const ws = await openWs(base, 'gerbang-kota');
    const ok = await req('PUT', base + '/api/settings', { headers: H, body: JSON.stringify({ voice: { lang: 'en' } }) });
    assert.strictEqual(ok.status, 200);
    await wait(150);
    const st = take(ws, 'status').pop();
    assert.strictEqual(st.status.voice.lang, 'en');
    assert.strictEqual(st.status.voice.roles.guard, 'guy_deep');
    ws.send(JSON.stringify({ t: 'ai', id: 31, system: 'Kamu penjaga gerbang.', user: 'u' }));
    await wait(300);
    assert(/^Kamu penjaga gerbang\./.test(sysSeen) && /English/.test(sysSeen), 'prompt AI harus ditambah instruksi Inggris: ' + sysSeen);
    await req('PUT', base + '/api/settings', { headers: H, body: JSON.stringify({ voice: { lang: 'id' } }) });
    ws.send(JSON.stringify({ t: 'ai', id: 32, system: 'Kamu penjaga gerbang.', user: 'u' }));
    await wait(300);
    assert.strictEqual(sysSeen, 'Kamu penjaga gerbang.');
    await req('PUT', base + '/api/settings', { headers: H, body: JSON.stringify({ ai: { provider: 'lokal' } }) });
    mock.close(); ws.close();
  });

  await t('resolve(): non-gift dan non-final tidak memicu aksi', async () => {
    const m = { id: 'g', actions: [{ id: 'a', default: { minDiamonds: 1 } }] };
    assert.strictEqual(resolve(m, {}, { type: 'chat' }), null);
    assert.strictEqual(resolve(m, {}, { type: 'gift', isFinal: false, diamonds: 10 }), null);
    assert.strictEqual(resolve(m, {}, { type: 'gift', isFinal: true, diamonds: 10, giftName: 'x' }), 'a');
  });

  await t('username TikTok tidak valid ditolak sebelum koneksi', async () => {
    await assert.rejects(() => core.tiktok.connect('a b!'), /tidak valid/);
    await assert.rejects(() => core.tiktok.connect('x'), /tidak valid/);
  });

  await t('klien WebSocket: pesan rusak dan terlalu besar tidak menjatuhkan server', async () => {
    const ws = await openWs(base, 'gerbang-kota');
    ws.send('bukan json'); ws.send('null'); ws.send(JSON.stringify({ t: 'ai' }));
    await wait(100);
    ws.on('error', () => {}); ws.send('x'.repeat(20000));
    await wait(150);
    const r = await req('GET', base + '/api/state');
    assert.strictEqual(r.status, 200);
  });

  await t('Host asing ditolak (anti DNS rebinding)', async () => {
    const port = new URL(base).port;
    const bad = await req('GET', base + '/api/state', { headers: { Host: 'evil.example:' + port } });
    assert.strictEqual(bad.status, 403);
    const bad2 = await req('GET', base + '/app/', { headers: { Host: 'evil.example' } });
    assert.strictEqual(bad2.status, 403);
    const ok = await req('GET', base + '/api/state', { headers: { Host: 'localhost:' + port } });
    assert.strictEqual(ok.status, 200);
  });

  await t('Hubungkan: username kosong atau tidak valid dijawab 400', async () => {
    const empty = await post(base + '/api/tiktok/connect', { username: '' });
    assert.strictEqual(empty.status, 400);
    assert(/username/i.test(JSON.parse(empty.text).error));
    const bad = await post(base + '/api/tiktok/connect', { username: 'a b!' });
    assert.strictEqual(bad.status, 400);
  });

  await t('uid seperti constructor / __proto__ lolos sanitasi sebagai string biasa', async () => {
    assert.strictEqual(sanitize({ type: 'chat', senderUid: 'constructor', message: 'x' }).senderUid, 'constructor');
    assert.strictEqual(sanitize({ type: 'chat', senderUid: '__proto__', message: 'x' }).senderUid, '__proto__');
  });

    await t('Settings: key dienkripsi lewat crypto async dan terbaca ulang', async () => {
    const { Settings } = require('../core/settings');
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'rolive-s-')), 's.json');
    const fake = {
      encrypt: async (s) => Buffer.from('X' + s).toString('base64'),
      decrypt: async (s) => Buffer.from(s, 'base64').toString().slice(1),
    };
    const a = new Settings(file, fake); await a.init();
    a.update({ ai: { provider: 'custom', apiKey: 'sk-abc' } }); await a.flush();
    const disk = fs.readFileSync(file, 'utf8');
    assert(!/sk-abc/.test(disk), 'key bocor di berkas');
    assert(/"enc:/.test(disk));
    const b = new Settings(file, fake); await b.init();
    assert.strictEqual(b.get().ai.apiKey, 'sk-abc');
  });

  await t('Settings: key lama bertanda plain: dienkripsi ulang saat start', async () => {
    const { Settings } = require('../core/settings');
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'rolive-s-')), 's.json');
    fs.writeFileSync(file, JSON.stringify({ ai: { provider: 'groq', model: 'm', endpoint: 'http://localhost:11434/v1/chat/completions', apiKey: 'plain:sk-lama' } }));
    const fake = {
      encrypt: async (s) => Buffer.from('X' + s).toString('base64'),
      decrypt: async (s) => Buffer.from(s, 'base64').toString().slice(1),
    };
    const c = new Settings(file, fake); await c.init(); await c.flush();
    assert.strictEqual(c.get().ai.apiKey, 'sk-lama');
    const disk = fs.readFileSync(file, 'utf8');
    assert(!/sk-lama/.test(disk)); assert(/"enc:/.test(disk));
  });

  await core.stop();
  console.log('\n' + passed + ' tes lulus' + (process.exitCode ? ', ADA YANG GAGAL' : ''));
  process.exit(process.exitCode || 0);
})();

(function () {
  const { streamerOf } = require('../core/tiktok');
  const s = streamerOf({ roomInfo: { owner: { nickname: 'Bu<b>di', display_id: 'budi', avatar_large: { url_list: ['https://x/a.jpg', 'http://y'] } } } }, 'zz');
  assert.strictEqual(s.nickname, 'Bubdi');
  assert.strictEqual(s.uniqueId, 'budi');
  assert.strictEqual(s.avatar, 'https://x/a.jpg');
  assert.strictEqual(streamerOf({ roomInfo: { owner: { avatar_thumb: { url_list: ['http://insecure'] } } } }, 'zz').avatar, '');
  const nested = streamerOf({
    roomInfo: {
      data: {
        ownerUser: {
          nickname: 'Streamer Keren',
          unique_id: 'streamer88',
          avatar_medium: { url_list: ['https://p16.example/streamer.jpg'] },
        },
      },
    },
  }, 'fallback');
  assert.strictEqual(nested.nickname, 'Streamer Keren');
  assert.strictEqual(nested.uniqueId, 'streamer88');
  assert.strictEqual(nested.avatar, 'https://p16.example/streamer.jpg');
  console.log('  ok   profil streamer dibaca defensif dan disanitasi');
})();