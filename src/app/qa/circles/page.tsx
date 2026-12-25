import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CirclePublishingDemo } from "@/components/circles/CirclePublishingDemo";
import { CircleDraft } from "@/components/circles/CircleDraft";
import { sampleCirclePublication } from "../../../../tests/fixtures/circle-publishing";
import "@/styles/circles.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Circle publishing workflow preview | New Future Bank", robots: { index: false, follow: false } };

export default async function CirclePublishingFixture({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  // Sample data is held in this tab, with no bank reads, writes, or identity grants.
  // Unlike the dashboard fixture, this standalone mock needs no hosted credentials.
  if (process.env.NODE_ENV !== "development") notFound();
  const published = (await searchParams).view === "published";
  return <><div className="circle-demo-banner"><div><p><strong>Workflow preview · Sample data only.</strong> Changes stay in this tab. Nothing is saved to the bank or published.</p><Link href={published ? "/qa/circles#circle-publishing-title" : "/qa/circles?view=published"}>{published ? "Try the publishing workflow" : "Preview a published page"} ↗</Link></div></div>{published ? <CircleDraft slug="newark-neighbors" publication={sampleCirclePublication} /> : <CirclePublishingDemo />}</>;
}
