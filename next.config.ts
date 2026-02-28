import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  images: {
    // Allow external images (example for sketchfab assets)
    remotePatterns: [
      {
        hostname: 'glb.ee',
      },
    ],
    // If you just want to allow any host (not recommended for security), you can:
    // unoptimized: true,
  },
};

export default nextConfig;
