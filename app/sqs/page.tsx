"use client";

import { MessageSquare, Plus, RefreshCw, Send, Terminal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/common/empty-state";
import { useEndpoint } from "@/components/endpoint-provider";
import { toast } from "sonner";

export default function SQSPage() {
  const { displayEndpoint } = useEndpoint();
  const cli = `aws --endpoint-url ${displayEndpoint} sqs create-queue --queue-name my-queue`;

  return (
    <div className="fci-page mx-auto w-full max-w-[1280px]">
      <header className="flex items-start gap-4 pb-5">
        <div className="flex-1">
          <h1 className="flex items-center gap-2.5 text-[22px] font-semibold tracking-[-0.015em] text-[color:var(--text)]">
            <MessageSquare className="size-5 text-[color:var(--accent)]" />
            SQS
            <span className="inline-flex items-center gap-1 rounded-[4px] border border-[color:var(--ok-soft-border)] bg-[color:var(--ok-soft)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-[color:color-mix(in_oklab,var(--ok)_55%,var(--text))]">
              <span className="size-1.5 rounded-full bg-[color:var(--ok)]" />
              Active
            </span>
          </h1>
          <p className="mt-1 max-w-[60ch] text-[13.5px] text-[color:var(--text-muted)]">
            Message queues — Standard for throughput, FIFO for order. Depths refresh every 5 s
            in the live UI.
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
              toast.info("Coming in Phase 4", {
                description: "Queue list and create dialog land with the SQS surface.",
              })
            }
          >
            <Plus className="size-3.5" />
            Create queue
          </Button>
        </div>
      </header>

      <EmptyState
        icon={Send}
        title="No queues yet"
        description="Create a queue, send a message, peek the body — Floci runs standard and FIFO modes locally with no quota and no cost."
        primaryAction={{
          label: "Create your first queue",
          icon: Plus,
          onClick: () =>
            toast.info("Coming in Phase 4", {
              description: "Queue browser + send/peek surface land with the SQS phase.",
            }),
        }}
        cliCommand={cli}
      />
    </div>
  );
}
