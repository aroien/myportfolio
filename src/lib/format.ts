const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2024-03" → "Mar 2024". Falls back to the raw value. */
export function formatMonth(value: string) {
  const m = /^(\d{4})-(\d{2})$/.exec(value);
  if (!m) return value;
  return `${MONTHS[Number(m[2]) - 1] ?? ""} ${m[1]}`.trim();
}

export function initialsOf(name: string) {
  return name.split(/\s+/).filter(Boolean).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
}

/** URL slug of a paper's page; falls back to its title. */
export function paperSlug(paper: { slug?: string; title: string }) {
  return paper.slug || paper.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);
}

/** "https://doi.org/10.x/y" or "10.x/y" → "10.x/y". */
export function bareDoi(doi: string) {
  return doi.trim().replace(/^https?:\/\/(dx\.)?doi\.org\//, "");
}
