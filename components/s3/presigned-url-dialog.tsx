"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Copy, Lock } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  usePresignedUrlGenerator,
  type PresignMethod,
} from "@/lib/hooks/use-presigned-url";
import { toastError } from "@/lib/errors";
import { cn } from "@/lib/utils";

const METHODS: PresignMethod[] = ["GET", "PUT", "DELETE"];

// Common TTLs along the slider so we don't ask the user to pick seconds.
const TTL_STEPS: Array<{ seconds: number; label: string }> = [
  { seconds: 60, label: "1 minute" },
  { seconds: 5 * 60, label: "5 minutes" },
  { seconds: 15 * 60, label: "15 minutes" },
  { seconds: 60 * 60, label: "1 hour" },
  { seconds: 6 * 60 * 60, label: "6 hours" },
  { seconds: 24 * 60 * 60, label: "24 hours" },
  { seconds: 3 * 24 * 60 * 60, label: "3 days" },
  { seconds: 7 * 24 * 60 * 60, label: "7 days" },
];

export function PresignedUrlDialog({
  open,
  onOpenChange,
  bucket,
  objectKey,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bucket: string;
  objectKey: string | null;
}) {
  const generate = usePresignedUrlGenerator();
  const [method, setMethod] = useState<PresignMethod>("GET");
  const [stepIdx, setStepIdx] = useState(3); // default 1 hour
  const [url, setUrl] = useState<string>("");
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  const ttl = TTL_STEPS[stepIdx];

  // Regenerate when method or TTL changes (or when the dialog opens for a key).
  // This is a correct side-effect pattern: synchronizing an async API call with
  // external parameters. eslint-disable-next-line comments suppress the overly
  // conservative react-hooks/set-state-in-effect rule for the set-up-to-initial.
  useEffect(() => {
    if (!open || !objectKey) return;
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- legit: async operation signal
    setGenerating(true);
    generate({ bucket, key: objectKey, method, expiresIn: ttl.seconds })
      .then((next) => {
        if (!cancelled) {
          setUrl(next);
        }
      })
      .catch((err) => {
        if (!cancelled) toastError(err);
      })
      .finally(() => {
        if (!cancelled) {
          setGenerating(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [open, bucket, objectKey, method, ttl.seconds, generate]);

  const copy = () => {
    if (!url) return;
    void navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent key={String(open)} className="max-w-[680px]">
        <DialogHeader>
          <DialogTitle>Generate presigned URL</DialogTitle>
          <DialogDescription>
            Time-limited, signed link to{" "}
            <span className="font-mono text-[color:var(--text-1)]">
              {bucket}/{objectKey ?? "—"}
            </span>
            .
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          {/* Method */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[12.5px] font-medium text-[color:var(--text-1)]">
              Method
            </label>
            <div
              role="radiogroup"
              aria-label="HTTP method"
              className="inline-flex h-9 w-fit items-center rounded-[8px] border border-[color:var(--border-soft)] bg-[color:var(--surface-3)] p-0.5"
            >
              {METHODS.map((m) => (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={method === m}
                  onClick={() => setMethod(m)}
                  className={cn(
                    "inline-flex h-7 items-center rounded-[6px] px-3 text-[12px] font-medium transition-colors",
                    method === m
                      ? "bg-[color:var(--elevated)] text-[color:var(--text)] shadow-[var(--shadow-1)]"
                      : "text-[color:var(--text-muted)] hover:text-[color:var(--text-1)]",
                  )}
                >
                  {m}
                </button>
              ))}
            </div>
            <p className="text-[11.5px] text-[color:var(--text-muted)]">
              {method === "GET" && "Read access — paste into curl, wget, or a browser."}
              {method === "PUT" && "Upload an object directly without exposing credentials."}
              {method === "DELETE" && "Single-use destructive link — keep TTL short."}
            </p>
          </div>

          {/* Expiry */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <label className="text-[12.5px] font-medium text-[color:var(--text-1)]">
                Expires in
              </label>
              <span className="font-mono tabular-nums text-[13px] font-semibold text-[color:var(--text)]">
                {ttl.label}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={TTL_STEPS.length - 1}
              step={1}
              value={stepIdx}
              onChange={(e) => setStepIdx(Number(e.target.value))}
              className="fci-range h-2 w-full"
              aria-label="Expires in"
            />
            <div className="flex justify-between text-[10.5px] font-mono text-[color:var(--text-faint)]">
              <span>1m</span>
              <span>15m</span>
              <span>1h</span>
              <span>24h</span>
              <span>7d</span>
            </div>
          </div>

          {/* URL preview */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[12.5px] font-medium text-[color:var(--text-1)]">
              URL preview
            </label>
            <div className="relative max-h-[140px] overflow-auto rounded-[8px] border border-[color:var(--border-soft)] bg-[color:var(--bg-sunken)] px-3 py-2.5">
              {generating && !url ? (
                <span className="text-[12px] text-[color:var(--text-muted)]">
                  Signing…
                </span>
              ) : url ? (
                <UrlBlock url={url} />
              ) : (
                <span className="text-[12px] text-[color:var(--text-muted)]">
                  Choose a method and TTL to generate.
                </span>
              )}
            </div>
          </div>
        </div>

        <DialogFooter className="!bg-transparent sm:items-center sm:justify-between">
          <span className="inline-flex items-center gap-1.5 text-[11.5px] text-[color:var(--text-muted)]">
            <Lock className="size-3 text-[color:var(--accent)]" />
            Signed locally by Floci — never sent to AWS.
          </span>
          <div className="flex items-center gap-2">
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              Close
            </Button>
            <Button onClick={copy} disabled={!url || generating}>
              {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
              {copied ? "Copied" : "Copy URL"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Tokenize the presigned URL for a touch of syntax highlight. */
function UrlBlock({ url }: { url: string }) {
  const tokens = useMemo(() => splitUrl(url), [url]);
  return (
    <code className="block break-all font-mono text-[12px] leading-[1.55]">
      <span className="text-[color:color-mix(in_oklab,var(--accent)_70%,oklch(0.6_0.2_290))] font-medium">
        {tokens.scheme}
      </span>
      <span className="text-[color:var(--text-faint)]">://</span>
      <span className="text-[color:var(--text)]">{tokens.host}</span>
      <span className="text-[color:var(--text-1)]">{tokens.path}</span>
      {tokens.query && (
        <>
          <span className="text-[color:var(--text-faint)]">?</span>
          <span className="text-[color:var(--text-muted)]">{tokens.query}</span>
        </>
      )}
    </code>
  );
}

function splitUrl(url: string): {
  scheme: string;
  host: string;
  path: string;
  query: string;
} {
  try {
    const u = new URL(url);
    return {
      scheme: u.protocol.replace(":", ""),
      host: u.host,
      path: u.pathname,
      query: u.search.slice(1),
    };
  } catch {
    return { scheme: "", host: "", path: url, query: "" };
  }
}
