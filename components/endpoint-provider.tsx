"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  DEFAULT_ENDPOINT,
  DEFAULT_REGION,
  ENDPOINT_STORAGE_KEY,
  PROXY_PATH,
  REGION_STORAGE_KEY,
  readStored,
  writeStored,
} from "@/lib/floci/config";

interface EndpointContextValue {
  /** User-facing endpoint URL — shown in the top bar, copy-paste SDK snippets, error hints. */
  displayEndpoint: string;
  /** Same-origin path the AWS SDK actually targets (bundled nginx / dev rewrite proxy to Floci). */
  httpTarget: string;
  region: string;
  setDisplayEndpoint: (s: string) => void;
  setRegion: (s: string) => void;
  /** True once we've read localStorage on the client (avoids hydration flash). */
  ready: boolean;
}

const EndpointContext = createContext<EndpointContextValue | null>(null);

export function EndpointProvider({ children }: { children: React.ReactNode }) {
  const [displayEndpoint, setDisplayEndpointState] = useState(DEFAULT_ENDPOINT);
  const [region, setRegionState] = useState<string>(DEFAULT_REGION);
  const [ready, setReady] = useState(false);

  // Synchronise with localStorage + injected config on first render.
  // This is the correct React pattern: synchronizing with an external system
  // (localStorage) that is not part of the component tree.
  useEffect(() => {
    const injected = readInjectedConfig();
    const fallbackEndpoint = injected?.displayEndpoint ?? DEFAULT_ENDPOINT;
    const fallbackRegion = injected?.region ?? DEFAULT_REGION;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- legit: external store sync
    setDisplayEndpointState(readStored(ENDPOINT_STORAGE_KEY, fallbackEndpoint));
    setRegionState(readStored(REGION_STORAGE_KEY, fallbackRegion));
    setReady(true);
  }, []);

  const httpTarget = useMemo(() => {
    if (typeof window === "undefined") return PROXY_PATH;
    return `${window.location.origin}${PROXY_PATH}`;
  }, []);

  const setDisplayEndpoint = (s: string) => {
    setDisplayEndpointState(s);
    writeStored(ENDPOINT_STORAGE_KEY, s);
  };

  const setRegion = (s: string) => {
    setRegionState(s);
    writeStored(REGION_STORAGE_KEY, s);
  };

  return (
    <EndpointContext.Provider
      value={{
        displayEndpoint,
        httpTarget,
        region,
        setDisplayEndpoint,
        setRegion,
        ready,
      }}
    >
      {children}
    </EndpointContext.Provider>
  );
}

export function useEndpoint(): EndpointContextValue {
  const ctx = useContext(EndpointContext);
  if (!ctx) throw new Error("useEndpoint must be used inside EndpointProvider");
  return ctx;
}

interface InjectedConfig {
  displayEndpoint?: string;
  region?: string;
}

declare global {
  interface Window {
    __FLOCI_CONFIG__?: InjectedConfig;
  }
}

function readInjectedConfig(): InjectedConfig | null {
  if (typeof window === "undefined") return null;
  const raw = window.__FLOCI_CONFIG__;
  if (!raw || typeof raw !== "object") return null;
  return {
    displayEndpoint:
      typeof raw.displayEndpoint === "string" ? raw.displayEndpoint : undefined,
    region: typeof raw.region === "string" ? raw.region : undefined,
  };
}
