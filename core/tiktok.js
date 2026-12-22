// Location: core/tiktok.js
'use strict';
const { EventEmitter } = require('events');
const { fromTikTok } = require('./events');

const NAME = /^[A-Za-z0-9_.]{2,24}$/;
const MAX_RETRY = 5;

const url = (u) => (typeof u === 'string' && /^https:\/\//i.test(u) && u.length < 500 ? u : '');
const text = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n) : '');
const first = (o, ...keys) => {
  for (const k of keys) {
    const v = o && o[k];
    const l = v && (v.url_list || v.urlList);
    if (Array.isArray(l) && l[0]) return l[0];
  }
  return '';
};

function viewerCountOf(d) {
  if (!d || typeof d !== 'object') return null;
  for (const key of ['viewerCount', 'total']) {
    const n = Number(d[key]);
    if (d[key] != null && Number.isFinite(n) && n >= 0) return n;
  }
  return null;
}

function findOwner(root) {
  if (!root || typeof root !== 'object') return null;
  const candidates = [
    root.owner,
    root.Owner,
    root.ownerUser,
    root.owner_user,
    root.host,
    root.user,
  ];
  for (const candidate of candidates) {
    if (candidate && typeof candidate === 'object') return candidate;
  }
  if (root.data) return findOwner(root.data);
  if (root.roomInfo) return findOwner(root.roomInfo);
  return null;
}

function streamerOf(state, fallbackName) {
  const o = findOwner(state && state.roomInfo ? state.roomInfo : state) || {};
  const uniqueId = text(
    o.display_id || o.displayId || o.uniqueId || o.unique_id
    || o.username || o.userName || o.user_name
    || fallbackName,
    24
  );
  const nickname = text(
    o.nickname || o.nickName || o.displayName || o.display_name
    || o.name || o.display_id || o.displayId || o.uniqueId
    || uniqueId || fallbackName,
    40
  );
  let avatar = '';
  avatar = url(first(o,
    'avatar_large', 'avatarLarge', 'avatar_medium', 'avatarMedium',
    'avatar_thumb', 'avatarThumb', 'profile_picture', 'profilePicture'
  ));
  if (!avatar) {
    for (const key of ['avatarLarge', 'avatar_large', 'avatarMedium', 'avatar_medium', 'avatarThumb', 'avatar_thumb', 'profilePicture', 'profile_picture']) {
      const picture = o[key];
      if (typeof picture === 'string') {
        avatar = url(picture);
        if (avatar) break;
      }
      const list = picture && (picture.urlList || picture.url_list);
      if (Array.isArray(list)) {
        for (const item of list) {
          avatar = url(item);
          if (avatar) break;
        }
      }
      if (avatar) break;
    }
  }
  return {
    uniqueId,
    nickname,
    avatar,
  };
}

class TikTokSource extends EventEmitter {
  constructor(settings) {
    super();
    this.settings = settings;
    this.state = 'idle';
    this.username = '';
    this.detail = '';
    this.conn = null;
    this.retry = 0;
    this.timer = null;
    this.want = false;
    this.viewers = null;
    this.profiles = new Map();
    this.giftCatalog = new Map(
      (settings.get().tiktok.gifts || []).map((gift) => [gift.id || gift.name, gift])
    );
    const cached = settings.get().tiktok.streamer;
    this.streamer = cached && cached.uniqueId ? cached : null;
  }

  status() {
    return {
      state: this.state,
      username: this.username,
      detail: this.detail,
      streamer: this.streamer,
      viewers: this.viewers,
      gifts: Array.from(this.giftCatalog.values()),
    };
  }

  set(state, detail) {
    this.state = state;
    this.detail = detail || '';
    this.emit('status', this.status());
  }

  async connect(username) {
    const name = String(username || '').replace(/^@/, '').trim();
    if (!NAME.test(name)) throw new Error('Username TikTok tidak valid');
    if (this.username && this.username !== name) this.streamer = null;
    await this.disconnect();
    this.username = name;
    if (!this.streamer || this.streamer.uniqueId !== name) {
      this.streamer = { uniqueId: name, nickname: name, avatar: '' };
    }
    this.want = true;
    this.retry = 0;
    return this.open();
  }

