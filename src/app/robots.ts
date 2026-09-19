import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://ofijan.com";

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/admin/", "/student/profile", "/student/premium"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
