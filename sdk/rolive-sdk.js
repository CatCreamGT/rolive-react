/* RoLive SDK untuk game web.
   Game hanya memakai window.RoLive. Game tidak tahu TikTok, tidak memegang API key. */
(function () {
  'use strict';
  var listeners = {};
  var ws = null;
  var pending = {};
  var nextId = 1;
  var status = { tiktok: { state: 'idle', username: '' }, ai: { provider: 'lokal' } };
  var gameId = (location.pathname.match(/^\/games\/([a-z0-9-]+)\//) || [])[1] || '';
  var params = new URLSearchParams(location.search);
  var overlay = params.get('overlay') === '1';
  /* Debug: false saat deploy. Nyalakan sementara lewat ?debug=1 di URL, atau localStorage 'rolive.debug' = '1'. */
  var DEBUG_DEFAULT = false;
  var debug = { enabled: DEBUG_DEFAULT };
  try { debug.enabled = DEBUG_DEFAULT || params.get('debug') === '1' || localStorage.getItem('rolive.debug') === '1'; } catch (e) { }
  function langNow() {
    var l = (status && status.voice && status.voice.lang) || params.get('lang');
    return l === 'en' ? 'en' : 'id';
  }
  var retryMs = 1000;
  var everConnected = false;
  var failed = 0;
  var standalone = false;
  var manifest = null;
  var settingVals = {};

  function emit(type, payload) {
    (listeners[type] || []).slice().forEach(function (fn) {
      try { fn(payload); } catch (e) { console.error('[RoLive]', e); }
    });
  }

  function on(type, fn) {
    (listeners[type] = listeners[type] || []).push(fn);
    return function () { listeners[type] = listeners[type].filter(function (f) { return f !== fn; }); };
  }

  function connect() {
    var proto = location.protocol === 'https:' ? 'wss://' : 'ws://';
    try { ws = new WebSocket(proto + location.host + '/ws'); } catch (e) { return; }
    ws.onopen = function () {
      retryMs = 1000; everConnected = true; failed = 0; standalone = false; api.standalone = false;
      ws.send(JSON.stringify({ t: 'hello', game: gameId }));
      emit('connection', true);
    };
    ws.onmessage = function (m) {
      var d;
      try { d = JSON.parse(m.data); } catch (e) { return; }
      if (d.t === 'event') {
        emit(d.ev.type, d.ev); emit('event', d.ev);
      }
      else if (d.t === 'gamesettings' && d.game === gameId) { settingVals = d.values && typeof d.values === 'object' ? d.values : {}; emit('settings', settings.all()); }
      else if (d.t === 'action') emit('action', { id: d.id, user: d.ev.senderUid, name: d.ev.sender, ev: d.ev });
      else if (d.t === 'status') { var before = langNow(); status = d.status; emit('status', status); if (langNow() !== before) emit('lang', langNow()); }
      else if (d.t === 'ai' && pending[d.id]) {
        var p = pending[d.id]; delete pending[d.id]; clearTimeout(p.timer);
        if (d.ok) p.resolve(d.text); else p.reject(new Error(d.error || 'AI gagal'));
      }
    };
    ws.onclose = function () {
      emit('connection', false);
      if (!everConnected && ++failed >= 3) { standalone = true; api.standalone = true; return; }
      setTimeout(connect, retryMs);
      retryMs = Math.min(8000, retryMs * 2);
    };
    ws.onerror = function () { try { ws.close(); } catch (e) { /* sudah tertutup */ } };
  }

  function send(o) {
    if (ws && ws.readyState === 1) { ws.send(JSON.stringify(o)); return true; }
    return false;
  }

  /* Meminta jawaban AI lewat app. Resolve dengan teks, atau null jika penyedia = lokal. */
  function decide(opts) {
    return loadManifest().then(function (m) {
      var caps = m && m.capabilities;
      if (caps && caps.ai === false) return null;
      return new Promise(function (resolve, reject) {
        var id = nextId++;
        var timer = setTimeout(function () { delete pending[id]; reject(new Error('AI terlalu lama')); }, (opts && opts.timeoutMs) || 10000);
        pending[id] = { resolve: resolve, reject: reject, timer: timer };
        if (!send({ t: 'ai', id: id, system: String(opts.system || ''), user: String(opts.user || '') })) {
          clearTimeout(timer); delete pending[id]; reject(new Error('Tidak terhubung ke app'));
        }
      });
    });
  }

  function loadManifest() {
    if (manifest) return Promise.resolve(manifest);
    if (window.__ROLIVE_MANIFEST__) { manifest = window.__ROLIVE_MANIFEST__; return Promise.resolve(manifest); }
    return fetch('manifest.json').then(function (r) { return r.json(); }).then(function (m) { manifest = m; return m; }).catch(function () { manifest = {}; return manifest; });
  }

  /* Pengaturan game: nilai dari app, jatuh ke bawaan manifest bila belum ada. */
  var settings = {
    get: function (key, fallback) {
      if (settingVals[key] !== undefined) return settingVals[key];
      var defs = manifest && manifest.settings;
      if (Array.isArray(defs)) for (var i = 0; i < defs.length; i++) if (defs[i].id === key && defs[i].default !== undefined) return defs[i].default;
      return fallback;
    },
    all: function () {
      var out = {}, defs = manifest && manifest.settings, k;
      if (Array.isArray(defs)) defs.forEach(function (d) { if (d.default !== undefined) out[d.id] = d.default; });
      for (k in settingVals) out[k] = settingVals[k];
      return out;
    },
  };

  function localDispatch(ev) {
    var e = {
      type: String(ev.type || 'chat'),
      sender: String(ev.sender || 'penonton').slice(0, 40),
      senderUid: String(ev.senderUid || ev.sender || 'u').slice(0, 40),
      avatar: '', sim: true, timestamp: Date.now(),
    };
    var msg = ev.message != null ? ev.message : ev.text;
    if (msg != null) e.message = String(msg).slice(0, 120);
    if (ev.giftName != null) e.giftName = String(ev.giftName).slice(0, 40);
    if (ev.giftImage != null) e.giftImage = String(ev.giftImage).slice(0, 500);
    e.diamonds = Math.max(0, Number(ev.diamonds) || 0);
    e.count = Math.max(1, Number(ev.count) || 1);
    e.isFinal = true;
    emit(e.type, e); emit('event', e);
    if (e.type !== 'gift') return;
    loadManifest().then(function (m) {
      var acts = (m && m.actions) || [];
      var name = String(e.giftName || '').toLowerCase();
      var hit = null, score = -1;
      acts.forEach(function (a) {
        var d = a.default || a;                    // manifest memakai a.default.{gift,minDiamonds}
        var byName = d.gift && String(d.gift).toLowerCase() === name;
        var min = Number(d.minDiamonds) || 0;
        var byDiamonds = min > 0 && e.diamonds >= min;
        if (!byName && !byDiamonds) return;
        var s = byName ? 1e9 : min;
        if (s > score) { score = s; hit = a; }
      });
      if (hit) emit('action', { id: hit.id, user: e.senderUid, name: e.sender, ev: e });
    });
  }

  /* Event uji dari tombol di game. Lewat core supaya mapping gift ikut berlaku.
     Tanpa app (mode mandiri) event diproses lokal dengan aturan bawaan manifest. */
  function simulate(ev) {
    if (send({ t: 'simulate', ev: ev })) return true;
    if (standalone || !everConnected) { localDispatch(ev || {}); return true; }
    return false;
  }

  /* ---------- suara efek ---------- */
  var actx = null;
  var sound = { enabled: true };
  function ctx() {
    if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; } }
    if (actx && actx.state === 'suspended') actx.resume().catch(function () { });
    return actx;
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) {
    window.addEventListener(ev, function () { ctx(); }, { once: true, passive: true });
  });
  sound.thud = function () {
    if (!sound.enabled) return;
    var a = ctx(); if (!a) return;
    var t = a.currentTime;
    var osc = a.createOscillator(); var g = a.createGain();
    osc.type = 'sine'; osc.frequency.setValueAtTime(140, t); osc.frequency.exponentialRampToValueAtTime(45, t + 0.18);
    g.gain.setValueAtTime(0.7, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    osc.connect(g).connect(a.destination); osc.start(t); osc.stop(t + 0.25);
    var len = Math.floor(a.sampleRate * 0.06), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var n = a.createBufferSource(), f = a.createBiquadFilter(), ng = a.createGain();
    n.buffer = buf; f.type = 'lowpass'; f.frequency.value = 1400; ng.gain.value = 0.5;
    n.connect(f).connect(ng).connect(a.destination); n.start(t);
  };

  sound.clang = function () {
    if (!sound.enabled) return;
    var a = ctx(); if (!a) return;
    var t = a.currentTime;
    [[520, 0.35], [830, 0.25], [1240, 0.18], [1870, 0.1]].forEach(function (p) {
      var osc = a.createOscillator(), g = a.createGain();
      osc.type = 'triangle'; osc.frequency.setValueAtTime(p[0], t);
      g.gain.setValueAtTime(p[1], t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      osc.connect(g).connect(a.destination); osc.start(t); osc.stop(t + 0.55);
    });
  };

  sound.siren = function (durationMs) {
    if (!sound.enabled) return function () { };
    var a = ctx(); if (!a) return function () { };
    var start = a.currentTime;
    var endAt = start + ((durationMs || 9000) / 1000);
    var osc = a.createOscillator();
    var gain = a.createGain();
    osc.type = 'sine';
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.12, start + 0.08);
    gain.gain.setValueAtTime(0.12, Math.max(start + 0.08, endAt - 0.15));
    gain.gain.exponentialRampToValueAtTime(0.0001, endAt);
    osc.frequency.setValueAtTime(760, start);
    osc.frequency.setValueAtTime(760, start);
    var elapsed = 0;
    var step = function () {
      if (!active || a.currentTime >= endAt) return;
      elapsed = a.currentTime - start;
      var phase = (elapsed % 0.8) / 0.8;
      osc.frequency.setValueAtTime(760 + phase * 420, a.currentTime);
      timer = setTimeout(step, 40);
    };
    var timer = null, active = true;
    osc.connect(gain).connect(a.destination);
    osc.start(start);
    step();
    function stop() {
      if (!active) return;
      active = false;
      if (timer) clearTimeout(timer);
      try { osc.stop(); } catch (e) { }
    }
    setTimeout(function () { if (active) stop(); }, durationMs || 9000);
    return stop;
  };

  /* ---------- stempel ---------- */
  var layer = null;
  function ensureUi() {
    if (layer) return;
    layer = document.createElement('div');
    layer.className = 'rl-doc-layer';
    document.body.appendChild(layer);
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true');
    svg.style.position = 'absolute';
    svg.innerHTML =
      '<filter id="rl-ink" x="-5%" y="-5%" width="110%" height="110%">' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="n"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="n" scale="3" result="d"/>' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="3" seed="9" result="m"/>' +
      '<feColorMatrix in="m" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -5 3.1" result="mask"/>' +
      '<feComposite in="d" in2="mask" operator="in"/></filter>';
    document.body.appendChild(svg);
  }

  /* Dokumen dengan cap DISETUJUI / DITOLAK. Mengembalikan Promise yang selesai saat dokumen hilang.
     opts: { title, name, line, text, kind: 'ok'|'bad', hold (ms), top (px) } */
  function stampDoc(opts) {
    ensureUi();
    return new Promise(function (resolve) {
      var doc = document.createElement('div'); doc.className = 'rl-doc';
      /*if (opts.top != null) doc.style.top = Number(opts.top) + 'px'; */
      var h = document.createElement('h4'); h.textContent = opts.title || 'Dokumen';
      var who = document.createElement('div'); who.className = 'rl-who'; who.textContent = opts.name || '';
      var line = document.createElement('p'); line.className = 'rl-line'; line.textContent = opts.line || '';
      var rule = document.createElement('hr'); rule.className = 'rl-rule';
      var stamp = document.createElement('div');
      stamp.className = 'rl-stamp ' + (opts.kind === 'bad' ? 'rl-bad' : opts.kind === 'warn' ? 'rl-warn' : 'rl-ok');
      stamp.textContent = opts.text || (opts.kind === 'bad' ? 'DITOLAK' : 'DISETUJUI');
      doc.appendChild(h); doc.appendChild(who); doc.appendChild(line); doc.appendChild(rule); doc.appendChild(stamp);
      layer.appendChild(doc);
      var hold = opts.hold || 2000;
      setTimeout(function () {
        stamp.classList.add('rl-hit');
        doc.classList.add('rl-jolt');
        sound.thud();
      }, opts.delay != null ? opts.delay : 650);
      setTimeout(function () { doc.classList.add('rl-out'); }, hold + 650);
      setTimeout(function () { doc.remove(); resolve(); }, hold + 650 + 320);
    });
  }

  /* ---------- suara karakter ----------
 Utama: Edge TTS lewat app (/api/tts). Cadangan: suara Windows (speechSynthesis).
 speak() mengembalikan Promise yang selesai saat suara habis atau dibatalkan. */
  var voice = (function () {
    var synth = window.speechSynthesis, voices = [], on = true;
    var refreshers = [], curStop = null;
    var errHandlers = [], lastErrAt = 0;
    var CFG = { prepareMs: 7000, retry: 0, retryDelayMs: 300, maxText: 220, winFallback: true, lang: 'id' };
    try {
      if (localStorage.getItem('rolive.voice') === '0') on = false;
      Object.assign(CFG, JSON.parse(localStorage.getItem('rolive.voiceCfg') || '{}'));
    } catch (e) { }
    if (params.get('voice') === '0') on = false;
    if (params.get('overlay') === '1' && params.get('voice') !== '1') on = false;

    var ROLES = {
      id: { guard: 'ardi_berat', seller: 'ardi_ceria', cop: 'ardi_tegas', _: 'ardi' },
      en: { guard: 'guy_deep', seller: 'guy_cheerful', cop: 'guy_firm', _: 'guy' },
    };
    /* Bahasa aktif: dari status core (diatur di lobby), cadangan dari ?lang= atau CFG.lang. */
    function curLang() {
      var l = (status && status.voice && status.voice.lang) || params.get('lang') || CFG.lang || 'id';
      return l === 'en' ? 'en' : 'id';
    }
    function fail(msg) {
      console.warn('[RoLive] SUARA GAGAL:', msg);
      if (Date.now() - lastErrAt < 5000) return;
      lastErrAt = Date.now();
      errHandlers.forEach(function (f) { try { f(msg); } catch (e) { } });
    }

    function load() {
      voices = synth ? synth.getVoices() : [];
      refreshers.forEach(function (f) { try { f(); } catch (e) { } });
    }
    if (synth) { load(); synth.onvoiceschanged = load; }

    function isLang(v, lang) { return new RegExp('^' + lang + '([-_]|$)', 'i').test(v.lang); }
    function pickWin(name) {
      var i, lang = curLang();
      if (name) {
        for (i = 0; i < voices.length; i++) if (voices[i].name === name) return voices[i];
      }
      for (i = 0; i < voices.length; i++) if (isLang(voices[i], lang)) return voices[i];
      return null; // tidak ada suara untuk bahasa ini: jangan pakai bahasa lain
    }
    function stopCurrent() {
      if (curStop) curStop();
      if (synth) { try { synth.cancel(); } catch (e) { } }
    }

    function ensureRunning(a) {
      if (a.state === 'running') return Promise.resolve(true);
      var wait = new Promise(function (r) { setTimeout(function () { r(false); }, 400); });
      return Promise.race([
        a.resume().then(function () { return a.state === 'running'; }),
        wait,
      ]).catch(function () { return false; });
    }

    function playBuffer(a, audio) {
      stopCurrent();
      return ensureRunning(a).then(function (ok) {
        if (!ok) { fail('Audio dikunci browser, klik halaman sekali'); return; }
        return new Promise(function (resolve) {
          var src = a.createBufferSource(), done = false, timer;
          function end() { if (done) return; done = true; clearTimeout(timer); if (curStop === stop) curStop = null; resolve(); }
          function stop() { try { src.stop(); } catch (e) { } end(); }
          curStop = stop;
          src.buffer = audio; src.connect(a.destination); src.onended = end;
          timer = setTimeout(end, audio.duration * 1000 + 1500);
          try { src.start(); } catch (e) { fail('Gagal memutar: ' + e.message); end(); }
        });
      });
    }

    function speakWin(text, o, name) {
      return new Promise(function (resolve) {
        if (!synth) { resolve(); return; }
        stopCurrent();
        var done = false, timer;
        function end() { if (done) return; done = true; clearTimeout(timer); if (curStop === stop) curStop = null; resolve(); }
        function stop() { try { synth.cancel(); } catch (e) { } end(); }
        curStop = stop;
        try {
          var u = new SpeechSynthesisUtterance(text);
          u.lang = curLang() === 'en' ? 'en-US' : 'id-ID';
          var v = pickWin(name);
          if (!v) { fail('Windows tidak punya suara bahasa "' + curLang() + '", suara dilewati'); end(); return; }
          u.voice = v; u.lang = v.lang;
          u.pitch = o.pitch || 1; u.rate = o.rate || 1.05; u.volume = 1;
          u.onend = end; u.onerror = end;
          timer = setTimeout(end, text.length * 90 + 2500);
          synth.speak(u);
        } catch (e) { end(); }
      });
    }

    function fetchAudio(a, body, tries, signal) {
      return fetch('/api/tts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, signal: signal })
        .then(function (r) {
          if (r.ok) return r.arrayBuffer();
          return r.json().catch(function () { return {}; }).then(function (j) { throw new Error(j.error || ('TTS ' + r.status)); });
        })
        .then(function (buf) { return a.decodeAudioData(buf); })
        .catch(function (e) {
          if (tries > 0) {
            return new Promise(function (res) { setTimeout(res, CFG.retryDelayMs); })
              .then(function () { return fetchAudio(a, body, tries - 1, signal); });
          }
          fail('Edge TTS: ' + (e && e.message));
          return null;
        });
    }

    function prepare(text, o) {
      var silent = { play: function () { return Promise.resolve(); } };
      return loadManifest().then(function (m) {
        var caps = m && m.capabilities;
        if (caps && caps.tts === false) return silent;
        o = o || {};
        var raw = String(text || '');
        var clean = window.RoSpeech ? window.RoSpeech.speakable(raw, curLang()) : raw;
        text = clean.slice(0, CFG.maxText);
        if (!on || !text || settings.get('suaraNpc') === false) return silent;
        var vc = status && status.voice;
        var rl = ROLES[curLang()];
        var key = (vc && vc.roles && vc.roles[o.role]) || rl[o.role] || rl._;
        var useWin = CFG.winFallback && (!vc || vc.fallback !== false) && !!synth;
        var win = { play: function () { return on ? speakWin(text, o, '') : Promise.resolve(); } };
        var a = ctx();
        var fallback = useWin
          ? { play: function () { fail('Memakai suara Windows (cadangan), bukan suara pilihan "' + key + '"'); return win.play(); } }
          : { play: function () { fail('Suara online gagal dan suara Windows dimatikan di Pengaturan'); return Promise.resolve(); } };
        if (!a) return fallback;
        var body = JSON.stringify({ text: text, preset: key });
        var ac = window.AbortController ? new AbortController() : null;
        var fetchP = fetchAudio(a, body, CFG.retry, ac && ac.signal);
        var timeout = new Promise(function (res) { setTimeout(function () { res('timeout'); }, CFG.prepareMs); });
        return Promise.race([fetchP, timeout]).then(function (audio) {
          if (audio === 'timeout') { if (ac) ac.abort(); fail('Edge TTS lebih dari ' + Math.round(CFG.prepareMs / 1000) + ' detik'); return fallback; }
          if (!audio) return fallback;
          return { play: function () { return on ? playBuffer(a, audio) : Promise.resolve(); } };
        });
      });
    }

    function speak(text, o) {
      return prepare(text, o).then(function (h) { return h.play(); });
    }

    window.addEventListener('storage', function (e) {
      if (e.key === 'rolive.voice') { on = e.newValue !== '0'; if (!on) stopCurrent(); }
    });

    return {
      get available() { return !!synth || !!window.AudioContext || !!window.webkitAudioContext; },
      hasIndonesian: function () { return voices.some(function (v) { return isLang(v, 'id'); }); },
      hasLang: function (l) { return voices.some(function (v) { return isLang(v, l); }); },
      get enabled() { return on; },
      set: function (v) {
        on = !!v;
        try { localStorage.setItem('rolive.voice', on ? '1' : '0'); } catch (e) { }
        if (!on) stopCurrent();
      },
      prepare: prepare,
      speak: speak,
      onError: function (fn) { if (typeof fn === 'function') errHandlers.push(fn); },
      /* Dropdown suara dipindah ke Pengaturan lobby. Dibiarkan agar game lama yang masih memanggilnya tidak error. */
      mount: function () { return null; },
    };
  })();

  /* ---------- HUD yang bisa disembunyikan ----------
     Tiap panel punya tab kecil di tepi layar (seperti < >) yang tetap ada untuk menampilkan lagi.
     Game tidak perlu diubah: panel dikenali dari kelas .hud.top, .hud.log, .hud.dock (+ .hud.strip, .hint).
     ?overlay=1 (OBS) tidak memasang tab. ?tabs=0 menyembunyikan tab. ?hud=0 memulai dengan semua panel tersembunyi.
     Pintasan: tekan H untuk sembunyikan/tampilkan semua. Pilihan tersimpan di localStorage 'rolive.hud'. */
  var hud = (function () {
    var KEY = 'rolive.hud', groups = {}, order = [], saved = {}, mounted = false, wakeTimer = null;
    var ARROW = { // [panel tampil -> tombol menyembunyikan, panel tersembunyi -> tombol menampilkan]
      top: ['M6 15l6-6 6 6', 'M6 9l6 6 6-6'],
      right: ['M9 6l6 6-6 6', 'M15 6l-6 6 6 6'],
      bottom: ['M6 9l6 6 6-6', 'M6 15l6-6 6 6'],
    };
    try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { saved = {}; }
    var startHidden = params.get('hud') === '0';

    function paint(g) {
      Array.prototype.forEach.call(document.querySelectorAll(g.selector), function (e) {
        e.classList.toggle('rl-hidden', !g.visible);
      });
      if (!g.btn) return;
      g.btn.setAttribute('aria-expanded', g.visible ? 'true' : 'false');
      g.btn.setAttribute('aria-label', (g.visible ? 'Sembunyikan ' : 'Tampilkan ') + g.label);
      g.btn.querySelector('path').setAttribute('d', ARROW[g.edge][g.visible ? 0 : 1]);
    }
    function persist() {
      var o = {};
      order.forEach(function (id) { o[id] = groups[id].visible; });
      try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { }
    }
    function set(id, visible) {
      var g = groups[id]; if (!g) return;
      g.visible = !!visible; paint(g); persist();
    }
    function toggle(id) { if (groups[id]) set(id, !groups[id].visible); }
    function setAll(visible) { order.forEach(function (id) { groups[id].visible = !!visible; paint(groups[id]); }); persist(); }

    function makeTab(g) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'rl-tab rl-tab-' + g.edge;
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d=""/></svg>';
      b.addEventListener('click', function () { toggle(g.id); });
      document.body.appendChild(b);
      g.btn = b;
    }

    /* Daftarkan panel. opts: { id, selector, edge: 'top'|'right'|'bottom', label } */
    function add(opts) {
      var id = String(opts.id);
      if (groups[id]) return;
      var g = groups[id] = {
        id: id, selector: opts.selector, edge: ARROW[opts.edge] ? opts.edge : 'bottom',
        label: opts.label || id, visible: !startHidden && !overlay ? saved[id] !== false : !startHidden, btn: null,
      };
      order.push(id);
      if (mounted && document.querySelector(g.selector)) makeTab(g);
      paint(g);
    }

    function wake() {
      document.documentElement.classList.add('rl-awake');
      clearTimeout(wakeTimer);
      wakeTimer = setTimeout(function () { document.documentElement.classList.remove('rl-awake'); }, 2500);
    }

    function mount() {
      mounted = true;
      if (overlay || params.get('tabs') === '0') { order.forEach(function (id) { paint(groups[id]); }); return; }
      var any = false;
      order.forEach(function (id) {
        var g = groups[id];
        if (document.querySelector(g.selector)) { makeTab(g); any = true; }
        paint(g);
      });
      if (!any) return;
      document.documentElement.classList.add('rl-tabs');
      document.addEventListener('pointermove', wake, { passive: true });
      document.addEventListener('pointerdown', wake, { passive: true });
      document.addEventListener('keydown', function (e) {
        if (e.key !== 'h' && e.key !== 'H') return;
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        var t = e.target, tag = t && t.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
        setAll(order.some(function (id) { return !groups[id].visible; }));
      });
      wake();
      // game menghitung ulang posisi HUD saat resize (padding panel atas berubah karena tab)
      window.dispatchEvent(new Event('resize'));
    }

    add({ id: 'top', selector: '.hud.top', edge: 'top', label: 'panel atas' });
    add({ id: 'log', selector: '.hud.log', edge: 'right', label: 'log' });
    add({ id: 'dock', selector: '.hud.dock, .hud.strip, .hint', edge: 'bottom', label: 'kontrol bawah' });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();

    return { add: add, set: set, toggle: toggle, setAll: setAll };
  })();

  function watermark() {
    if (params.get('watermark') === '0' || document.querySelector('.rl-watermark')) return;
    var img = document.createElement('img');
    img.className = 'rl-watermark'; img.alt = 'RoLive'; img.draggable = false;
    img.src = '/sdk/rolive-logo.png';
    document.body.appendChild(img);
  }
  if (document.body) watermark(); else document.addEventListener('DOMContentLoaded', watermark);

  loadManifest().then(function () { emit('settings', settings.all()); });
  connect();

  var api = window.RoLive = {
    standalone: false,
    gameId: gameId,
    overlay: overlay,
    debug: debug,
    on: on,
    simulate: simulate,
    ai: { decide: decide },
    settings: settings,
    ui: { stampDoc: stampDoc, hud: hud },
    sound: sound,
    voice: voice,
    capabilities: function () {
      var caps = manifest && manifest.capabilities;
      return {
        ai: !caps || caps.ai !== false,
        tts: !caps || caps.tts !== false,
        voicePresets: caps && Array.isArray(caps.voicePresets) ? caps.voicePresets.slice() : [],
      };
    },
    status: function () { return status; },
    get lang() { return langNow(); },
    t: function (id, en) { return langNow() === 'en' && en != null ? en : id; },
  };
})();