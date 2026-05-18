"use client";

import { useState } from "react";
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
import { useDeleteInternetGateway, type IgwRow } from "@/lib/hooks/use-internet-gateways";
import { toastError } from "@/lib/errors";
import { toast } from "sonner";

export function DeleteIgwDialog({
  igw,
  onOpenChange,
}: {
  igw: IgwRow | null;
  onOpenChange: (open: boolean) => void;
}) {
  const open = igw !== null;
  const confirmToken = igw?.id ?? "";
  const [draft, setDraft] = useState("");
  const { mutate, isPending } = useDeleteInternetGateway();

  const matches = draft === confirmToken;

  const submit = () => {
    if (!igw || !matches) return;
    mutate(igw.id, {
      onSuccess: () => {
        toast.success("Internet gateway deleted", { description: igw.id });
        onOpenChange(false);
      },
      onError: (err) => toastError(err),
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent key={`${open}-${confirmToken}`} className="max-w-[460px]">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-[color:color-mix(in_oklab,var(--err)_25%,var(--border))] bg-[color:var(--err-soft)] text-[color:var(--err)]">
              <AlertTriangle className="size-4" />
            </span>
            <DialogTitle>
              Delete <span className="font-mono">{igw?.id ?? ""}</span>?
            </DialogTitle>
          </div>
          <DialogDescription>
            The internet gateway must be detached from any VPC before deletion.
            Floci returns{" "}
            <span className="font-mono">DependencyViolation</span> if still
            attached.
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
            Type <span className="font-mono text-[color:var(--text)]">{confirmToken}</span>{" "}
            to confirm
          </label>
          <Input
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={confirmToken}
            className="font-mono"
          />
        </form>
        <DialogFooter className="!bg-transparent">
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={isPending}>
            Cancel
          </Button>
          <Button variant="destructive" disabled={!matches || isPending} onClick={submit}>
            <Trash2 className="size-3.5" />
            {isPending ? "Deleting…" : "Delete IGW"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
