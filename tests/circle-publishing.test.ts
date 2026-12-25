import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CIRCLE_PRESETS } from "../src/lib/circle-brand";
import { circleMutationRpc, circleSaveSlug, circleSiteStatus, parseCircleLink, validateCircleMutation, type CircleSite } from "../src/lib/circle-publishing";
import { parseCircleWorkspace } from "../src/lib/circle-publishing-client";

const brand = CIRCLE_PRESETS[0].brand;
const id = "00000000-0000-4000-8000-000000000001";
const site: CircleSite = { id, slug: "newark-neighbors", brand, revision: 2, review_state: "draft", review_note: null, is_published: true, published_revision: 1, published_at: "2026-10-21T12:00:00Z" };

describe("circle publishing boundaries", () => {
  it("removes caller-selected authority and uses only named RPCs", () => {
    const mutation = validateCircleMutation({ action: "save", id, expectedRevision: 0, slug: "newark-neighbors", brand: { ...brand, verified: true }, owner_id: "forged", role: "facilitator", published: true });
    assert.deepEqual(mutation, { action: "save", id, expectedRevision: 0, slug: "newark-neighbors", brand });
    assert.equal(circleMutationRpc(mutation).rpc, "bank_circle_save");
    assert.throws(() => validateCircleMutation({ action: "bank_grant_role", id, expectedRevision: 1 }));
  });
  it("rejects malformed revisions, route fragments, and unacknowledged submissions", () => {
    for (const expectedRevision of [-1, 1.5, "1", null, 2147483647]) assert.throws(() => validateCircleMutation({ action: "save", id, expectedRevision, slug: "newark-neighbors", brand }));
    for (const slug of ["../private", "newark?admin=1", "newark#brand=foo", "UPPERCASE", "a".repeat(61)]) assert.throws(() => validateCircleMutation({ action: "save", id, expectedRevision: 0, slug, brand }));
    assert.throws(() => validateCircleMutation({ action: "submit", id, expectedRevision: 1, authorized: "true" }));
    assert.throws(() => validateCircleMutation({ action: "changes_requested", id, expectedRevision: 1, note: "  " }));
  });
  it("preserves canonical addresses when a circle name changes", () => {
    assert.equal(circleSaveSlug({ ...brand, name: "Renamed Neighbors" }, site, id), "newark-neighbors");
    assert.equal(circleSaveSlug({ ...brand, name: "Renamed Neighbors" }, null, id), "renamed-neighbors");
    assert.equal(circleSiteStatus(site), "Unpublished edits");
    assert.equal(circleSiteStatus({ ...site, published_revision: 2 }), "Published");
    assert.equal(circleSiteStatus({ ...site, review_state: "pending" }), "Update awaiting review");
    assert.equal(circleSiteStatus({ ...site, is_published: false }), "Saved draft");
  });
  it("gives circles named in any script a separate, valid address", () => {
    const other = "1a2b3c4d-0000-4000-8000-000000000001";
    const slugs = [["邻里互助会", id], ["Соседи", other], ["O2 邻里", other]].map(([name, siteId]) => circleSaveSlug({ ...brand, name }, null, siteId));
    assert.deepEqual(slugs, ["circle-00000000", "circle-1a2b3c4d", "o2-1a2b3c4d"]);
    slugs.forEach((slug, index) => assert.ok(validateCircleMutation({ action: "save", id, expectedRevision: 0, slug, brand: { ...brand, name: ["邻里互助会", "Соседи", "O2 邻里"][index] } })));
  });
  it("keeps the workspace usable when one record cannot be read", () => {
    const row = { ...site, review_state: "pending" };
    const loaded = parseCircleWorkspace({ authenticated: true, ready: true, canReview: true, sites: [], reviewQueue: [{ ...row, id: "00000000-0000-0000-0000-000000000001" }, { ...row, brand: {} }, row], published: [] });
    assert.equal(loaded.reviewQueue.length, 2);
    assert.equal(loaded.unreadable, 1);
  });
  it("restores only a well-formed link to a saved circle", () => {
    assert.deepEqual(parseCircleLink({ ...site, role: "facilitator" }), { id, slug: site.slug, revision: 2 });
    for (const bad of [null, {}, { id, slug: "../x", revision: 1 }, { id, slug: "abc", revision: 0 }]) assert.equal(parseCircleLink(bad), null);
  });
});
