import type { NextConfig } from "next";
import path from "path";

const nextThemesStub = path.resolve("./src/lib/next-themes-stub.ts");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: "standalone",

  async headers() {
    return [
      {
        source: "/:path*\\.(png|jpg|jpeg|gif|svg|webp|avif|woff|woff2)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },


  turbopack: {
    resolveAlias: {
      "next-themes": nextThemesStub,
      "next-themes/dist/index.mjs": nextThemesStub,
    },
  },

  // ── Webpack (production build & jest): same alias
  webpack(config) {
    config.resolve.alias = {
      ...config.resolve.alias,
      "next-themes": nextThemesStub,
      "next-themes/dist/index.mjs": nextThemesStub,
    };
    return config;
  },
};

export default nextConfig;
