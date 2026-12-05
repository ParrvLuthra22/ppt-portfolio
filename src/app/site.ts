/** Absolute base URL: the production domain on Vercel, localhost otherwise. Canonicals, the sitemap and share cards build on it. */
export const SITE_URL = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";
