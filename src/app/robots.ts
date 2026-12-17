import type { MetadataRoute } from "next";

import { business } from "@/data/business";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/privacy", "/terms", "/bring-a-friend", "/offer/", "/staff"],
    },
    sitemap: `${business.site.url}/sitemap.xml`,
    host: business.site.url,
  };
}
