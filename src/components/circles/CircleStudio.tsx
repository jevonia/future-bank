"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { LogoMark } from "@/components/illustrations";
import { Dialog } from "@/components/ui/Dialog";
import {
  BRAND_STORAGE_KEY, BRAND_TEXT_LIMITS, CIRCLE_COLORS, CIRCLE_KINDS, CIRCLE_MARKS, CIRCLE_PRESETS,
  MAX_BRAND_PAYLOAD, chooseLogoEncoding, circleDraftPath, circleLogoSvg, circleNameSlug, circleSlug, cleanBrandText, decodeCircleBrand,
  escapeBrandText, isExampleBrand, parseCircleBrand, sameBrand, type CircleBrand,
} from "@/lib/circle-brand";
import { CircleMark, circleStyle } from "./CircleIdentity";
import { CircleBrandBoard, CircleInvitation, CirclePreview } from "./CirclePreview";
import { CirclePublishing } from "./CirclePublishing";
import { parseCircleLink, type CircleLink } from "@/lib/circle-publishing";
import type { CirclePublishingService } from "@/lib/circle-publishing-client";

type PreviewTab = "page" | "invitation" | "brand";
const TABS: { id: PreviewTab; label: string }[] = [{ id: "page", label: "Circle page" }, { id: "invitation", label: "Invitation" }, { id: "brand", label: "Brand kit" }];
const MARK_NAMES = { doorstep: "Doorstep", bloom: "Growing together", sunrise: "New day" };

function downloadFile(contents: string, type: string, filename: string) {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function sharedPayload(): string | null {
  return new URLSearchParams(window.location.hash.slice(1)).get("brand");
}

/** Rendering must survive a draft that cannot be shared. */
function previewPath(brand: CircleBrand): string | null {
  try { return circleDraftPath(brand); } catch { return null; }
}

function invitationDocument(brand: CircleBrand): string {
  const color = CIRCLE_COLORS[brand.color];
  const text = Object.fromEntries(Object.entries(brand).filter(([, value]) => typeof value === "string").map(([key, value]) => [key, escapeBrandText(value as string)]));
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${text.name} · Invitation draft</title><style>*{box-sizing:border-box}body{margin:0;padding:32px;background:#edf0f5;color:#121633;font-family:Verdana,sans-serif}main{max-width:740px;margin:auto;padding:50px;background:${color.soft};border-top:14px solid ${color.ink}}svg{width:100%;height:auto}h1{font:700 clamp(42px,8vw,80px)/1.06 Georgia,serif;color:${color.ink};margin:40px 0}h1 em{font-style:normal;background:${color.accent}}h2{font:700 30px Georgia,serif}p{line-height:1.7;overflow-wrap:anywhere}.details{border-top:2px solid ${color.ink};padding-top:20px}.draft{font-size:12px;margin-top:34px}button{display:block;margin:20px auto;padding:12px 24px;font:inherit;cursor:pointer}@media print{body{padding:0;background:white}main{max-width:none;min-height:95vh;print-color-adjust:exact;-webkit-print-color-adjust:exact}button{display:none}@page{margin:12mm;size:letter}}</style><main>${circleLogoSvg(brand)}<p>${text.area}</p><h1>Good things<br>start with<br><em>each other.</em></h1><p>${text.welcome}</p><div class="details"><h2>${text.gathering || "Our first get-together"}</h2><p>${text.place}<br>Hosted by ${text.host}</p><p>Part of New Future Bank · <a href="https://newfuturebank.com">newfuturebank.com</a></p></div><p class="draft">Design draft. Gathering details are proposed. This invitation does not open circle membership.</p></main><button onclick="window.print()">Print / save as PDF</button></html>`;
}

/** Raster-only input is decoded and re-encoded, never embedded as supplied markup. */
async function readLogo(file: File): Promise<string> {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) throw new Error("Choose a PNG, JPG, or WebP image.");
  if (file.size > 2 * 1024 * 1024) throw new Error("Choose a logo smaller than 2 MB.");
  const objectUrl = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = objectUrl;
    await image.decode();
    if (image.naturalWidth * image.naturalHeight > 24_000_000) throw new Error("Choose a smaller image, up to 24 megapixels.");
    const canvas = document.createElement("canvas");
    canvas.width = 160; canvas.height = 160;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser could not prepare this logo.");
    const scale = Math.min(144 / image.naturalWidth, 144 / image.naturalHeight);
    const width = image.naturalWidth * scale, height = image.naturalHeight * scale;
    context.drawImage(image, (160 - width) / 2, (160 - height) / 2, width, height);
    const logo = chooseLogoEncoding(type => {
      if (type === "image/jpeg") {
        // JPEG has no transparency. Without this, clear areas turn black.
        context.globalCompositeOperation = "destination-over";
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, 160, 160);
      }
      return canvas.toDataURL(type, .8);
    });
    if (!logo) throw new Error("This logo has too much detail. Try a simpler or smaller image.");
    return logo;
  } finally { URL.revokeObjectURL(objectUrl); }
}

