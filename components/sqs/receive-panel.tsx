"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { Eye, Inbox, Lock, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { MessageCard } from "@/components/sqs/message-card";
import {
  useDeleteMessage,
  useReceiveMessages,
  useReturnMessage,
  type ReceivedMessage,
} from "@/lib/hooks/use-messages";
import { type QueueRow } from "@/lib/hooks/use-queues";
import { toastError } from "@/lib/errors";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type Mode = "peek" | "reserve";

export function ReceivePanel({ queue }: { queue: QueueRow }) {
  const [mode, setMode] = useState<Mode>("peek");
  const [maxMessages, setMaxMessages] = useState(5);
  const [waitTime, setWaitTime] = useState(0);
  const [reserveTimeout, setReserveTimeout] = useState(30);
  const [messages, setMessages] = useState<ReceivedMessage[]>([]);
  const [removed, setRemoved] = useState<Set<string>>(new Set());
  const [pendingDelete, setPendingDelete] = useState<Set<string>>(new Set());
  const [pendingReturn, setPendingReturn] = useState<Set<string>>(new Set());

  const maxId = useId();
  const waitId = useId();
  const tmId = useId();

  // Reset when navigating between queues.
  useEffect(() => {
    setMessages([]);
    setRemoved(new Set());
    setPendingDelete(new Set());
    setPendingReturn(new Set());
  }, [queue.apiUrl]);

  const receive = useReceiveMessages();
  const del = useDeleteMessage();
  const ret = useReturnMessage();

  const submit = () => {
    const visibility = mode === "peek" ? 0 : reserveTimeout;
    receive.mutate(
      {
        queueUrl: queue.apiUrl,
        maxNumberOfMessages: maxMessages,
        waitTimeSeconds: waitTime,
        visibilityTimeout: visibility,
      },
      {
        onSuccess: (next) => {
          if (next.length === 0) {
            toast.message("Queue returned 0 messages", {
              description:
                waitTime > 0
                  ? `Long-polled ${waitTime}s with nothing to deliver.`
                  : "Try long-polling or send some messages first.",
            });
            return;
          }
          // Prepend; drop duplicates by receiptHandle.
          setMessages((prev) => {
            const seen = new Set(prev.map((m) => m.receiptHandle));
            const fresh = next.filter((m) => !seen.has(m.receiptHandle));
            return [...fresh, ...prev];
          });
        },
        onError: (err) => toastError(err),
      },
    );
  };

  const handleDelete = (m: ReceivedMessage) => {
    setPendingDelete((prev) => new Set(prev).add(m.receiptHandle));
    del.mutate(
      { queueUrl: queue.apiUrl, receiptHandle: m.receiptHandle },
      {
        onSuccess: () => {
          setRemoved((prev) => new Set(prev).add(m.receiptHandle));
          toast.success("Message deleted");
        },
        onError: (err) => toastError(err),
        onSettled: () =>
          setPendingDelete((prev) => {
            const next = new Set(prev);
            next.delete(m.receiptHandle);
            return next;
          }),
      },
    );
  };

  const handleReturn = (m: ReceivedMessage) => {
    setPendingReturn((prev) => new Set(prev).add(m.receiptHandle));
    ret.mutate(
      { queueUrl: queue.apiUrl, receiptHandle: m.receiptHandle },
      {
        onSuccess: () => {
          // Mark expired locally by zeroing the visibility window.
          setMessages((prev) =>
            prev.map((x) =>
              x.receiptHandle === m.receiptHandle
                ? { ...x, visibilityTimeoutSec: 0 }
                : x,
            ),
          );
          toast.success("Message returned", {
            description: "Visible to consumers again.",
          });
        },
        onError: (err) => toastError(err),
        onSettled: () =>
          setPendingReturn((prev) => {
            const next = new Set(prev);
            next.delete(m.receiptHandle);
            return next;
          }),
      },
    );
  };

  const clearAll = () => {
    setMessages([]);
    setRemoved(new Set());
  };

  const activeCount = useMemo(
    () => messages.filter((m) => !removed.has(m.receiptHandle)).length,
    [messages, removed],
  );

  return (
    <section className="flex flex-col rounded-[12px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] shadow-[var(--shadow-1)]">
      <header className="flex items-center justify-between gap-3 border-b border-[color:var(--border-soft)] px-4 py-2.5">
        <div className="flex items-center gap-2 text-[12.5px] font-semibold text-[color:var(--text)]">
          <Inbox className="size-3.5 text-[color:var(--accent)]" />
          Receive messages
          <span className="ml-1 text-[11px] font-normal text-[color:var(--text-muted)]">
            {activeCount} shown
          </span>
        </div>
        <ModeToggle value={mode} onChange={setMode} />
      </header>

      <div className="grid grid-cols-1 gap-3 px-4 py-3 sm:grid-cols-3">
        <div className="flex flex-col gap-1">
          <label
            htmlFor={maxId}
            className="text-[11px] font-medium text-[color:var(--text-muted)]"
          >
            Max
          </label>
          <Input
            id={maxId}
            type="number"
            min={1}
            max={10}
            step={1}
            value={maxMessages}
            onChange={(e) =>
              setMaxMessages(Math.max(1, Math.min(10, Number(e.target.value) || 1)))
            }
            className="h-8 font-mono text-[12px] tabular-nums"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label
            htmlFor={waitId}
            className="text-[11px] font-medium text-[color:var(--text-muted)]"
          >
            Wait (s)
          </label>
          <Input
            id={waitId}
            type="number"
            min={0}
            max={20}
            step={1}
            value={waitTime}
            onChange={(e) =>
              setWaitTime(Math.max(0, Math.min(20, Number(e.target.value) || 0)))
            }
            className="h-8 font-mono text-[12px] tabular-nums"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label
            htmlFor={tmId}
            className={cn(
              "text-[11px] font-medium",
              mode === "reserve"
                ? "text-[color:var(--text-muted)]"
                : "text-[color:var(--text-faint)]",
            )}
          >
            Visibility (s)
          </label>
          <Input
            id={tmId}
            type="number"
            min={1}
            max={43200}
            step={5}
            value={reserveTimeout}
            disabled={mode !== "reserve"}
            onChange={(e) =>
              setReserveTimeout(
                Math.max(1, Math.min(43200, Number(e.target.value) || 30)),
              )
            }
            className="h-8 font-mono text-[12px] tabular-nums"
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-y border-[color:var(--border-soft)] bg-[color:var(--surface-2)] px-4 py-2">
        <p className="text-[11.5px] text-[color:var(--text-muted)]">
          {mode === "peek" ? (
            <>
              <Eye className="mr-1 inline size-3" />
              Peek — visibility 0 s, message stays available to others.
            </>
          ) : (
            <>
              <Lock className="mr-1 inline size-3" />
              Reserve — hides the message from others for{" "}
              <b className="font-semibold text-[color:var(--text)]">
                {reserveTimeout}s
              </b>{" "}
              while you decide.
            </>
          )}
        </p>
        <div className="flex items-center gap-2">
          {activeCount > 0 && (
            <Button variant="ghost" size="sm" onClick={clearAll}>
              <Trash2 className="size-3.5" />
              Clear list
            </Button>
          )}
          <Button onClick={submit} disabled={receive.isPending}>
            <Inbox className="size-3.5" />
            {receive.isPending
              ? waitTime > 0
                ? `Polling ${waitTime}s…`
                : "Receiving…"
              : "Receive"}
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-2.5 p-3">
        {receive.isPending && messages.length === 0 && (
          <Skeleton className="h-[120px] w-full rounded-[10px]" />
        )}
        {messages.length === 0 && !receive.isPending ? (
          <EmptyReceive />
        ) : (
          messages.map((m) => (
            <MessageCard
              key={m.receiptHandle}
              msg={m}
              onDelete={() => handleDelete(m)}
              onReturn={() => handleReturn(m)}
              deleting={pendingDelete.has(m.receiptHandle)}
              returning={pendingReturn.has(m.receiptHandle)}
              removed={removed.has(m.receiptHandle)}
            />
          ))
        )}
      </div>
    </section>
  );
}

