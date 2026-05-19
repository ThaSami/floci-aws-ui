"use client";

import { useState, useEffect } from "react";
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
import { useCreateRoute } from "@/lib/hooks/use-rt-mutations";
import { useInternetGateways } from "@/lib/hooks/use-internet-gateways";
import { useInstances } from "@/lib/hooks/use-instances";
import { useNetworkInterfaces } from "@/lib/hooks/use-network-interfaces";
import { parseIpv4Cidr } from "@/lib/floci/cidr";
import { toastError } from "@/lib/errors";
import { toast } from "sonner";

type TargetKind = "igw" | "instance" | "eni";

const TARGET_TABS: { kind: TargetKind; label: string }[] = [
  { kind: "igw", label: "Internet Gateway" },
  { kind: "instance", label: "Instance" },
  { kind: "eni", label: "Network Interface" },
];

export function AddRouteDialog({
  routeTableId,
  vpcId,
  open,
  onOpenChange,
}: {
  routeTableId: string;
  vpcId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [targetKind, setTargetKind] = useState<TargetKind>("igw");
  const [destinationCidr, setDestinationCidr] = useState("0.0.0.0/0");
  const [targetId, setTargetId] = useState("");
  const createRoute = useCreateRoute();

  // Lazy-init pattern — only fetch when dialog opens
  const { data: igws } = useInternetGateways(vpcId);
  const { data: instances } = useInstances(false);
  const { data: enis } = useNetworkInterfaces(vpcId);

  // Filter instances to those in the same VPC
  const vpcInstances = (instances ?? []).filter((i) => i.vpcId === vpcId);

  const [validCidr, setValidCidr] = useState(true);
  useEffect(() => {
    if (destinationCidr.length === 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setValidCidr(true);
      return;
    }
    setValidCidr(!!parseIpv4Cidr(destinationCidr));
  }, [destinationCidr]);

  const targets = targetKind === "igw"
    ? (igws ?? []).map((igw) => ({ id: igw.id, label: igw.name ? `${igw.id} (${igw.name})` : igw.id }))
    : targetKind === "instance"
      ? vpcInstances.map((i) => ({ id: i.id, label: i.name ? `${i.id} (${i.name})` : i.id }))
      : (enis ?? []).map((e) => ({ id: e.id, label: e.name ? `${e.id} (${e.name})` : e.id }));

  const selectedTarget = targets.find((t) => t.id === targetId);

  const canSubmit = validCidr && destinationCidr.length > 0 && targetId.length > 0 && !createRoute.isPending;

  const submit = () => {
    if (!canSubmit) return;
    createRoute.mutate(
      { routeTableId, destinationCidr, targetKind, targetId },
      {
        onSuccess: () => {
          toast.success("Route added", {
            description: `${destinationCidr} → ${targetId}`,
          });
          onOpenChange(false);
        },
        onError: (err) => toastError(err),
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent key={String(open)} className="max-w-[520px]">
        <DialogHeader>
          <DialogTitle>Add Route</DialogTitle>
          <DialogDescription>
            Add an explicit route to this table. Floci stores routes faithfully but does not
            enforce them — Docker bridge networking ignores route tables.
          </DialogDescription>
        </DialogHeader>

        {/* Target-type tabs */}
        <div className="flex gap-1 rounded-[8px] border border-[color:var(--border-soft)] bg-[color:var(--surface-2)] p-1">
          {TARGET_TABS.map((tab) => (
            <button
              key={tab.kind}
              type="button"
              onClick={() => {
                setTargetKind(tab.kind);
                setTargetId("");
              }}
              className={`flex-1 rounded-[6px] px-3 py-1.5 text-[12px] font-medium transition-colors ${
                targetKind === tab.kind
                  ? "bg-[color:var(--surface)] text-[color:var(--text)] shadow-sm"
                  : "text-[color:var(--text-muted)] hover:text-[color:var(--text-1)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="flex flex-col gap-1.5"
        >
          {/* Destination CIDR */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[12.5px] font-medium text-[color:var(--text-1)]">
              Destination CIDR
            </label>
            <Input
              value={destinationCidr}
              onChange={(e) => setDestinationCidr(e.target.value)}
              placeholder="0.0.0.0/0"
              className={`font-mono ${!validCidr && destinationCidr.length > 0 ? "border-[color:var(--err)]" : ""}`}
              aria-invalid={!validCidr && destinationCidr.length > 0}
            />
            {!validCidr && destinationCidr.length > 0 && (
              <p className="text-[11px] text-[color:var(--err)]">
                Invalid IPv4 CIDR format
              </p>
            )}
          </div>

          {/* Target picker */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[12.5px] font-medium text-[color:var(--text-1)]">
              Target
            </label>
            {targets.length === 0 ? (
              <p className="text-[12px] text-[color:var(--text-muted)]">
                No {targetKind === "igw" ? "internet gateways" : targetKind === "instance" ? "instances" : "network interfaces"}{" "}
                found {targetKind === "igw" ? "attached to this VPC" : "in this VPC"}.
                {targetKind === "igw" && " Create and attach an IGW first."}
              </p>
            ) : (
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button variant="outline" className="w-full justify-between font-mono text-[13px]">
                      {selectedTarget ? (
                        <span className="truncate">{selectedTarget.label}</span>
                      ) : (
                        <span className="text-[color:var(--text-faint)]">Select target…</span>
                      )}
                      <ChevronDown className="ml-2 size-3.5 shrink-0 opacity-50" />
                    </Button>
                  }
                />
                <DropdownMenuContent className="max-h-[260px] w-[--radix-dropdown-menu-trigger-width]">
                  <DropdownMenuRadioGroup value={targetId} onValueChange={setTargetId}>
                    {targets.map((t) => (
                      <DropdownMenuRadioItem key={t.id} value={t.id} className="font-mono text-[12.5px]">
                        {t.label}
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </form>

        <DialogFooter className="!bg-transparent">
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={createRoute.isPending}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!canSubmit}>
            <Plus className="size-3.5" />
            {createRoute.isPending ? "Adding…" : "Add Route"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
