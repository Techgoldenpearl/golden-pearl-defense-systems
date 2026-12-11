import type { NextConfig } from "next";
import { showIncubation } from "./src/data/site";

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
  images: {
    // Photos uploaded in the admin panel on Vercel live in the project's Blob store; next/image resizes
    // them to the size each card needs, so a 1000 px portrait is not downscaled by the browser.
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com", pathname: "/uploads/**" }],
  },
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
      // While incubation is off the site, old links to it land on About instead of a 404. Temporary, so it can come back.
      ...(showIncubation ? [] : [{ source: "/incubation", destination: "/about", permanent: false }]),
    ];
  },
};

export default nextConfig;
