import type { NextConfig } from "next";
import { buildLessonRewrites } from "./lib/lessons/routeAliases";

const nextConfig: NextConfig = {
  // Staging: exact public aliases resolve to the existing protected App Router pages.
  // Existing UUID routes remain available; incoming known links canonicalize with
  // non-permanent redirects so this rollout is reversible.
  async redirects() {
    return buildLessonRewrites().map(({source, destination}) => ({
      source: destination, destination: source, permanent: false,
    }));
  },
  async rewrites() {
    return buildLessonRewrites();
  },
  async headers() {
    // Apply only to the two password-recovery pages, before hydration or links.
    return ["/forgot-password", "/change-password"].map(source => ({
      source,
      headers: [
        { key: "Referrer-Policy", value: "no-referrer" },
        { key: "Cache-Control", value: "no-store" },
      ],
    }));
  },
   images: {
    domains: ['res.cloudinary.com'],
  },
};

export default nextConfig;

