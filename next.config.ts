import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";

const nextConfig: NextConfig = isProd
  ? {
      output: "export",
      images: { unoptimized: true },
    }
  : {
      images: { unoptimized: true },
      async rewrites() {
        const floci = process.env.NEXT_PUBLIC_FLOCI_ENDPOINT ?? "http://localhost:4566";
        return [
          { source: "/_floci/aws/:path*", destination: `${floci}/:path*` },
          { source: "/_floci/health", destination: `${floci}/_localstack/health` },
        ];
      },
    };

export default nextConfig;
