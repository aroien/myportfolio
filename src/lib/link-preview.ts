import "server-only";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

const MAX_HTML_BYTES = 512 * 1024;

/** Block loopback, private and link-local addresses so admins can't probe the server's network. */
function isPrivateAddress(ip: string) {
  if (ip.includes(":")) {
    const v = ip.toLowerCase();
    if (v.startsWith("::ffff:")) return isPrivateAddress(v.slice(7));
    return v === "::1" || v === "::" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80");
  }
  const [a, b] = ip.split(".").map(Number);
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
}

async function assertPublicUrl(url: URL) {
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("Use an http(s) link.");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) throw new Error("That address isn't public.");
  const addresses = isIP(host) ? [{ address: host }] : await lookup(host, { all: true }).catch(() => {
    throw new Error("Couldn't find that website.");
  });
  if (addresses.some((a) => isPrivateAddress(a.address))) throw new Error("That address isn't public.");
}

const decode = (s: string) =>
  s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");

/** Find the share image declared in a page's <head>. */
function findPreviewImage(html: string) {
  const tags = html.match(/<(meta|link)\b[^>]*>/gi) ?? [];
  const attr = (tag: string, name: string) => {
    const m = new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i").exec(tag);
    return m ? decode(m[2] ?? m[3] ?? m[4] ?? "").trim() : "";
  };
  const wanted = ["og:image:secure_url", "og:image:url", "og:image", "twitter:image", "twitter:image:src"];
  for (const key of wanted) {
    for (const tag of tags) {
      if (!/^<meta/i.test(tag)) continue;
      const k = (attr(tag, "property") || attr(tag, "name")).toLowerCase();
      const content = attr(tag, "content");
      if (k === key && content) return content;
    }
  }
  for (const tag of tags) {
    if (/^<link/i.test(tag) && attr(tag, "rel").toLowerCase() === "image_src" && attr(tag, "href")) return attr(tag, "href");
  }
  return null;
}

async function readText(res: Response) {
  const reader = res.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (size < MAX_HTML_BYTES) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.length;
  }
  reader.cancel().catch(() => {});
  return new TextDecoder().decode(Buffer.concat(chunks));
}

/** Screenshot fallback for sites without a share image (free thum.io service). */
const screenshotUrl = (url: string) => `https://image.thum.io/get/width/1200/crop/750/noanimate/${url}`;

/**
 * Turn a link into an image URL: image links are returned as-is, web pages
 * resolve to their og:image / twitter:image, or a screenshot if they have none.
 */
export async function resolvePreviewImage(input: string) {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    throw new Error("Enter a full link starting with https://");
  }

  // Follow redirects by hand so every hop is checked.
  let res: Response | null = null;
  for (let hop = 0; hop < 5; hop++) {
    await assertPublicUrl(url);
    res = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(8000),
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; PortfolioLinkPreview/1.0; +https://mmehedi.me)",
        Accept: "text/html,application/xhtml+xml,image/*;q=0.9,*/*;q=0.5",
      },
    }).catch(() => {
      throw new Error("Couldn't reach that website.");
    });
    const location = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && location) {
      url = new URL(location, url);
      continue;
    }
    break;
  }
  if (!res) throw new Error("Couldn't reach that website.");

  const type = res.headers.get("content-type") ?? "";
  if (res.ok && type.startsWith("image/")) {
    res.body?.cancel().catch(() => {});
    return url.href;
  }
  if (res.ok && type.includes("html")) {
    const image = findPreviewImage(await readText(res));
    if (image) {
      try {
        const resolved = new URL(image, url);
        if (resolved.protocol === "https:" || resolved.protocol === "http:") return resolved.href;
      } catch {}
    }
  } else {
    res.body?.cancel().catch(() => {});
  }
  return screenshotUrl(url.href);
}
