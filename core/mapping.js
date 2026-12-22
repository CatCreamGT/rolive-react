'use strict';

function effective(manifest, userMap) {
  const over = (userMap && userMap[manifest.id]) || {};
  return (manifest.actions || []).map((a) => {
    const def = a.default || {};
    const o = over[a.id] || {};
    return {
      id: a.id,
      label: a.label || a.id,
      gift: o.gift !== undefined ? o.gift : (def.gift || ''),
      minDiamonds: o.minDiamonds !== undefined ? o.minDiamonds : (def.minDiamonds || 0),
      enabled: o.enabled !== undefined ? o.enabled : true,
    };
  });
}

function resolve(manifest, userMap, ev) {
  if (!ev || ev.type !== 'gift' || ev.isFinal === false) return null;
  const name = String(ev.giftName || '').toLowerCase();
  let best = null;
  for (const a of effective(manifest, userMap)) {
    if (!a.enabled) continue;
    const byName = a.gift && a.gift.toLowerCase() === name;
    const byDiamonds = a.minDiamonds > 0 && ev.diamonds >= a.minDiamonds;
    if (!byName && !byDiamonds) continue;
    const score = byName ? 1e9 : a.minDiamonds;
    if (!best || score > best.score) best = { id: a.id, score };
  }
  return best ? best.id : null;
}

module.exports = { effective, resolve };
