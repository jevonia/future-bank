import { circleNameSlug, circleSlug, parseCircleBrand, type CircleBrand } from "./circle-brand";

export type CircleSite = {
  id: string;
  slug: string;
  brand: CircleBrand;
  revision: number;
  review_state: "draft" | "pending" | "changes_requested";
  review_note: string | null;
  is_published: boolean;
  published_revision: number | null;
  published_at: string | null;
};
export type CircleWorkspace = {
  authenticated: boolean;
  ready: boolean;
  canReview: boolean;
  sites: CircleSite[];
  reviewQueue: CircleSite[];
  /** Live public pages, listed for coordinators only. */
  published: CirclePublication[];
  /** Saved records this version of the app could not read. */
  unreadable: number;
};
/** Ties the draft on this device to its account copy and the version it started from. */
export type CircleLink = { id: string; slug: string; revision: number };
export type CirclePublication = { site_id: string; slug: string; brand: CircleBrand; revision: number; published_at: string };
export type CircleSave = { action: "save"; id: string; expectedRevision: number; slug: string; brand: CircleBrand };
export type CircleSubmission = { action: "submit"; id: string; expectedRevision: number; authorized: true };
export type CircleReview = { action: "publish" | "changes_requested" | "unpublish"; id: string; expectedRevision: number; note: string | null };
export type CircleMutation = CircleSave | CircleSubmission | CircleReview;

// Accept every UUID the database accepts. A stricter check here would make a
// record that was saved directly through the database unreadable in the app.
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const CIRCLE_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export class CircleInputError extends Error {}

export function validateCircleMutation(value: unknown): CircleMutation {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new CircleInputError("Choose a circle action.");
  const data = value as Record<string, unknown>;
  if (typeof data.id !== "string" || !UUID.test(data.id) || !Number.isInteger(data.expectedRevision) ||
    (data.expectedRevision as number) < 0 || (data.expectedRevision as number) >= 2147483647) throw new CircleInputError("Reload the saved circle before trying again.");
  const common = { id: data.id, expectedRevision: data.expectedRevision as number };
  if (data.action === "save") {
    const brand = parseCircleBrand(data.brand);
    if (!brand || brand.name.trim().length < 3 || typeof data.slug !== "string" || !CIRCLE_SLUG.test(data.slug) || data.slug.length < 3 || data.slug.length > 60) throw new CircleInputError("Add a circle name of at least three characters and check its address.");
    return { ...common, action: "save", slug: data.slug, brand };
  }
  if (data.action === "submit") {
    if (data.authorized !== true) throw new CircleInputError("Confirm that you have permission to represent this circle.");
    return { ...common, action: "submit", authorized: true };
  }
  if (data.action === "publish" || data.action === "changes_requested" || data.action === "unpublish") {
    const note = data.note == null || data.note === "" ? null : data.note;
    if (note !== null && (typeof note !== "string" || note.trim().length < 1 || note.length > 1000)) throw new CircleInputError("Keep the note between 1 and 1000 characters.");
    if (data.action === "changes_requested" && !note) throw new CircleInputError("Tell the host what needs to change.");
    return { ...common, action: data.action, note: typeof note === "string" ? note.trim() : null };
  }
  throw new CircleInputError("Choose a supported circle action.");
}

export function circleMutationRpc(mutation: CircleMutation) {
  const base = { p_id: mutation.id, p_expected_revision: mutation.expectedRevision };
  if (mutation.action === "save") return { rpc: "bank_circle_save", args: { ...base, p_slug: mutation.slug, p_brand: mutation.brand } };
  if (mutation.action === "submit") return { rpc: "bank_circle_submit", args: { ...base, p_authorized: mutation.authorized } };
  return { rpc: "bank_circle_review", args: { ...base, p_action: mutation.action, p_note: mutation.note } };
}

export function circleSiteStatus(site: CircleSite): string {
  if (site.review_state === "pending") return site.is_published ? "Update awaiting review" : "Awaiting review";
  if (site.review_state === "changes_requested") return "Changes requested";
  if (site.is_published) return site.published_revision === site.revision ? "Published" : "Unpublished edits";
  return "Saved draft";
}

/** A saved circle keeps its address. A new one uses its name, plus part of its id when the name has too few a-z letters or digits. */
export function circleSaveSlug(brand: CircleBrand, link: { slug: string } | null, id: string): string {
  if (link) return link.slug;
  const slug = circleNameSlug(brand.name);
  if (slug) return slug;
  const base = circleSlug(brand.name);
  return `${base.length < 3 ? base : "circle"}-${id.slice(0, 8).toLowerCase()}`;
}

export function parseCircleLink(value: unknown): CircleLink | null {
  if (!value || typeof value !== "object") return null;
  const { id, slug, revision } = value as Record<string, unknown>;
  if (typeof id !== "string" || !UUID.test(id) || typeof slug !== "string" || !CIRCLE_SLUG.test(slug) || !Number.isInteger(revision) || (revision as number) < 1) return null;
  return { id, slug, revision: revision as number };
}

export function parseCircleSite(value: unknown): CircleSite | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const brand = parseCircleBrand(row.brand);
  if (!brand || typeof row.id !== "string" || !UUID.test(row.id) || typeof row.slug !== "string" || !CIRCLE_SLUG.test(row.slug) ||
    !Number.isInteger(row.revision) || (row.revision as number) < 1 || !["draft","pending","changes_requested"].includes(row.review_state as string)) return null;
  return {
    id: row.id, slug: row.slug, brand, revision: row.revision as number,
    review_state: row.review_state as CircleSite["review_state"], review_note: typeof row.review_note === "string" ? row.review_note : null,
    is_published: row.is_published === true, published_revision: Number.isInteger(row.published_revision) ? row.published_revision as number : null,
    published_at: typeof row.published_at === "string" ? row.published_at : null,
  };
}

export function parseCirclePublication(value: unknown): CirclePublication | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const brand = parseCircleBrand(row.brand);
  if (!brand || typeof row.site_id !== "string" || typeof row.slug !== "string" || !CIRCLE_SLUG.test(row.slug) || !Number.isInteger(row.revision) || typeof row.published_at !== "string") return null;
  return { site_id: row.site_id, slug: row.slug, brand, revision: row.revision as number, published_at: row.published_at };
}
