'use strict';

const { safeUrl, uidOf: utilityUidOf, pictureOf } = require('../utils/profile');
const { giftImageOf } = require('../utils/gift');
const TYPES = new Set(['chat', 'gift', 'follow', 'like']);
const BAD = /\b(anjing|bangsat|kontol|memek|babi|tolol)\b/gi;

function clean(v, max) {
  return String(v == null ? '' : v)
    .replace(/[\u0000-\u001f<>]/g, ' ')
    .replace(BAD, '***')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

function uidOf(v) {
  return utilityUidOf(v);
}

function firstPicture(o) {
  return pictureOf(o);
}

function senderOf(d) {
  const u = d && (d.user || d.sender || d.userInfo || d.userInfoData || d);
  const uniqueId = u.uniqueId || u.unique_id || u.displayId || u.display_id || d.uniqueId || d.unique_id || d.displayId || d.display_id;
  const nickname = u.nickname || u.nickName || u.displayName || u.display_name || d.nickname || d.nickName || d.displayName || d.display_name;
  return {
    uniqueId,
    nickname,
    avatar: firstPicture(u),
  };
}

function sanitize(ev) {
  if (!ev || typeof ev !== 'object' || !TYPES.has(ev.type)) return null;
  const uid = uidOf(ev.senderUid || ev.sender);
  if (!uid) return null;
  const out = {
    type: ev.type,
    senderUid: uid,
    sender: clean(ev.sender || uid, 30) || uid,
    avatar: safeUrl(ev.avatar),
    timestamp: Number(ev.timestamp) || Date.now(),
    sim: !!ev.sim,
  };
  out.profile = {
    uniqueId: uid,
    nickname: out.sender,
    avatar: out.avatar,
  };
  if (ev.type === 'chat') {
    out.message = clean(ev.message, 120);
    if (!out.message) return null;
  } else if (ev.type === 'gift') {
    out.giftName = clean(ev.giftName, 40) || 'Gift';
    out.giftId = clean(ev.giftId, 20);
    out.giftImage = safeUrl(ev.giftImage);
    out.count = Math.max(1, Math.min(99999, parseInt(ev.count, 10) || 1));
    out.diamonds = Math.max(0, Math.min(1e8, parseInt(ev.diamonds, 10) || 0));
    out.isFinal = ev.isFinal !== false;
  } else if (ev.type === 'like') {
    out.count = Math.max(1, Math.min(9999, parseInt(ev.count, 10) || 1));
  }
  return out;
}

function fromTikTok(type, d) {
  const u = senderOf(d);
  const base = {
    type,
    senderUid: u.uniqueId,
    sender: u.nickname || u.uniqueId,
    avatar: u.avatar,
    timestamp: Date.now(),
  };
  if (type === 'chat') return sanitize(Object.assign(base, { message: d.comment || d.content || d.text }));
  if (type === 'follow') return sanitize(base);
  if (type === 'like') return sanitize(Object.assign(base, { count: d.likeCount || d.like_count || d.count }));
  if (type === 'gift') {
    const gd = d.giftDetails || d.gift_details || d.gift || d.giftInfo || d.gift_info || {};
    const streak = gd.giftType === 1;
    const streakLegacy = gd.gift_type === 1;
    const count = Math.max(1, d.repeatCount || d.repeat_count || d.count || 1);
    const per = gd.diamondCount != null
      ? gd.diamondCount
      : (gd.diamond_count != null
        ? gd.diamond_count
        : (d.diamondCount != null
          ? d.diamondCount
          : (d.diamond_count != null ? d.diamond_count : 0)));
    return sanitize(Object.assign(base, {
      giftName: gd.giftName || gd.gift_name || d.giftName || d.gift_name,
      giftId: d.giftId || d.gift_id,
      giftImage: giftImageOf(d),
      count,
      diamonds: per * count,
      isFinal: (streak || streakLegacy) ? !!(d.repeatEnd || d.repeat_end) : true,
    }));
  }
  return null;
}

module.exports = { sanitize, fromTikTok, clean, uidOf };
