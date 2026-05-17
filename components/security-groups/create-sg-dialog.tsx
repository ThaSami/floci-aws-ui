"use client";

import { useEffect, useState } from "react";
import { ChevronDown, Plus } from "lucide-react";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useCreateSecurityGroup } from "@/lib/hooks/use-security-groups";
import { useVpcs } from "@/lib/hooks/use-vpcs";
import { toastError } from "@/lib/errors";
import { toast } from "sonner";

const NAME_RE = /^[\w +=,.@_-]{1,255}$/;

export function CreateSgDialog({
  open,
  onOpenChange,
  defaultVpcId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultVpcId?: string;
}) {
  const { data: vpcs } = useVpcs();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [vpcId, setVpcId] = useState(defaultVpcId ?? "");
  const { mutate, isPending } = useCreateSecurityGroup();

  useEffect(() => {
    if (open) {
      setName("");
      setDescription("");
      const fallback =
        defaultVpcId ??
        vpcs?.find((v) => v.isDefault)?.id ??
        vpcs?.[0]?.id ??
        "";
      setVpcId(fallback);
    }
  }, [open, defaultVpcId, vpcs]);

  const valid =
    NAME_RE.test(name) && description.trim().length > 0 && vpcId.length > 0;

  const submit = () => {
    if (!valid) return;
    mutate(
      { name, description: description.trim(), vpcId },
      {
        onSuccess: ({ id }) => {
          toast.success("Security group created", {
            description: `${id} (${name})`,
          });
          onOpenChange(false);
        },
        onError: (err) => toastError(err),
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Create security group</DialogTitle>
          <DialogDescription>
            Groups live inside a VPC. Floci accepts any name — real AWS reserves names like{" "}
            <span className="font-mono">default</span>.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="flex flex-col gap-3"
        >
          <div className="flex flex-col gap-1.5">
            <label className="text-[12.5px] font-medium text-[color:var(--text-1)]">
              Name
            </label>
            <Input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="web-tier"
              className="font-mono"
              aria-invalid={!NAME_RE.test(name) && name.length > 0}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-[12.5px] font-medium text-[color:var(--text-1)]">
              Description
            </label>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="HTTP/HTTPS from the internet"
              aria-invalid={description.trim().length === 0 && description.length > 0}
            />
            <p className="text-[11.5px] leading-[1.4] text-[color:var(--text-muted)]">
              Required by AWS. Floci enforces non-empty, no character restrictions.
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-[12.5px] font-medium text-[color:var(--text-1)]">
              VPC
            </label>
            <DropdownMenu>
              <DropdownMenuTrigger className="inline-flex h-9 items-center justify-between rounded-[7px] border border-[color:var(--border)] bg-[color:var(--surface)] px-2.5 text-[13px] text-[color:var(--text)] outline-none focus:border-[color:var(--accent)]">
                <span className="font-mono">{vpcId || "Pick a VPC…"}</span>
                <ChevronDown className="size-3.5 text-[color:var(--text-muted)]" />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                className="max-h-[280px] min-w-[var(--anchor-width)] overflow-y-auto"
              >
                <DropdownMenuRadioGroup value={vpcId} onValueChange={setVpcId}>
                  {(vpcs ?? []).map((v) => (
                    <DropdownMenuRadioItem key={v.id} value={v.id}>
                      <span className="font-mono">{v.id}</span>
                      {v.name && (
                        <span className="ml-2 text-[color:var(--text-muted)]">{v.name}</span>
                      )}
                      {v.isDefault && (
                        <span className="ml-auto rounded-[4px] border border-[color:var(--accent-soft-border)] bg-[color:var(--accent-soft)] px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.04em] text-[color:var(--accent-text)]">
                          default
                        </span>
                      )}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </form>
        <DialogFooter className="!bg-transparent sm:items-center">
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={isPending}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!valid || isPending}>
            <Plus className="size-3.5" />
            {isPending ? "Creating…" : "Create group"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
