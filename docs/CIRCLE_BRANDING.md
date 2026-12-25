# Local circle branding

**Current continuation:** account saves, coordinator review, approved public pages, and share metadata are now implemented locally. The new database migration is tested but has not been applied to production. See [CIRCLE_PUBLISHING.md](CIRCLE_PUBLISHING.md) for current behavior and rollout. The material below records the first branding-only implementation.

October 21, 2026. First implementation: a working brand studio and shareable design drafts. No production deployment or database migration is part of this change.

## Brand decisions

The local name leads; “Part of New Future Bank” stays visible. Each circle chooses its name, community type, welcome, place line, host, gathering description, accessible accent palette, and mark or raster logo. Shared Georgia/Verdana type, illustration style, plain language, and the equal-hour principle connect the circle to the bank.

Four palettes (blue, green, brick, purple) and three original vector marks (doorstep, bloom, sunrise) are included. Newark Neighbors is the user-selected first identity, with a blue doorstep mark and the place line “Rooted in Newark. Here for each other.” Faith-community and center examples offer alternate directions. All remain branding drafts. There are no invented member counts, organization verification badges, or active listings.

The same identity appears on the local welcome-page preview, a poster-style invitation, a brand reference board, and exported artwork. Desktop and phone preview widths are available. The invitation is a proposed design, with no unreserved circle address or promised membership route printed as if it were active.

## Implemented behavior

- `/circles`: editable studio, browser-local draft persistence, JSON import/export, normalized PNG/JPG/WebP logo upload, and live page/invitation/brand-board previews.
- `/c/newark-neighbors`: the user-selected founding identity, available directly as a review-only draft from the versioned source configuration.
- `/c/[slug]#brand=…`: a standalone branding draft with a visible review-only banner. Other drafts require the complete fragment; a slug alone does not identify a published circle. These pages have noindex metadata and a no-referrer policy. A fragment can also preview edits to Newark Neighbors without changing its source configuration.
- Sharing copies an immutable snapshot of the current text and logo into a URL fragment. Later edits require a new link. People receiving it can open an editable copy. Clipboard failure leaves a selectable link.
- Downloads: an SVG identity lockup, a self-contained invitation HTML file with print/save-as-PDF styling, and a versioned JSON draft. The HTML invitation has no external assets and preserves the design-draft label.
- Draft text and the normalized raster logo are saved in local storage on this browser. JSON export works when storage is blocked. Nothing is uploaded to Supabase, sent to another person, or published by the studio.

The home page and signed-in header link to the studio. Uploads are raster-only, decoded and re-encoded in the browser, then constrained to a small WebP image, or PNG or JPEG in browsers such as Safari that cannot export WebP. Shared and imported data pass the same strict parser. Exported markup escapes user text, palettes are allowlisted, and unknown fields cannot create approval or membership claims. The privacy page describes browser-local drafts and the contents of shared links and downloads.

## Boundaries for the next release

The studio does not reserve addresses, publish communities, vet organizations, approve members, or establish private groups. Existing bank permissions and credit rules remain in effect. Shared fragments contain the draft contents, so anyone with a link can read them. Keep private addresses and member information out of drafts. Link previews use generic draft metadata because fragment contents are not supplied to the server.

Before public circle publishing, add durable circle configuration, authorized editing, organization-review status, publication approval, final meeting details, and short canonical addresses. Before private boards, implement the scoped memberships and database authorization described in [the engagement plan](COMMUNITY_ENGAGEMENT_PLAN.md). Only then add live member-joining calls to action and QR invitations pointing to those canonical addresses.

## Verification

Run the repository’s lint, typecheck, test, and production build commands. The branding helper tests cover multilingual shared-link round trips, malformed and oversized inputs, hostile logo and palette values, ignored forged approval fields, exported SVG escaping, maximum draft size, and button contrast. Browser QA should cover editing, mobile layout, each preview, save/reload, shared copies, invalid links, file import/export, logo upload, clipboard fallback, and print layout.

Verified locally on October 21: lint, typecheck, all 40 helper tests, both PGlite integration suites, and the production build passed. Browser checks confirmed identity and palette editing, invitation preview, narrow page preview, shared snapshot opening, the gathering button preserving the shared fragment, JSON download/import, save/reload, invalid-link guidance, and the direct Newark Neighbors page. The studio had no horizontal overflow at 1280 px and 390 px. Custom logo upload, clipboard-denied behavior, and the downloaded invitation’s actual print output remain manual checks. The founding SVG lockup is saved at [branding/newark-neighbors-logo.svg](branding/newark-neighbors-logo.svg).
