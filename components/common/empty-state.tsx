"use client";

import { useState } from "react";
import { Check, Copy, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Action {
  label: string;
  icon?: LucideIcon;
  onClick?: () => void;
  href?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  primaryAction,
  secondaryAction,
  cliCommand,
  cliLabel = "Or with the CLI",
  size = "hero",
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  primaryAction?: Action;
  secondaryAction?: Action;
  cliCommand?: string;
  cliLabel?: string;
  size?: "hero" | "inline";
}) {
  const [copied, setCopied] = useState(false);
  const isInline = size === "inline";

  const handleCopy = async () => {
    if (!cliCommand) return;
    await navigator.clipboard.writeText(cliCommand);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div
      className={cn(
        "fci-empty-bg text-center",
        isInline ? "px-6 pt-14 pb-12" : "px-8 pt-24 pb-22",
      )}
    >
      <div className="relative z-[1] mx-auto">
        <span
          className={cn(
            "fci-glyph mx-auto",
            isInline && "mb-4 size-[52px] rounded-[14px]",
            !isInline && "mb-[22px]",
          )}
        >
          <Icon className={isInline ? "size-5" : "size-7"} strokeWidth={1.5} />
        </span>
        <h2
          className={cn(
            "font-semibold tracking-[-0.022em] text-[color:var(--text)]",
            isInline ? "text-[22px] leading-[1.1]" : "text-[32px] leading-[1.1]",
          )}
        >
          {title}
        </h2>
        {description && (
          <p
            className={cn(
              "mx-auto mt-3 max-w-[50ch] text-[color:var(--text-muted)]",
              isInline ? "text-[13.5px] leading-[1.55] mb-[18px]" : "text-[15px] leading-[1.55] mb-7",
            )}
          >
            {description}
          </p>
        )}
        {(primaryAction || secondaryAction) && (
          <div className="inline-flex items-center gap-2.5">
            {primaryAction && <ActionButton action={primaryAction} variant="primary" size={isInline ? "default" : "lg"} />}
            {secondaryAction && <ActionButton action={secondaryAction} variant="outline" size={isInline ? "default" : "lg"} />}
          </div>
        )}
        {cliCommand && (
          <div className="relative mx-auto mt-7 flex max-w-[540px] items-center gap-3 rounded-[10px] border border-[color:var(--border-soft)] bg-[color:var(--bg-sunken)] px-3.5 py-2.5">
            <span className="shrink-0 text-[10.5px] font-medium uppercase tracking-[0.08em] text-[color:var(--text-muted)]">
              {cliLabel}
            </span>
            <span className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap text-left font-mono text-[12.5px] leading-none text-[color:var(--text-1)]">
              <span className="text-[color:var(--text-faint)]">$&nbsp;</span>
              {cliCommand}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy command"
              className="shrink-0 text-[color:var(--text-muted)] transition-colors hover:text-[color:var(--text)]"
            >
              {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function ActionButton({
  action,
  variant,
  size,
}: {
  action: Action;
  variant: "primary" | "outline";
  size: "default" | "lg";
}) {
  const content = (
    <>
      {action.icon && <action.icon className="size-3.5" />}
      {action.label}
    </>
  );

  const ButtonImpl = (
    <Button
      variant={variant === "primary" ? "default" : "outline"}
      size={size}
      onClick={action.onClick}
    >
      {content}
    </Button>
  );

  return action.href ? <a href={action.href}>{ButtonImpl}</a> : ButtonImpl;
}
