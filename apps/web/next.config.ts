import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@control-gastos/core'],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
