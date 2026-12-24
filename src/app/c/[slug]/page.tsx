import type { Metadata } from "next";
import { CircleDraft } from "@/components/circles/CircleDraft";
import { CIRCLE_PRESETS, circleSlug } from "@/lib/circle-brand";
import { loadCirclePublication } from "@/lib/circle-publications";
import { siteUrl } from "@/lib/site";
import "@/styles/circles.css";

const draftMetadata: Metadata = {
  title: "Circle branding draft | New Future Bank",
  description: "A shared branding draft for review. Circle membership and organization affiliation are not established by this preview.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
  openGraph: { title: "Circle branding draft | New Future Bank", description: "A circle identity shared for review." },
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const { publication } = await loadCirclePublication(slug);
  if (!publication) return draftMetadata;
  const title = `${publication.brand.name} | New Future Bank`;
  const url = new URL(`/c/${publication.slug}`, siteUrl).href;
  return { title, description: publication.brand.welcome, alternates: { canonical: url }, referrer: "no-referrer", robots: { index: true, follow: true },
    openGraph: { title, description: publication.brand.welcome, url, siteName: "New Future Bank", type: "website" },
    twitter: { card: "summary_large_image", title, description: publication.brand.welcome } };
}

export default async function CircleDraftPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const foundingBrand = CIRCLE_PRESETS[0].brand;
  const result = await loadCirclePublication(slug);
  return <CircleDraft slug={slug} publication={result.publication} unavailable={result.status === "unavailable"} foundingBrand={result.status === "setup" && slug === circleSlug(foundingBrand.name) ? foundingBrand : null} />;
}
