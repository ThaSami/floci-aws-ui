"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowLeft,
  ArrowUp,
  Bolt,
  Check,
  Copy,
  ExternalLink,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ServiceIcon } from "@/components/shell/service-icon";
import { SERVICES, type Service } from "@/lib/services";
import { useVotes, getVoteStore } from "@/lib/hooks/use-votes";
import { useEndpoint } from "@/components/endpoint-provider";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const STEPS = [
  { label: "Spec", pct: 18 },
  { label: "Mock", pct: 38 },
  { label: "Implement", pct: 58 },
  { label: "Tests", pct: 80 },
  { label: "Ship", pct: 100 },
];

function progressFor(slug: string): number {
  let h = 0;
  for (const c of slug) h = (h * 31 + c.charCodeAt(0)) & 0xffff;
  return 8 + (h % 70);
}

function shipsIn(slug: string): string {
  return `v0.2${slug.charCodeAt(0) % 6}.x`;
}

function issueNumber(slug: string): number {
  return 208 + slug.length * 3;
}

export function ComingSoonService({ service }: { service: Service }) {
  const { displayEndpoint } = useEndpoint();
  const { count, voted, vote } = useVotes(service.slug);
  const [copied, setCopied] = useState(false);

  const progress = progressFor(service.slug);
  const peers = SERVICES.filter(
    (s) => s.group === service.group && s.slug !== service.slug && !s.active,
  )
    .map((s) => ({ ...s, votes: getVoteStore().getCount(s.slug) }))
    .sort((a, b) => b.votes - a.votes)
    .slice(0, 5);

  const cliCommand = `aws --endpoint-url ${displayEndpoint} ${service.cliExample
    .replace(/^aws --endpoint-url \S+\s+/, "")}`;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(cliCommand);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleVote = () => {
    if (voted) return;
    const ok = vote();
    if (ok) {
      toast.success("Vote recorded", {
        description: `Floci team sees +1 for ${service.name}. Thanks for the signal.`,
      });
    }
  };

  return (
    <div className="fci-page mx-auto w-full max-w-[1280px]">
      <header className="flex items-start gap-4 pb-4">
        <div className="flex-1">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[12.5px] text-[color:var(--text-faint)] hover:text-[color:var(--text-muted)]"
          >
            <ArrowLeft className="size-3" strokeWidth={2} />
            Dashboard
          </Link>
          <h1 className="mt-2 flex items-center gap-2.5 text-[22px] font-semibold tracking-[-0.015em] text-[color:var(--text)]">
            {service.name}
            <span className="inline-flex items-center gap-1 rounded-[4px] border border-[color:color-mix(in_oklab,var(--warn)_30%,var(--border))] bg-[color:var(--warn-soft)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-[color:color-mix(in_oklab,var(--warn)_55%,var(--text))]">
              Coming soon
            </span>
          </h1>
          <p className="mt-1 max-w-[60ch] text-[13.5px] text-[color:var(--text-muted)]">
            {service.description} — Floci wants to ship it locally.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="https://github.com/floci-io/floci/discussions"
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button variant="ghost">
              <ExternalLink className="size-3.5" />
              Discuss on GitHub
            </Button>
          </a>
          <Button
            variant={voted ? "secondary" : "default"}
            onClick={handleVote}
            disabled={voted}
          >
            {voted ? <Check className="size-3.5" /> : <ArrowUp className="size-3.5" />}
            {voted ? "Voted · thanks!" : `Vote for ${service.name}`}
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* Left — Hero */}
        <div>
          <section className="fci-cs-hero-bg px-9 pt-10 pb-9">
            <div className="relative z-[1]">
              <span className="fci-glyph mb-[22px]">
                <ServiceIcon slug={service.slug} className="size-8" strokeWidth={1.5} />
              </span>
              <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-[color:var(--text-muted)]">
                {service.group} · {service.name}
              </div>
              <h1 className="mt-2 mb-3 text-[42px] font-semibold leading-[1.05] tracking-[-0.025em] text-[color:var(--text)]">
                {service.name} is on the roadmap.
              </h1>
              <p className="mb-6 max-w-[56ch] text-[16px] leading-[1.5] text-[color:var(--text-1)]">
                {service.description}. Floci aims to support every common path so your existing
                code runs unchanged — same SDK calls, same endpoints, just{" "}
                <span className="font-mono text-[color:var(--text)]">localhost:4566</span>{" "}
                instead of AWS.
              </p>

              <div className="mb-7 flex flex-wrap items-center gap-2">
                <Tag tone="warn">
                  <span className="fci-dot" data-tone="warn" />
                  Not yet available
                </Tag>
                <Tag>{count.toLocaleString()} votes</Tag>
                <Tag>{service.group}</Tag>
              </div>

              {/* Vote module */}
              <div className="flex items-center gap-3 rounded-[12px] border border-[color:var(--border)] bg-[color:var(--elevated)] p-3.5 shadow-[var(--shadow-1)]">
                <div className="grid min-w-[64px] place-items-center rounded-[8px] bg-[color:var(--surface-3)] px-2.5 py-1.5">
                  <span className="text-[22px] font-semibold leading-none tracking-[-0.015em] tabular-nums text-[color:var(--text)]">
                    {count.toLocaleString()}
                  </span>
                  <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.06em] text-[color:var(--text-muted)]">
                    Votes
                  </span>
                </div>
                <div className="flex-1">
                  <div className="text-[13px] leading-[1.45] font-medium text-[color:var(--text)]">
                    {voted ? "You're on this one" : `Help ${service.name} jump the queue`}
                  </div>
                  <div className="mt-0.5 text-[11.5px] text-[color:var(--text-muted)]">
                    {voted
                      ? "You'll be the first to know when it ships."
                      : "Votes shape the roadmap. Click once — Floci sees the signal."}
                  </div>
                </div>
                <Button
                  variant={voted ? "secondary" : "default"}
                  onClick={handleVote}
                  disabled={voted}
                >
                  {voted ? <Check className="size-3.5" /> : <ArrowUp className="size-3.5" />}
                  {voted ? "Voted" : "Vote"}
                </Button>
              </div>

              {/* CLI preview */}
              <div className="mt-6">
                <h3 className="mb-2 flex items-center gap-2 text-[13px] font-semibold text-[color:var(--text-1)]">
                  What it&apos;ll look like
                  <span className="rounded-[4px] bg-[color:var(--surface-3)] px-1.5 py-0.5 text-[10.5px] font-medium uppercase tracking-[0.06em] text-[color:var(--text-muted)]">
                    preview
                  </span>
                </h3>
                <div className="relative overflow-x-auto rounded-[10px] border border-[color:var(--border-soft)] bg-[color:var(--bg-sunken)] px-4 py-3.5 font-mono text-[12.5px] leading-[1.7] text-[color:var(--text-1)]">
                  <Button
                    variant="secondary"
                    size="xs"
                    onClick={handleCopy}
                    className="absolute right-2 top-2"
                  >
                    {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
                    {copied ? "Copied" : "Copy"}
                  </Button>
                  <div className="text-[color:var(--text-faint)]">
                    # When {service.name} lands, your existing code works as-is.
                  </div>
                  <div className="whitespace-pre">
                    <span className="select-none text-[color:var(--text-faint)]">$ </span>
                    {cliCommand}
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Right — progress + peers + want-it-sooner */}
        <aside className="flex flex-col gap-4">
          <div className="rounded-[12px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] p-4 shadow-[var(--shadow-1)]">
            <h3 className="mb-3 text-[12px] font-semibold uppercase tracking-[0.06em] text-[color:var(--text-muted)]">
              Implementation progress
            </h3>
            <ProgressBar pct={progress} />
            <div className="mt-1 flex items-baseline justify-between text-[12px] text-[color:var(--text-muted)]">
              <span>Best estimate</span>
              <span className="text-[13px] font-semibold tabular-nums text-[color:var(--text)]">
                {progress}%
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap gap-3">
              {STEPS.map((s, i) => {
                const done = progress > s.pct;
                const prevPct = i === 0 ? 0 : STEPS[i - 1].pct;
                const active = progress <= s.pct && progress > prevPct;
                return (
                  <div
                    key={s.label}
                    className={cn(
                      "inline-flex items-center gap-1.5 text-[11.5px]",
                      done && "text-[color:var(--text-1)]",
                      active && "font-medium text-[color:var(--accent-text)]",
                      !done && !active && "text-[color:var(--text-muted)]",
                    )}
                  >
                    <span
                      className={cn(
                        "size-[7px] rounded-full",
                        done && "bg-[color:var(--ok)]",
                        active &&
                          "bg-[color:var(--accent)] shadow-[0_0_0_3px_color-mix(in_oklab,var(--accent)_18%,transparent)]",
                        !done && !active && "bg-[color:var(--border-strong)]",
                      )}
                    />
                    {s.label}
                  </div>
                );
              })}
            </div>
            <hr className="my-3 border-[color:var(--border-soft)]" />
            <SideRow k="Tracking issue" v={`#${issueNumber(service.slug)}`} icon={ExternalLink} />
            <SideRow k="Reference" v={`AWS ${service.name}`} mono />
            <SideRow k="Ships in" v={shipsIn(service.slug)} />
          </div>

          {peers.length > 0 && (
            <div className="rounded-[12px] border border-[color:var(--border-soft)] bg-[color:var(--surface)] p-4 shadow-[var(--shadow-1)]">
              <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-[0.06em] text-[color:var(--text-muted)]">
                Also in {service.group}
              </h3>
              {peers.map((p) => (
                <Link
                  key={p.slug}
                  href={`/services/${p.slug}`}
                  className="flex items-center gap-2 rounded-[7px] px-1.5 py-1.5 transition-colors hover:bg-[color:var(--surface-2)]"
                >
                  <Bolt className="size-3 text-[color:var(--text-faint)]" />
                  <span className="flex-1 truncate text-[12.5px] font-medium text-[color:var(--text-1)]">
                    {p.name}
                  </span>
                  <span className="rounded-[4px] bg-[color:var(--surface-3)] px-1.5 py-0.5 text-[11.5px] font-medium tabular-nums text-[color:var(--text-muted)]">
                    {p.votes.toLocaleString()}
                  </span>
                </Link>
              ))}
            </div>
          )}

          <div className="rounded-[12px] border border-[color:var(--accent-soft-border)] bg-[color:var(--accent-soft)] p-4 shadow-[var(--shadow-1)]">
            <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-[0.06em] text-[color:var(--accent-text)]">
              Want it sooner?
            </h3>
            <p className="mb-3 text-[13px] leading-[1.5] text-[color:var(--text-1)]">
              Floci is open source. Reference the AWS API spec, open a PR — most services land
              in a weekend once someone gets it started.
            </p>
            <a
              href="https://github.com/floci-io/floci/blob/main/CONTRIBUTING.md"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button variant="secondary">
                <ExternalLink className="size-3.5" />
                Open contributor guide
              </Button>
            </a>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Tag({ children, tone }: { children: React.ReactNode; tone?: "warn" }) {
  return (
    <span
      className={cn(
        "inline-flex h-[22px] items-center gap-1.5 rounded-[5px] border px-2 text-[11.5px] font-medium",
        tone === "warn"
          ? "border-[color:color-mix(in_oklab,var(--warn)_30%,var(--border))] bg-[color:var(--warn-soft)] text-[color:color-mix(in_oklab,var(--warn)_55%,var(--text))]"
          : "border-[color:var(--border-soft)] bg-[color:var(--surface)] text-[color:var(--text-1)]",
      )}
    >
      {children}
    </span>
  );
}