  async open() {
    const lib = require('tiktok-live-connector');
    const { TikTokLiveConnection, WebcastEvent, ControlEvent } = lib;
    const key = this.settings.get().tiktok.signApiKey;
    const conn = new TikTokLiveConnection(this.username, {
      ...(key ? { signApiKey: key } : {}),
      enableExtendedGiftInfo: true,
    });
    this.conn = conn;
    this.viewers = null;
    this.set('connecting', '');

    const push = (type) => (d) => {
      try {
        const ev = fromTikTok(type, d);
        if (ev) {
          this.enrichProfile(ev);
          this.emit('event', ev);
        }
      } catch (e) { }
    };
    conn.on(WebcastEvent.CHAT, push('chat'));
    conn.on(WebcastEvent.GIFT, push('gift'));
    conn.on(WebcastEvent.LIKE, push('like'));
    conn.on(WebcastEvent.FOLLOW, push('follow'));
    conn.on(WebcastEvent.ROOM_USER, (d) => {
      const n = viewerCountOf(d);
      if (n === null || n === this.viewers) return;
      this.viewers = n;
      this.emit('status', this.status());
    });
    conn.on(ControlEvent.ERROR, (e) => { this.detail = String((e && e.info) || 'error').slice(0, 120); });
    conn.on(ControlEvent.DISCONNECTED, () => {
      if (this.conn !== conn) return;
      this.conn = null;
      this.viewers = null;
      if (this.want) this.scheduleRetry(); else this.set('idle', '');
    });

    try {
      const st = await conn.connect();
      if (this.conn !== conn || !this.want) {
        try { conn.disconnect(); } catch (e) { }
        return;
      }
      this.retry = 0;
      try { this.streamer = streamerOf(st, this.username); } catch (e) { this.streamer = streamerOf(null, this.username); }
      if (this.settings.cacheStreamer) this.settings.cacheStreamer(this.streamer);
      const info = st && st.roomInfo;
      const initial = viewerCountOf({ viewerCount: info && info.user_count });
      if (initial !== null && this.viewers === null) this.viewers = initial;
      this.set('live', '');
    } catch (e) {
      if (this.conn !== conn) return;
      this.conn = null;
      const msg = String((e && e.message) || e).slice(0, 160);
      if (this.want && this.retry < MAX_RETRY) {
        this.scheduleRetry(msg);
      } else {
        this.want = false;
        this.set('error', msg);
        throw new Error(msg);
      }
    }
  }

  scheduleRetry(why) {
    this.retry++;
    const wait = Math.min(30000, 2000 * Math.pow(2, this.retry - 1));
    this.set('reconnecting', (why ? why + ' - ' : '') + 'coba lagi ' + this.retry + '/' + MAX_RETRY);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      if (!this.want) return;
      this.open().catch(() => { });
    }, wait);
  }

  async disconnect() {
    this.want = false;
    clearTimeout(this.timer);
    const c = this.conn;
    this.conn = null;
    if (c) { try { c.disconnect(); } catch (e) { } }
    this.set('idle', '');
  }

  enrichProfile(ev) {
    if (!ev || !ev.senderUid) return ev;
    const old = this.profiles.get(ev.senderUid) || {};
    const incomingName = ev.sender
      && ev.sender.toLowerCase().replace(/[^a-z0-9_.]/g, '') !== ev.senderUid
      ? ev.sender
      : '';
    const profile = {
      uniqueId: ev.senderUid,
      nickname: incomingName || old.nickname || ev.senderUid,
      avatar: ev.avatar || old.avatar || '',
    };
    this.profiles.set(ev.senderUid, profile);
    while (this.profiles.size > 500) this.profiles.delete(this.profiles.keys().next().value);
    ev.sender = profile.nickname;
    ev.avatar = profile.avatar;
    ev.profile = profile;
    if (ev.type === 'gift') {
      const id = ev.giftId || ev.giftName;
      if (id) {
        const gift = {
          id,
          name: ev.giftName,
          image: ev.giftImage || '',
          diamonds: ev.diamonds,
        };
        this.giftCatalog.set(id, gift);
        if (this.settings.cacheGift) this.settings.cacheGift(gift);
        while (this.giftCatalog.size > 200) this.giftCatalog.delete(this.giftCatalog.keys().next().value);
      }
    }
    if (ev.senderUid === this.username.toLowerCase()) {
      const current = this.streamer || {};
      this.streamer = {
        uniqueId: ev.senderUid,
        nickname: profile.nickname || current.nickname || ev.senderUid,
        avatar: profile.avatar || current.avatar || '',
      };
      if (this.settings.cacheStreamer) this.settings.cacheStreamer(this.streamer);
      this.emit('status', this.status());
    }
    return ev;
  }
}

module.exports = { TikTokSource, streamerOf };