import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/book", "/events", "/about", "/dashboard", "/auth"],
        disallow: ["/admin", "/api", "/backend", "/private", "/_next"],
        crawlDelay: 1,
      },
      {
        userAgent: "Googlebot",
        allow: ["/", "/book", "/events", "/about", "/dashboard"],
        crawlDelay: 0.5,
      },
      {
        userAgent: "Bingbot",
        allow: ["/", "/book", "/events", "/about", "/dashboard"],
        crawlDelay: 1,
      },
      {
        userAgent: ["MJ12bot", "AhrefsBot", "SemrushBot", "DotBot"],
        disallow: "/",
      },
    ],
    sitemap: "https://eventast.co.ke/sitemap.xml",
  };
}
