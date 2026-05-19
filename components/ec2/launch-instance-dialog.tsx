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
import { useLaunchInstance } from "@/lib/hooks/use-instances";
import { useImages } from "@/lib/hooks/use-instances";
import { useSecurityGroups } from "@/lib/hooks/use-instances";
import { AMI_CATALOG, EC2_INSTANCE_TYPES, type EC2InstanceType } from "@/lib/ec2/catalog";
import { toastError } from "@/lib/errors";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

export function LaunchInstanceDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [amiId, setAmiId] = useState(AMI_CATALOG[0].id);
  const [instanceType, setInstanceType] = useState<EC2InstanceType>(EC2_INSTANCE_TYPES[0]);
  const [securityGroupId, setSecurityGroupId] = useState("");
  const [keyName, setKeyName] = useState("");
  const [userData, setUserData] = useState("");

  const { mutate, isPending } = useLaunchInstance();
  const { data: images } = useImages();
  const { data: securityGroups } = useSecurityGroups();

  // Pre-select the `default` security group once SGs load — but only if the
  // user hasn't already picked one. Matches the AWS Console's "launch
  // instance" defaulting.
  useEffect(() => {
    if (securityGroupId || !securityGroups) return;
    const defaultSg = securityGroups.find(
      (sg) => sg.name === "default" || sg.id === "sg-default",
    );
    // eslint-disable-next-line react-hooks/set-state-in-effect -- legit: first-fill from async data
    if (defaultSg) setSecurityGroupId(defaultSg.id);
  }, [securityGroups, securityGroupId]);

  const valid = name.trim().length > 0;

  const submit = () => {
    if (!valid) return;
    mutate(
      {
        name: name.trim(),
        amiId,
        instanceType,
        securityGroupId: securityGroupId || undefined,
        keyName: keyName || undefined,
        userData: userData || undefined,
      },
      {
        onSuccess: (id) => {
          toast.success("Instance launched", { description: `${id} is pending.` });
          onOpenChange(false);
          router.push(`/ec2?instance=${encodeURIComponent(id)}`);
        },
        onError: (err) => toastError(err),
      },
    );
  };

  const amiOptions = images ?? AMI_CATALOG.map((a) => ({ id: a.id, label: a.label }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent key={String(open)} className="max-w-[520px]">
        <DialogHeader>
          <DialogTitle>Launch instance</DialogTitle>
          <DialogDescription>
            Creates a real Docker container backed by one of Floci&apos;s 6 built-in AMIs.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="flex flex-col gap-3 max-w-full overflow-hidden"
        >
          {/* Name */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[12.5px] font-medium text-[color:var(--text-1)]">
              Name tag
            </label>
            <Input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="web-server-01"
              className="font-mono"
            />
          </div>

          {/* AMI */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[12.5px] font-medium text-[color:var(--text-1)]">
              Amazon Machine Image (AMI)
            </label>
            <select
              value={amiId}
              onChange={(e) => setAmiId(e.target.value)}
              className="h-9 rounded-[6px] border border-[color:var(--border)] bg-[color:var(--surface)] px-2.5 text-[13px] text-[color:var(--text)] outline-none focus:border-[color:var(--border-strong)]"
            >
              {amiOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label} ({opt.id})
                </option>
              ))}
            </select>
            <p className="text-[11.5px] leading-[1.4] text-[color:var(--text-muted)]">
              Floci only recognises these 6 AMI IDs. Unknown IDs silently default to Amazon Linux 2023.
            </p>
          </div>

          {/* Instance type */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[12.5px] font-medium text-[color:var(--text-1)]">
              Instance type
            </label>
            <select
              value={instanceType}
              onChange={(e) => setInstanceType(e.target.value as EC2InstanceType)}
              className="h-9 rounded-[6px] border border-[color:var(--border)] bg-[color:var(--surface)] px-2.5 text-[13px] text-[color:var(--text)] outline-none focus:border-[color:var(--border-strong)]"
            >
              {EC2_INSTANCE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <p className="text-[11.5px] leading-[1.4] text-[color:var(--text-muted)]">
              Types are cosmetic in Floci — no CPU/memory limits are enforced.
            </p>
          </div>

          {/* Security group */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[12.5px] font-medium text-[color:var(--text-1)]">
              Security group
            </label>
            <select
              value={securityGroupId}
              onChange={(e) => setSecurityGroupId(e.target.value)}
              className="h-9 rounded-[6px] border border-[color:var(--border)] bg-[color:var(--surface)] px-2.5 text-[13px] text-[color:var(--text)] outline-none focus:border-[color:var(--border-strong)]"
            >
              <option value="">(none)</option>
              {securityGroups?.map((sg) => (
                <option key={sg.id} value={sg.id}>
                  {sg.name} ({sg.id})
                </option>
              ))}
            </select>
          </div>

          {/* Key pair */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[12.5px] font-medium text-[color:var(--text-1)]">
              Key pair name (optional)
            </label>
            <Input
              value={keyName}
              onChange={(e) => setKeyName(e.target.value)}
              placeholder="my-key"
            />
          </div>

          {/* User data */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[12.5px] font-medium text-[color:var(--text-1)]">
              User data (optional)
            </label>
            <textarea
              value={userData}
              onChange={(e) => setUserData(e.target.value)}
              placeholder="#!/bin/bash&#10;echo 'Hello from user data'"
              rows={4}
              className="rounded-[6px] border border-[color:var(--border)] bg-[color:var(--surface)] px-2.5 py-2 text-[13px] text-[color:var(--text)] outline-none font-mono placeholder:text-[color:var(--text-faint)] focus:border-[color:var(--border-strong)] resize-none"
            />
            <p className="text-[11.5px] leading-[1.4] text-[color:var(--text-muted)]">
              Floci base64-encodes this, writes it to /tmp/user-data.sh, and runs it with sh.
            </p>
          </div>
        </form>
        <DialogFooter className="!bg-transparent sm:items-center">
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={isPending}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!valid || isPending}>
            <Plus className="size-3.5" />
            {isPending ? "Launching…" : "Launch instance"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
