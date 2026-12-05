/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  eslint: { ignoreDuringBuilds: true },
  // Frontend talks to the existing API. Overridable via env at build/runtime.
  env: {
    NEXT_PUBLIC_API_BASE: process.env.NEXT_PUBLIC_API_BASE || "https://api.swisschools.com",
  },
  // The student API runs on 127.0.0.1:4000. Serving it under the site's own
  // origin means the browser makes same-origin calls: no CORS, no second certificate.
  async rewrites() {
    return [
      {
        source: "/api/auth/:path*",
        destination: `${process.env.AUTH_API_ORIGIN || "http://127.0.0.1:4300"}/api/auth/:path*`,
      },
    ];
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "api.swisschools.com" },
      { protocol: "https", hostname: "swisschools.com" },
    ],
  },
};

export default nextConfig;
