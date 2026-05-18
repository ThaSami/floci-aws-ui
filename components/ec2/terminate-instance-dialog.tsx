"use client";

import { useEffect, useState } from "react";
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
import { Input } from "@/components/ui/input";
import { useTerminateInstances } from "@/lib/hooks/use-instances";
import type { InstanceRow } from "@/lib/hooks/use-instances";
import { toastError } from "@/lib/errors";
import { toast } from "sonner";

export function TerminateInstanceDialog({
  instance,
  onOpenChange,
}: {
  instance: InstanceRow | null;
  onOpenChange: (open: boolean) => void;
}) {
  const open = instance !== null;
  const [draft, setDraft] = useState("");
  const { mutate, isPending } = useTerminateInstances();

  useEffect(() => {
    if (open) setDraft("");
  }, [open]);

  const matches = instance !== null && draft === instance.id;

  const submit = () => {
    if (!instance || !matches) return;
    mutate([instance.id], {
      onSuccess: () => {
        toast.success("Instance terminated", { description: `${instance.name} (${instance.id}) will be pruned in ~1 hour.` });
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
            <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-[color:color-mix(in_oklab,var(--err)_25%,var(--border))] bg-[color:var(--err-soft)] text-[color:var(--err)]">
              <AlertTriangle className="size-4" />
            </span>
            <DialogTitle>
              Terminate <span className="font-mono">{instance?.id}</span>?
            </DialogTitle>
          </div>
          <DialogDescription>
            This performs a <span className="font-mono">docker rm -f</span> behind the scenes. The container is destroyed immediately and the instance remains queryable for ~1 hour before being pruned.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="flex flex-col gap-1.5"
        >
          <label className="text-[12.5px] font-medium text-[color:var(--text-1)]">
            Type <span className="font-mono text-[color:var(--text)]">{instance?.id}</span> to
            confirm
          </label>
          <Input
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={instance?.id ?? ""}
            className="font-mono"
          />
        </form>
        <DialogFooter className="!bg-transparent sm:items-center">
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={isPending}>
            Cancel
          </Button>
          <Button variant="destructive" disabled={!matches || isPending} onClick={submit}>
            <Trash2 className="size-3.5" />
            {isPending ? "Terminating…" : "Terminate instance"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
