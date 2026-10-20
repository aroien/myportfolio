import type { NextRequest } from "next/server";
import { serveAsset } from "@/lib/assets";

// Uploaded images (e.g. project covers from Admin → Projects).
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/assets/[key]">) {
  const { key } = await ctx.params;
  if (!/^img-[\w-]+$/.test(key)) return new Response("Not found", { status: 404 });
  return serveAsset(key);
}
