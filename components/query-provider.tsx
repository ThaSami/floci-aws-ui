"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 5_000,
            gcTime: 60_000,
            retry: (failureCount, error) => {
              const code =
                (error as { Code?: string; name?: string } | null)?.Code ??
                (error as { name?: string } | null)?.name;
              if (
                code === "NoSuchBucket" ||
                code === "NoSuchKey" ||
                code === "QueueDoesNotExist" ||
                code === "AccessDenied" ||
                code === "AccessDeniedException"
              ) {
                return false;
              }
              return failureCount < 2;
            },
            refetchOnWindowFocus: false,
          },
          mutations: {
            retry: false,
          },
        },
      }),
  );

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
