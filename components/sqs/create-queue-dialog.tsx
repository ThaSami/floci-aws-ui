"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCreateQueue } from "@/lib/hooks/use-queues";
import { toastError } from "@/lib/errors";
import { toast } from "sonner";

// AWS rule: 1–80 chars, alphanumerics + hyphens + underscores, optionally
// suffixed `.fifo` (which we add automatically).
const NAME_RE = /^[A-Za-z0-9_-]{1,75}$/;

export function CreateQueueDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [name, setName] = useState("");
  const [fifo, setFifo] = useState(false);
  const [cbDedup, setCbDedup] = useState(true);
  const { mutate, isPending } = useCreateQueue();

  useEffect(() => {
    if (open) {
      setName("");
      setFifo(false);
      setCbDedup(true);
    }
  }, [open]);

  // FIFO queue names must end in `.fifo` — we strip it from the input
  // and add it back at submit, so users don't have to think about it.
  const cleanName = name.replace(/\.fifo$/, "");
  const valid = NAME_RE.test(cleanName);
  const fullName = fifo ? `${cleanName}.fifo` : cleanName;

  const submit = () => {
    if (!valid) return;
    mutate(
      { name: fullName, fifo, contentBasedDeduplication: fifo && cbDedup },
      {
        onSuccess: ({ name }) => {
          toast.success("Queue created", { description: `${name} is ready.` });
          onOpenChange(false);
        },
        onError: (err) => toastError(err),
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[460px]">
        <DialogHeader>
          <DialogTitle>Create queue</DialogTitle>
          <DialogDescription>
            Standard for raw throughput; FIFO for strict ordering and exactly-once delivery.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="flex flex-col gap-3"
        >
          <div className="flex flex-col gap-1.5">
            <label className="text-[12.5px] font-medium text-[color:var(--text-1)]">
              Queue name
            </label>
            <div className="relative">
              <Input
                autoFocus
                value={cleanName}
                onChange={(e) => setName(e.target.value)}
                placeholder="order-events"
                className="font-mono pr-14"
                aria-invalid={!valid && cleanName.length > 0}
              />
              {fifo && (
                <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 font-mono text-[12.5px] text-[color:var(--text-muted)]">
                  .fifo
                </span>
              )}
            </div>
            <p className="text-[11.5px] leading-[1.4] text-[color:var(--text-muted)]">
              1–75 characters. Letters, numbers, hyphens, underscores.
            </p>
          </div>

          <div className="flex flex-col gap-2 rounded-[8px] border border-[color:var(--border-soft)] bg-[color:var(--surface-2)] p-3">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={fifo}
                onChange={(e) => setFifo(e.target.checked)}
                className="accent-[color:var(--accent)] size-3.5"
              />
              <span className="text-[12.5px] font-medium text-[color:var(--text-1)]">
                FIFO queue
              </span>
            </label>
            <p className="text-[11.5px] leading-[1.4] text-[color:var(--text-muted)] pl-6">
              Preserves message order within a group; deduplicates identical messages within 5
              minutes. Name will end in <span className="font-mono">.fifo</span>.
            </p>
            {fifo && (
              <label className="mt-1.5 flex items-center gap-2.5 cursor-pointer pl-6">
                <input
                  type="checkbox"
                  checked={cbDedup}
                  onChange={(e) => setCbDedup(e.target.checked)}
                  className="accent-[color:var(--accent)] size-3.5"
                />
                <span className="text-[12.5px] text-[color:var(--text-1)]">
                  Content-based deduplication
                </span>
              </label>
            )}
          </div>
        </form>
        <DialogFooter className="!bg-transparent sm:items-center">
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={isPending}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!valid || isPending}>
            <Plus className="size-3.5" />
            {isPending ? "Creating…" : "Create queue"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
