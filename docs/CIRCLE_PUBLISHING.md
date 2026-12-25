# Circle publishing

October 21, 2026. Implemented locally, with an additive database migration prepared and tested. The migration has not been applied to production and this work has not been deployed.

## From a draft to a public page

The [branding studio](CIRCLE_BRANDING.md) now supports account saves and controlled publication. Newark Neighbors remains the first identity chosen by the user. Local-only designing, review links, logo upload, and downloads continue to work without account saving.

Confirmed members can save up to ten identities to their accounts. A draft gets an immutable, unique short address on its first account save. A later name change does not change that address. Names with too few a–z letters or digits, such as names in Chinese, Cyrillic, or Arabic, get a short code from the circle's id, for example `/c/circle-1a2b3c4d`. Creation at `newark-neighbors` requires an existing facilitator, to protect the user’s chosen founding circle.

Saving and publishing are separate:

1. The host saves a draft. Unsubmitted drafts are readable only by their owners.
2. The host confirms permission to represent the circle and sends the saved version for review.
3. Existing network facilitators see submitted drafts in a coordinator queue. They can request changes with a private note or approve the exact reviewed version. A note written with either decision is shown to the host.
4. Approval creates a separate public snapshot. Anonymous readers get only its branding, address, revision, and publication date.
5. Editing the draft increments its revision and cancels an outstanding review. Its previously approved public snapshot stays unchanged.
6. The owner or a facilitator can take a public page offline. Facilitators see every live page in the studio's **Published pages** list, which holds public snapshots only, and can tell the host why. This preserves the draft and cancels pending review, so an already-open review cannot silently republish it. Publication again requires a fresh submission.

Facilitator status remains the existing trusted SQL role. Hosts cannot grant it, and this release adds no role-management interface. Facilitators may approve their own founding circle, supporting the currently recorded single-coordinator pilot. This is content-publication approval, not independent identity verification or a member safety guarantee.

Every save, submission, review decision, and unpublication creates a private event record. Writes use named RPCs, never direct client table writes. Ownership comes from the authenticated actor. Record locks, immutable addresses, unique constraints, and expected revisions prevent cross-owner edits and silent overwrites from older browser windows. Revision conflicts raise `PT409`, which PostgREST returns as HTTP 409. Do not change them to `40001`: PostgREST treats that code as transient and [retries the call endlessly](https://supabase.com/docs/guides/troubleshooting/high-cpu-and-infinite-transaction-retries-when-using-custom-error-codes-in-rpc-functions-77326b). Public table grants exclude the approver’s identity and private notes.

## App behavior

- `/api/circles` GET returns the confirmed owner’s saved circles, plus pending review for facilitators, with private/no-store caching.
- `/api/circles` POST checks the same origin, bounds input bytes, requires confirmed authentication, validates named actions, and delegates authorization to the database.
- `/c/[slug]` displays an approved public snapshot or a fragment-based review draft. Database failures never expose account-saved drafts. A circle’s public title, canonical URL, and generated share image use only approved data.
- Before database setup, `/c/newark-neighbors` retains the source-configured founding draft. Once the migration is available, bare addresses show only approved publications; shared fragment drafts still work.
- The browser keeps one draft, together with the id and version of the account copy it came from, so a reload can still save to the same circle. The studio asks before a shared link or a saved circle replaces unsaved work.
- Missing migration leaves the studio usable and explains that account saving is being prepared.
- `/qa/circles` is a development-only workflow simulation. Sample data stays in the tab, with no bank reads/writes and no changes to the user’s browser-local draft. `?view=published` shows the public-page presentation. This route returns 404 in production.

The home page and signed-in header link to the studio. The privacy page describes local storage, explicit account saves, submitted drafts, approved public copies, exports, and review history. Clearing browser storage does not delete an account-saved draft; contact the coordinator for removal of that record and its history.

## Database rollout

Prepared migration: `supabase/migrations/20261021000100_circle_publishing.sql`.

It adds `circle_sites`, `circle_publications`, `circle_site_events`, validation, and four RPCs. It changes no existing bank tables, standing permissions, balances, grants on existing objects, or welcome-credit rules. It seeds no people or circles and sends no notifications.

Before hosted activation, follow [DATABASE.md](DATABASE.md): inspect the actual schema and migration ledger, capture a restorable scoped backup, rehearse on a disposable preview, apply the migration in one guarded transaction, and run [circles-postflight.sql](../supabase/inspect/circles-postflight.sql). Record the applied version through the project’s normal guarded migration process. Do not reapply the five older migrations.

Deploy the checked application after postflight. Confirm anonymous reads expose no drafts, test save/review/publication with designated accounts, and only then have the real coordinator create and review Newark Neighbors with agreed public details. There is no automatic publication of sample gathering text.

Before rollback, snapshot new circle records and review history. Prefer withdrawing publications and rolling back application code first; the additive schema can remain in place. Do not drop populated circle tables as an automatic rollback.

## Verification

`npm run test` includes the publishing PGlite suite alongside bank and standing suites. It checks anonymous/unconfirmed denial, owner isolation, private unsubmitted drafts, direct-write denial, the protected founding address, submission acknowledgment, review notes, public snapshots, immutable addresses, stale saves/reviews, withdrawal cancelling pending review, republication, raw-RPC validation, private approver identity, unchanged credits, pinned search paths, and postflight assertions.

Helper/API tests cover Unicode and logo bounds, malicious imports, escaped exports, ignored forged authority, contrast, canonical-address stability, named RPCs, revision validation, origin checks, byte limits, and graceful local-only operation.

Verified locally on October 21: lint, typecheck, production build, all 46 helper/API tests, and the bank, standing, and circle publishing PGlite suites passed. The publishing suite also passed the new postflight assertions. Browser QA covered opening saved circles, submission, coordinator approval, saved edits remaining unpublished, taking a page offline while retaining the draft, requesting changes with a note, and the public-page presentation. The studio had no horizontal overflow at 1280 px and 390 px; review dialogs had no duplicate IDs. A clean workflow tab reported no console errors, and the generated share-image endpoint returned a 1200 × 630 image using generic draft branding while the migration is unavailable.

Browser workflow QA uses the isolated development demo. Production database application and hosted signed-in publishing require separate verification; no hosted publication is claimed here. Custom-logo upload, denied-clipboard behavior, and the invitation’s actual print output remain separate checks from the first branding implementation.

## Next boundary

Publishing a page does not establish a private circle, approve membership, grant local steward authority, or make listings circle-only. Those require scoped memberships and access controls across listings, profiles, derived counts, search, notifications, and privileged functions, as described in [the engagement plan](COMMUNITY_ENGAGEMENT_PLAN.md). Final event details, canonical QR invitations, organization review, and circle-specific member onboarding follow that decision.
