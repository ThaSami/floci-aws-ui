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
import {
  useDeleteSecurityGroup,
  type SgRow,
} from "@/lib/hooks/use-security-groups";
import { toastError } from "@/lib/errors";
import { toast } from "sonner";

export function DeleteSgDialog({
  group,
  onOpenChange,
  onDeleted,
}: {
  group: SgRow | null;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void;
}) {
  const open = group !== null;
  const confirmToken = group?.id ?? "";
  const [draft, setDraft] = useState("");
  const { mutate, isPending } = useDeleteSecurityGroup();

  useEffect(() => {
    if (open) setDraft("");
  }, [open]);

  const matches = draft === confirmToken;

  const submit = () => {
    if (!group || !matches) return;
    mutate(group.id, {
      onSuccess: () => {
        toast.success("Security group deleted", { description: group.id });
        onOpenChange(false);
        onDeleted?.();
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
              Delete <span className="font-mono">{group?.id ?? ""}</span>?
            </DialogTitle>
          </div>
          <DialogDescription>
            {group?.name && (
              <>
                Group <span className="font-mono">{group.name}</span> ·{" "}
              </>
            )}
            Real AWS refuses to delete a group that&apos;s still attached to an instance or
            referenced by another group&apos;s rule. Floci behaves the same.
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
            Type <span className="font-mono text-[color:var(--text)]">{confirmToken}</span> to
            confirm
          </label>
          <Input
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={confirmToken}
            className="font-mono"
          />
        </form>
        <DialogFooter className="!bg-transparent sm:items-center">
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={isPending}>
            Cancel
          </Button>
          <Button variant="destructive" disabled={!matches || isPending} onClick={submit}>
            <Trash2 className="size-3.5" />
            {isPending ? "Deleting…" : "Delete group"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
