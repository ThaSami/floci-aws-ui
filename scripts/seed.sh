#!/usr/bin/env bash
# Seed a local Floci with a tasteful demo dataset: a handful of buckets in
# mixed regions, ~70 objects across a few prefixes, and seven queues
# (Standard + FIFO + a DLQ pair, with one queue carrying a 60-message
# backlog so the live depth ticker has something to flash on).
#
# Wraps the three Node-based seed scripts. They're more capable than pure
# AWS CLI invocations would be (batched SQS sends, shared types with the
# app, idempotent), but this shell entrypoint gives docs and contributors
# a single command to remember.
#
# Usage:
#   ./scripts/seed.sh                       # against http://localhost:4566
#   FLOCI_ENDPOINT=http://floci:4566 ./scripts/seed.sh

set -euo pipefail

cd "$(dirname "$0")/.."

ENDPOINT="${FLOCI_ENDPOINT:-http://localhost:4566}"

# Cheap reachability probe — fail fast with a clear message rather than
# letting the SDK time out 30s deep.
if ! curl -fs --max-time 3 "${ENDPOINT}/_localstack/health" > /dev/null; then
    echo "✗ Can't reach Floci at ${ENDPOINT}." >&2
    echo "  Start it with: docker run --rm -p 4566:4566 floci/floci:latest" >&2
    echo "  Or override:   FLOCI_ENDPOINT=… ./scripts/seed.sh" >&2
    exit 1
fi

echo "→ Seeding ${ENDPOINT}"
FLOCI_ENDPOINT="$ENDPOINT" node scripts/seed-buckets.mjs
FLOCI_ENDPOINT="$ENDPOINT" node scripts/seed-objects.mjs
FLOCI_ENDPOINT="$ENDPOINT" node scripts/seed-queues.mjs
FLOCI_ENDPOINT="$ENDPOINT" node scripts/seed-networking.mjs
FLOCI_ENDPOINT="$ENDPOINT" node scripts/seed-ec2.mjs
echo "✓ Seed complete."
