"use client";

import { useQuery } from "@tanstack/react-query";
import { probeFloci, type ConnectionState } from "@/lib/floci/health";
import { HEALTH_PATH } from "@/lib/floci/config";

export interface ConnectionStatus {
  state: ConnectionState;
  version?: string;
  latencyMs?: number;
  lastUpdated?: number;
  refetch: () => void;
}

export function useConnectionStatus(): ConnectionStatus {
  const { data, dataUpdatedAt, isFetching, isPending, refetch } = useQuery({
    queryKey: ["floci", "health"],
    queryFn: ({ signal }) => probeFloci(HEALTH_PATH, signal),
    refetchInterval: 5_000,
    staleTime: 2_000,
    retry: false,
  });

  const state: ConnectionState =
    isPending || (isFetching && !data)
      ? "checking"
      : data?.state === "connected"
        ? "connected"
        : "disconnected";

  return {
    state,
    version: data?.version,
    latencyMs: data?.latencyMs,
    lastUpdated: dataUpdatedAt,
    refetch: () => {
      void refetch();
    },
  };
}
