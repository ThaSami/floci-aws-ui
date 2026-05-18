"use client";

import { Suspense } from "react";

export default function RouteTablesPage() {
  return (
    <div className="fci-page mx-auto w-full max-w-[1280px]">
      <Suspense fallback={<div className="p-8 text-[color:var(--text-muted)]">Loading…</div>}>
        <RouteTablesSurface />
      </Suspense>
    </div>
  );
}

function RouteTablesSurface() {
  return (
    <div className="flex items-center justify-center p-12 text-[color:var(--text-muted)]">
      Route Tables — coming in Phase 3
    </div>
  );
}
