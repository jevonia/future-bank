import { CIRCLE_PRESETS } from "../../src/lib/circle-brand";
import { validateCircleMutation, type CirclePublication, type CircleSite } from "../../src/lib/circle-publishing";
import type { CirclePublishingService } from "../../src/lib/circle-publishing-client";

const sampleId = "10000000-0000-4000-8000-000000000001";
export const sampleCirclePublication: CirclePublication = { site_id: sampleId, slug: "newark-neighbors", brand: CIRCLE_PRESETS[0].brand, revision: 1, published_at: "2026-10-21T12:00:00Z" };

/** Development UI fixture only. Database authorization is tested separately in PGlite. */
export function createCircleDemoService(): CirclePublishingService {
  const owned = new Set([sampleId]);
  const sites: CircleSite[] = [
    { id: sampleId, slug: "newark-neighbors", brand: structuredClone(CIRCLE_PRESETS[0].brand), revision: 1, review_state: "draft", review_note: null, is_published: false, published_revision: null, published_at: null },
    { id: "10000000-0000-4000-8000-000000000002", slug: "common-ground-circle", brand: structuredClone(CIRCLE_PRESETS[2].brand), revision: 1, review_state: "pending", review_note: null, is_published: false, published_revision: null, published_at: null },
  ];
  // Public snapshots stay separate from drafts, as they do in the database.
  const live = new Map<string, CirclePublication>();
  return {
    async load() { return structuredClone({ authenticated: true, ready: true, canReview: true, sites: sites.filter(site => owned.has(site.id)), reviewQueue: sites.filter(site => site.review_state === "pending"), published: [...live.values()], unreadable: 0 }); },
    async mutate(input) {
      const mutation = validateCircleMutation(input);
      let site = sites.find(site => site.id === mutation.id);
      if (mutation.action === "save") {
        if (!site) {
          if (sites.some(existing => existing.slug === mutation.slug)) throw new Error("That address already belongs to a sample circle. Open its saved draft below.");
          site = { id: mutation.id, slug: mutation.slug, brand: structuredClone(mutation.brand), revision: 1, review_state: "draft", review_note: null, is_published: false, published_revision: null, published_at: null };
          sites.push(site); owned.add(site.id);
        } else {
          if (site.revision !== mutation.expectedRevision) throw new Error("This sample draft changed. Reload it before saving.");
          site.brand = structuredClone(mutation.brand); site.revision++; site.review_state = "draft";
        }
        return site.id;
      }
      if (!site) throw new Error("That sample circle could not be found.");
      if (mutation.action !== "unpublish" && site.revision !== mutation.expectedRevision) throw new Error("This sample draft changed. Reload it before continuing.");
      if (mutation.action === "submit") site.review_state = "pending";
      if (mutation.action === "publish") { site.is_published = true; site.published_revision = site.revision; site.published_at = new Date().toISOString(); site.review_state = "draft"; site.review_note = mutation.note; live.set(site.id, { site_id: site.id, slug: site.slug, brand: structuredClone(site.brand), revision: site.revision, published_at: site.published_at }); }
      if (mutation.action === "changes_requested") { site.review_state = "changes_requested"; site.review_note = mutation.note; }
      if (mutation.action === "unpublish") { site.is_published = false; site.review_state = "draft"; site.review_note = mutation.note ?? site.review_note; live.delete(site.id); }
      return site.id;
    },
  };
}
