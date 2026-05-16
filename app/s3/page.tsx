import { HardDrive } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function S3Page() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <header className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <HardDrive className="size-5" />
          </span>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">S3</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Object storage — buckets, prefixes, presigned URLs.
            </p>
          </div>
        </div>
        <Badge variant="outline" className="font-mono text-[10px] uppercase tracking-wider">
          Phase 3
        </Badge>
      </header>

      <Card className="flex min-h-64 items-center justify-center p-10 text-center">
        <div className="flex flex-col items-center gap-3">
          <span className="grid size-10 place-items-center rounded-lg bg-muted text-muted-foreground">
            <HardDrive className="size-5" />
          </span>
          <h2 className="text-sm font-semibold">
            Bucket browser landing in Phase 3
          </h2>
          <p className="max-w-md text-xs text-muted-foreground">
            List, create, and delete buckets · breadcrumb-driven object browser
            · drag-and-drop uploads with multipart for files &gt; 5 MB ·
            presigned URL generator with configurable TTL.
          </p>
        </div>
      </Card>
    </div>
  );
}
