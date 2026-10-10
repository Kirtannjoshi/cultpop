import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'image.tmdb.org',
        pathname: '/**',
      },
      {
        protocol: 'http',
        hostname: 'books.google.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'books.google.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'covers.openlibrary.org',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.igdb.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'shared.fastly.steamstatic.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'is1-ssl.mzstatic.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'i.scdn.co',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'i.ytimg.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'a.ltrbxd.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'm.media-amazon.com',
        pathname: '/**',
      },
    ],
  },
  // Allow cross-origin dev resources for localhost / 127.0.0.1
  allowedDevOrigins: ['localhost', '127.0.0.1'],
  async rewrites() {
    const rawUrl = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
    const isAbsolute = rawUrl.startsWith('http://') || rawUrl.startsWith('https://');
    const backendUrl = isAbsolute ? rawUrl : 'http://localhost:5000';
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
