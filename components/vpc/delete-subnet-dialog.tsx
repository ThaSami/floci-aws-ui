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
import { useDeleteSubnet } from "@/lib/hooks/use-vpc-detail";
import { toastError } from "@/lib/errors";
import { toast } from "sonner";

export interface DeleteSubnetTarget {
  id: string;
  cidr: string;
  vpcId: string;
  name?: string;
}

export function DeleteSubnetDialog({
  subnet,
  onOpenChange,
}: {
  subnet: DeleteSubnetTarget | null;
  onOpenChange: (open: boolean) => void;
}) {
  const open = subnet !== null;
  const confirmToken = subnet?.cidr ?? "";
  const [draft, setDraft] = useState("");
  const { mutate, isPending } = useDeleteSubnet();

  useEffect(() => {
    if (open) setDraft("");
  }, [open]);

  const matches = draft === confirmToken;

  const submit = () => {
    if (!subnet || !matches) return;
    mutate(
      { subnetId: subnet.id, vpcId: subnet.vpcId },
      {
        onSuccess: () => {
          toast.success("Subnet deleted", { description: `${subnet.id} (${subnet.cidr})` });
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
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-[color:color-mix(in_oklab,var(--err)_25%,var(--border))] bg-[color:var(--err-soft)] text-[color:var(--err)]">
              <AlertTriangle className="size-4" />
            </span>
            <DialogTitle>
              Delete <span className="font-mono">{subnet?.id ?? ""}</span>?
            </DialogTitle>
          </div>
          <DialogDescription>
            {subnet?.name && (
              <>
                <span className="font-mono">{subnet.name}</span> ·{" "}
              </>
            )}
            AWS refuses to delete a subnet that still contains in-use ENIs
            (running instances, NAT gateways, load balancer interfaces, etc).
            Floci behaves the same.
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
            {isPending ? "Deleting…" : "Delete subnet"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
