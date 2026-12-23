import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
