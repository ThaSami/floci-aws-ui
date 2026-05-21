"use client";

import { useState } from "react";
import { Info, X } from "lucide-react";

export function MakePublicHint({ onDismiss }: { onDismiss: () => void }) {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;

  return (
    <div className="flex items-start gap-2 rounded-[10px] border border-[color:var(--accent-soft-border)] bg-[color:var(--accent-soft)] px-3 py-2.5">
      <Info className="mt-0.5 size-3.5 shrink-0 text-[color:var(--accent)]" aria-hidden />
      <p className="flex-1 text-[12px] leading-[1.5] text-[color:var(--text-muted)]">
        This is the public-internet route. Associate this table to a subnet to make it
        public-facing — Floci stores the route; real AWS would enforce it.
      </p>
      <button
        type="button"
        onClick={() => {
          setDismissed(true);
          onDismiss();
        }}
        className="shrink-0 text-[color:var(--text-faint)] transition-colors hover:text-[color:var(--text-1)]"
        aria-label="Dismiss"
      >
        <X className="size-3.5" />
      </button>
    </div>
  );
}
