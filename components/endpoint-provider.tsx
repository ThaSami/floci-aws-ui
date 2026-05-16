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

  useEffect(() => {
    setDisplayEndpointState(readStored(ENDPOINT_STORAGE_KEY, DEFAULT_ENDPOINT));
    setRegionState(readStored(REGION_STORAGE_KEY, DEFAULT_REGION));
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
