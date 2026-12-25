import type { NextConfig } from "next";

/** Sample-data pages that moved under /demo when the SEC page became the front page. */
const MOVED_TO_DEMO = ["timeline", "flow", "nil", "players"];

const nextConfig: NextConfig = {
  // Not permanent: browsers cache those, which would stick to localhost for other projects.
  async redirects() {
    return [
      { source: "/finances", destination: "/", permanent: false },
      { source: "/methodology", destination: "/built", permanent: false },
      ...MOVED_TO_DEMO.map((page) => ({
        source: `/${page}`,
        destination: `/demo/${page}`,
        permanent: false,
      })),
    ];
  },
};

export default nextConfig;
