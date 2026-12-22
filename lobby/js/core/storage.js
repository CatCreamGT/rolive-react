export function getText(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value == null ? fallback : value;
  } catch (e) {
    return fallback;
  }
}

export function setText(key, value) {
  try { localStorage.setItem(key, value); } catch (e) {}
}

export function getJSON(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value == null ? fallback : JSON.parse(value);
  } catch (e) {
    return fallback;
  }
}

export function setJSON(key, value) {
  setText(key, JSON.stringify(value));
}
