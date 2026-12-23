/* Location: ui/src/features/alerts/store.ts */
import { useSyncExternalStore } from 'react';
import { toast } from '../../components/Toasts';
import { CONFIG } from '../../core/config';
import { t } from '../../core/i18n';
import type { Game, UpdateState } from '../../core/types';

export interface Note { id: string; title: string; text: string; time: number; read: boolean }
const KEY = 'rolive.notifications';
const GAMES_KEY = 'rolive.knownGames';

function load<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback; } catch { return fallback; }
}
let items = load<Note[]>(KEY, []);
let viewing = false;
const listeners = new Set<() => void>();
const set = (next: Note[]) => {
  items = next.slice(0, CONFIG.noteLimit);
  localStorage.setItem(KEY, JSON.stringify(items));
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const useNotes = (): Note[] => useSyncExternalStore(subscribe, () => items);
export const clearNotes = () => set([]);
export function setViewing(open: boolean): void {
  viewing = open;
  if (open && items.some((n) => !n.read)) set(items.map((n) => ({ ...n, read: true })));
}

/** Release notes dari updater bisa berisi HTML; ambil teksnya saja. */
const plain = (html: string) =>
  (new DOMParser().parseFromString(html.replace(/<br\s*\/?>|<\/(p|li|h[1-6]|div)>/gi, '\n'), 'text/html').body.textContent ?? '').trim().slice(0, 1200);

function notify(id: string, title: string, raw: string): void {
  const text = plain(raw);
  const old = items.find((n) => n.id === id);
  if (old && old.title === title && old.text === text) return;
  const note: Note = { id, title, text, time: old?.time ?? Date.now(), read: viewing };
  set(old ? items.map((n) => (n.id === id ? note : n)) : [note, ...items]);
  if (!viewing) toast('bell', text.slice(0, 140), title);
}

export function notifyUpdate(u: UpdateState): void {
  if (!u.version || (u.status !== 'downloading' && u.status !== 'ready')) return;
  notify(`update-${u.version}`, `${t(u.status === 'ready' ? 'Update siap dipasang' : 'Update tersedia')} v${u.version}`, u.notes);
}

export function checkNewGames(games: Game[]): void {
  const known = load<string[] | null>(GAMES_KEY, null);
  if (known) games.filter((g) => !known.includes(g.id)).forEach((g) => notify(`game-${g.id}`, `${t('Game baru')}: ${g.name}`, g.description));
  localStorage.setItem(GAMES_KEY, JSON.stringify(games.map((g) => g.id)));
}

export function readGames(): void {
  if (items.some((n) => !n.read && n.id.startsWith('game-'))) set(items.map((n) => (n.id.startsWith('game-') ? { ...n, read: true } : n)));
}
