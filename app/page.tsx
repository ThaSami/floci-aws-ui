"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Copy,
  HardDrive,
  Info,
  MessageSquare,
  Plus,
  Send,
  Server,
  Terminal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sparkline } from "@/components/dashboard/sparkline";
import { useEndpoint } from "@/components/endpoint-provider";
import { useConnectionStatus } from "@/lib/hooks/use-connection-status";
import { useInstanceCount } from "@/lib/hooks/use-instance-count";
import { ACTIVE_SERVICES } from "@/lib/services";
import { toast } from "sonner";

const ACTIVITY_FEED: Array<{ method: string; path: string; ms: number }> = [
  { method: "GET", path: "/?list-buckets", ms: 22 },
  { method: "POST", path: "/000000000000/order-events.fifo", ms: 18 },
  { method: "PUT", path: "/floci-images-dev/screenshot.png", ms: 41 },
  { method: "GET", path: "/floci-images-dev/?prefix=avatars/", ms: 17 },
  { method: "POST", path: "/000000000000/order-events.fifo", ms: 14 },
  { method: "DELETE", path: "/user-uploads-test/tmp/log-2024-08.gz", ms: 12 },
  { method: "GET", path: "/000000000000/order-events.fifo?Action=ReceiveMessage", ms: 9 },
  { method: "GET", path: "/analytics-staging-2025/?max-keys=1000", ms: 28 },
  { method: "PUT", path: "/analytics-staging-2025/events/2025-10-12.parquet", ms: 56 },
  { method: "POST", path: "/000000000000/order-events-dlq", ms: 11 },
];

const SPARK = [12, 18, 15, 22, 19, 28, 25, 34, 31, 42, 38, 55, 48, 62, 58, 71, 67, 80, 76, 92, 88];

const QUICKSTART = "docker run -p 4566:4566 floci/floci:latest";

