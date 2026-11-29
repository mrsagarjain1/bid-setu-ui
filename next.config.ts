import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The round "N" badge of the dev server sat on top of the API status line.
  devIndicators: false,
  turbopack: {},
  webpack: (config) => {
    // react-pdf: pdfjs-dist can optionally require the native "canvas" package. The browser does not need it.
    config.resolve.alias.canvas = false;
    return config;
  },
};

export default nextConfig;
