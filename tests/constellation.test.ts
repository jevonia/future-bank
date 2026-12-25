import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  balanceLabel,
  communityAreas,
  examples,
  previewArea,
} from "../src/lib/constellation";

function posts(category: string, count: number) {
  return Array.from({ length: count }, (_, i) => ({
    user_id: "member-" + i,
    active: true,
    category,
    title: "Never sent to the map",
  }));
}

describe("the community help map", () => {
  it("counts active posts in standard categories and puts the largest gap first", () => {
    const offers = [
      ...posts("Tech", 5),
      ...posts("Repair", 3),
      ...posts("Custom", 4),
    ];
    const requests = [
      ...posts("Tech", 4),
      ...posts("Repair", 8),
      ...posts("Skills", 4),
      { ...posts("Tech", 1)[0], active: false },
    ];
    assert.deepEqual(
      communityAreas(offers, requests, offers.length, requests.length),
      [
        { name: "Repair", offers: 3, requests: 8 },
        { name: "Skills", offers: 0, requests: 4 },
        { name: "Tech", offers: 5, requests: 4 },
      ],
    );
  });

  it("omits a category if either nonempty side has fewer than three distinct authors", () => {
    const few = posts("Care", 2);
    const repeated = [...few, ...few, ...few];
    const many = posts("Care", 8);
    assert.deepEqual(communityAreas(repeated, many, 6, 8), []);
    assert.deepEqual(communityAreas(many, repeated, 8, 6), []);
    assert.deepEqual(communityAreas([], few, 0, 2), []);
    assert.deepEqual(communityAreas([], [], 0, 0), []);
  });

  it("withholds incomplete counts rather than reporting a false gap", () => {
    const rows = posts("Repair", 500);
    assert.equal(communityAreas(rows, [], 501, 0), null);
    assert.equal(communityAreas([], rows, 0, 501), null);
    assert.equal(communityAreas([], [], 0, null), null);
    assert.deepEqual(communityAreas(rows, [], 500, 0), [
      { name: "Repair", offers: 500, requests: 0 },
    ]);
  });

  it("previews one offer or a group independently and leaves the original example intact", () => {
    const mending = examples.find((e) => e.name === "Mending")!;
    assert.equal(balanceLabel(previewArea(mending, 3)), "Even");
    assert.equal(balanceLabel(previewArea(mending, 1)), "2 more requests");
    assert.equal(balanceLabel(previewArea(mending, 0)), "3 more requests");
    assert.equal(balanceLabel(mending), "3 more requests");
    assert.equal(
      balanceLabel({ name: "Tech", offers: 3, requests: 4 }),
      "1 more request",
    );
    assert.equal(
      balanceLabel({ name: "Tech", offers: 5, requests: 4 }),
      "1 more offer",
    );
  });
});
