import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/reservation/", "/api/"],
    },
    sitemap: "https://www.pacificstayproperties.com/sitemap.xml",
  };
}
