"use client";

import { AlertTriangle, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { usePurgeQueue, type QueueRow } from "@/lib/hooks/use-queues";
import { toastError } from "@/lib/errors";
import { toast } from "sonner";

export function PurgeQueueDialog({
  queue,
  onOpenChange,
}: {
  queue: QueueRow | null;
  onOpenChange: (open: boolean) => void;
}) {
  const open = queue !== null;
  const { mutate, isPending } = usePurgeQueue();

  const submit = () => {
    if (!queue) return;
    mutate(queue.apiUrl, {
      onSuccess: () => {
        toast.success("Queue purged", { description: `${queue.name} is now empty.` });
        onOpenChange(false);
      },
      onError: (err) => toastError(err),
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[460px]">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-[color:color-mix(in_oklab,var(--warn)_30%,var(--border))] bg-[color:var(--warn-soft)] text-[color:color-mix(in_oklab,var(--warn)_55%,var(--text))]">
              <AlertTriangle className="size-4" />
            </span>
            <DialogTitle>
              Purge <span className="font-mono">{queue?.name}</span>?
            </DialogTitle>
          </div>
          <DialogDescription>
            Drops every message currently in the queue (including in-flight). The queue itself
            stays. Real SQS imposes a 60-second cooldown between purges — Floci usually doesn&apos;t.
          </DialogDescription>
        </DialogHeader>
        <div className="rounded-[8px] border border-[color:var(--border-soft)] bg-[color:var(--surface-2)] px-3 py-2.5 text-[12.5px] tabular-nums">
          About to drop{" "}
          <b className="font-semibold text-[color:var(--text)]">
            {(queue?.depth ?? 0).toLocaleString()}
          </b>{" "}
          pending +{" "}
          <b className="font-semibold text-[color:var(--text)]">
            {(queue?.inFlight ?? 0).toLocaleString()}
          </b>{" "}
          in flight.
        </div>
        <DialogFooter className="!bg-transparent sm:items-center">
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={isPending}>
            Cancel
          </Button>
          <Button variant="destructive" disabled={isPending} onClick={submit}>
            <Trash2 className="size-3.5" />
            {isPending ? "Purging…" : "Purge queue"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
