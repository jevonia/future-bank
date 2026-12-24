"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { LoginModal } from "@/components/modals/LoginModal";
import { Dialog } from "@/components/ui/Dialog";
import { circleDraftPath, isExampleBrand, sameBrand, type CircleBrand } from "@/lib/circle-brand";
import { circleSaveSlug, circleSiteStatus, type CircleLink, type CircleMutation, type CircleSite, type CircleWorkspace } from "@/lib/circle-publishing";
import { circlePublishingService, type CirclePublishingService } from "@/lib/circle-publishing-client";
import { CircleMark, circleStyle } from "./CircleIdentity";
import { CirclePreview } from "./CirclePreview";

const EMPTY: CircleWorkspace = { authenticated: false, ready: false, canReview: false, sites: [], reviewQueue: [], published: [], unreadable: 0 };
type LivePage = { id: string; name: string; revision: number; own: boolean };

export function CirclePublishing({ brand, link, disabled, onOpen, onLink, onBusyChange, service = circlePublishingService }: {
  brand: CircleBrand;
  /** The account copy this draft belongs to, and the version its edits started from. */
  link: CircleLink | null;
  disabled: boolean;
  onOpen: (site: CircleSite) => void;
  /** Must be stable. Changes the link only, never the draft being edited. */
  onLink: (link: CircleLink | null) => void;
  onBusyChange: (busy: boolean) => void;
  service?: CirclePublishingService;
}) {
  const [workspace, setWorkspace] = useState<CircleWorkspace>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [authorized, setAuthorized] = useState(false);
  const [login, setLogin] = useState(false);
  const [reviewing, setReviewing] = useState<CircleSite | null>(null);
  const [reviewNote, setReviewNote] = useState("");
  const [checkedReview, setCheckedReview] = useState(false);
  const [offline, setOffline] = useState<LivePage | null>(null);
  const [offlineNote, setOfflineNote] = useState("");
  const [opening, setOpening] = useState<CircleSite | null>(null);
  const newDraftId = useRef<string | null>(null);
  const inFlight = useRef(false);
  const linkRef = useRef(link);
  useEffect(() => { linkRef.current = link; }, [link]);

  // Always read from the latest workspace, so refreshing updates the status and note shown here.
  const selected = link ? workspace.sites.find(site => site.id === link.id) || null : null;

  const applyWorkspace = useCallback((fresh: CircleWorkspace) => {
    setWorkspace(fresh);
    // A link left by another account, or to a removed circle, must not block saving a new one.
    if (fresh.ready && !fresh.unreadable && linkRef.current && !fresh.sites.some(site => site.id === linkRef.current?.id)) onLink(null);
  }, [onLink]);

  useEffect(() => {
    let active = true;
    service.load().then(result => { if (active) { applyWorkspace(result); setLoaded(true); } }).catch(reason => {
      if (active) { setError(reason instanceof Error ? reason.message : "Saved circles could not be loaded."); setLoaded(true); }
    });
    return () => { active = false; };
  }, [service, applyWorkspace]);

  useEffect(() => { queueMicrotask(() => setAuthorized(false)); }, [brand.name]);

  async function refresh() {
    try { setError(""); applyWorkspace(await service.load()); setLoaded(true); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Saved circles could not be loaded."); }
  }

  async function perform(work: () => Promise<unknown>, message: string) {
    if (inFlight.current) return;
    inFlight.current = true; setBusy(true); onBusyChange(true); setError(""); setNotice("");
    try {
      await work();
      // A write may succeed even if refreshing fails. Keep that distinction visible.
      setNotice(message); setReviewing(null); setOffline(null);
      applyWorkspace(await service.load());
    } catch (reason) { setError(reason instanceof Error ? reason.message : "That circle action could not be completed."); }
    finally { inFlight.current = false; setBusy(false); onBusyChange(false); }
  }

  async function saveCurrent(): Promise<CircleLink> {
    const id = link?.id || (newDraftId.current ??= crypto.randomUUID());
    const expectedRevision = link?.revision || 0, slug = circleSaveSlug(brand, link, id);
    await service.mutate({ action: "save", id, expectedRevision, slug, brand });
    // Each save adds one revision. Record it now, so a failed refresh cannot cause a false conflict.
    const saved = { id, slug, revision: expectedRevision + 1 };
    newDraftId.current = null; onLink(saved);
    return saved;
  }

  function submitCurrent() {
    if (!authorized) return;
    void perform(async () => {
      let version = selected && !edited ? { id: selected.id, revision: selected.revision } : null;
      if (!version) {
        version = await saveCurrent();
        // Show the saved version even if submission then fails.
        await service.load().then(applyWorkspace, () => {});
      }
      await service.mutate({ action: "submit", id: version.id, expectedRevision: version.revision, authorized: true });
    }, "Sent for coordinator review. Your public page will change only after approval.");
  }

  function reviewAction(action: "publish" | "changes_requested") {
    if (!reviewing) return;
    const mutation: CircleMutation = { action, id: reviewing.id, expectedRevision: reviewing.revision, note: reviewNote.trim() || null };
    void perform(() => service.mutate(mutation), action === "publish" ? "The reviewed version is now published." : "The host can see your note and revise the draft.");
  }

  function takeOffline() {
    if (!offline) return;
    void perform(() => service.mutate({ action: "unpublish", id: offline.id, expectedRevision: offline.revision, note: offlineNote.trim() || null }),
      offline.own ? "The public page is offline. Your draft is still available." : "The public page is offline. The host still has their draft.");
  }

  function askOffline(page: LivePage) { setOffline(page); setOfflineNote(""); setError(""); }

  function openSite(site: CircleSite) {
    newDraftId.current = null; onOpen(site); setOpening(null); setAuthorized(false); setError("");
    setNotice("Saved circle opened. Edits will stay private until approved.");
  }

  const edited = Boolean(selected && !sameBrand(brand, selected.brand));
  // Work that exists only on this device and would be replaced by opening a saved circle.
  const unsaved = selected ? edited : !isExampleBrand(brand) && !workspace.sites.some(site => sameBrand(site.brand, brand));
  const pending = selected?.review_state === "pending" && !edited;
  const stateLabel = selected ? edited ? "Edits on this device" : circleSiteStatus(selected) : link ? "Saved to your account" : "On this device";

  return <section className="circle-publishing" aria-labelledby="circle-publishing-title">
    <div className="circle-publishing-intro"><div><p className="circle-eyebrow">A place to keep it. A way to share it.</p><h2 id="circle-publishing-title">From a good idea to a local circle.</h2><p>Save your identity privately. Send it for review when the hosts and public details are ready. Your approved page gets a simple address.</p></div><ol className="circle-publishing-steps" aria-label="Publishing steps"><li><span>1</span>Save a draft</li><li><span>2</span>Coordinator review</li><li><span>3</span>Share your page</li></ol></div>
    {!loaded ? <p className="circle-publishing-loading" role="status">Checking your saved circles…</p> : !workspace.authenticated ? <div className="circle-publishing-entry"><p>Your work is already saved on this device. Sign in to keep a copy with your account and request publication.</p><button type="button" className="button-primary" onClick={() => setLogin(true)}>Sign in to save a circle <span aria-hidden="true">↗</span></button></div> : !workspace.ready ? <div className="circle-publishing-entry"><p>Account saving is being prepared for this bank. You can keep designing, download your draft, and share a review link in the meantime.</p><button type="button" className="button-secondary" onClick={refresh}>Check again</button></div> : <>
      <div className="circle-publishing-current"><div><span className={`circle-status ${selected?.is_published ? "circle-status-live" : ""}`}>{stateLabel}</span><h3>{brand.name || "Your new circle"}</h3><p>{link ? `/c/${link.slug}` : "Save a draft to hold its address."}</p>{selected?.is_published && <Link href={`/c/${selected.slug}`} target="_blank" rel="noreferrer">View published page <span aria-hidden="true">↗</span><span className="sr-only"> (opens in a new tab)</span></Link>}</div><div className="circle-publishing-controls"><button type="button" className="button-primary" disabled={disabled || busy} onClick={() => void perform(saveCurrent, "Draft saved to your account. Saved changes reach the public page only after approval.")}>{busy ? "Working…" : "Save to my account"}</button>{link && <button type="button" className="button-secondary" disabled={busy} onClick={() => { newDraftId.current = null; onLink(null); setNotice("You are starting a separate draft. Give it a different name to choose a new address."); }}>Start another circle</button>}</div></div>
      {selected?.review_note && <p className="circle-review-feedback"><strong>A note from your coordinator:</strong> {selected.review_note}</p>}
      <div className="circle-submit-row"><label><input type="checkbox" checked={authorized} onChange={event => setAuthorized(event.target.checked)} disabled={busy || pending} /><span>I have permission to represent this circle, and its welcome, hosts, and meeting details are ready to be public.</span></label><button type="button" className="button-secondary" disabled={disabled || busy || pending || !authorized} onClick={submitCurrent}>{pending ? "Awaiting review" : "Send for review"}</button></div>
      {selected?.is_published && <div className="circle-live-note"><p>Saved edits stay private. The approved version remains public until another version is approved or you take the page offline.</p><button type="button" disabled={busy} onClick={() => { if (selected.published_revision) askOffline({ id: selected.id, name: selected.brand.name, revision: selected.published_revision, own: true }); }}>Take page offline</button></div>}
      {workspace.sites.length > 0 && <div className="circle-saved-list"><div className="circle-saved-list-title"><h3>Your saved circles</h3><button type="button" onClick={refresh} disabled={busy}>Refresh</button></div><div>{workspace.sites.map(site => <button key={site.id} type="button" aria-pressed={link?.id === site.id} disabled={busy || disabled} onClick={() => { if (unsaved && !sameBrand(site.brand, brand)) setOpening(site); else openSite(site); }} style={circleStyle(site.brand)}><CircleMark brand={site.brand} /><span><strong>{site.brand.name}</strong><small>{circleSiteStatus(site)} · /c/{site.slug}</small></span><span aria-hidden="true">↗</span></button>)}</div></div>}
      {workspace.canReview && <div className="circle-review-queue"><h3>Coordinator review <span>{workspace.reviewQueue.length}</span></h3><p>Review checks the page and the host’s permission. Publication does not verify every member or create a private group.</p>{workspace.reviewQueue.length === 0 ? <p className="circle-review-empty">No circles are waiting for review.</p> : <ul>{workspace.reviewQueue.map(site => <li key={site.id}><div><strong>{site.brand.name}</strong><span>/c/{site.slug} · Version {site.revision}</span></div><button type="button" className="button-secondary" disabled={busy} onClick={() => { setReviewing(site); setReviewNote(""); setCheckedReview(false); setError(""); }}>Review circle</button></li>)}</ul>}</div>}
      {workspace.canReview && <div className="circle-review-queue"><h3>Published pages <span>{workspace.published.length}</span></h3><p>You can take any public page offline. The host keeps their draft and can send it for review again.</p>{workspace.published.length === 0 ? <p className="circle-review-empty">No circle pages are public right now.</p> : <ul>{workspace.published.map(page => <li key={page.site_id}><div><strong>{page.brand.name}</strong><span>/c/{page.slug} · Version {page.revision}</span></div><div className="circle-review-actions circle-row-actions"><Link className="button-secondary" href={`/c/${page.slug}`} target="_blank" rel="noreferrer">View page<span className="sr-only"> for {page.brand.name} (opens in a new tab)</span></Link><button type="button" className="button-secondary" disabled={busy} onClick={() => askOffline({ id: page.site_id, name: page.brand.name, revision: page.revision, own: workspace.sites.some(site => site.id === page.site_id) })}>Take offline<span className="sr-only">: {page.brand.name}</span></button></div></li>)}</ul>}</div>}
      {workspace.unreadable > 0 && <p className="circle-unreadable">{workspace.unreadable === 1 ? "One saved circle" : `${workspace.unreadable} saved circles`} could not be read and {workspace.unreadable === 1 ? "is" : "are"} not shown here. Everything else is still available.</p>}
    </>}
    {notice && <p role="status" className="circle-publish-notice">{notice}</p>}{error && <div className="form-error circle-publish-error" role="alert"><p>{error}</p><button type="button" disabled={busy} onClick={refresh}>Refresh saved circles</button></div>}
    <LoginModal isOpen={login} onClose={() => { setLogin(false); void refresh(); }} />
    <Dialog isOpen={Boolean(reviewing)} onClose={() => { if (!busy) setReviewing(null); }} title={reviewing ? `Review ${reviewing.brand.name}` : "Review circle"} description="This is the exact saved version that will be published.">
      {reviewing && <><div className="circle-review-preview"><CirclePreview brand={reviewing.brand} idPrefix="review-circle" /></div><Link className="circle-review-full-link" href={circleDraftPath(reviewing.brand)} target="_blank" rel="noreferrer">Open full review preview <span aria-hidden="true">↗</span><span className="sr-only"> (opens in a new tab)</span></Link><label className="form-label mt-5" htmlFor="circle-review-note">A note for the host<textarea id="circle-review-note" className="form-input" value={reviewNote} maxLength={1000} onChange={event => setReviewNote(event.target.value)} rows={3} disabled={busy} /></label><label className="circle-review-check"><input type="checkbox" checked={checkedReview} onChange={event => setCheckedReview(event.target.checked)} disabled={busy} /><span>I checked the public details and the host’s permission to represent this circle.</span></label><div className="circle-review-actions"><button type="button" className="button-primary" disabled={busy || !checkedReview} onClick={() => reviewAction("publish")}>Publish this version</button><button type="button" className="button-secondary" disabled={busy || !reviewNote.trim()} onClick={() => reviewAction("changes_requested")}>Ask for changes</button></div>{error && <p role="alert" className="form-error mt-4">{error}</p>}</>}
    </Dialog>
    <Dialog isOpen={Boolean(offline)} onClose={() => { if (!busy) setOffline(null); }} title={offline?.own === false ? `Take ${offline.name} offline?` : "Take this circle page offline?"} description={offline?.own === false ? "The public page will stop appearing. The host keeps their draft and can send it for review again." : "The public page will stop appearing. Your draft stays as it is, including edits you have not saved, and can be submitted for publication again."}>{offline?.own === false && <label className="form-label" htmlFor="circle-offline-note">Tell the host why (optional)<textarea id="circle-offline-note" className="form-input" value={offlineNote} maxLength={1000} onChange={event => setOfflineNote(event.target.value)} rows={3} disabled={busy} /></label>}<div className="circle-dialog-actions"><button type="button" className="button-primary" disabled={busy} onClick={takeOffline}>Take page offline</button></div>{error && <p role="alert" className="form-error mt-4">{error}</p>}</Dialog>
    <Dialog isOpen={Boolean(opening)} onClose={() => setOpening(null)} title="Replace the draft on this device?" description={`You have edits on this device that are not saved to your account. Opening the saved version of ${opening?.brand.name || "this circle"} replaces them.`}><div className="circle-dialog-actions"><button type="button" className="button-primary" onClick={() => setOpening(null)}>Keep my edits</button><button type="button" className="button-secondary" onClick={() => { if (opening) openSite(opening); }}>Open saved version</button></div></Dialog>
  </section>;
}
