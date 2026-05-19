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
import {
  useAssociateRouteTable,
  useDisassociateRouteTable,
} from "@/lib/hooks/use-rt-mutations";
import { useVpcDetail } from "@/lib/hooks/use-vpc-detail";
import { toastError } from "@/lib/errors";
import { toast } from "sonner";

export function AssociateSubnetDialog({
  routeTableId,
  vpcId,
  currentAssociations,
  open,
  onOpenChange,
}: {
  routeTableId: string;
  vpcId: string;
  currentAssociations: { id: string; subnetId: string; isMain: boolean }[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { data: vpcDetail } = useVpcDetail(vpcId);
  const [selectedSubnetId, setSelectedSubnetId] = useState("");
  const associate = useAssociateRouteTable();
  const disassociate = useDisassociateRouteTable();

  // Subnets that aren't already explicitly associated to *any* RT
  const explicitlyAssociated = new Set(
    currentAssociations.filter((a) => !a.isMain).map((a) => a.subnetId),
  );
  const availableSubnets = (vpcDetail?.subnets ?? []).filter(
    (s) => !explicitlyAssociated.has(s.id),
  );
  const selectedSubnet = availableSubnets.find((s) => s.id === selectedSubnetId);

  const submit = () => {
    if (!selectedSubnetId) return;
    associate.mutate(
      { routeTableId, subnetId: selectedSubnetId },
      {
        onSuccess: () => {
          toast.success("Subnet associated", {
            description: `${selectedSubnetId} → ${routeTableId}`,
          });
          onOpenChange(false);
        },
        onError: (err) => {
          // Handle AlreadyAssociated → chain disassociate
          const e = err as { Code?: string; name?: string };
          const code = e?.Code ?? e?.name ?? "";
          if (
            code === "Resource.AlreadyAssociated" ||
            code === "Resource.AlreadyAssociated"
          ) {
            // Find which RT currently has this subnet
            const existingAssoc = currentAssociations.find(
              (a) => a.subnetId === selectedSubnetId && !a.isMain,
            );
            if (existingAssoc) {
              toast.error("Subnet already associated", {
                description: `Disassociating from previous table first…`,
              });
              disassociate.mutate(
                { associationId: existingAssoc.id },
                {
                  onSuccess: () => {
                    associate.mutate(
                      { routeTableId, subnetId: selectedSubnetId },
                      {
                        onSuccess: () => {
                          toast.success("Subnet re-associated", {
                            description: `${selectedSubnetId} → ${routeTableId}`,
                          });
                          onOpenChange(false);
                        },
                        onError: (err2) => toastError(err2),
                      },
                    );
                  },
                  onError: (err2) => toastError(err2),
                },
              );
            } else {
              toastError(err);
            }
          } else {
            toastError(err);
          }
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent key={String(open)} className="max-w-[460px]">
        <DialogHeader>
          <DialogTitle>Associate Subnet</DialogTitle>
          <DialogDescription>
            Explicitly associate a subnet to this route table. Subnets without an explicit
            association fall through to the VPC&apos;s Main route table.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-1.5">
          <label className="text-[12.5px] font-medium text-[color:var(--text-1)]">
            Subnet
          </label>
          {availableSubnets.length === 0 ? (
            <p className="text-[12px] text-[color:var(--text-muted)]">
              All subnets in this VPC already have an explicit association.
            </p>
          ) : (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button variant="outline" className="w-full justify-between font-mono text-[13px]">
                    {selectedSubnet ? (
                      <span className="truncate">
                        {selectedSubnet.id} ({selectedSubnet.cidr})
                      </span>
                    ) : (
                      <span className="text-[color:var(--text-faint)]">Select a subnet…</span>
                    )}
                    <ChevronDown className="ml-2 size-3.5 shrink-0 opacity-50" />
                  </Button>
                }
              />
              <DropdownMenuContent className="max-h-[260px] w-[--radix-dropdown-menu-trigger-width]">
                <DropdownMenuRadioGroup
                  value={selectedSubnetId}
                  onValueChange={setSelectedSubnetId}
                >
                  {availableSubnets.map((s) => (
                    <DropdownMenuRadioItem
                      key={s.id}
                      value={s.id}
                      className="font-mono text-[12.5px]"
                    >
                      {s.id} ({s.cidr}, {s.availabilityZone})
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
        <DialogFooter className="!bg-transparent">
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={associate.isPending}>
            Cancel
          </Button>
          <Button
            onClick={submit}
            disabled={!selectedSubnetId || associate.isPending || availableSubnets.length === 0}
          >
            <Cable className="size-3.5" />
            {associate.isPending ? "Associating…" : "Associate"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
