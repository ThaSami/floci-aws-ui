"use client";

import { useEffect, useMemo, useState } from "react";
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
import {
  useAvailabilityZones,
  useCreateSubnet,
} from "@/lib/hooks/use-vpc-detail";
import { validateSubnetCidr, type SubnetCidrError } from "@/lib/floci/cidr";
import { toastError } from "@/lib/errors";
import { toast } from "sonner";

const ERROR_MESSAGES: Record<SubnetCidrError, string> = {
  "invalid-format": "Use IPv4 dotted-quad with a /16–/28 prefix.",
  "prefix-too-small": "AWS requires subnet prefixes /16 or smaller (i.e. ≥ /16).",
  "prefix-too-large": "AWS requires subnet prefixes /28 or larger (i.e. ≤ /28).",
  "outside-vpc": "This CIDR isn't inside the parent VPC's range.",
  "overlaps-existing": "This CIDR overlaps an existing subnet in this VPC.",
};

export function CreateSubnetDialog({
  open,
  onOpenChange,
  vpcId,
  parentCidr,
  existingSubnetCidrs,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vpcId: string;
  parentCidr: string;
  existingSubnetCidrs: string[];
}) {
  const { data: azs } = useAvailabilityZones();

  // Suggest a sensible default CIDR (parent + .N.0/24 where N is the next
  // free octet given how many subnets already exist).
  const suggested = useMemo(() => {
    const m = /^(\d+)\.(\d+)\./.exec(parentCidr);
    if (!m) return "";
    return `${m[1]}.${m[2]}.${Math.max(1, existingSubnetCidrs.length + 1)}.0/24`;
  }, [parentCidr, existingSubnetCidrs.length]);

  // Lazy initializers — these run once at first mount with the values
  // available at that moment. On subsequent opens the dialog retains whatever
  // the user (or first-mount) left, which is acceptable; we only need a
  // sensible *initial* value (the `suggested` CIDR + first AZ).
  const [cidr, setCidr] = useState(() => suggested);
  const [az, setAz] = useState(() => azs?.[0] ?? "");
  const [name, setName] = useState("");
  const [autoPublicIp, setAutoPublicIp] = useState(false);
  const { mutate, isPending } = useCreateSubnet();

  // AZ data is loaded async via TanStack Query (5-min staleTime). If the
  // dialog opens before the first DescribeAvailabilityZones returns, the
  // lazy initializer above sees `azs === undefined`; this effect fills the
  // default once the data arrives — but only if the user hasn't picked yet,
  // so we don't clobber their choice.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- legit: first-fill from async data
    if (!az && azs && azs.length > 0) setAz(azs[0]);
  }, [azs, az]);

  const cidrError =
    cidr.length > 0 ? validateSubnetCidr(cidr, parentCidr, existingSubnetCidrs) : null;
  const valid = cidr.length > 0 && cidrError === null && az.length > 0;

  const submit = () => {
    if (!valid) return;
    mutate(
      {
        vpcId,
        cidr,
        availabilityZone: az,
        name: name.trim() || undefined,
        mapPublicIpOnLaunch: autoPublicIp,
      },
      {
        onSuccess: ({ id }) => {
          toast.success("Subnet created", {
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
      <DialogContent className="max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Create subnet</DialogTitle>
          <DialogDescription>
            Subnets carve address space inside{" "}
            <span className="font-mono">{vpcId}</span> ({parentCidr}). Floci stores
            them as API metadata — Docker handles the actual networking.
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
              placeholder={suggested || "10.0.1.0/24"}
              className="font-mono"
              aria-invalid={!!cidrError}
            />
            <p
              className={
                cidrError
                  ? "text-[11.5px] leading-[1.4] text-[color:var(--err)]"
                  : "text-[11.5px] leading-[1.4] text-[color:var(--text-muted)]"
              }
            >
              {cidrError
                ? ERROR_MESSAGES[cidrError]
                : `Must sit inside ${parentCidr}. AWS requires /16 through /28.`}
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-[12.5px] font-medium text-[color:var(--text-1)]">
              Availability zone
            </label>
            <DropdownMenu>
              <DropdownMenuTrigger className="inline-flex h-9 items-center justify-between rounded-[7px] border border-[color:var(--border)] bg-[color:var(--surface)] px-2.5 text-[13px] text-[color:var(--text)] outline-none focus:border-[color:var(--accent)]">
                <span className="font-mono">{az || "Pick an AZ…"}</span>
                <ChevronDown className="size-3.5 text-[color:var(--text-muted)]" />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                className="max-h-[280px] overflow-y-auto"
              >
                <DropdownMenuRadioGroup value={az} onValueChange={setAz}>
                  {(azs ?? []).map((z) => (
                    <DropdownMenuRadioItem key={z} value={z}>
                      <span className="font-mono">{z}</span>
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-[12.5px] font-medium text-[color:var(--text-1)]">
              Name tag (optional)
            </label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="public-1a"
            />
          </div>
          <label className="mt-1 flex items-start gap-2.5 rounded-[7px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] px-2.5 py-2 text-[12.5px] text-[color:var(--text-1)]">
            <input
              type="checkbox"
              checked={autoPublicIp}
              onChange={(e) => setAutoPublicIp(e.target.checked)}
              className="mt-[3px] size-3.5 accent-[color:var(--accent)]"
            />
            <span>
              <span className="font-medium">Auto-assign public IPv4 on launch</span>
              <span className="ml-1 text-[11.5px] text-[color:var(--text-muted)]">
                (toggles MapPublicIpOnLaunch immediately after create)
              </span>
            </span>
          </label>
        </form>
        <DialogFooter className="!bg-transparent sm:items-center">
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={isPending}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!valid || isPending}>
            <Plus className="size-3.5" />
            {isPending ? "Creating…" : "Create subnet"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
