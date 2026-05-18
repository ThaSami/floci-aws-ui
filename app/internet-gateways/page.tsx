"use client";

import { Suspense } from "react";

export default function InternetGatewaysPage() {
  return (
    <div className="fci-page mx-auto w-full max-w-[1280px]">
      <Suspense fallback={<div className="p-8 text-[color:var(--text-muted)]">Loading…</div>}>
        <InternetGatewaysSurface />
      </Suspense>
    </div>
  );
}

function InternetGatewaysSurface() {
  return (
    <div className="flex items-center justify-center p-12 text-[color:var(--text-muted)]">
      Internet Gateways — coming in Phase 2
    </div>
  );
}
