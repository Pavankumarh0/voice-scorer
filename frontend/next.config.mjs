/**
 * Optional same-origin proxy to the backend.
 *
 * Set BACKEND_ORIGIN (server-side build var, e.g. https://voice-scorer.onrender.com)
 * and the frontend can call the backend at /api/backend/* — Vercel/Next proxies
 * it to Render, so there's no cross-origin request and no CORS to configure.
 * If BACKEND_ORIGIN is unset, no rewrite is added and the app talks to the
 * backend directly via NEXT_PUBLIC_API_URL (the default, CORS-based setup).
 */
const backendOrigin = process.env.BACKEND_ORIGIN?.replace(/\/$/, "");

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async rewrites() {
    if (!backendOrigin) return [];
    return [
      {
        source: "/api/backend/:path*",
        destination: `${backendOrigin}/:path*`,
      },
    ];
  },
};

export default nextConfig;