export function CircleStudio({ publishingService, previewSession = false }: { publishingService?: CirclePublishingService; previewSession?: boolean }) {
  const [brand, setBrand] = useState<CircleBrand>(CIRCLE_PRESETS[0].brand);
  const [ready, setReady] = useState(false);
  const [saved, setSaved] = useState(false);
  const [tab, setTab] = useState<PreviewTab>("page");
  const [frame, setFrame] = useState<"wide" | "phone">("wide");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [shareLink, setShareLink] = useState("");
  const [logoLoading, setLogoLoading] = useState(false);
  // Saved with the draft, so a reload still knows which account copy it belongs to.
  const [link, setLink] = useState<CircleLink | null>(null);
  const [incoming, setIncoming] = useState<CircleBrand | null>(null);
  const [cloudBusy, setCloudBusy] = useState(false);
  const logoRequest = useRef(0);
  const importInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (previewSession) { queueMicrotask(() => setReady(true)); return; }
    // Restore after hydration; do not overwrite a stored draft with the initial preset.
    const restore = () => {
      const payload = sharedPayload();
      const shared = payload ? decodeCircleBrand(payload) : null;
      if (payload && !shared) setError("That shared draft could not be opened. Your saved draft is still available below.");
      let own: CircleBrand | null = null, ownLink: CircleLink | null = null;
      try {
        const stored = localStorage.getItem(BRAND_STORAGE_KEY);
        if (stored && stored.length <= MAX_BRAND_PAYLOAD) {
          const data = JSON.parse(stored);
          own = parseCircleBrand(data);
          if (own) ownLink = parseCircleLink(data.site);
        }
        if (stored && !own && !shared) setError("The saved draft could not be read. You can start from an example or import a downloaded draft.");
      } catch { /* Drafting still works when browser storage is unavailable. */ }
      // Autosave keeps one draft per browser, so ask before a shared copy replaces real work.
      const ask = Boolean(shared && own && !sameBrand(shared, own) && (ownLink || !isExampleBrand(own)));
      if (shared && !ask) {
        setBrand(shared);
        if (own && sameBrand(shared, own)) setLink(ownLink);
        setNotice("Shared draft opened. Changes you make here are your own copy.");
      } else if (own) {
        setBrand(own); setLink(ownLink);
        if (ask) setIncoming(shared);
        else setNotice("Your draft is ready to keep working on.");
      }
      setReady(true);
    };
    queueMicrotask(restore);
  }, [previewSession]);

  useEffect(() => {
    if (!ready || previewSession) return;
    try {
      localStorage.setItem(BRAND_STORAGE_KEY, JSON.stringify({ ...brand, site: link }));
      // The shared copy now lives in storage. Leaving it in the address would undo later edits on reload.
      if (!incoming && sharedPayload() !== null) window.history.replaceState(null, "", window.location.pathname + window.location.search);
      queueMicrotask(() => setSaved(true));
    } catch { queueMicrotask(() => setSaved(false)); }
  }, [brand, link, incoming, ready, previewSession]);

  function update<K extends keyof CircleBrand>(key: K, value: CircleBrand[K]) {
    const clean = key in BRAND_TEXT_LIMITS ? cleanBrandText(value as string) : value;
    setBrand(current => ({ ...current, [key]: clean }));
    setShareLink(""); setNotice(""); setError("");
  }

  function openShared() {
    if (!incoming) return;
    setBrand(incoming); setLink(null); setIncoming(null); setShareLink(""); setError("");
    setNotice("Shared draft opened. Changes you make here are your own copy.");
  }

  function keepOwnDraft() { setIncoming(null); setNotice("Your own draft is still here. The shared draft was not opened."); }

  async function share() {
    try {
      const url = new URL(circleDraftPath(brand), window.location.origin).href;
      setShareLink(url);
      try { await navigator.clipboard.writeText(url); setNotice("Review link copied. Anyone with this link can see this version of the draft."); }
      catch { setNotice("Your review link is ready. Select it below to copy it."); }
    } catch (reason) { setError(reason instanceof Error ? reason.message : "The review link could not be created."); }
  }

  async function uploadLogo(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; event.target.value = "";
    if (!file) return;
    const request = ++logoRequest.current;
    setLogoLoading(true); setError("");
    try { const logo = await readLogo(file); if (request === logoRequest.current) update("logo", logo); }
    catch (reason) { if (request === logoRequest.current) setError(reason instanceof Error ? reason.message : "That image could not be opened."); }
    finally { if (request === logoRequest.current) setLogoLoading(false); }
  }

  async function importDraft(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; event.target.value = "";
    if (!file) return;
    try {
      if (file.size > MAX_BRAND_PAYLOAD) throw new Error("Choose a circle draft smaller than 48 KB.");
      const restored = parseCircleBrand(JSON.parse(await file.text()));
      if (!restored) throw new Error("This file is not a supported circle branding draft.");
      logoRequest.current++; setLogoLoading(false); setLink(null); setBrand(restored); setShareLink(""); setError(""); setNotice("Draft imported and ready to edit.");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "That draft could not be imported."); }
  }

  const slug = circleSlug(brand.name);
  const address = link?.slug || circleNameSlug(brand.name);
  const draftPath = previewPath(brand);

  return <div className="circle-studio">
    <header className="circle-studio-header"><Link href="/" className="circle-bank-link"><LogoMark className="h-9 w-9" /><span>New Future Bank</span></Link><div><span className="circle-studio-label">Circle studio</span><a href="#circle-publishing-title">Save &amp; publish <span aria-hidden="true">↓</span></a><Link href="/">Back to the bank <span aria-hidden="true">↗</span></Link></div></header>
    <main>
      <section className="circle-studio-intro"><div><p className="circle-eyebrow">Familiar faces. A place of your own.</p><h1>Your people.<br />Your place. <span>Your circle.</span></h1><p>A little corner of New Future Bank that feels like you.<br className="hidden sm:block" /> Give your circle a name, a look, and a warm welcome.</p></div><div className="circle-studio-seal" aria-hidden="true"><span>Rooted here.</span><svg viewBox="0 0 80 80"><path d="M40 66V30M40 47C18 49 12 31 13 24c18-1 28 8 27 23Zm0-12C38 13 53 8 68 12c0 18-9 26-28 23Z" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></svg><span>Connected everywhere.</span></div></section>

      <div className="circle-studio-workspace">
        <section className="circle-editor" aria-labelledby="circle-editor-title">
          <div className="circle-editor-heading"><h2 id="circle-editor-title">Make yourself at home.</h2><p>Start with an example. Make it your own.</p></div>
          <fieldset className="circle-presets"><legend className="sr-only">Example circle</legend>{CIRCLE_PRESETS.map(preset => <button key={preset.id} type="button" disabled={!ready || logoLoading || cloudBusy} onClick={() => { setLink(null); setBrand({ ...preset.brand }); setShareLink(""); setError(""); setNotice(`${preset.label} example loaded. You can change every detail below.`); }}><span style={circleStyle(preset.brand)}><CircleMark brand={preset.brand} /></span>{preset.label}<span aria-hidden="true">↗</span></button>)}</fieldset>

          <fieldset className="circle-fields" disabled={!ready || cloudBusy}><legend><span>01</span> The introduction</legend>
            <label htmlFor="circle-name">Circle name<input id="circle-name" value={brand.name} maxLength={BRAND_TEXT_LIMITS.name} onChange={event => update("name", event.target.value)} /></label>
            <div className="circle-address"><span>{link ? "Your circle’s address" : "Proposed address"}</span><p>{address ? `/c/${address}` : "Chosen when you save"}</p><small>{!address ? "Web addresses use the letters a to z and numbers. We’ll add a short code to make one for this name." : link ? "This address stays with your saved circle. Publication needs coordinator approval." : "A local draft does not reserve or publish this address."}</small></div>
            <label htmlFor="circle-kind">Your kind of community<select id="circle-kind" value={brand.kind} onChange={event => update("kind", event.target.value as CircleBrand["kind"])}>{CIRCLE_KINDS.map(kind => <option key={kind}>{kind}</option>)}</select></label>
            <label htmlFor="circle-area">A line about your place<input id="circle-area" value={brand.area} maxLength={BRAND_TEXT_LIMITS.area} onChange={event => update("area", event.target.value)} /></label>
            <label htmlFor="circle-welcome">Your welcome<textarea id="circle-welcome" rows={4} value={brand.welcome} maxLength={BRAND_TEXT_LIMITS.welcome} onChange={event => update("welcome", event.target.value)} /><span className="circle-field-hint">A few words about who you are and what brings you together.</span></label>
          </fieldset>

          <fieldset className="circle-fields" disabled={!ready || cloudBusy}><legend><span>02</span> The look</legend>
            <fieldset className="circle-color-picker"><legend>Your circle’s color</legend><div>{Object.entries(CIRCLE_COLORS).map(([key, color]) => <button type="button" key={key} aria-label={color.name} aria-pressed={brand.color === key} title={color.name} style={{ background: color.ink }} onClick={() => update("color", key as CircleBrand["color"])}>{brand.color === key && <span aria-hidden="true">✓</span>}</button>)}</div><p>{CIRCLE_COLORS[brand.color].name}</p></fieldset>
            <fieldset className="circle-mark-picker"><legend>A mark to gather around</legend><div>{CIRCLE_MARKS.map(mark => <button key={mark} type="button" aria-label={MARK_NAMES[mark]} aria-pressed={!brand.logo && brand.mark === mark} style={circleStyle(brand)} onClick={() => { logoRequest.current++; setLogoLoading(false); setBrand(current => ({ ...current, mark, logo: null })); setShareLink(""); setError(""); }}><CircleMark brand={{ ...brand, mark, logo: null }} /><span>{MARK_NAMES[mark]}</span></button>)}</div></fieldset>
            <div className="circle-upload"><label htmlFor="circle-logo" className="circle-upload-label">{logoLoading ? "Preparing your logo…" : brand.logo ? "Replace your logo" : "+ Or use your own logo"}<input id="circle-logo" type="file" accept="image/png,image/jpeg,image/webp" onChange={uploadLogo} disabled={logoLoading} /></label><p>PNG, JPG, or WebP, up to 2 MB. Choose a mark above to remove an upload.</p></div>
          </fieldset>

          <fieldset className="circle-fields" disabled={!ready || cloudBusy}><legend><span>03</span> A reason to meet</legend>
            <label htmlFor="circle-host">Who will welcome people?<input id="circle-host" value={brand.host} maxLength={BRAND_TEXT_LIMITS.host} onChange={event => update("host", event.target.value)} /></label>
            <label htmlFor="circle-gathering-description">Your first gathering<input id="circle-gathering-description" value={brand.gathering} maxLength={BRAND_TEXT_LIMITS.gathering} onChange={event => update("gathering", event.target.value)} /></label>
            <label htmlFor="circle-place">A place to meet<input id="circle-place" value={brand.place} maxLength={BRAND_TEXT_LIMITS.place} onChange={event => update("place", event.target.value)} /><span className="circle-field-hint">Use a public meeting place. Leave private addresses out of shared drafts.</span></label>
          </fieldset>
          <div className="circle-save-state"><span aria-hidden="true">{saved ? "●" : "○"}</span>{!ready ? "Opening your draft…" : previewSession ? "Preview changes stay in this tab" : saved ? "Saved on this device" : "Browser storage is unavailable. Download your draft to keep it."}<div className="circle-local-actions"><button type="button" onClick={() => importInput.current?.click()} disabled={!ready || cloudBusy}>Import a draft</button><a href="#circle-publishing-title">Save &amp; publish ↓</a></div><input ref={importInput} type="file" accept="application/json,.json" onChange={importDraft} className="sr-only" aria-label="Import circle branding draft" tabIndex={-1} /></div>
        </section>

        <section className="circle-preview-workspace" aria-labelledby="circle-preview-title">
          <div className="circle-preview-sticky">
            <div className="circle-preview-title"><div><span className="circle-live-dot" aria-hidden="true" /><h2 id="circle-preview-title">Watch your circle take shape</h2></div><span>Live preview</span></div>
            <div className="circle-preview-toolbar"><div className="circle-preview-tabs" role="group" aria-label="Preview format">{TABS.map(item => <button type="button" key={item.id} aria-pressed={tab === item.id} onClick={() => setTab(item.id)}>{item.label}</button>)}</div>{tab === "page" && <div className="circle-frame-controls" role="group" aria-label="Preview width"><button type="button" aria-label="Wide preview" aria-pressed={frame === "wide"} onClick={() => setFrame("wide")}><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="13" rx="2" /><path d="M8 21h8m-4-4v4" /></svg></button><button type="button" aria-label="Phone preview" aria-pressed={frame === "phone"} onClick={() => setFrame("phone")}><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2" /><path d="M10 18h4" /></svg></button></div>}</div>
            <div className={`circle-preview-stage circle-preview-${tab}`}>
              {tab === "page" && <div className={`circle-browser-frame ${frame === "phone" ? "circle-phone-frame" : ""}`}><div className="circle-browser-bar"><span aria-hidden="true">● ● ●</span><span>newfuturebank.com/c/{address || "…"}</span><span className="circle-browser-draft">Draft</span></div><CirclePreview brand={brand} /></div>}
              {tab === "invitation" && <CircleInvitation brand={brand} />}
              {tab === "brand" && <CircleBrandBoard brand={brand} />}
            </div>
            <div className="circle-preview-caption"><span>✳</span><p>Your name leads. The connection stays.<br /><strong>One circle, part of something bigger.</strong></p></div>
            <div className="circle-studio-actions"><button type="button" className="button-primary" onClick={share} disabled={!ready || logoLoading}>Share a review link <span aria-hidden="true">↗</span></button>{draftPath && <Link href={draftPath} target="_blank" rel="noreferrer" className="button-secondary">Open full preview<span className="sr-only"> (opens in a new tab)</span></Link>}</div>
            <p className="circle-share-note">Review links include your draft text and logo. Anyone with the link can view that version. Later edits need a new link.</p>
            {shareLink && <label className="circle-share-link" htmlFor="circle-review-link">Your review link<input id="circle-review-link" readOnly value={shareLink} onFocus={event => event.target.select()} /></label>}
            <p role="status" className="circle-action-notice">{notice}</p>{error && <p role="alert" className="form-error">{error}</p>}
          </div>
        </section>
      </div>

      <CirclePublishing brand={brand} link={link} disabled={!ready || logoLoading} service={publishingService} onBusyChange={setCloudBusy} onLink={setLink} onOpen={site => { logoRequest.current++; setLogoLoading(false); setBrand(site.brand); setLink({ id: site.id, slug: site.slug, revision: site.revision }); setShareLink(""); setNotice(""); setError(""); }} />

      <section className="circle-take-home" aria-labelledby="circle-take-home-title"><div><p className="circle-eyebrow">From the screen to the noticeboard</p><h2 id="circle-take-home-title">Take your circle with you.</h2><p>The same welcome, wherever a neighbor finds you.</p></div><div className="circle-downloads"><button type="button" disabled={!ready || logoLoading} onClick={() => downloadFile(circleLogoSvg(brand), "image/svg+xml", `${slug}-logo.svg`)}><span aria-hidden="true">↧</span><strong>Your circle logo</strong><small>SVG · ready for print and web</small></button><button type="button" disabled={!ready || logoLoading} onClick={() => downloadFile(invitationDocument(brand), "text/html", `${slug}-invitation.html`)}><span aria-hidden="true">↧</span><strong>Your invitation</strong><small>HTML · open to print or save as PDF</small></button><button type="button" disabled={!ready || logoLoading} onClick={() => downloadFile(JSON.stringify(brand, null, 2), "application/json", `${slug}-brand.json`)}><span aria-hidden="true">↧</span><strong>Your saved draft</strong><small>JSON · import to keep editing</small></button></div></section>
      <section className="circle-shared-foundation"><LogoMark className="h-12 w-12" /><div><h2>A familiar place in a shared community.</h2><p>Every circle keeps the same promise: every hour counts equally, everyone can ask for help, and you can always say no. Local branding gives that promise a familiar face.</p><p className="circle-draft-boundary">Public pages need coordinator approval. Publishing an identity does not verify every member or create a private member group.</p></div><Link href="/standing">How neighbors build trust <span aria-hidden="true">↗</span></Link></section>
    </main>
    <Dialog isOpen={Boolean(incoming)} onClose={keepOwnDraft} title="Open this shared draft?" description={`You already have a draft on this device${brand.name.trim() ? ` for ${brand.name.trim()}` : ""}. Opening the shared draft for ${incoming?.name.trim() || "another circle"} replaces it here.${link ? " The version saved to your account stays as it is." : ""}`}>
      <div className="circle-dialog-actions"><button type="button" className="button-primary" onClick={keepOwnDraft}>Keep my draft</button><button type="button" className="button-secondary" onClick={() => { downloadFile(JSON.stringify(brand, null, 2), "application/json", `${slug}-brand.json`); openShared(); }}>Download mine, then open</button><button type="button" className="button-secondary" onClick={openShared}>Replace my draft</button></div>
    </Dialog>
    <footer className="circle-studio-footer"><span>Made for neighbors. Part of New Future Bank.</span><Link href="/privacy">Privacy and terms</Link></footer>
  </div>;
}
