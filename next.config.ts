import type { NextConfig } from "next";

// Art, photos and UI type don't change between visits, so phones keep them for a day
// and refresh them quietly after that. The names aren't hashed, so this stays
// short enough for a new image to show up by the next day.
const cacheArt = [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }];

const nextConfig: NextConfig = {
  async headers() {
    return [
      { source: "/art/:path*", headers: cacheArt },
      { source: "/ui/:path*", headers: cacheArt },
      { source: "/audio/:path*", headers: cacheArt },
      { source: "/images/:path*", headers: cacheArt },
    ];
  },
};

export default nextConfig;
