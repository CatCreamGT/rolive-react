'use strict';

function safeUrl(value) {
  return typeof value === 'string' && /^https:\/\/[^\s]+$/i.test(value) && value.length < 500
    ? value
    : '';
}

function cleanText(value, max, fallback) {
  return String(value == null ? '' : value)
    .replace(/[\u0000-\u001f<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max) || String(fallback || '').slice(0, max);
}

function uidOf(value) {
  return String(value == null ? '' : value)
    .toLowerCase()
    .replace(/[^a-z0-9_.]/g, '')
    .slice(0, 24);
}

function pictureOf(object) {
  if (!object || typeof object !== 'object') return '';

  const direct = [
    object.profilePictureUrl,
    object.profile_picture_url,
    object.avatar,
    object.avatarUrl,
    object.avatar_url,
  ];
  for (const candidate of direct) {
    const found = safeUrl(candidate);
    if (found) return found;
  }

  for (const key of [
    'avatarLarge', 'avatar_large',
    'avatarMedium', 'avatar_medium',
    'avatarThumb', 'avatar_thumb',
  ]) {
    const picture = object[key];
    const list = picture && (picture.urlList || picture.url_list);
    if (Array.isArray(list)) {
      for (const candidate of list) {
        const found = safeUrl(candidate);
        if (found) return found;
      }
    }
  }
  return '';
}

module.exports = { safeUrl, cleanText, uidOf, pictureOf };
