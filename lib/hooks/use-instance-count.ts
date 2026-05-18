"use client";

import { useEffect, useState } from "react";

/**
 * SDK-free shared store for the running EC2 instance count.
 * The list query in use-instances.ts writes into it; the sidebar
 * and dashboard read it so the EC2 SDK never lands in the global bundle.
 */
let count = 0;
const subscribers = new Set<(next: number) => void>();

function notify() {
  subscribers.forEach((cb) => cb(count));
}

export function setInstanceCount(next: number): void {
  count = next;
  notify();
}

export function getInstanceCount(): number {
  return count;
}

export function subscribeInstanceCount(cb: (next: number) => void): () => void {
  subscribers.add(cb);
  return () => subscribers.delete(cb);
}

/** React hook that reads the shared count. */
export function useInstanceCount(): number {
  const [snapshot, setSnapshot] = useState(count);

  // Synchronize with the module-level pub-sub store — an external system.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- legit: external store sync
    setSnapshot(count);
    const cb = (next: number) => setSnapshot(next);
    subscribers.add(cb);
    return () => {
      subscribers.delete(cb);
    };
  }, []);

  return snapshot;
}
