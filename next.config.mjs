/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    return [
      {
        source: "/admin/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Referrer-Policy", value: "same-origin" },
        ],
      },
      {
        source: "/admin/experiencias/previa",
        headers: [
          {
            key: "Content-Security-Policy",
            value:
              "frame-ancestors 'self'; script-src 'none'; form-action 'none'",
          },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
    ];
  },
  images: {
    qualities: [80],
    formats: ["image/avif", "image/webp"],
  },
};

export default nextConfig;
