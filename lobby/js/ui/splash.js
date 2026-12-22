import { getText } from '../core/storage.js';

const MIN_SHOW_MS = 2000;
const GIVE_UP_MS = 10000;

let finished = false;
let ctx = null;

function node() {
  return document.getElementById('splash');
}

function soundOn() {
  return getText('rolive.splashSound', 'on') !== 'off';
}

function audio() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try { ctx = new AC(); } catch (e) { ctx = null; }
  return ctx;
}

function note(c, freq, start, dur, gain, type) {
  const t = c.currentTime + start;
  const osc = c.createOscillator();
  const amp = c.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.02);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp);
  amp.connect(c.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

function glide(c, from, to, start, dur, gain) {
  const t = c.currentTime + start;
  const osc = c.createOscillator();
  const amp = c.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + dur * 0.3);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp);
  amp.connect(c.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

export function buildOpen(c) {
  glide(c, 180, 900, 0.05, 0.6, 0.05);
  note(c, 659.25, 0.55, 0.9, 0.12);
  note(c, 880, 0.68, 1.0, 0.1);
  note(c, 1318.5, 0.95, 0.7, 0.04);
}

export function buildBye(c) {
  note(c, 880, 0.3, 0.5, 0.09);
  glide(c, 700, 200, 0.35, 0.5, 0.06);
  note(c, 440, 0.45, 0.7, 0.08);
}

function play(build) {
  if (!soundOn()) return;
  const c = audio();
  if (!c) return;
  const run = () => { try { build(c); } catch (e) { return; } };
  if (c.state === 'suspended') c.resume().then(run, run);
  else run();
}

export function hideSplash() {
  if (finished) return;
  finished = true;
  const wait = Math.max(0, MIN_SHOW_MS - performance.now());
  setTimeout(() => {
    const splash = node();
    if (splash) splash.classList.add('out');
  }, wait);
}

export function initSplash() {
  setTimeout(hideSplash, GIVE_UP_MS);
  play(buildOpen);
  window.RoLiveBye = () => {
    finished = true;
    const splash = node();
    if (!splash) return;
    splash.classList.remove('out');
    splash.classList.add('bye');
    play(buildBye);
  };
}