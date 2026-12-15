// Small per-browser preferences (theme, bookmarks, notes, meetings) kept in localStorage.
import { useCallback, useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
const cache = new Map<string, { raw: string | null; value: unknown }>();

function read<T>(key: string, fallback: T): T {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(key);
  } catch {
    /* storage unavailable */
  }
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.value as T;
  let value = fallback;
  try {
    if (raw !== null) value = JSON.parse(raw) as T;
  } catch {
    /* ignore a damaged entry */
  }
  cache.set(key, { raw, value });
  return value;
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable */
  }
  listeners.forEach((l) => l());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
};

/** `fallback` must be a stable reference (a module constant or primitive). */
export function useStored<T>(key: string, fallback: T) {
  const value = useSyncExternalStore(
    subscribe,
    () => read(key, fallback),
    () => fallback,
  );
  const set = useCallback((next: T | ((prev: T) => T)) => write(key, typeof next === "function" ? (next as (p: T) => T)(read(key, fallback)) : next), [key, fallback]);
  return [value, set] as const;
}

export type Bookmark = { id: string; label: string; href: string; taskId?: string };
const NONE: Bookmark[] = [];

export function useBookmarks() {
  const [bookmarks, set] = useStored<Bookmark[]>("nma-bookmarks", NONE);
  const has = (id: string) => bookmarks.some((b) => b.id === id);
  const toggle = (bookmark: Bookmark) => set((list) => (list.some((b) => b.id === bookmark.id) ? list.filter((b) => b.id !== bookmark.id) : [...list, bookmark]));
  const remove = (id: string) => set((list) => list.filter((b) => b.id !== id));
  return { bookmarks, has, toggle, remove };
}

export const taskBookmark = (task: { id: string; title: string }): Bookmark => ({
  id: `task:${task.id}`,
  label: task.title,
  href: `/admin/tasks?id=${encodeURIComponent(task.id)}`,
  taskId: task.id,
});

export type Theme = "dark" | "light";
export const useTheme = () => useStored<Theme>("nma-theme", "dark");

/** Local calendar day as yyyy-mm-dd (toISOString would give the UTC day). */
export const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
