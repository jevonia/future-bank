"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { circleSlug, decodeCircleBrand, encodeCircleBrand, type CircleBrand } from "@/lib/circle-brand";
import { CirclePreview } from "./CirclePreview";
import type { CirclePublication } from "@/lib/circle-publishing";

export function CircleDraft({ slug, foundingBrand = null, publication = null, unavailable = false }: { slug: string; foundingBrand?: CircleBrand | null; publication?: CirclePublication | null; unavailable?: boolean }) {
  const [draft, setDraft] = useState<{ brand: CircleBrand | null; loaded: boolean; published: boolean }>({ brand: publication?.brand || foundingBrand, loaded: Boolean(publication || foundingBrand), published: Boolean(publication) });
  useEffect(() => {
    function read() {
      const payload = new URLSearchParams(window.location.hash.slice(1)).get("brand");
      const brand = payload !== null ? decodeCircleBrand(payload) : publication?.brand || foundingBrand;
      const valid = payload !== null ? brand && circleSlug(brand.name) === slug ? brand : null : brand;
      const published = payload === null && Boolean(publication);
      setDraft({ brand: valid, loaded: true, published });
      document.title = valid ? `${valid.name || "Your circle"}${published ? "" : " · Branding draft"} | New Future Bank` : "Circle page | New Future Bank";
    }
    queueMicrotask(read);
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [slug, foundingBrand, publication]);

  if (!draft.loaded) return <main className="circle-draft-empty"><p role="status">Opening the circle draft…</p></main>;
  if (!draft.brand) return <main className="circle-draft-empty"><p className="circle-eyebrow">Local circles</p><h1>{unavailable ? "This circle page is temporarily unavailable." : "There is no public circle page here yet."}</h1><p>{unavailable ? "Please try again shortly. Your review link can still open a shared branding draft." : "A saved circle becomes public after coordinator approval. If you were sent a draft, use its full review link, including the part after #."}</p><Link className="button-primary" href="/circles">Open the circle studio</Link></main>;
  return <div className="circle-draft-page">{draft.published ? <div className="circle-public-banner"><p>A local circle of <strong>New Future Bank</strong></p><Link href="/">Explore the time bank <span aria-hidden="true">↗</span></Link></div> : <div className="circle-draft-banner"><p><strong>Branding draft</strong><span>For review. This circle is not accepting members here.</span></p><Link href={`/circles#brand=${encodeCircleBrand(draft.brand)}`}>Make your own copy <span aria-hidden="true">↗</span></Link></div>}<main><h1 className="sr-only">{draft.brand.name || "Your circle"}{draft.published ? "" : ": branding preview"}</h1><CirclePreview brand={draft.brand} published={draft.published} /></main><div className="circle-draft-bottom"><p>{draft.published ? "Offer a skill or ask for help through the shared New Future Bank community." : "Example exchanges and proposed gathering details. Organization affiliation has not been verified."}</p><Link href={draft.published ? "/" : "/circles"}>{draft.published ? "Find out how to join" : "Create a circle’s identity"}</Link></div></div>;
}
