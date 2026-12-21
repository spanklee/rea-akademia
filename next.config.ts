import type { NextConfig } from "next";

// Режими на build:
//  - `npm run build`          → сървърен build (включва /api/checkout за картови плащания);
//  - `npm run build:static`   → статичен експорт без API (STATIC_EXPORT=1);
//  - `npm run build:preview`  → статичен експорт с относителни пътища (kursove.html …) за преглед като файлове.
const isPreview = process.env.NEXT_PUBLIC_PREVIEW === "1";
const isStatic = isPreview || process.env.STATIC_EXPORT === "1";

const nextConfig: NextConfig = {
  images: { unoptimized: true },
  trailingSlash: false,
  // API маршрутите са с разширение .api.ts и се включват само при сървърен build.
  pageExtensions: isStatic ? ["tsx", "ts"] : ["tsx", "ts", "api.ts"],
  ...(isStatic ? { output: "export" as const } : {}),
  ...(isPreview ? { assetPrefix: "." } : {}),
};

export default nextConfig;
