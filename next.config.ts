import type { NextConfig } from "next";

/** Product pages moved under their category; keep the old links working. */
const moved: Record<string, string> = {
  "interceptor-drone": "counter-drone/interceptor-drone",
  "interceptor-missile": "counter-drone/interceptor-missile",
  "flight-controller": "core-electronics/flight-controller",
  esc: "core-electronics/esc",
  gps: "core-electronics/gps",
  "drone-gps": "core-electronics/gps",
};

const nextConfig: NextConfig = {
  reactStrictMode: true,
  experimental: {
    // Admin image uploads go through a server action; the default limit is 1 MB.
    serverActions: { bodySizeLimit: "10mb" },
  },
  async redirects() {
    return [
      ...Object.entries(moved).map(([from, to]) => ({
        source: `/products/${from}`,
        destination: `/products/${to}`,
        permanent: true,
      })),
      // The store's first flight controller is now the Niyantrak H7.
      { source: "/store/flight-controller", destination: "/store/niyantrak-h7", permanent: true },
    ];
  },
};

export default nextConfig;
