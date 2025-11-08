import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  turbopack: {
    // Explicitly set workspace root to this project to silence warnings
    root: __dirname,
  },
};

export default nextConfig;
