/* Location: ui/src/core/splash.ts */
import { CONFIG } from './config';

let ctx: AudioContext | null = null;
let closing = false;

function tone(c: AudioContext, from: number, to: number, start: number, dur: number, gain: number, type: OscillatorType = 'sine') {
  const at = c.currentTime + start;
  const osc = c.createOscillator();
  const amp = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, at);
  if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, at + dur);
  amp.gain.setValueAtTime(0.0001, at);
  amp.gain.exponentialRampToValueAtTime(gain, at + (to === from ? 0.02 : dur * 0.3));
  amp.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(amp).connect(c.destination);
  osc.start(at);
  osc.stop(at + dur + 0.05);
}

function play(build: (c: AudioContext) => void) {
  if (localStorage.getItem('rolive.splashSound') === 'off') return;
  ctx ??= new AudioContext();
  const c = ctx;
  c.resume().then(() => build(c)).catch(() => {});
}

const node = () => document.getElementById('splash');

export function hideSplash(): void {
  window.setTimeout(() => { if (!closing) node()?.classList.add('out'); }, Math.max(0, CONFIG.splashMinMs - performance.now()));
}

/** Dipanggil sekali; window.RoLiveBye dipakai electron/main.js saat app ditutup. */
export function initSplash(): void {
  window.setTimeout(hideSplash, CONFIG.splashMaxMs);
  play((c) => {
    tone(c, 180, 900, 0.05, 0.6, 0.05, 'triangle');
    tone(c, 659.25, 659.25, 0.55, 0.9, 0.12);
    tone(c, 880, 880, 0.68, 1, 0.1);
    tone(c, 1318.5, 1318.5, 0.95, 0.7, 0.04);
  });
  window.RoLiveBye = () => {
    closing = true;
    node()?.classList.remove('out');
    node()?.classList.add('bye');
    play((c) => {
      tone(c, 880, 880, 0.3, 0.5, 0.09);
      tone(c, 700, 200, 0.35, 0.5, 0.06, 'triangle');
      tone(c, 440, 440, 0.45, 0.7, 0.08);
    });
  };
}
