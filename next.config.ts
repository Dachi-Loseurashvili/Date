import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/versions/media/\\[\\.\\.\\.asset\\]": ["./archive-media/**/*"],
  },
  async headers() {
    return [
      {
        source: "/versions/:path*",
        headers: [{ key: "Cache-Control", value: "private, no-store" }],
      },
    ];
  },
};

export default nextConfig;
