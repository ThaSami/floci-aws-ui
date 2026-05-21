"use client";

import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "floci:recents:v1";
const MAX_RECENTS = 10;

export type ResourceKind = "bucket" | "queue" | "vpc" | "sg" | "instance" | "rt" | "igw";

export interface RecentResource {
  kind: ResourceKind;
  /** Display name (bucket name, queue name). */
  name: string;
  /** Optional secondary context (e.g. S3 prefix). */
  secondary?: string;
  /** epoch ms when last visited. */
  visitedAt: number;
}

// In-module mirror so multiple hook instances share a single source of truth
// without spamming localStorage. Pub-sub lets components stay in sync after
// any one writes.
let cache: RecentResource[] | null = null;
const subscribers = new Set<(next: RecentResource[]) => void>();

function load(): RecentResource[] {
  if (cache !== null) return cache;
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      cache = [];
      return cache;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      cache = [];
      return cache;
    }
    cache = parsed.filter(
      (x: unknown): x is RecentResource =>
        typeof x === "object" &&
        x !== null &&
        "kind" in x &&
        "name" in x &&
        "visitedAt" in x,
    );
    return cache;
  } catch {
    cache = [];
    return cache;
  }
}

function persist(next: RecentResource[]) {
  cache = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // localStorage may be full or disabled; tolerate silently.
    }
  }
  subscribers.forEach((cb) => cb(next));
}

/**
 * Mark a bucket / queue as just-visited. Bumps it to the top of the recents
 * list and trims old entries. Safe to call from a component's mount effect.
 */
export function pushRecent(
  kind: ResourceKind,
  name: string,
  secondary?: string,
): void {
  if (!name) return;
  const list = load();
  const without = list.filter((r) => !(r.kind === kind && r.name === name));
  const next = [
    { kind, name, secondary, visitedAt: Date.now() },
    ...without,
  ].slice(0, MAX_RECENTS);
  persist(next);
}

/**
 * Subscribe to the recents list. Returns the latest snapshot + a clear helper.
 * Reading is SSR-safe; the first render returns an empty list and a follow-up
 * effect hydrates with localStorage state.
 */
export function useRecents(): {
  recents: RecentResource[];
  clear: () => void;
} {
  const [snapshot, setSnapshot] = useState<RecentResource[]>([]);

  // Synchronize with the module-level localStorage-backed pub-sub store.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- legit: external store hydration
    setSnapshot(load());
    const cb = (next: RecentResource[]) => setSnapshot(next);
    subscribers.add(cb);
    return () => {
      subscribers.delete(cb);
    };
  }, []);

  const clear = useCallback(() => persist([]), []);

  return { recents: snapshot, clear };
}
