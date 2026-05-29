import withPWAInit from "@ducanh2912/next-pwa";
import { withSentryConfig } from "@sentry/nextjs";
import type { NextConfig } from "next";

const withPWA = withPWAInit({
  dest: "public",
  disable: process.env.NODE_ENV === "development",
});

const nextConfig: NextConfig = {
  /* config options here */
};

const configWithPWA = withPWA(nextConfig);

export default withSentryConfig(
  configWithPWA,
  {
    // For all available options, see:
    // https://github.com/getsentry/sentry-javascript/blob/master/packages/nextjs/src/config/types.ts

    // Suppresses source map uploading logs during builds
    silent: true,
    org: "xarela",
    project: "xarela-v2",

    // An object containing Sourcemap-related configuration options.
    sourcemaps: {
      // Hides source maps from client bundles by deleting them after upload
      deleteSourcemapsAfterUpload: true,
    },

    // Enables automatic Instrumentation of Vercel Cron Jobs.
    // See the connection in https://docs.sentry.io/product/crons/
    automaticVercelMonitors: true,
  }
);
