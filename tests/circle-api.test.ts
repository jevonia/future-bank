import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { GET, POST } from "../src/app/api/circles/route";

const origin = "https://bank.example";
function request(body: string, extra: Record<string, string> = {}) { return new Request(`${origin}/api/circles`, { method: "POST", headers: { Origin: origin, "Content-Type": "application/json", ...extra }, body }); }

describe("circle API request boundary", () => {
  it("rejects cross-origin changes before reading a mutation", async () => {
    const response = await POST(request("{}", { Origin: "https://other.example" }));
    assert.equal(response.status, 403);
    assert.match(response.headers.get("cache-control") || "", /no-store/);
  });
  it("stays usable for local-only drafting without Supabase configuration", async () => {
    const oldUrl = process.env.NEXT_PUBLIC_SUPABASE_URL, oldKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    try {
      delete process.env.NEXT_PUBLIC_SUPABASE_URL; delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      const response = await GET();
      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), { authenticated: false, ready: false, canReview: false, sites: [], reviewQueue: [], published: [] });
      assert.equal((await POST(request("{}"))).status, 503);
    } finally {
      if (oldUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL; else process.env.NEXT_PUBLIC_SUPABASE_URL = oldUrl;
      if (oldKey === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY; else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = oldKey;
    }
  });
  it("bounds payload bytes and rejects malformed actions before any database call", async () => {
    const oldUrl = process.env.NEXT_PUBLIC_SUPABASE_URL, oldKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    try {
      process.env.NEXT_PUBLIC_SUPABASE_URL = "https://unused.example"; process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "unused";
      assert.equal((await POST(request("{"))).status, 400);
      assert.equal((await POST(request(JSON.stringify({ action: "grant_role" })))).status, 400);
      assert.equal((await POST(request("界".repeat(17000)))).status, 413);
    } finally {
      if (oldUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL; else process.env.NEXT_PUBLIC_SUPABASE_URL = oldUrl;
      if (oldKey === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY; else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = oldKey;
    }
  });
});
