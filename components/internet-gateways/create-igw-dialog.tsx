"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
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
import { useCreateInternetGateway } from "@/lib/hooks/use-internet-gateways";
import { toastError } from "@/lib/errors";
import { toast } from "sonner";

export function CreateIgwDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [name, setName] = useState("");
  const { mutate, isPending } = useCreateInternetGateway();

  const submit = () => {
    mutate(
      { name: name.trim() || undefined },
      {
        onSuccess: ({ id }) => {
          toast.success("Internet gateway created", {
            description: id,
          });
          onOpenChange(false);
        },
        onError: (err) => toastError(err),
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent key={String(open)} className="max-w-[460px]">
        <DialogHeader>
          <DialogTitle>Create Internet Gateway</DialogTitle>
          <DialogDescription>
            Floci stores IGWs as API metadata. No real NAT or egress filtering
            will occur.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="flex flex-col gap-1.5"
        >
          <div className="flex flex-col gap-1.5">
            <label className="text-[12.5px] font-medium text-[color:var(--text-1)]">
              Name tag (optional)
            </label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="igw-web-tier"
            />
          </div>
        </form>
        <DialogFooter className="!bg-transparent">
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={isPending}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={isPending}>
            <Plus className="size-3.5" />
            {isPending ? "Creating…" : "Create"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
