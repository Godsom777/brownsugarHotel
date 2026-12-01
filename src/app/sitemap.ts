import type { MetadataRoute } from "next";
import { getClientEnv } from "@/lib/env/client";

export default function sitemap(): MetadataRoute.Sitemap {
  const { NEXT_PUBLIC_APP_URL } = getClientEnv();
  const baseUrl = NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");
  const lastModified = new Date();

  return [
    {
      url: `${baseUrl}/`,
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${baseUrl}/rooms`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/menu`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
  ];
}
