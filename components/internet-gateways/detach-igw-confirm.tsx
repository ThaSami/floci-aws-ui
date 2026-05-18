"use client";

import { useState } from "react";
import { Cable } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDetachInternetGateway } from "@/lib/hooks/use-internet-gateways";
import { toastError } from "@/lib/errors";
import { toast } from "sonner";

export function DetachIgwConfirm({
  igwId,
  vpcId,
  open,
  onOpenChange,
}: {
  igwId: string;
  vpcId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [confirmed, setConfirmed] = useState(false);
  const detach = useDetachInternetGateway();

  if (!open) return null;

  const handleDetach = () => {
    detach.mutate(
      { igwId, vpcId },
      {
        onSuccess: () => {
          toast.success("Internet gateway detached", {
            description: `${igwId} ← ${vpcId}`,
          });
          onOpenChange(false);
        },
        onError: (err) => toastError(err),
      },
    );
  };

  return (
    <div className="flex items-center gap-2 rounded-[10px] border border-[color:var(--warn-soft-border)] bg-[color:var(--warn-soft)] px-3 py-2">
      <Cable className="size-3.5 text-[color:color-mix(in_oklab,var(--warn)_60%,var(--text))]" />
      <span className="flex-1 text-[12.5px] text-[color:var(--text-muted)]">
        Detach <span className="font-mono text-[color:var(--text)]">{igwId}</span> from{" "}
        <span className="font-mono text-[color:var(--text)]">{vpcId}</span>?
      </span>
      <div className="flex items-center gap-1.5">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onOpenChange(false)}
          className="h-7 text-[11.5px]"
        >
          Cancel
        </Button>
        <Button
          size="sm"
          onClick={handleDetach}
          disabled={detach.isPending}
          className="h-7 bg-[color:var(--warn)] text-white hover:bg-[color:var(--warn)]/90 text-[11.5px]"
        >
          {detach.isPending ? "Detaching…" : "Detach"}
        </Button>
      </div>
    </div>
  );
}
