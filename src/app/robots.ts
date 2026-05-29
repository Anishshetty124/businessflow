import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
    },
    sitemap: "https://businessflow.example/sitemap.xml",
    host: "https://businessflow.example",
  };
}