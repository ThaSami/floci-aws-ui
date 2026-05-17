"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Copy, Terminal } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  LANGUAGE_LABELS,
  type Language,
  type SnippetContext,
} from "@/lib/snippets/types";
import {
  SNIPPET_TOPICS,
  getSnippetTopic,
} from "@/lib/snippets/registry";
import { cn } from "@/lib/utils";

const LANGUAGES: Language[] = ["boto3", "js-v3", "java-v2", "cli"];

export function SdkSnippetDialog({
  open,
  onOpenChange,
  topicIds,
  defaultTopicId,
  context,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Restrict the picker to these topic IDs. Defaults to all. */
  topicIds?: string[];
  /** Initially-selected topic. Falls back to the first allowed topic. */
  defaultTopicId?: string;
  context: SnippetContext;
}) {
  const allowedTopics = useMemo(() => {
    if (!topicIds || topicIds.length === 0) return SNIPPET_TOPICS;
    const set = new Set(topicIds);
    return SNIPPET_TOPICS.filter((t) => set.has(t.id));
  }, [topicIds]);

  const initialTopicId =
    defaultTopicId && allowedTopics.find((t) => t.id === defaultTopicId)
      ? defaultTopicId
      : (allowedTopics[0]?.id ?? "");

  const [topicId, setTopicId] = useState<string>(initialTopicId);
  const [lang, setLang] = useState<Language>("cli");
  const [copied, setCopied] = useState(false);

  // Re-seed selection when the dialog re-opens (and when the context changes).
  useEffect(() => {
    if (open) {
      setTopicId(initialTopicId);
      setCopied(false);
    }
  }, [open, initialTopicId]);

  const topic = getSnippetTopic(topicId) ?? allowedTopics[0];
  const code = topic ? topic.render[lang](context) : "";

  const copy = () => {
    if (!code) return;
    void navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[780px]">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-[color:var(--border-soft)] bg-[color:var(--surface-2)] text-[color:var(--accent)]">
              <Terminal className="size-4" />
            </span>
            <DialogTitle>SDK snippet</DialogTitle>
          </div>
          <DialogDescription>
            {topic?.description ??
              "Pick a topic and language. Endpoint and resource are pre-filled."}
          </DialogDescription>
        </DialogHeader>

        {allowedTopics.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {allowedTopics.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTopicId(t.id)}
                aria-pressed={t.id === topicId}
                className={cn(
                  "inline-flex h-7 items-center gap-1.5 rounded-[7px] border px-2 text-[12px] font-medium transition-colors",
                  t.id === topicId
                    ? "border-[color:var(--border-strong)] bg-[color:var(--surface-2)] text-[color:var(--text)]"
                    : "border-[color:var(--border-soft)] bg-[color:var(--surface)] text-[color:var(--text-muted)] hover:bg-[color:var(--surface-2)] hover:text-[color:var(--text-1)]",
                )}
              >
                <span className="text-[10px] font-mono uppercase tracking-[0.04em] text-[color:var(--text-faint)]">
                  {t.group}
                </span>
                {t.label}
              </button>
            ))}
          </div>
        )}

        <Tabs
          value={lang}
          onValueChange={(v) => setLang(v as Language)}
          className="gap-2"
        >
          <TabsList className="bg-[color:var(--surface-3)] [&_[data-slot=tabs-trigger][data-active=true]]:bg-[color:var(--elevated)] [&_[data-slot=tabs-trigger][data-active=true]]:text-[color:var(--text)]">
            {LANGUAGES.map((l) => (
              <TabsTrigger
                key={l}
                value={l}
                className="text-[12px] text-[color:var(--text-muted)] data-[active=true]:text-[color:var(--text)]"
              >
                {LANGUAGE_LABELS[l]}
              </TabsTrigger>
            ))}
          </TabsList>
          {LANGUAGES.map((l) => (
            <TabsContent key={l} value={l}>
              <pre className="m-0 max-h-[420px] overflow-auto rounded-[10px] border border-[color:var(--border-soft)] bg-[color:var(--bg-sunken)] px-3.5 py-3 font-mono text-[12px] leading-[1.6] text-[color:var(--text)]">
                {topic ? topic.render[l](context) : ""}
              </pre>
            </TabsContent>
          ))}
        </Tabs>

        <DialogFooter className="!bg-transparent sm:items-center sm:justify-between">
          <span className="text-[11px] text-[color:var(--text-muted)]">
            Endpoint{" "}
            <span className="font-mono text-[color:var(--text-1)]">
              {context.endpoint}
            </span>{" "}
            · region{" "}
            <span className="font-mono text-[color:var(--text-1)]">
              {context.region}
            </span>
          </span>
          <div className="flex items-center gap-2">
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              Close
            </Button>
            <Button onClick={copy} disabled={!code}>
              {copied ? (
                <Check className="size-3.5" />
              ) : (
                <Copy className="size-3.5" />
              )}
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
