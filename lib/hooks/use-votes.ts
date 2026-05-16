"use client";

import { useCallback, useEffect, useReducer } from "react";

/**
 * Shared vote store for coming-soon services. Persists to localStorage so
 * votes survive reloads. Pub-sub keeps every consumer (sidebar pill, hero
 * vote module, etc.) in sync without prop-drilling through React.
 *
 * Hydration story: the store is constructed with SEED counts only. We do
 * NOT touch localStorage until `ensureHydrated()` is called from a client
 * effect — that way SSR / build-time renders match initial client renders.
 * Once hydrated, listeners fire and the UI re-renders with the merged
 * voted-state.
 *
 * Seed counts come from the design handoff (pages-r3.jsx) and are an
 * intentional curation — they read like organic early demand rather than
 * zeroes everywhere.
 */
const STORAGE_KEY = "floci.votes.v1";

const SEED: Record<string, number> = {
  lambda: 412, dynamodb: 318, apigateway: 287, sns: 264, secretsmanager: 198,
  iam: 176, ses: 142, kinesis: 121, eventbridge: 109, bedrock: 91,
  cloudformation: 84, cloudwatch: 79, stepfunctions: 67, cognito: 58,
  kms: 52, route53: 48, ecs: 44, athena: 41, glue: 37,
  opensearch: 26, firehose: 22, ec2: 10, ecr: 8, autoscaling: 6,
  eks: 7, msk: 5, elbv2: 11, scheduler: 12, transfer: 4,
  acm: 4, sts: 4, backup: 6, elasticache: 5, rds: 18,
  ssm: 2, appconfig: 3, codebuild: 4, codedeploy: 4,
};

type Listener = () => void;

interface VoteStore {
  getCount(slug: string): number;
  hasVoted(slug: string): boolean;
  vote(slug: string): boolean;
  subscribe(fn: Listener): () => void;
  ensureHydrated(): void;
  isHydrated(): boolean;
}

function createStore(): VoteStore {
  const counts: Record<string, number> = { ...SEED };
  let voted: Record<string, boolean> = {};
  let hydrated = false;
  const listeners = new Set<Listener>();

  const persist = () => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ voted }));
    } catch {
      // ignore quota / disabled storage
    }
  };

  const ensureHydrated = () => {
    if (hydrated || typeof window === "undefined") return;
    hydrated = true;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { voted?: Record<string, boolean> };
        const stored = parsed.voted ?? {};
        if (Object.keys(stored).length > 0) {
          voted = stored;
          for (const k of Object.keys(stored)) {
            counts[k] = (SEED[k] ?? 0) + 1;
          }
          listeners.forEach((fn) => fn());
        }
      }
    } catch {
      // ignore corruption
    }
  };

  return {
    getCount: (slug) => counts[slug] ?? 0,
    hasVoted: (slug) => !!voted[slug],
    vote: (slug) => {
      if (voted[slug]) return false;
      voted[slug] = true;
      counts[slug] = (counts[slug] ?? 0) + 1;
      persist();
      listeners.forEach((fn) => fn());
      return true;
    },
    subscribe: (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    ensureHydrated,
    isHydrated: () => hydrated,
  };
}

let storeInstance: VoteStore | null = null;
function getStore(): VoteStore {
  if (!storeInstance) storeInstance = createStore();
  return storeInstance;
}

export function useVotes(slug: string) {
  const [, force] = useReducer((x: number) => x + 1, 0);
  const store = getStore();

  useEffect(() => {
    store.ensureHydrated();
    return store.subscribe(force);
  }, [store]);

  const vote = useCallback(() => store.vote(slug), [store, slug]);

  return {
    count: store.getCount(slug),
    voted: store.hasVoted(slug),
    vote,
  };
}

export function getVoteStore() {
  return getStore();
}
