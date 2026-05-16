import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";

// Common knobs in both modes:
//   - `images.unoptimized` is mandatory under `output: 'export'` since the
//     image optimizer requires a server.
//   - `skipTrailingSlashRedirect` lets `/_floci/aws/` rewrite cleanly to
//     Floci's root without Next.js bouncing the AWS SDK off a 308 (the SDK
//     sends `GET /_floci/aws/` for ListBuckets and doesn't follow redirects
//     for the signed request).
const common = {
  images: { unoptimized: true },
  skipTrailingSlashRedirect: true,
} satisfies Partial<NextConfig>;

const nextConfig: NextConfig = isProd
  ? { ...common, output: "export" }
  : {
      ...common,
      async rewrites() {
        const floci = process.env.NEXT_PUBLIC_FLOCI_ENDPOINT ?? "http://localhost:4566";
        return [
          { source: "/_floci/aws/:path*", destination: `${floci}/:path*` },
          { source: "/_floci/health", destination: `${floci}/_localstack/health` },
        ];
      },
    };

export default nextConfig;
