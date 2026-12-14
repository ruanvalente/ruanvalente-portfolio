/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingIncludes: {
    "/api/admin/**/resumes/**": ["./node_modules/pdf-lib/dist/pdf-lib.min.js"],
  },
  async headers() {
    const resumes = ["ruanvalente-resume.pdf", "ruanvalente-resume-en.pdf"];
    return [
      ...resumes.map((filename) => ({
        source: `/${filename}`,
        headers: [
          {
            key: "Content-Disposition",
            value: `attachment; filename="${filename}"`,
          },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      })),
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
