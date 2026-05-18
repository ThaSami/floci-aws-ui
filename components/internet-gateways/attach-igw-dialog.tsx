"use client";

import { useState } from "react";
import { Cable, ChevronDown } from "lucide-react";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAttachInternetGateway, useInternetGateways } from "@/lib/hooks/use-internet-gateways";
import { useVpcs } from "@/lib/hooks/use-vpcs";
import { toastError } from "@/lib/errors";
import { toast } from "sonner";

export function AttachIgwDialog({
  igwId,
  open,
  onOpenChange,
}: {
  igwId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { data: allVpcs } = useVpcs();
  const { data: allIgws } = useInternetGateways();
  const [selectedVpcId, setSelectedVpcId] = useState("");
  const attach = useAttachInternetGateway();

  // Filter VPCs that don't already have an IGW attached (exclude current IGW)
  const vpcsWithIgw = new Set(
    (allIgws ?? [])
      .filter((igw) => igw.attachedVpcId && igw.id !== igwId)
      .map((igw) => igw.attachedVpcId!),
  );
  const availableVpcs = (allVpcs ?? []).filter((v) => !vpcsWithIgw.has(v.id));

  const selectedVpc = availableVpcs.find((v) => v.id === selectedVpcId);

  const submit = () => {
    if (!selectedVpcId) return;
    attach.mutate(
      { igwId, vpcId: selectedVpcId },
      {
        onSuccess: () => {
          toast.success("Internet gateway attached", {
            description: `${igwId} → ${selectedVpcId}`,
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
          <DialogTitle>Attach to VPC</DialogTitle>
          <DialogDescription>
            Only VPCs without an existing internet gateway attachment are
            shown. AWS limits one IGW per VPC; Floci stores the attachment
            regardless.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-1.5">
          <label className="text-[12.5px] font-medium text-[color:var(--text-1)]">
            VPC
          </label>
          {availableVpcs.length === 0 ? (
            <p className="text-[12px] text-[color:var(--text-muted)]">
              All VPCs already have an internet gateway attached. Create a new
              VPC or detach an existing IGW first.
            </p>
          ) : (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button variant="outline" className="w-full justify-between font-mono text-[13px]">
                    {selectedVpc ? (
                      <span className="truncate">
                        {selectedVpc.id}
                        {selectedVpc.name ? ` (${selectedVpc.name})` : ""}
                      </span>
                    ) : (
                      <span className="text-[color:var(--text-faint)]">Select a VPC…</span>
                    )}
                    <ChevronDown className="ml-2 size-3.5 shrink-0 opacity-50" />
                  </Button>
                }
              />
              <DropdownMenuContent className="max-h-[260px] w-[--radix-dropdown-menu-trigger-width]">
                <DropdownMenuRadioGroup
                  value={selectedVpcId}
                  onValueChange={setSelectedVpcId}
                >
                  {availableVpcs.map((v) => (
                    <DropdownMenuRadioItem
                      key={v.id}
                      value={v.id}
                      className="font-mono text-[12.5px]"
                    >
                      {v.id}
                      {v.name ? ` (${v.name})` : ""}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
        <DialogFooter className="!bg-transparent">
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={attach.isPending}>
            Cancel
          </Button>
          <Button
            onClick={submit}
            disabled={!selectedVpcId || attach.isPending || availableVpcs.length === 0}
          >
            <Cable className="size-3.5" />
            {attach.isPending ? "Attaching…" : "Attach"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