function ProgressBar({ pct }: { pct: number }) {
  return (
    <div className="relative h-2 overflow-hidden rounded-full bg-[color:var(--surface-3)]">
      <div
        className="relative h-full rounded-full transition-[width] duration-[400ms] ease-[cubic-bezier(.3,.7,.2,1)]"
        style={{
          width: `${pct}%`,
          background:
            "linear-gradient(90deg, var(--accent), color-mix(in oklab, var(--accent) 80%, oklch(0.7 0.15 60)))",
        }}
      >
        <span
          aria-hidden
          className="pointer-events-none absolute -top-[3px] right-0 bottom-[-3px] w-3.5"
          style={{
            background:
              "radial-gradient(circle, color-mix(in oklab, var(--accent) 40%, transparent), transparent 70%)",
          }}
        />
      </div>
    </div>
  );
}

function SideRow({
  k,
  v,
  mono,
  icon: Icon,
}: {
  k: string;
  v: string;
  mono?: boolean;
  icon?: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="flex items-center justify-between py-1.5 text-[13px]">
      <span className="text-[color:var(--text-muted)]">{k}</span>
      <span
        className={cn(
          "inline-flex items-center gap-1 font-medium tabular-nums text-[color:var(--text)]",
          mono && "font-mono text-[12px]",
        )}
      >
        {Icon && <Icon className="size-3" />}
        {v}
      </span>
    </div>
  );
}
