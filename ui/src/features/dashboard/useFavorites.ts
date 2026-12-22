/* Location: ui/src/features/dashboard/useFavorites.ts */
import { useState } from 'react';

const KEY = 'rolive.favs';
const load = (): string[] => {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') || []; } catch { return []; }
};

export function useFavorites() {
  const [favorites, setFavorites] = useState(load);
  const toggle = (id: string) => setFavorites((list) => {
    const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
    localStorage.setItem(KEY, JSON.stringify(next));
    return next;
  });
  return { favorites, toggle };
}
