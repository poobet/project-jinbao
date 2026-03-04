import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@project-jinbao/ui'],
  eslint: {
    // Test files are linted separately via ESLint CLI; skip during `next build`
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
