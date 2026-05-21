"use client";

import { useState } from "react";
import { Plus, ChevronDown } from "lucide-react";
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
import { useCreateRouteTable } from "@/lib/hooks/use-route-tables";
import { useVpcs } from "@/lib/hooks/use-vpcs";
import { toastError } from "@/lib/errors";
import { toast } from "sonner";

export function CreateRtDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { data: allVpcs } = useVpcs();
  const [selectedVpcId, setSelectedVpcId] = useState("");
  const [name, setName] = useState("");
  const { mutate, isPending } = useCreateRouteTable();

  const vpcs = allVpcs ?? [];
  const selectedVpc = vpcs.find((v) => v.id === selectedVpcId);

  const submit = () => {
    if (!selectedVpcId) return;
    mutate(
      { vpcId: selectedVpcId, name: name.trim() || undefined },
      {
        onSuccess: ({ id }) => {
          toast.success("Route table created", {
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
          <DialogTitle>Create Route Table</DialogTitle>
          <DialogDescription>
            Route tables belong to a VPC. Every VPC already has a Main route
            table — this creates an additional custom table.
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
              VPC
            </label>
            {vpcs.length === 0 ? (
              <p className="text-[12px] text-[color:var(--text-muted)]">
                No VPCs found. Create a VPC first.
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
                    {vpcs.map((v) => (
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
          <div className="flex flex-col gap-1.5">
            <label className="text-[12.5px] font-medium text-[color:var(--text-1)]">
              Name tag (optional)
            </label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="public-routes"
            />
          </div>
        </form>
        <DialogFooter className="!bg-transparent">
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={isPending}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!selectedVpcId || isPending || vpcs.length === 0}>
            <Plus className="size-3.5" />
            {isPending ? "Creating…" : "Create"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
