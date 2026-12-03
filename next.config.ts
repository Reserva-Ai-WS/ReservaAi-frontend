import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    devIndicators: false,
    output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
};

export default nextConfig;
