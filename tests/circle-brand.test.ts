import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CIRCLE_COLORS, CIRCLE_PRESETS, MAX_BRAND_PAYLOAD, circleDraftPath, circleLogoSvg,
  chooseLogoEncoding, circleNameSlug, circleSlug, cleanBrandText, decodeCircleBrand, encodeCircleBrand, parseCircleBrand,
} from "../src/lib/circle-brand";

const base = CIRCLE_PRESETS[0].brand;

describe("shared circle branding drafts", () => {
  it("round-trips multilingual names and a raster logo through a URL fragment", () => {
    const brand = { ...base, name: "Vecinos de José · 邻里 🌱", logo: "data:image/webp;base64,UklGRg==" };
    assert.deepEqual(decodeCircleBrand(encodeCircleBrand(brand)), brand);
    const link = new URL(circleDraftPath(brand), "https://example.test");
    assert.equal(link.search, "");
    assert.ok(link.hash.startsWith("#brand="));
    assert.equal(link.pathname, "/c/vecinos-de-jose");
  });

  it("rejects malformed, oversized, or unsupported payloads", () => {
    for (const payload of ["", "not json", "%%%%", "a".repeat(MAX_BRAND_PAYLOAD + 1), btoa("{}"), "_w"]) {
      assert.equal(decodeCircleBrand(payload), null);
    }
    assert.equal(parseCircleBrand({ ...base, version: 2 }), null);
    assert.equal(parseCircleBrand({ ...base, name: "a".repeat(61) }), null);
    assert.equal(parseCircleBrand({ ...base, name: "Hidden\u0000name" }), null);
  });

  it("allows only named palette tokens and raster logos at import boundaries", () => {
    for (const color of ["__proto__", "constructor", "red; background:url(https://bad.example)"]) {
      assert.equal(parseCircleBrand({ ...base, color }), null);
    }
    for (const logo of ["https://bad.example/logo.png", "data:image/svg+xml,<svg onload='alert(1)'/>", "data:text/html;base64,AAAA", "data:image/webp;base64,\" onerror=\"alert(1)"]) {
      assert.equal(parseCircleBrand({ ...base, logo }), null);
    }
  });

  it("falls back to PNG or JPEG when a browser cannot export WebP", () => {
    const png = "data:image/png;base64,AAAA", jpeg = "data:image/jpeg;base64,AAAA", largePng = `data:image/png;base64,${"A".repeat(24000)}`;
    // Safari answers a WebP request with PNG data.
    assert.equal(chooseLogoEncoding(type => type === "image/jpeg" ? jpeg : png), png);
    assert.equal(chooseLogoEncoding(type => type === "image/jpeg" ? jpeg : largePng), jpeg);
    assert.equal(chooseLogoEncoding(() => largePng), null);
    for (const logo of [png, jpeg]) assert.equal(parseCircleBrand({ ...base, logo })?.logo, logo);
  });

  it("cleans control characters out of pasted text so a draft stays valid", () => {
    const welcome = cleanBrandText("Hello\u000bneighbors\u0000\u001b\r\nWelcome");
    assert.equal(welcome, "Hello neighbors\nWelcome");
    assert.ok(circleDraftPath({ ...base, welcome }));
  });

  it("knows when a name cannot make its own address", () => {
    assert.equal(circleNameSlug("Alder Neighbors"), "alder-neighbors");
    for (const name of ["邻里互助会", "Соседи", "جيران", "O2 邻里", ""]) assert.equal(circleNameSlug(name), null, name);
  });

  it("discards forged approval and membership fields from imported files", () => {
    assert.deepEqual(parseCircleBrand({ ...base, verified: true, role: "steward", published: true }), base);
  });

  it("keeps worst-case supported drafts within the shared-link bound", () => {
    const brand = { ...base, name: "界".repeat(60), area: "界".repeat(80), welcome: "界".repeat(320), host: "界".repeat(80), gathering: "界".repeat(100), place: "界".repeat(120), logo: `data:image/webp;base64,${"A".repeat(23972)}` };
    const encoded = encodeCircleBrand(brand);
    assert.ok(encoded.length <= MAX_BRAND_PAYLOAD);
    assert.deepEqual(decodeCircleBrand(encoded), brand);
  });

  it("escapes circle text in exported vector artwork", () => {
    const svg = circleLogoSvg({ ...base, name: '\"><script>alert("x")</script>&' });
    assert.ok(!svg.includes("<script>"));
    assert.ok(svg.includes("&lt;script&gt;"));
    assert.ok(svg.includes("Part of New Future Bank"));
  });

  it("keeps all supplied color choices readable with white button text", () => {
    function luminance(hex: string) {
      const rgb = hex.slice(1).match(/../g)!.map(value => parseInt(value, 16) / 255).map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
      return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722;
    }
    for (const color of Object.values(CIRCLE_COLORS)) assert.ok(1.05 / (luminance(color.ink) + .05) >= 4.5, color.name);
    assert.equal(circleSlug("  Les voisins d’Élise  "), "les-voisins-d-elise");
    assert.equal(circleSlug("🌱"), "your-circle");
  });
});
