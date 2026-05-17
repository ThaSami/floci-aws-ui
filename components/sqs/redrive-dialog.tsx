"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, CornerUpLeft, Info } from "lucide-react";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { type QueueRow } from "@/lib/hooks/use-queues";
import { useStartMessageMoveTask } from "@/lib/hooks/use-messages";
import { toastError } from "@/lib/errors";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const ALL_SOURCES = "__all__";

export function RedriveDialog({
  dlq,
  sources,
  open,
  onOpenChange,
}: {
  dlq: QueueRow | null;
  sources: QueueRow[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [destinationName, setDestinationName] = useState<string>(ALL_SOURCES);
  const [throttle, setThrottle] = useState<string>("");
  const { mutate, isPending } = useStartMessageMoveTask();

  useEffect(() => {
    if (open) {
      setDestinationName(ALL_SOURCES);
      setThrottle("");
    }
  }, [open]);

  const submit = () => {
    if (!dlq?.arn) return;
    let destinationArn: string | undefined;
    if (destinationName !== ALL_SOURCES) {
      destinationArn = sources.find((s) => s.name === destinationName)?.arn;
      if (!destinationArn) {
        toast.error("Destination queue is missing an ARN");
        return;
      }
    }
    const parsed = throttle.trim().length > 0 ? Number(throttle) : undefined;
    if (parsed !== undefined && (!Number.isFinite(parsed) || parsed <= 0)) {
      toast.error("Throttle must be a positive number");
      return;
    }
    mutate(
      {
        sourceArn: dlq.arn,
        destinationArn,
        maxNumberOfMessagesPerSecond: parsed,
      },
      {
        onSuccess: (res) => {
          toast.success("Redrive task started", {
            description: res.taskHandle
              ? `handle ${res.taskHandle.slice(0, 12)}…`
              : "Messages will move asynchronously.",
          });
          onOpenChange(false);
        },
        onError: (err) => toastError(err),
      },
    );
  };

  const destinationLabel =
    destinationName === ALL_SOURCES
      ? "Original source queues (auto)"
      : destinationName;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[520px]">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-[color:color-mix(in_oklab,var(--warn)_30%,var(--border))] bg-[color:var(--warn-soft)] text-[color:color-mix(in_oklab,var(--warn)_55%,var(--text))]">
              <CornerUpLeft className="size-4" />
            </span>
            <DialogTitle>
              Redrive from <span className="font-mono">{dlq?.name}</span>
            </DialogTitle>
          </div>
          <DialogDescription>
            Move messages from this dead-letter queue back to a live source.
            SQS does the work asynchronously via a move task — you&apos;ll get a
            handle, the depth here drains as the destination fills.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-3.5">
          <div className="flex flex-col gap-1.5">
            <label className="text-[12.5px] font-medium text-[color:var(--text-1)]">
              Destination
            </label>
            <DropdownMenu>
              <DropdownMenuTrigger
                className="inline-flex h-9 w-full items-center justify-between gap-1.5 rounded-[8px] border border-[color:var(--border)] bg-[color:var(--surface)] px-2.5 text-left text-[12.5px] text-[color:var(--text)] transition-colors hover:border-[color:var(--border-strong)] hover:bg-[color:var(--surface-2)]"
                aria-label="Redrive destination"
              >
                <span className="flex min-w-0 items-center gap-1.5">
                  {destinationName !== ALL_SOURCES ? (
                    <span className="font-mono">{destinationLabel}</span>
                  ) : (
                    <span className="text-[color:var(--text-1)]">
                      {destinationLabel}
                    </span>
                  )}
                </span>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                className="w-(--anchor-width) min-w-[260px] border border-[color:var(--border-soft)] bg-[color:var(--elevated)] text-[color:var(--text)]"
              >
                <DropdownMenuRadioGroup
                  value={destinationName}
                  onValueChange={setDestinationName}
                >
                  <DropdownMenuRadioItem
                    value={ALL_SOURCES}
                    className="cursor-pointer rounded-[6px] px-2 py-1.5 text-[12.5px] text-[color:var(--text-1)] focus:bg-[color:var(--surface-2)] focus:text-[color:var(--text)] data-[checked]:text-[color:var(--text)]"
                  >
                    Original source queues (auto)
                  </DropdownMenuRadioItem>
                  {sources.map((s) => (
                    <DropdownMenuRadioItem
                      key={s.name}
                      value={s.name}
                      className="cursor-pointer rounded-[6px] px-2 py-1.5 font-mono text-[12px] text-[color:var(--text-1)] focus:bg-[color:var(--surface-2)] focus:text-[color:var(--text)] data-[checked]:text-[color:var(--text)]"
                    >
                      {s.name}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            <p className="text-[11px] text-[color:var(--text-faint)]">
              Auto sends each message back to whichever queue it came from
              originally. Pick a specific queue to override.
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[12.5px] font-medium text-[color:var(--text-1)]">
              Throttle (messages/second)
            </label>
            <Input
              type="number"
              min={1}
              step={1}
              value={throttle}
              onChange={(e) => setThrottle(e.target.value)}
              placeholder="auto"
              className="w-[160px] font-mono text-[12.5px] tabular-nums"
            />
            <p className="text-[11px] text-[color:var(--text-faint)]">
              Leave blank to let SQS rate the task. Cap it to avoid hammering a
              still-broken consumer.
            </p>
          </div>

          {sources.length === 0 && (
            <div
              className={cn(
                "flex items-start gap-2 rounded-[8px] border border-[color:color-mix(in_oklab,var(--warn)_25%,var(--border-soft))] bg-[color:var(--warn-soft)] px-3 py-2 text-[11.5px]",
                "text-[color:color-mix(in_oklab,var(--warn)_55%,var(--text))]",
              )}
            >
              <Info className="mt-0.5 size-3.5 shrink-0" />
              <p>
                Nothing currently redrives to this queue. The auto option will
                still let SQS dispatch each message to its original source if it
                can read one from the body.
              </p>
            </div>
          )}
        </div>

        <DialogFooter className="!bg-transparent sm:items-center">
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button onClick={submit} disabled={isPending || !dlq?.arn}>
            <ArrowLeft className="size-3.5" />
            {isPending ? "Starting…" : "Start redrive"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
