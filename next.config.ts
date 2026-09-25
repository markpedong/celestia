import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: '10mb',
    },
  },
  transpilePackages: ['pg', '@prisma/client'],
  serverExternalPackages: ['pg-cloudflare'],
  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: 'https', hostname: 'files.ivory.atlascelestia.site' },
      { protocol: 'https', hostname: 'vmqvrslwbsdsfcyvocfm.supabase.co' },
      { protocol: 'https', hostname: 'api.dicebear.com' },
      { protocol: 'https', hostname: '**.googleusercontent.com' },
    ],
  },
};

export default nextConfig;
