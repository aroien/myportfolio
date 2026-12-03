import type { MetadataRoute } from "next";
import { getPortfolio } from "@/lib/data";
import { paperSlug } from "@/lib/format";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://mmehedi.me";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { publications } = await getPortfolio();
  return [
    { url: siteUrl, priority: 1 },
    ...publications.map((p) => ({ url: `${siteUrl}/research/${paperSlug(p)}`, lastModified: p.date || undefined, priority: 0.8 })),
  ];
}
