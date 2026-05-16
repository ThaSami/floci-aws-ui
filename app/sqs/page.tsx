import { MessageSquare } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function SQSPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <header className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <MessageSquare className="size-5" />
          </span>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">SQS</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Standard and FIFO queues — depth, peek, send, purge.
            </p>
          </div>
        </div>
        <Badge variant="outline" className="font-mono text-[10px] uppercase tracking-wider">
          Phase 4
        </Badge>
      </header>

      <Card className="flex min-h-64 items-center justify-center p-10 text-center">
        <div className="flex flex-col items-center gap-3">
          <span className="grid size-10 place-items-center rounded-lg bg-muted text-muted-foreground">
            <MessageSquare className="size-5" />
          </span>
          <h2 className="text-sm font-semibold">
            Queue browser landing in Phase 4
          </h2>
          <p className="max-w-md text-xs text-muted-foreground">
            List standard and FIFO queues · live depth and in-flight counts ·
            send and peek messages respecting visibility timeout · purge ·
            DLQ redrive when policy is set.
          </p>
        </div>
      </Card>
    </div>
  );
}
