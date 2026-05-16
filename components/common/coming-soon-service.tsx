"use client";

import { useState } from "react";
import { Check, Copy, ThumbsUp } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ServiceIcon } from "@/components/shell/service-icon";
import type { Service } from "@/lib/services";

const VOTES_KEY = "floci-ui:votes";

function getVoted(slug: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = window.localStorage.getItem(VOTES_KEY);
    if (!raw) return false;
    return (JSON.parse(raw) as string[]).includes(slug);
  } catch {
    return false;
  }
}

function recordVote(slug: string) {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(VOTES_KEY);
    const existing = raw ? (JSON.parse(raw) as string[]) : [];
    if (!existing.includes(slug)) {
      existing.push(slug);
      window.localStorage.setItem(VOTES_KEY, JSON.stringify(existing));
    }
  } catch {
    // ignore quota / disabled storage
  }
}

export function ComingSoonService({ service }: { service: Service }) {
  const [copied, setCopied] = useState(false);
  const [voted, setVoted] = useState(() => getVoted(service.slug));

  const handleCopy = async () => {
    await navigator.clipboard.writeText(service.cliExample);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleVote = () => {
    recordVote(service.slug);
    setVoted(true);
    toast.success("Vote logged locally", {
      description:
        "Open the GitHub Discussion to make your vote count toward priorities.",
      action: {
        label: "Open Discussions",
        onClick: () =>
          window.open(
            "https://github.com/floci-io/floci/discussions",
            "_blank",
            "noopener,noreferrer",
          ),
      },
    });
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <header className="flex items-start gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground">
          <ServiceIcon slug={service.slug} className="size-6" />
        </span>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">
              {service.name}
            </h1>
            <span className="rounded-full bg-warning/10 px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider text-warning">
              coming soon
            </span>
          </div>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            {service.description}
          </p>
        </div>
      </header>

      <Card className="p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
            Try it from the CLI today
          </h2>
          <Button
            variant="ghost"
            size="xs"
            onClick={handleCopy}
            aria-label="Copy CLI command"
          >
            {copied ? (
              <>
                <Check className="size-3" />
                Copied
              </>
            ) : (
              <>
                <Copy className="size-3" />
                Copy
              </>
            )}
          </Button>
        </div>
        <pre className="mt-3 overflow-x-auto rounded-md bg-muted/60 px-3 py-2.5 font-mono text-[13px] leading-relaxed">
          <code>{service.cliExample}</code>
        </pre>
        <p className="mt-3 text-xs text-muted-foreground">
          {service.name} is already supported by Floci on the wire — only the UI
          for browsing and editing its resources is still on the way.
        </p>
      </Card>

      <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold">Want this next?</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Tell us where to focus. We&apos;re prioritizing services by community
            demand.
          </p>
        </div>
        <Button onClick={handleVote} disabled={voted}>
          <ThumbsUp className="size-3.5" />
          {voted ? "Vote recorded" : "Vote for this next"}
        </Button>
      </Card>
    </div>
  );
}
