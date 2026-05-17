"use client";

import { Suspense } from "react";
import { Network } from "lucide-react";
import { useEndpoint } from "@/components/endpoint-provider";
import { useEc2Client } from "@/lib/aws/ec2";

export default function VpcPage() {
  return (
    <div className="fci-page mx-auto w-full max-w-[1280px]">
      <Suspense fallback={null}>
        <VpcSurface />
      </Suspense>
    </div>
  );
}

function VpcSurface() {
  const { displayEndpoint } = useEndpoint();
  // Holds a reference to the EC2 client so the @aws-sdk/client-ec2 chunk is
  // associated with this route — it'll be wired into list/detail hooks in
  // Phase 2. The void cast keeps the unused-variable lint quiet.
  void useEc2Client();

  return (
    <>
      <header className="flex items-start gap-4 pb-5">
        <div className="flex-1">
          <h1 className="flex items-center gap-2.5 text-[22px] font-semibold tracking-[-0.015em] text-[color:var(--text)]">
            <Network className="size-5 text-[color:var(--accent)]" />
            VPC
            <span className="inline-flex items-center gap-1 rounded-[4px] border border-[color:var(--ok-soft-border)] bg-[color:var(--ok-soft)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-[color:color-mix(in_oklab,var(--ok)_55%,var(--text))]">
              <span className="size-1.5 rounded-full bg-[color:var(--ok)]" />
              Active
            </span>
          </h1>
          <p className="mt-1 max-w-[60ch] text-[13.5px] text-[color:var(--text-muted)]">
            Virtual private clouds, subnets, route tables. Floci stores everything as API metadata — Docker handles the actual networking.{" "}
            <span className="font-mono text-[color:var(--text-1)]">{displayEndpoint}</span>.
          </p>
        </div>
      </header>
      <div className="rounded-[12px] border border-dashed border-[color:var(--border-soft)] bg-[color:var(--surface)] p-10 text-center text-[13px] text-[color:var(--text-muted)]">
        VPC list ships in Phase 2.
      </div>
    </>
  );
}
