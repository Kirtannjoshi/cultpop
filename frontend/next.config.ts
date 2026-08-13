import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'image.tmdb.org',
        pathname: '/**',
      },
    ],
  },
  // Allow cross-origin dev resources for localhost / 127.0.0.1
  allowedDevOrigins: ['localhost', '127.0.0.1'],
  async rewrites() {
    const backendUrl = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
    const sanitizedUrl = backendUrl.replace(/\/$/, '');
    return [
      {
        source: '/backend/:path*',
        destination: `${sanitizedUrl}/:path*`,
      },
    ];
  },
};

export default nextConfig;
