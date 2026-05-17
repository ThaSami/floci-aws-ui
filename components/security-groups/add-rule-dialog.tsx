"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronDown, Plus, Shield } from "lucide-react";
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
  useAuthorizeRule,
  type AuthorizeInput,
} from "@/lib/hooks/use-sg-rules";
import { useSecurityGroups } from "@/lib/hooks/use-security-groups";
import { toastError } from "@/lib/errors";
import type { RuleDirection } from "@/lib/hooks/use-security-group-detail";
import type { IpPermission } from "@aws-sdk/client-ec2";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type Protocol = "tcp" | "udp" | "icmp" | "icmpv6" | "-1";
type SourceKind = "cidr" | "sg";

const COMMON_PORTS: Record<string, number> = {
  HTTP: 80,
  HTTPS: 443,
  SSH: 22,
  Postgres: 5432,
  MySQL: 3306,
  Redis: 6379,
};

const CIDR_RE = /^(([0-9]{1,3}\.){3}[0-9]{1,3}\/(3[0-2]|[12]?[0-9])|([0-9a-fA-F:]+)\/(12[0-8]|1[01][0-9]|[0-9]{1,2}))$/;

const PROTOCOL_LABELS: Record<Protocol, string> = {
  tcp: "TCP",
  udp: "UDP",
  icmp: "ICMP",
  icmpv6: "ICMPv6",
  "-1": "All traffic",
};

