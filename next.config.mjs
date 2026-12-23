// Vercel builds Node functions on Linux with glibc. Keep musl binaries
// available for other deployments (for example, Alpine containers).
const isVercelGlibc =
  process.env.VERCEL === "1" &&
  (process.env.VERCEL_ENV === "preview" ||
    process.env.VERCEL_ENV === "production") &&
  process.platform === "linux" &&
  process.arch === "x64" &&
  Boolean(process.report.getReport().header.glibcVersionRuntime);

const unusedMuslBinaries = [
  "./node_modules/@img/sharp-linuxmusl-x64/**/*",
  "./node_modules/@img/sharp-libvips-linuxmusl-x64/**/*",
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  ...(isVercelGlibc && {
    outputFileTracingExcludes: {
      "/*": unusedMuslBinaries,
      "next-server": unusedMuslBinaries,
    },
  }),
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
