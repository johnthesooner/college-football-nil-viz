import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Not permanent: browsers cache those, which would stick to localhost for other projects.
  async redirects() {
    return [
      { source: "/finances", destination: "/", permanent: false },
      { source: "/methodology", destination: "/built", permanent: false },
    ];
  },
};

export default nextConfig;
