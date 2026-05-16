"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDeleteBucket } from "@/lib/hooks/use-buckets";
import { mapError } from "@/lib/errors";
import { toast } from "sonner";

export function DeleteBucketDialog({
  bucket,
  onOpenChange,
}: {
  bucket: string | null;
  onOpenChange: (open: boolean) => void;
}) {
  const open = bucket !== null;
  const [draft, setDraft] = useState("");
  const { mutate, isPending } = useDeleteBucket();

  useEffect(() => {
    if (open) setDraft("");
  }, [open]);

  const matches = bucket && draft === bucket;

  const submit = () => {
    if (!bucket || !matches) return;
    mutate(bucket, {
      onSuccess: () => {
        toast.success("Bucket deleted", { description: `${bucket} is gone.` });
        onOpenChange(false);
      },
      onError: (err) => {
        const view = mapError(err);
        const code =
          (err as { name?: string; Code?: string }).Code ??
          (err as { name?: string }).name;
        if (code === "BucketNotEmpty") {
          toast.error("Bucket is not empty", {
            description:
              "S3 requires buckets to be empty before delete. Purge the objects first (object browser lands in 3b.2).",
          });
        } else {
          toast.error(view.title, {
            description: [view.description, view.hint].filter(Boolean).join(" — "),
          });
        }
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[460px] p-0">
        <DialogHeader className="px-5 pt-5 pb-1">
          <div className="mb-2 flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-lg border border-[color:color-mix(in_oklab,var(--err)_25%,var(--border))] bg-[color:var(--err-soft)] text-[color:var(--err)]">
              <AlertTriangle className="size-4" />
            </span>
            <DialogTitle className="text-[16px] font-semibold tracking-[-0.01em]">
              Delete <span className="font-mono">{bucket}</span>?
            </DialogTitle>
          </div>
          <DialogDescription className="text-[12.5px] text-[color:var(--text-muted)]">
            This permanently removes the bucket from your local Floci. The bucket must be empty
            — S3 doesn&apos;t allow deleting buckets that still contain objects.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="px-5 pb-2"
        >
          <label className="mb-1.5 mt-3 block text-[12.5px] font-medium text-[color:var(--text-1)]">
            Type{" "}
            <span className="font-mono text-[color:var(--text)]">{bucket}</span>{" "}
            to confirm
          </label>
          <Input
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={bucket ?? ""}
            className="h-9 font-mono text-[13px]"
          />
        </form>
        <DialogFooter className="border-t border-[color:var(--border-soft)] px-5 py-3">
          <div className="flex w-full items-center justify-end gap-2">
            <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={isPending}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={!matches || isPending}
              onClick={submit}
            >
              <Trash2 className="size-3.5" />
              {isPending ? "Deleting…" : "Delete bucket"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
