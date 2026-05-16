"use client";

import { HardDrive, Plus, RefreshCw, Terminal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/common/empty-state";
import { useEndpoint } from "@/components/endpoint-provider";
import { toast } from "sonner";

export default function S3Page() {
  const { displayEndpoint } = useEndpoint();
  const cli = `aws --endpoint-url ${displayEndpoint} s3 mb s3://my-bucket`;

  return (
    <div className="fci-page mx-auto w-full max-w-[1280px]">
      <header className="flex items-start gap-4 pb-5">
        <div className="flex-1">
          <h1 className="flex items-center gap-2.5 text-[22px] font-semibold tracking-[-0.015em] text-[color:var(--text)]">
            <HardDrive className="size-5 text-[color:var(--accent)]" />
            S3
            <span className="inline-flex items-center gap-1 rounded-[4px] border border-[color:var(--ok-soft-border)] bg-[color:var(--ok-soft)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-[color:color-mix(in_oklab,var(--ok)_55%,var(--text))]">
              <span className="size-1.5 rounded-full bg-[color:var(--ok)]" />
              Active
            </span>
          </h1>
          <p className="mt-1 max-w-[60ch] text-[13.5px] text-[color:var(--text-muted)]">
            Object storage. Buckets are flat namespaces — Floci serves them path-style at{" "}
            <span className="font-mono text-[color:var(--text-1)]">
              {displayEndpoint}/&lt;bucket&gt;/&lt;key&gt;
            </span>
            .
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" aria-label="Refresh">
            <RefreshCw className="size-3.5" />
          </Button>
          <Button variant="ghost">
            <Terminal className="size-3.5" />
            SDK snippet
          </Button>
          <Button
            onClick={() =>
              toast.info("Coming in Phase 3", {
                description: "The Create bucket dialog lands with the S3 surface.",
              })
            }
          >
            <Plus className="size-3.5" />
            Create bucket
          </Button>
        </div>
      </header>

      <EmptyState
        icon={HardDrive}
        title="No buckets here yet"
        description="Create your first bucket to start storing objects. Floci's S3 accepts every standard SDK and CLI flag — nothing here is fake."
        primaryAction={{
          label: "Create your first bucket",
          icon: Plus,
          onClick: () =>
            toast.info("Coming in Phase 3", {
              description: "Bucket browser + create dialog land with the S3 surface.",
            }),
        }}
        cliCommand={cli}
      />
    </div>
  );
}