export default function HomePage() {
  const { displayEndpoint } = useEndpoint();
  const { state, version, latencyMs } = useConnectionStatus();
  const instanceCount = useInstanceCount();
  const [reqs, setReqs] = useState(4521);

  useEffect(() => {
    const t = setInterval(() => {
      setReqs((r) => r + Math.floor(1 + Math.random() * 3));
    }, 1400);
    return () => clearInterval(t);
  }, []);

  const copyQuickstart = async () => {
    await navigator.clipboard.writeText(QUICKSTART);
    toast.success("Copied", { description: "Quickstart command copied to clipboard" });
  };

  return (
    <div className="fci-page mx-auto w-full max-w-[1280px]">
      <header className="flex items-start gap-5 pb-4">
        <div className="flex-1">
          <h1 className="text-[22px] font-semibold tracking-[-0.015em] text-[color:var(--text)]">
            Welcome back
          </h1>
          <p className="mt-1 max-w-[60ch] text-[13.5px] text-[color:var(--text-muted)]">
            Your local AWS, running on{" "}
            <span className="font-mono text-[color:var(--text-1)]">{displayEndpoint}</span>.{" "}
            <span className="tabular-nums">{ACTIVE_SERVICES.length}</span> services active,
            more on the way.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost">
            <Terminal className="size-3.5" />
            SDK snippet
          </Button>
          <Link href="/s3">
            <Button>
              <Plus className="size-3.5" />
              Create bucket
            </Button>
          </Link>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex flex-col gap-4">
          {/* Hero card — the brand moment */}
          <section className="fci-hero-bg px-6 pt-5 pb-5">
            <div className="relative z-[1] flex items-center gap-3">
              <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[color:var(--accent-text)]">
                Today
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[color:var(--ok)]">
                <span className="fci-dot" data-tone="ok" data-pulse="1" />
                Live
              </span>
            </div>
            <div className="relative z-[1] mt-3 flex items-baseline gap-2 text-[color:var(--text)]">
              <span className="font-mono text-[56px] font-semibold leading-none tracking-[-0.03em] tabular-nums">
                {reqs.toLocaleString()}
              </span>
              <span className="text-[18px] font-medium tracking-[-0.01em] text-[color:var(--text-muted)]">
                requests served
              </span>
            </div>
            <p className="relative z-[1] mt-2 max-w-[55ch] text-[13px] text-[color:var(--text-muted)]">
              Cold start <b className="font-semibold text-[color:var(--text)]">24 ms</b> · image{" "}
              <b className="font-semibold text-[color:var(--text)]">40 MB</b> ·{" "}
              <b className="font-semibold text-[color:var(--text)]">free forever</b>.
              <br />
              Floci handled every one of these locally — no cloud, no surprise bill.
            </p>
            <div className="pointer-events-none absolute right-6 top-5 hidden h-[110px] w-[220px] opacity-55 sm:block">
              <Sparkline data={SPARK} className="h-full w-full" />
            </div>
          </section>

          {/* Resource tiles */}
          <section className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            <Tile
              icon={<HardDrive className="size-3.5" />}
              label="Buckets"
              value="12"
              delta="+2 today"
              deltaTone="up"
              sub="S3 · across all regions"
              href="/s3"
            />
            <Tile
              icon={<MessageSquare className="size-3.5" />}
              label="Queues"
              value="7"
              delta="3 FIFO"
              sub="SQS · 0 in DLQ"
              href="/sqs"
            />
            <Tile
              icon={<Server className="size-3.5" />}
              label="Instances"
              value={String(instanceCount)}
              delta="EC2"
              sub="Docker-backed VMs"
              href="/ec2"
            />
            <Tile
              icon={<Send className="size-3.5" />}
              label="Messages"
              value="1,284"
              delta="23 in-flight"
              sub="last 24 h"
            />
          </section>

          {/* New to Floci? */}
          <section className="rounded-[12px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] p-5 shadow-[var(--shadow-1)]">
            <div className="flex items-center gap-2.5">
              <Info className="size-3.5 text-[color:var(--accent)]" />
              <h3 className="text-[14px] font-semibold tracking-[-0.005em] text-[color:var(--text)]">
                New to Floci?
              </h3>
              <span className="ml-auto inline-flex h-5 items-center rounded-[4px] border border-[color:var(--border-soft)] bg-[color:var(--surface-2)] px-2 text-[10.5px] font-medium uppercase tracking-[0.04em] text-[color:var(--text-muted)]">
                First-run
              </span>
            </div>
            <p className="mt-2.5 mb-3 max-w-[65ch] text-[13px] leading-[1.5] text-[color:var(--text-muted)]">
              Floci is an open-source AWS emulator you run locally — drop it into your dev loop,
              point your SDK at{" "}
              <span className="font-mono text-[color:var(--text-1)]">localhost:4566</span>, and
              your code talks to a real-ish S3, SQS, and EC2. One Docker image, no cloud account, no
              bill.
            </p>
            <div className="relative rounded-lg border border-[color:var(--border-soft)] bg-[color:var(--bg-sunken)] px-3 py-2.5 font-mono text-[12.5px] leading-[1.6] text-[color:var(--text)]">
              <Button
                variant="secondary"
                size="xs"
                onClick={copyQuickstart}
                className="absolute right-1.5 top-1.5"
              >
                <Copy className="size-3" />
                Copy
              </Button>
              <div className="text-[color:var(--text-faint)]">
                # Run Floci locally — 24 ms cold start
              </div>
              <div>
                <span className="select-none text-[color:var(--text-faint)]">$&nbsp;</span>
                {QUICKSTART}
              </div>
            </div>
          </section>

          {/* Try this next */}
          <section>
            <div className="mb-3 flex items-center gap-2">
              <h2 className="text-[14px] font-semibold tracking-[-0.005em] text-[color:var(--text)]">
                Try this next
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <SuggestedCard
                icon={<HardDrive className="size-[17px]" />}
                title="Create your first bucket"
                body="Drop in objects, generate presigned URLs, preview them right here."
                cta="Open S3"
                href="/s3"
              />
              <SuggestedCard
                icon={<Server className="size-[17px]" />}
                title="Launch an instance"
                body="Spin up a real Docker container — pick an AMI, choose a type, and watch it boot."
                cta="Open EC2"
                href="/ec2"
              />
            </div>
          </section>
        </div>

        {/* Right rail */}
        <aside className="flex flex-col gap-3.5">
          <div className="rounded-[12px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] p-4 shadow-[var(--shadow-1)]">
            <h3 className="text-[12px] font-semibold uppercase tracking-[0.04em] text-[color:var(--text-muted)]">
              Endpoint
            </h3>
            <p className="my-2 break-all font-mono text-[14px] font-medium leading-[1.2] text-[color:var(--text)]">
              {displayEndpoint}
            </p>
            <Button variant="ghost" size="sm">
              <Terminal className="size-3" />
              Get SDK snippet
            </Button>
            <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-[color:var(--border-soft)] pt-2.5">
              <EndpointStat k="Version" v={version ?? "—"} />
              <EndpointStat k="Uptime" v="2 d 14 h" />
              <EndpointStat k="Region" v="us-east-1" />
              <EndpointStat
                k="Latency"
                v={
                  state === "connected" && latencyMs != null
                    ? `${latencyMs} ms`
                    : state === "disconnected"
                      ? "offline"
                      : "…"
                }
                dot={state === "connected" ? "ok" : state === "disconnected" ? "err" : "warn"}
              />
            </div>
          </div>

          <div className="rounded-[12px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] py-3.5 shadow-[var(--shadow-1)]">
            <div className="flex items-center justify-between px-4 pb-2.5">
              <h3 className="text-[13px] font-semibold text-[color:var(--text)]">
                Recent activity
              </h3>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[color:var(--ok)]">
                <span className="fci-dot" data-tone="ok" data-pulse="1" />
                Live
              </span>
            </div>
            {ACTIVITY_FEED.map((a, i) => (
              <div
                key={i}
                className="fci-activity-row grid grid-cols-[56px_1fr_auto] items-center gap-2.5 border-t border-[color:var(--border-soft)] px-4 py-1.5 transition-colors"
              >
                <span className="fci-method" data-m={a.method}>
                  {a.method}
                </span>
                <span className="truncate font-mono text-[12px] leading-[1.3] text-[color:var(--text-1)]">
                  {a.path}
                </span>
                <span className="text-[11.5px] tabular-nums text-[color:var(--text-muted)]">
                  {a.ms} ms
                </span>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}

function Tile({
  icon,
  label,
  value,
  delta,
  deltaTone,
  sub,
  href,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  delta: string;
  deltaTone?: "up";
  sub: string;
  href?: string;
}) {
  const inner = (
    <div className="rounded-[10px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] p-3.5 shadow-[var(--shadow-1)] transition-all hover:-translate-y-px hover:border-[color:var(--border)] hover:shadow-[var(--shadow-2)]">
      <div className="flex items-center gap-2 text-[color:var(--text-muted)]">
        <span className="grid size-[22px] place-items-center rounded-[6px] bg-[color:var(--surface-3)] text-[color:var(--text-1)]">
          {icon}
        </span>
        <span className="text-[12.5px] font-medium text-[color:var(--text-1)]">{label}</span>
      </div>
      <div className="mt-2 flex items-baseline gap-1.5 text-[color:var(--text)]">
        <span className="text-[24px] font-semibold leading-[1.1] tracking-[-0.015em] tabular-nums">
          {value}
        </span>
        <span
          className={
            "text-[11.5px] font-medium " +
            (deltaTone === "up"
              ? "text-[color:var(--ok)]"
              : "text-[color:var(--text-muted)]")
          }
        >
          {delta}
        </span>
      </div>
      <div className="mt-1.5 text-[11.5px] text-[color:var(--text-faint)]">{sub}</div>
    </div>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}

function SuggestedCard({
  icon,
  title,
  body,
  cta,
  href,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  cta: string;
  href: string;
}) {
  return (
    <Link href={href}>
      <div className="flex gap-3 rounded-[10px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] p-3.5 transition-all hover:-translate-y-px hover:border-[color:var(--border)] hover:shadow-[var(--shadow-2)]">
        <span className="grid size-[34px] shrink-0 place-items-center rounded-[8px] border border-[color:var(--accent-soft-border)] bg-[color:var(--accent-soft)] text-[color:var(--accent-text)]">
          {icon}
        </span>
        <div>
          <h4 className="text-[13px] font-semibold leading-[1.2] text-[color:var(--text)]">
            {title}
          </h4>
          <p className="mt-1 mb-2 text-[12.5px] leading-[1.4] text-[color:var(--text-muted)]">
            {body}
          </p>
          <Button variant="outline" size="sm">
            {cta}
            <ArrowRight className="size-3" />
          </Button>
        </div>
      </div>
    </Link>
  );
}

function EndpointStat({
  k,
  v,
  dot,
}: {
  k: string;
  v: string;
  dot?: "ok" | "warn" | "err";
}) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-[0.04em] text-[color:var(--text-muted)]">
        {k}
      </div>
      <div className="mt-0.5 flex items-center gap-1.5 text-[13px] font-medium tabular-nums text-[color:var(--text)]">
        {dot && <span className="fci-dot" data-tone={dot} data-pulse={dot === "ok" ? "1" : "0"} />}
        <span>{v}</span>
      </div>
    </div>
  );
}