function ModeToggle({
  value,
  onChange,
}: {
  value: Mode;
  onChange: (next: Mode) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Receive mode"
      className="inline-flex h-7 items-center rounded-[6px] border border-[color:var(--border-soft)] bg-[color:var(--surface-3)] p-0.5"
    >
      {(["peek", "reserve"] as Mode[]).map((m) => (
        <button
          key={m}
          type="button"
          role="radio"
          aria-checked={value === m}
          onClick={() => onChange(m)}
          className={cn(
            "inline-flex h-6 items-center gap-1 rounded-[4px] px-2 text-[11.5px] font-medium transition-colors",
            value === m
              ? "bg-[color:var(--elevated)] text-[color:var(--text)] shadow-[var(--shadow-1)]"
              : "text-[color:var(--text-muted)] hover:text-[color:var(--text-1)]",
          )}
        >
          {m === "peek" ? (
            <Eye className="size-3" />
          ) : (
            <Lock className="size-3" />
          )}
          {m === "peek" ? "Peek" : "Reserve"}
        </button>
      ))}
    </div>
  );
}

function EmptyReceive() {
  return (
    <div className="flex flex-col items-center justify-center gap-1.5 rounded-[10px] border border-dashed border-[color:var(--border-soft)] py-10 text-center">
      <Inbox className="size-5 text-[color:var(--text-faint)]" />
      <p className="text-[13px] font-medium text-[color:var(--text-1)]">
        No messages received yet
      </p>
      <p className="max-w-[40ch] text-[11.5px] text-[color:var(--text-muted)]">
        Press Receive to pull from this queue. In Peek mode the message stays
        visible to other consumers; in Reserve it's hidden for the visibility
        window.
      </p>
    </div>
  );
}
