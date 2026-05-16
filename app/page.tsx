import Link from "next/link";
import { ArrowRight, HardDrive, MessageSquare, Sparkles } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SERVICES } from "@/lib/services";

export default function HomePage() {
  const activeServices = SERVICES.filter((s) => s.active);
  const comingSoonCount = SERVICES.length - activeServices.length;

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8">
      <header className="flex flex-col gap-2">
        <Badge variant="outline" className="w-fit gap-1 font-mono text-[10px] uppercase tracking-wider">
          <span className="size-1.5 rounded-full bg-success" />
          dev preview · v0.1.0
        </Badge>
        <h1 className="text-3xl font-semibold tracking-tight">
          Local AWS, finally with a face.
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Floci UI talks to your local Floci instance and shows you the AWS
          resources you&apos;re creating in development — buckets, queues, and
          (soon) much more. No accounts, no quotas, no surprise bills.
        </p>
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
          Active in this preview
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Link href="/s3" className="group">
            <Card className="flex h-full flex-col gap-3 p-5 transition-colors hover:border-primary/50">
              <div className="flex items-center justify-between">
                <span className="grid size-9 place-items-center rounded-lg bg-primary/10 text-primary">
                  <HardDrive className="size-4.5" />
                </span>
                <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              </div>
              <div>
                <h3 className="text-base font-semibold">S3</h3>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Browse buckets, upload objects, share presigned URLs.
                </p>
              </div>
            </Card>
          </Link>
          <Link href="/sqs" className="group">
            <Card className="flex h-full flex-col gap-3 p-5 transition-colors hover:border-primary/50">
              <div className="flex items-center justify-between">
                <span className="grid size-9 place-items-center rounded-lg bg-primary/10 text-primary">
                  <MessageSquare className="size-4.5" />
                </span>
                <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              </div>
              <div>
                <h3 className="text-base font-semibold">SQS</h3>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Watch queue depth, send and peek messages, drain DLQs.
                </p>
              </div>
            </Card>
          </Link>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
          And {comingSoonCount} more on the way
        </h2>
        <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
              <Sparkles className="size-4.5" />
            </span>
            <div>
              <h3 className="text-sm font-semibold">
                Lambda, DynamoDB, EventBridge, and more
              </h3>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Every Floci-supported service has a placeholder you can vote
                on. Help us prioritize the next one.
              </p>
            </div>
          </div>
          <Link
            href="/services/lambda"
            className="shrink-0 text-sm font-medium text-primary hover:underline"
          >
            See the roadmap →
          </Link>
        </Card>
      </section>
    </div>
  );
}
