import type { NextConfig } from "next";
import { fileURLToPath } from "url";
import { dirname } from "path";

const projectRoot = dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  // The demo lives inside cto-practice, which has its own lockfile. Pin the workspace
  // root to this folder so Next/Turbopack does not infer the parent as the root.
  turbopack: { root: projectRoot },
  // This is a demo, not a public product. Keep it out of search indexes.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

export default nextConfig;
