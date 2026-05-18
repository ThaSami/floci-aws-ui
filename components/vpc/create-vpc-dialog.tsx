"use client";

import { useEffect, useState } from "react";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ChevronDown } from "lucide-react";
import { useCreateVpc } from "@/lib/hooks/use-vpcs";
import { toastError } from "@/lib/errors";
import { toast } from "sonner";

const CIDR_RE = /^([0-9]{1,3}\.){3}[0-9]{1,3}\/(1[6-9]|2[0-8])$/;

export function CreateVpcDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [cidr, setCidr] = useState("10.0.0.0/16");
  const [name, setName] = useState("");
  const [tenancy, setTenancy] = useState<"default" | "dedicated">("default");
  const { mutate, isPending } = useCreateVpc();

  useEffect(() => {
    if (open) {
      setCidr("10.0.0.0/16");
      setName("");
      setTenancy("default");
    }
  }, [open]);

  const validCidr = CIDR_RE.test(cidr);

  const submit = () => {
    if (!validCidr) return;
    mutate(
      { cidr, tenancy, name: name.trim() || undefined },
      {
        onSuccess: ({ id }) => {
          toast.success("VPC created", {
            description: id ? `${id} (${cidr})` : cidr,
          });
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
          <DialogTitle>Create VPC</DialogTitle>
          <DialogDescription>
            Floci stores VPCs as API metadata. Pick any CIDR — it doesn&apos;t affect
            container networking.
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
              IPv4 CIDR
            </label>
            <Input
              autoFocus
              value={cidr}
              onChange={(e) => setCidr(e.target.value)}
              placeholder="10.0.0.0/16"
              className="font-mono"
              aria-invalid={!validCidr && cidr.length > 0}
            />
            <p className="text-[11.5px] leading-[1.4] text-[color:var(--text-muted)]">
              AWS allows /16 through /28. Floci is forgiving — but staying in range keeps real
              VPC code happy.
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-[12.5px] font-medium text-[color:var(--text-1)]">
              Name tag (optional)
            </label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="web-tier-vpc"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-[12.5px] font-medium text-[color:var(--text-1)]">
              Tenancy
            </label>
            <DropdownMenu>
              <DropdownMenuTrigger className="inline-flex h-9 items-center justify-between rounded-[7px] border border-[color:var(--border)] bg-[color:var(--surface)] px-2.5 text-[13px] text-[color:var(--text)] outline-none focus:border-[color:var(--accent)]">
                <span className="font-mono">{tenancy}</span>
                <ChevronDown className="size-3.5 text-[color:var(--text-muted)]" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="min-w-[200px]">
                <DropdownMenuRadioGroup
                  value={tenancy}
                  onValueChange={(v) => setTenancy(v as "default" | "dedicated")}
                >
                  <DropdownMenuRadioItem value="default">default</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="dedicated">dedicated</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </form>
        <DialogFooter className="!bg-transparent sm:items-center">
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={isPending}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!validCidr || isPending}>
            <Plus className="size-3.5" />
            {isPending ? "Creating…" : "Create VPC"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
