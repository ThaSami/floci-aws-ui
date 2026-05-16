"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { Braces, Plus, Send, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { type QueueRow } from "@/lib/hooks/use-queues";
import {
  useSendMessage,
  type MessageAttrType,
  type SendAttribute,
} from "@/lib/hooks/use-messages";
import { toastError } from "@/lib/errors";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const ATTR_TYPES: MessageAttrType[] = ["String", "Number", "Binary"];

function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2);
}

export function SendMessageForm({ queue }: { queue: QueueRow }) {
  const isFifo = queue.type === "FIFO";
  const groupId = useId();
  const dedupId = useId();
  const delayId = useId();

  const [body, setBody] = useState<string>(
    () => `{\n  "event": "demo.message",\n  "ts": "${new Date().toISOString()}"\n}`,
  );
  const [attrs, setAttrs] = useState<Array<SendAttribute & { rowId: string }>>(
    [],
  );
  const [delay, setDelay] = useState<number>(0);
  const [group, setGroup] = useState<string>("default");
  const [dedup, setDedup] = useState<string>("");

  // When the queue changes (navigate to a different one), reset to defaults.
  useEffect(() => {
    setAttrs([]);
    setDelay(0);
    setGroup("default");
    setDedup("");
  }, [queue.apiUrl]);

  const { mutate, isPending } = useSendMessage();

  const bodyLooksJson = useMemo(() => {
    const t = body.trim();
    if (!t.startsWith("{") && !t.startsWith("[")) return false;
    try {
      JSON.parse(t);
      return true;
    } catch {
      return false;
    }
  }, [body]);

  const formatJson = () => {
    try {
      const parsed = JSON.parse(body);
      setBody(JSON.stringify(parsed, null, 2));
    } catch {
      toast.error("Body isn't valid JSON");
    }
  };

  const addAttr = () =>
    setAttrs((prev) => [
      ...prev,
      { rowId: uid(), key: "", value: "", type: "String" },
    ]);
  const removeAttr = (rowId: string) =>
    setAttrs((prev) => prev.filter((a) => a.rowId !== rowId));
  const patchAttr = (rowId: string, patch: Partial<SendAttribute>) =>
    setAttrs((prev) =>
      prev.map((a) => (a.rowId === rowId ? { ...a, ...patch } : a)),
    );

  const canSubmit =
    body.trim().length > 0 && (!isFifo || group.trim().length > 0) && !isPending;

  const submit = () => {
    if (!canSubmit) return;
    mutate(
      {
        queueUrl: queue.apiUrl,
        body,
        attributes: attrs
          .filter((a) => a.key.trim().length > 0)
          .map(({ key, value, type }) => ({ key, value, type })),
        delaySeconds: !isFifo && delay > 0 ? delay : undefined,
        messageGroupId: isFifo ? group.trim() : undefined,
        messageDeduplicationId:
          isFifo && dedup.trim().length > 0 ? dedup.trim() : undefined,
      },
      {
        onSuccess: (res) => {
          toast.success("Message sent", {
            description: res.messageId
              ? `id ${res.messageId.slice(0, 8)}…`
              : undefined,
          });
        },
        onError: (err) => toastError(err),
      },
    );
  };

  return (
    <section className="flex flex-col rounded-[12px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] shadow-[var(--shadow-1)]">
      <header className="flex items-center justify-between gap-3 border-b border-[color:var(--border-soft)] px-4 py-2.5">
        <div className="flex items-center gap-2 text-[12.5px] font-semibold text-[color:var(--text)]">
          <Send className="size-3.5 text-[color:var(--accent)]" />
          Send message
        </div>
        <span className="text-[11px] text-[color:var(--text-faint)]">
          {body.length.toLocaleString()} chars
          {bodyLooksJson && (
            <span className="ml-2 inline-flex items-center gap-1 rounded-[4px] bg-[color:var(--surface-3)] px-1.5 py-px text-[10px] font-mono text-[color:var(--text-muted)]">
              JSON
            </span>
          )}
        </span>
      </header>

      <div className="flex flex-col gap-4 p-4">
        {/* Body */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <label className="text-[12.5px] font-medium text-[color:var(--text-1)]">
              Body
            </label>
            <button
              type="button"
              onClick={formatJson}
              disabled={!bodyLooksJson}
              className={cn(
                "inline-flex items-center gap-1 rounded-[5px] px-1.5 py-0.5 text-[11px] font-medium transition-colors",
                bodyLooksJson
                  ? "text-[color:var(--text-muted)] hover:bg-[color:var(--surface-2)] hover:text-[color:var(--text-1)]"
                  : "cursor-not-allowed text-[color:var(--text-faint)] opacity-60",
              )}
            >
              <Braces className="size-3" /> Format JSON
            </button>
          </div>
          <Textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder='{"event":"demo.message"}'
            spellCheck={false}
            className="min-h-[140px] resize-y bg-[color:var(--bg-sunken)] font-mono text-[12.5px] leading-[1.55]"
          />
        </div>

        {/* FIFO fields */}
        {isFifo ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor={groupId}
                className="text-[12.5px] font-medium text-[color:var(--text-1)]"
              >
                MessageGroupId <span className="text-[color:var(--err)]">*</span>
              </label>
              <Input
                id={groupId}
                value={group}
                onChange={(e) => setGroup(e.target.value)}
                placeholder="default"
                className="font-mono text-[12.5px]"
              />
              <p className="text-[11px] text-[color:var(--text-faint)]">
                Required on FIFO — ordering scope.
              </p>
            </div>
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor={dedupId}
                className="text-[12.5px] font-medium text-[color:var(--text-1)]"
              >
                MessageDeduplicationId
              </label>
              <Input
                id={dedupId}
                value={dedup}
                onChange={(e) => setDedup(e.target.value)}
                placeholder="auto (content-based dedup)"
                className="font-mono text-[12.5px]"
              />
              <p className="text-[11px] text-[color:var(--text-faint)]">
                Leave blank if the queue has ContentBasedDeduplication.
              </p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor={delayId}
              className="text-[12.5px] font-medium text-[color:var(--text-1)]"
            >
              Delay (seconds)
            </label>
            <Input
              id={delayId}
              type="number"
              min={0}
              max={900}
              step={15}
              value={delay}
              onChange={(e) => setDelay(Number(e.target.value) || 0)}
              className="w-[160px] font-mono text-[12.5px] tabular-nums"
            />
            <p className="text-[11px] text-[color:var(--text-faint)]">
              0–900 s before the message becomes visible to consumers.
            </p>
          </div>
        )}

        {/* Message attributes */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <label className="text-[12.5px] font-medium text-[color:var(--text-1)]">
              Message attributes
            </label>
            <button
              type="button"
              onClick={addAttr}
              className="inline-flex items-center gap-1 rounded-[5px] px-1.5 py-0.5 text-[11px] font-medium text-[color:var(--text-muted)] transition-colors hover:bg-[color:var(--surface-2)] hover:text-[color:var(--text-1)]"
            >
              <Plus className="size-3" /> Add
            </button>
          </div>
          {attrs.length === 0 ? (
            <p className="rounded-[8px] border border-dashed border-[color:var(--border-soft)] px-3 py-2.5 text-[11.5px] text-[color:var(--text-muted)]">
              No attributes. SQS message attributes ride alongside the body —
              consumers see them separately.
            </p>
          ) : (
            <div className="flex flex-col gap-1.5">
              {attrs.map((a) => (
                <div
                  key={a.rowId}
                  className="grid grid-cols-[1fr_88px_1fr_auto] items-center gap-1.5"
                >
                  <Input
                    value={a.key}
                    onChange={(e) => patchAttr(a.rowId, { key: e.target.value })}
                    placeholder="name"
                    className="font-mono text-[12px]"
                  />
                  <AttrTypePicker
                    value={a.type}
                    onChange={(t) => patchAttr(a.rowId, { type: t })}
                  />
                  <Input
                    value={a.value}
                    onChange={(e) =>
                      patchAttr(a.rowId, { value: e.target.value })
                    }
                    placeholder="value"
                    className="font-mono text-[12px]"
                  />
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Remove attribute"
                    onClick={() => removeAttr(a.rowId)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <footer className="flex items-center justify-between gap-2 border-t border-[color:var(--border-soft)] bg-[color:var(--surface-2)] px-4 py-2.5">
        <span className="text-[11.5px] text-[color:var(--text-muted)]">
          {isFifo
            ? "FIFO — order preserved within MessageGroupId."
            : "Standard — best-effort ordering, at-least-once delivery."}
        </span>
        <Button onClick={submit} disabled={!canSubmit}>
          <Send className="size-3.5" />
          {isPending ? "Sending…" : "Send message"}
        </Button>
      </footer>
    </section>
  );
}

function AttrTypePicker({
  value,
  onChange,
}: {
  value: MessageAttrType;
  onChange: (next: MessageAttrType) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="inline-flex h-9 items-center justify-between gap-1.5 rounded-[8px] border border-[color:var(--border)] bg-[color:var(--surface)] px-2 text-[12px] font-mono text-[color:var(--text-1)] transition-colors hover:border-[color:var(--border-strong)] hover:bg-[color:var(--surface-2)]"
        aria-label="Attribute type"
      >
        {value}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="min-w-[120px] border border-[color:var(--border-soft)] bg-[color:var(--elevated)] text-[color:var(--text)]"
      >
        <DropdownMenuRadioGroup
          value={value}
          onValueChange={(v) => onChange(v as MessageAttrType)}
        >
          {ATTR_TYPES.map((t) => (
            <DropdownMenuRadioItem
              key={t}
              value={t}
              className="cursor-pointer rounded-[6px] px-2 py-1.5 font-mono text-[12px] text-[color:var(--text-1)] focus:bg-[color:var(--surface-2)] focus:text-[color:var(--text)] data-[checked]:text-[color:var(--text)]"
            >
              {t}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
