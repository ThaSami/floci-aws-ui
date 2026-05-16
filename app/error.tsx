"use client";

import { useEffect } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { mapError } from "@/lib/errors";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const mapped = mapError(error);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production") {
      console.error("[floci-ui]", error);
    }
  }, [error]);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4 py-12">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-destructive/10 text-destructive">
          <AlertCircle className="size-5" />
        </span>
        <div className="flex-1">
          <h1 className="text-xl font-semibold tracking-tight">{mapped.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{mapped.description}</p>
        </div>
      </div>
      {mapped.hint && (
        <Card className="border-warning/30 bg-warning/5 p-4">
          <p className="text-xs leading-relaxed text-muted-foreground">
            <span className="font-mono text-[10px] uppercase tracking-wider text-warning">
              Floci hint
            </span>
            <br />
            {mapped.hint}
          </p>
        </Card>
      )}
      <div className="flex items-center gap-2">
        <Button onClick={reset}>
          <RefreshCw className="size-3.5" />
          Try again
        </Button>
        {error.digest && (
          <code className="text-[10px] font-mono text-muted-foreground">
            digest: {error.digest}
          </code>
        )}
      </div>
    </div>
  );
}
