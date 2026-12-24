"use client";

import Link from "next/link";
import { useRef } from "react";
import { LogoMark } from "@/components/illustrations";
import type { CircleBrand } from "@/lib/circle-brand";
import { CircleMark, CircleScene, circleStyle } from "./CircleIdentity";

export function CirclePreview({ brand, published = false, idPrefix = "circle" }: { brand: CircleBrand; published?: boolean; idPrefix?: string }) {
  const gatheringRef = useRef<HTMLElement>(null);
  return <article className="circle-page" style={circleStyle(brand)} aria-label={published ? "Local circle page" : "Circle page preview"}>
    <header className="circle-page-header">
      <div className="circle-lockup"><CircleMark brand={brand} /><div><p className="circle-name">{brand.name.trim() || "Your circle’s name"}</p><p className="circle-attribution">Part of New Future Bank</p></div></div>
      <span className="circle-page-tag">{brand.kind}</span>
    </header>
    <section className="circle-page-hero">
      <div className="circle-hero-copy"><p className="circle-eyebrow">{brand.area || "Good neighbors start here"}</p>
        <h2>A little time.<br />A lot of possibility.</h2>
        <p className="circle-welcome">{brand.welcome || "Share what you know. Ask for what you need. Get to know the people around you."}</p>
        <button type="button" className="circle-button" onClick={() => gatheringRef.current?.scrollIntoView({ block: "center" })}>Meet your neighbors <span aria-hidden="true">↗</span></button>
        <p className="circle-hero-note">Every hour counts the same. Everyone has something to give.</p>
      </div>
      <CircleScene className="circle-hero-scene" />
    </section>
    <section className="circle-board" aria-labelledby={`${idPrefix}-board-title`}>
      <div className="circle-section-top"><h3 id={`${idPrefix}-board-title`}>It starts with something small.</h3><span>Example exchanges</span></div>
      <div className="circle-examples">
        <div><span className="circle-example-icon" aria-hidden="true">↗</span><p className="circle-eyebrow">Something to offer</p><h4>A little phone help</h4><p>Video calls, settings, and those small things that get us stuck.</p></div>
        <div><span className="circle-example-icon" aria-hidden="true">↙</span><p className="circle-eyebrow">Something to ask for</p><h4>A hand in the garden</h4><p>A few seedlings, a shared afternoon, and room to grow.</p></div>
        <div><span className="circle-example-icon" aria-hidden="true">↔</span><p className="circle-eyebrow">Something to share</p><h4>A skill over a cup of tea</h4><p>Mending, a new language, or a recipe worth passing on.</p></div>
      </div>
    </section>
    <section className="circle-gathering" id={`${idPrefix}-gathering`} ref={gatheringRef}>
      <div className="circle-calendar" aria-hidden="true"><span>Let’s</span><strong>meet</strong><span>around a table</span></div>
      <div><p className="circle-eyebrow">{published ? "A place to start" : "A place to start · Proposed gathering"}</p><h3>{brand.gathering || "Our first get-together"}</h3><p>{brand.place || "A familiar place in the neighborhood"}</p><p className="circle-host">Hosted by {brand.host || "your local hosts"}</p></div>
    </section>
    <footer className="circle-page-footer"><div><LogoMark className="h-7 w-7" /><p>A local circle.<br /><strong>A wider community.</strong></p></div><Link href="/#how-it-works">How the time bank works <span aria-hidden="true">↗</span></Link></footer>
  </article>;
}

export function CircleInvitation({ brand }: { brand: CircleBrand }) {
  return <article className="circle-invitation" style={circleStyle(brand)} aria-label="Invitation preview">
    <div className="circle-invitation-top"><CircleMark brand={brand} /><span>A neighborly invitation</span></div>
    <p className="circle-invitation-area">{brand.area || "Good neighbors start here"}</p>
    <h2>Good things<br />start with<br /><em>each other.</em></h2>
    <CircleScene className="circle-invitation-scene" />
    <div className="circle-invitation-bottom"><h3>{brand.name || "Your circle’s name"}</h3><p>{brand.gathering || "Our first get-together"}<br />{brand.place || "A familiar place near you"}</p><p className="circle-invitation-network">Part of New Future Bank · newfuturebank.com</p></div>
    <p className="circle-print-draft">Design draft. Gathering details are proposed.</p>
  </article>;
}

export function CircleBrandBoard({ brand }: { brand: CircleBrand }) {
  return <div className="circle-brand-board" style={circleStyle(brand)}>
    <div className="circle-brand-lockup"><CircleMark brand={brand} /><h2>{brand.name || "Your circle’s name"}</h2><p>Part of New Future Bank</p></div>
    <div className="circle-brand-rules"><div><span className="circle-palette-swatch" style={{ background: "var(--circle-ink)" }} /><strong>Your circle’s color</strong><p>For your mark, links, and invitations.</p></div><div><span className="circle-palette-swatch" style={{ background: "var(--circle-accent)" }} /><strong>A shared bit of sunshine</strong><p>A connection to the wider bank.</p></div></div>
    <div className="circle-brand-type"><span>Familiar words. Familiar type.</span><h3>Everyone has<br />something to give.</h3><p>Georgia for a warm welcome. Verdana for everyday reading. Both are already on most devices.</p></div>
    <div className="circle-brand-note"><strong>Your identity, in good company.</strong><p>Your name and mark lead. “Part of New Future Bank” stays with them on the page, on paper, and wherever your circle is shared.</p></div>
  </div>;
}