export function AddRuleDialog({
  open,
  onOpenChange,
  direction,
  groupId,
  vpcId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  direction: RuleDirection;
  groupId: string;
  vpcId: string;
}) {
  const [protocol, setProtocol] = useState<Protocol>("tcp");
  const [fromPort, setFromPort] = useState("443");
  const [toPort, setToPort] = useState("443");
  const [sourceKind, setSourceKind] = useState<SourceKind>("cidr");
  const [cidr, setCidr] = useState("0.0.0.0/0");
  const [sourceSg, setSourceSg] = useState("");
  const [description, setDescription] = useState("");
  const { data: allGroups } = useSecurityGroups();
  const { mutate, isPending } = useAuthorizeRule();

  useEffect(() => {
    if (open) {
      setProtocol("tcp");
      setFromPort("443");
      setToPort("443");
      setSourceKind("cidr");
      setCidr("0.0.0.0/0");
      setSourceSg("");
      setDescription("");
    }
  }, [open]);

  const sgChoices = useMemo(
    () => (allGroups ?? []).filter((g) => g.vpcId === vpcId && g.id !== groupId),
    [allGroups, vpcId, groupId],
  );

  const portsRequired = protocol === "tcp" || protocol === "udp";
  const portsHidden = protocol === "-1";
  const portsAllForIcmp = protocol === "icmp" || protocol === "icmpv6";

  const fromN = portsRequired ? Number(fromPort) : portsAllForIcmp ? -1 : undefined;
  const toN = portsRequired ? Number(toPort) : portsAllForIcmp ? -1 : undefined;

  const validPorts = portsHidden
    ? true
    : portsAllForIcmp
      ? true
      : Number.isInteger(fromN) &&
        Number.isInteger(toN) &&
        (fromN as number) >= 0 &&
        (toN as number) <= 65535 &&
        (fromN as number) <= (toN as number);

  const validSource =
    sourceKind === "cidr" ? CIDR_RE.test(cidr) : sourceSg.startsWith("sg-");

  const valid = validPorts && validSource && !!groupId;

  const buildPermission = (): IpPermission => {
    const base: IpPermission = {
      IpProtocol: protocol,
      ...(portsHidden
        ? {}
        : { FromPort: fromN as number, ToPort: toN as number }),
    };
    if (sourceKind === "cidr") {
      const isV6 = cidr.includes(":");
      return {
        ...base,
        ...(isV6
          ? {
              Ipv6Ranges: [
                {
                  CidrIpv6: cidr,
                  ...(description ? { Description: description } : {}),
                },
              ],
            }
          : {
              IpRanges: [
                {
                  CidrIp: cidr,
                  ...(description ? { Description: description } : {}),
                },
              ],
            }),
      };
    }
    return {
      ...base,
      UserIdGroupPairs: [
        {
          GroupId: sourceSg,
          ...(description ? { Description: description } : {}),
        },
      ],
    };
  };

  const submit = () => {
    if (!valid) return;
    const input: AuthorizeInput = {
      groupId,
      direction,
      permission: buildPermission(),
    };
    mutate(input, {
      onSuccess: () => {
        toast.success(`${direction === "inbound" ? "Inbound" : "Outbound"} rule added`, {
          description: portsHidden ? "All traffic" : `${PROTOCOL_LABELS[protocol]} ${fromPort}${toPort !== fromPort ? `-${toPort}` : ""}`,
        });
        onOpenChange(false);
      },
      onError: (err) => toastError(err),
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[540px]">
        <DialogHeader>
          <DialogTitle>
            Add {direction === "inbound" ? "inbound" : "outbound"} rule
          </DialogTitle>
          <DialogDescription>
            Floci stores the rule but does not enforce it at the network level. It&apos;ll
            show up in <span className="font-mono">DescribeSecurityGroups</span> immediately.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="flex flex-col gap-3.5"
        >
          {/* Protocol picker */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[12.5px] font-medium text-[color:var(--text-1)]">
              Protocol
            </label>
            <DropdownMenu>
              <DropdownMenuTrigger className="inline-flex h-9 items-center justify-between rounded-[7px] border border-[color:var(--border)] bg-[color:var(--surface)] px-2.5 text-[13px] text-[color:var(--text)] outline-none focus:border-[color:var(--accent)]">
                <span>{PROTOCOL_LABELS[protocol]}</span>
                <ChevronDown className="size-3.5 text-[color:var(--text-muted)]" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="min-w-[200px]">
                <DropdownMenuRadioGroup
                  value={protocol}
                  onValueChange={(v) => setProtocol(v as Protocol)}
                >
                  {(["tcp", "udp", "icmp", "icmpv6", "-1"] as const).map((p) => (
                    <DropdownMenuRadioItem key={p} value={p}>
                      {PROTOCOL_LABELS[p]}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Port range — TCP/UDP only */}
          {portsRequired && (
            <div className="flex flex-col gap-1.5">
              <label className="text-[12.5px] font-medium text-[color:var(--text-1)]">
                Port range
              </label>
              <div className="grid grid-cols-2 gap-2">
                <Input
                  type="number"
                  min={0}
                  max={65535}
                  value={fromPort}
                  onChange={(e) => {
                    setFromPort(e.target.value);
                    // Auto-fill toPort if user types a single port
                    if (toPort === fromPort) setToPort(e.target.value);
                  }}
                  placeholder="From"
                  className="font-mono"
                  aria-invalid={!validPorts}
                />
                <Input
                  type="number"
                  min={0}
                  max={65535}
                  value={toPort}
                  onChange={(e) => setToPort(e.target.value)}
                  placeholder="To"
                  className="font-mono"
                  aria-invalid={!validPorts}
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(COMMON_PORTS).map(([label, port]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => {
                      setFromPort(String(port));
                      setToPort(String(port));
                    }}
                    className="rounded-[5px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] px-2 py-0.5 text-[11.5px] text-[color:var(--text-muted)] transition-colors hover:border-[color:var(--accent-soft-border)] hover:text-[color:var(--accent-text)]"
                  >
                    {label}{" "}
                    <span className="font-mono text-[color:var(--text-faint)]">{port}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {portsAllForIcmp && (
            <div className="text-[12px] text-[color:var(--text-muted)]">
              {PROTOCOL_LABELS[protocol]} type and code defaulted to <span className="font-mono">all</span>.
              For granular ICMP type/code, use the CLI.
            </div>
          )}

          {/* Source type tabs */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[12.5px] font-medium text-[color:var(--text-1)]">
              {direction === "inbound" ? "Source" : "Destination"}
            </label>
            <div
              role="radiogroup"
              aria-label="Source type"
              className="inline-flex h-8 items-center rounded-[7px] border border-[color:var(--border-soft)] bg-[color:var(--surface-3)] p-0.5"
            >
              {(
                [
                  { value: "cidr" as const, label: "CIDR (IPv4 / IPv6)" },
                  { value: "sg" as const, label: "Security group" },
                ] as const
              ).map((o) => (
                <button
                  key={o.value}
                  type="button"
                  role="radio"
                  aria-checked={sourceKind === o.value}
                  onClick={() => setSourceKind(o.value)}
                  className={cn(
                    "inline-flex h-6 items-center rounded-[5px] px-2.5 text-[12px] font-medium transition-colors",
                    sourceKind === o.value
                      ? "bg-[color:var(--elevated)] text-[color:var(--text)] shadow-[var(--shadow-1)]"
                      : "text-[color:var(--text-muted)] hover:text-[color:var(--text-1)]",
                  )}
                >
                  {o.label}
                </button>
              ))}
            </div>

            {sourceKind === "cidr" ? (
              <>
                <Input
                  value={cidr}
                  onChange={(e) => setCidr(e.target.value)}
                  placeholder="0.0.0.0/0"
                  className="font-mono"
                  aria-invalid={!validSource && cidr.length > 0}
                />
                {cidr === "0.0.0.0/0" || cidr === "::/0" ? (
                  <p className="rounded-[6px] border border-[color:color-mix(in_oklab,var(--warn)_25%,var(--border))] bg-[color:var(--warn-soft)] px-2 py-1.5 text-[11.5px] leading-[1.4] text-[color:color-mix(in_oklab,var(--warn)_60%,var(--text))]">
                    This rule is open to the internet. In real AWS, that means anywhere.
                    Floci doesn&apos;t enforce it — but real-world consumers will.
                  </p>
                ) : (
                  <p className="text-[11.5px] leading-[1.4] text-[color:var(--text-muted)]">
                    IPv4 or IPv6 in CIDR notation. <span className="font-mono">0.0.0.0/0</span>{" "}
                    matches all v4 addresses; <span className="font-mono">::/0</span> all v6.
                  </p>
                )}
              </>
            ) : sgChoices.length === 0 ? (
              <div className="rounded-[6px] border border-dashed border-[color:var(--border-soft)] bg-[color:var(--bg-sunken)] px-3 py-3 text-[12px] text-[color:var(--text-muted)]">
                No other groups in <span className="font-mono">{vpcId || "this VPC"}</span> yet.
              </div>
            ) : (
              <DropdownMenu>
                <DropdownMenuTrigger className="inline-flex h-9 items-center justify-between rounded-[7px] border border-[color:var(--border)] bg-[color:var(--surface)] px-2.5 text-[13px] text-[color:var(--text)] outline-none focus:border-[color:var(--accent)]">
                  <span className="inline-flex items-center gap-1.5">
                    {sourceSg ? (
                      <>
                        <Shield className="size-3.5 text-[color:var(--accent)]" />
                        <span className="font-mono">{sourceSg}</span>
                      </>
                    ) : (
                      <span className="text-[color:var(--text-muted)]">Pick a group…</span>
                    )}
                  </span>
                  <ChevronDown className="size-3.5 text-[color:var(--text-muted)]" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="max-h-[280px] overflow-y-auto">
                  <DropdownMenuRadioGroup
                    value={sourceSg}
                    onValueChange={setSourceSg}
                  >
                    {sgChoices.map((g) => (
                      <DropdownMenuRadioItem key={g.id} value={g.id}>
                        <span className="font-mono">{g.id}</span>
                        <span className="ml-2 text-[color:var(--text-muted)]">{g.name}</span>
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[12.5px] font-medium text-[color:var(--text-1)]">
              Description (optional)
            </label>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="HTTPS from CDN"
              maxLength={255}
            />
          </div>
        </form>

        <DialogFooter className="!bg-transparent sm:items-center">
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={isPending}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!valid || isPending}>
            <Plus className="size-3.5" />
            {isPending ? "Adding…" : "Add rule"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
