import type { NextConfig } from 'next';
const config: NextConfig = {
  experimental: { serverActions: { bodySizeLimit: '3mb' } },
  serverExternalPackages: ['google-auth-library'],
};
export default config;
