"use client";

import { useQuery } from "@tanstack/react-query";
import { probeFloci, type ConnectionState } from "@/lib/floci/health";
import { HEALTH_PATH } from "@/lib/floci/config";

export interface ConnectionStatus {
  state: ConnectionState;
  version?: string;
  refetch: () => void;
}

export function useConnectionStatus(): ConnectionStatus {
  const { data, isFetching, isPending, refetch } = useQuery({
    queryKey: ["floci", "health"],
    queryFn: ({ signal }) => probeFloci(HEALTH_PATH, signal),
    refetchInterval: 10_000,
    staleTime: 5_000,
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
    refetch: () => {
      void refetch();
    },
  };
}
