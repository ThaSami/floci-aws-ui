"use client";

import { Suspense } from "react";
import { Shield } from "lucide-react";
import { useEndpoint } from "@/components/endpoint-provider";
import { useEc2Client } from "@/lib/aws/ec2";

export default function SecurityGroupsPage() {
  return (
    <div className="fci-page mx-auto w-full max-w-[1280px]">
      <Suspense fallback={null}>
        <SecurityGroupsSurface />
      </Suspense>
    </div>
  );
}

function SecurityGroupsSurface() {
  const { displayEndpoint } = useEndpoint();
  void useEc2Client();

  return (
    <>
      <header className="flex items-start gap-4 pb-5">
        <div className="flex-1">
          <h1 className="flex items-center gap-2.5 text-[22px] font-semibold tracking-[-0.015em] text-[color:var(--text)]">
            <Shield className="size-5 text-[color:var(--accent)]" />
            Security Groups
            <span className="inline-flex items-center gap-1 rounded-[4px] border border-[color:var(--ok-soft-border)] bg-[color:var(--ok-soft)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-[color:color-mix(in_oklab,var(--ok)_55%,var(--text))]">
              <span className="size-1.5 rounded-full bg-[color:var(--ok)]" />
              Active
            </span>
          </h1>
          <p className="mt-1 max-w-[60ch] text-[13.5px] text-[color:var(--text-muted)]">
            Inbound and outbound rule sets. Floci stores rules but does not enforce them at the network level — the editor is the screenshot moment of this feature.{" "}
            <span className="font-mono text-[color:var(--text-1)]">{displayEndpoint}</span>.
          </p>
        </div>
      </header>
      <div className="rounded-[12px] border border-dashed border-[color:var(--border-soft)] bg-[color:var(--surface)] p-10 text-center text-[13px] text-[color:var(--text-muted)]">
        Security Group list ships in Phase 3.
      </div>
    </>
  );
}
