import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/site/theme-toggle";
import { Authors } from "@/components/site/sections";
import { getPortfolio } from "@/lib/data";
import { bareDoi, paperSlug } from "@/lib/format";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://mmehedi.me";

async function findPaper(slug: string) {
  const { profile, publications } = await getPortfolio();
  const paper = publications.find((p) => paperSlug(p) === slug);
  return { profile, paper, others: publications.filter((p) => p !== paper) };
}

const authorList = (authors: string) => authors.split(",").map((a) => a.trim()).filter(Boolean);

export async function generateStaticParams() {
  const { publications } = await getPortfolio();
  const params = publications.map((p) => ({ slug: paperSlug(p) }));
  // Cache Components requires at least one param at build time; "none" renders the 404.
  return params.length ? params : [{ slug: "none" }];
}

export async function generateMetadata({ params }: PageProps<"/research/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { paper } = await findPaper(slug);
  if (!paper) return {};
  const authors = authorList(paper.authors);
  const doi = bareDoi(paper.doi);
  const summary = paper.abstract || `${paper.type || "Paper"} in ${paper.venue} (${paper.year}) by ${authors.join(", ")}.`;
  const description = summary.length > 160 ? `${summary.slice(0, 157).replace(/\s+\S*$/, "")}…` : summary;
  const path = `/research/${slug}`;

  // Highwire Press tags read by Google Scholar: https://scholar.google.com/intl/en/scholar/inclusion.html
  const citation: Record<string, string | string[]> = {
    citation_title: paper.title,
    citation_author: authors,
    citation_publication_date: (paper.date || paper.year).replaceAll("-", "/"),
    [paper.type === "Conference" ? "citation_conference_title" : "citation_journal_title"]: paper.venue,
    citation_abstract_html_url: siteUrl + path,
  };
  if (doi) citation.citation_doi = doi;
  if (paper.abstract) citation.citation_abstract = paper.abstract;
  if (paper.pdfUrl) citation.citation_pdf_url = new URL(paper.pdfUrl, siteUrl).href;
  if (paper.keywords?.length) citation.citation_keywords = paper.keywords.join("; ");

  return {
    title: paper.title,
    description,
    keywords: paper.keywords,
    alternates: { canonical: path },
    openGraph: { type: "article", title: paper.title, description, url: path, publishedTime: paper.date || paper.year, authors },
    twitter: { card: "summary", title: paper.title, description },
    other: citation,
  };
}

export default async function PaperPage({ params }: PageProps<"/research/[slug]">) {
  const { slug } = await params;
  const { profile, paper, others } = await findPaper(slug);
  if (!paper) notFound();

  const authors = authorList(paper.authors);
  const doi = bareDoi(paper.doi);
  const url = `${siteUrl}/research/${slug}`;
  const published = paper.date
    ? new Date(`${paper.date}T00:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" })
    : paper.year;
  const links = [
    doi && { label: `DOI: ${doi}`, href: `https://doi.org/${doi}` },
    paper.url && { label: "Publisher page", href: paper.url },
    paper.pdfUrl && { label: "PDF", href: paper.pdfUrl },
    paper.codeUrl && { label: "Code / data", href: paper.codeUrl },
  ].filter(Boolean) as { label: string; href: string }[];
  const cite = `${authors.join(", ")} (${paper.year}). ${paper.title}. ${paper.venue}.${doi ? ` https://doi.org/${doi}` : ""}`;

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "ScholarlyArticle",
      headline: paper.title.slice(0, 110),
      name: paper.title,
      url,
      author: authors.map((name) => ({ "@type": "Person", name, ...(name.toLowerCase() === profile.name.toLowerCase() && { url: siteUrl }) })),
      datePublished: paper.date || paper.year,
      isPartOf: { "@type": paper.type === "Conference" ? "PublicationEvent" : "Periodical", name: paper.venue },
      abstract: paper.abstract || undefined,
      keywords: paper.keywords?.length ? paper.keywords.join(", ") : undefined,
      sameAs: [doi && `https://doi.org/${doi}`, paper.url].filter(Boolean),
      identifier: doi ? { "@type": "PropertyValue", propertyID: "DOI", value: doi } : undefined,
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
        { "@type": "ListItem", position: 2, name: "Research", item: `${siteUrl}/#research` },
        { "@type": "ListItem", position: 3, name: paper.title, item: url },
      ],
    },
  ];

  return (
    <div className="mx-auto min-h-dvh max-w-3xl px-6 py-12 md:py-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <header className="mb-10 flex items-center justify-between">
        <Link href="/" className="group inline-flex items-center gap-2.5" aria-label={`${profile.name}, home`}>
          <Logo className="size-8 transition-transform group-hover:-rotate-6" />
          <span className="text-sm font-semibold text-ink">{profile.name}</span>
        </Link>
        <ThemeToggle />
      </header>

      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-ink-3">
        <ol className="flex flex-wrap gap-1.5">
          <li><Link href="/" className="hover:text-ember">Home</Link> /</li>
          <li><Link href="/#research" className="hover:text-ember">Research</Link> /</li>
          <li aria-current="page" className="text-ink-2">{paper.type || "Paper"}</li>
        </ol>
      </nav>

      <main>
        <article>
          <h1 className="text-2xl leading-snug font-semibold tracking-tight text-ink sm:text-3xl">{paper.title}</h1>
          <p className="mt-4 text-ink-2"><Authors authors={paper.authors} me={profile.name} /></p>
          <p className="mt-2 text-sm text-ink-3">
            <span className="italic">{paper.venue}</span> · <time dateTime={paper.date || paper.year}>{published}</time>
            {paper.status && paper.status !== "Published" && <> · {paper.status}</>}
          </p>

          {links.length > 0 && (
            <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm">
              {links.map((l) => (
                <li key={l.href}>
                  <a href={l.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center font-medium text-ember hover:text-ember-deep">
                    {l.label} <ArrowUpRight className="ml-0.5 size-3.5" aria-hidden />
                  </a>
                </li>
              ))}
            </ul>
          )}

          {paper.abstract && (
            <section className="mt-10">
              <h2 className="text-xs font-semibold tracking-widest text-ember uppercase">Abstract</h2>
              <p className="mt-3 leading-relaxed whitespace-pre-line text-ink-2">{paper.abstract}</p>
            </section>
          )}

          {paper.keywords?.length > 0 && (
            <section className="mt-10">
              <h2 className="text-xs font-semibold tracking-widest text-ember uppercase">Keywords</h2>
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {paper.keywords.map((k) => <li key={k} className="rounded-md bg-chip px-2 py-1 text-xs font-medium text-ink-2">{k}</li>)}
              </ul>
            </section>
          )}

          <section className="mt-10">
            <h2 className="text-xs font-semibold tracking-widest text-ember uppercase">Cite this paper</h2>
            <p className="mt-3 rounded-lg border border-rule bg-card p-4 text-sm leading-relaxed text-ink-2 select-all">{cite}</p>
          </section>
        </article>

        {others.length > 0 && (
          <section className="mt-16 border-t border-rule pt-8">
            <h2 className="text-xs font-semibold tracking-widest text-ember uppercase">Other research</h2>
            <ul className="mt-4 space-y-3">
              {others.map((p) => (
                <li key={p.id}>
                  <Link href={`/research/${paperSlug(p)}`} className="font-medium text-ink hover:text-ember">{p.title}</Link>
                  <span className="block text-sm text-ink-3">{p.venue}, {p.year}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}
