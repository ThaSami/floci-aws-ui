"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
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
import { useCreateBucket } from "@/lib/hooks/use-buckets";
import { REGIONS } from "@/lib/floci/config";
import { useEndpoint } from "@/components/endpoint-provider";
import { toastError } from "@/lib/errors";
import { toast } from "sonner";

const NAME_RE = /^[a-z0-9][a-z0-9.\-]{1,61}[a-z0-9]$/;

export function CreateBucketDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { region } = useEndpoint();
  const [name, setName] = useState("");
  const [chosen, setChosen] = useState(region);
  const { mutate, isPending } = useCreateBucket();

  useEffect(() => {
    if (open) {
      setName("");
      setChosen(region);
    }
  }, [open, region]);

  const valid = NAME_RE.test(name);

  const submit = () => {
    if (!valid) return;
    mutate(
      { name, region: chosen },
      {
        onSuccess: ({ name }) => {
          toast.success("Bucket created", { description: `${name} is ready.` });
          onOpenChange(false);
        },
        onError: (err) => toastError(err),
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[460px]">
        <DialogHeader>
          <DialogTitle>Create bucket</DialogTitle>
          <DialogDescription>
            Buckets live in your local Floci — no global namespace collision, anything goes.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="flex flex-col gap-3"
        >
          <div className="flex flex-col gap-1.5">
            <label className="text-[12.5px] font-medium text-[color:var(--text-1)]">
              Bucket name
            </label>
            <Input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="my-new-bucket"
              className="font-mono"
              aria-invalid={!valid && name.length > 0}
            />
            <p className="text-[11.5px] leading-[1.4] text-[color:var(--text-muted)]">
              Lowercase letters, numbers, dots, dashes — 3 to 63 characters, must start and end
              with a letter or number.
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-[12.5px] font-medium text-[color:var(--text-1)]">
              Region
            </label>
            <select
              value={chosen}
              onChange={(e) => setChosen(e.target.value)}
              className="h-9 w-full rounded-[7px] border border-[color:var(--border)] bg-[color:var(--surface)] px-2.5 text-[13px] text-[color:var(--text)] outline-none focus:border-[color:var(--accent)]"
            >
              {REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <p className="text-[11.5px] leading-[1.4] text-[color:var(--text-muted)]">
              Floci accepts any region; pick the one your code expects.
            </p>
          </div>
        </form>
        <DialogFooter className="!bg-transparent sm:items-center">
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={isPending}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!valid || isPending}>
            <Plus className="size-3.5" />
            {isPending ? "Creating…" : "Create bucket"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
