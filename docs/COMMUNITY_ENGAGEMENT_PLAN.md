# Community engagement, local circles, and sustainable income

Discussion draft — October 21, 2026. These are proposals for New Future Bank, not approved policy or shipped features. Pricing and pilot targets below are hypotheses to test with partners.

## Direction

Build one shared time bank with recognizable local circles. A church, community center, tenant association, or block group can have its own entrance, hosts, gatherings, and member board. Members can choose to participate beyond their circle without making another account or starting another balance.

The operating promise is: **Start with people you know. Meet more neighbors through them.**

Use grassroots circles to discover useful exchanges and organization hubs to provide a dependable place and person. Give both paths equal standing; an informal neighborhood group should not need an institution's permission to exist.

The commercial offer is a supported community program: launch help, coordinator training, local branding, and useful reporting. Keep ordinary member exchanges free of cash fees.

## What exists and what would change

The repository already supports offers, requests, exchanges, a minute ledger, projects, gatherings, steward check-ins, vouches, private concerns, and first-meeting tools. Standing describes how the community knows someone; it does not guarantee safety.

The current source represents one community. Listings and basic profiles are visible to signed-in bank members under existing database policies. Steward authority is also bank-wide. Signup is not currently a circle invitation or approval system. A logo, URL, or dashboard filter would not create a private group.

Start organizational discovery and a small shared-community pilot using existing features. Do not promise circle privacy until membership checks, database policies, privileged functions, and derived outputs enforce it. The handoff's last recorded member counts are historical, not a fresh production check.

## Two complementary engagement paths

### Grassroots circles

Recruit a small founding group around one practical need and a place people can reach. Ask people individually: "What is one thing you could use help with this month? What is one thing you enjoy helping with?"

- **Ask-and-offer table:** a table at an existing neighborhood event with paper cards and assisted signup. Help each person make one specific request and one specific offer.
- **First-exchange buddy:** a host follows up with a newcomer, finds a possible match, and checks whether both people want an introduction. No public referral leaderboard.
- **Bring a neighbor:** invitations lead to a gathering and a human welcome. An invite does not confer standing or issue extra credits.
- **Useful seasonal campaigns:** fall yard help, winter mending, spring garden starts, phone setup, or language practice. Choose one from actual requests.
- **Weekly matching hour:** the coordinator reviews unmatched requests and makes introductions with consent. Members receive a short opt-in digest when delivery exists, or use an existing consent-based channel during the pilot.

The loop to test is: personal invitation → gathering → first useful exchange → follow-up → second exchange → invitation to another neighbor. Measure completed and repeated help rather than signups alone.

### Organization hubs

Approach churches, centers, tenant groups, libraries, cultural associations, and similar organizations with a concrete six-week pilot. Favor a partner with a named host and a recurring meeting over a prominent logo.

Partner invitation:

> Could we run a six-week neighbor-help circle with your community? You provide a host, a familiar meeting place, and invitations to a small founding group. We help people name what they can offer, ask for what they need, and complete their first exchanges. We review the results together before continuing.

Proposed division of work:

| Partner provides | New Future Bank provides |
| --- | --- |
| Named coordinator and backup | Coordinator orientation and matching playbook |
| Recurring room or public meeting point | Assisted onboarding and gathering setup |
| Personal invitations to 15–25 people | Ask-and-offer prompts and first-match support |
| A contact route and agreed local rules | Platform support and clear escalation routes |
| Weekly follow-through | A small aggregate activity report |

Participation in an exchange should not require religious participation or a donation. An organization joining the network does not automatically become a steward or gain access to private member matters.

## Circles, hubs, zones, and programs

Keep these concepts separate in the product and database:

| Concept | Meaning | Example |
| --- | --- | --- |
| Circle | A membership group with local governance | Elm Street Neighbors |
| Hub | A physical place where people meet | Community-center room |
| Zone | An approximate area for discovery and travel preferences | Northside |
| Program | A recurring activity or shared purpose | Saturday phone help |

A circle can use multiple hubs, a hub can host multiple circles, and a person can join multiple circles. Geography helps someone find a nearby exchange; it does not establish trust. Start with named areas rather than exact home coordinates or complicated map boundaries.

For a circle's home page, show its welcome, hosts, next gathering, selected public information, and a clear way to request membership. After admission, show the permitted local board. Let a member choose "My circles" or "Wider network" where cross-circle sharing is enabled.

Avoid dividing a small launch into many empty sections. Open a new circle when a real host and founding group can support it.

## Branding and wrapping

Start with co-branding:

> Elm Street Neighbors
>
> Part of New Future Bank

Each circle can choose a name, approved logo, welcome image, accent color, language, host introduction, and gathering details. Retain shared readable type, accessible color rules, navigation, exchange wording, and privacy controls. Treat themes as validated configuration rather than custom CSS or separate code copies.

Use a path such as `/c/elm-street` first. It can generate a matching share preview and a print kit: bulletin insert, poster, table sign, ask-and-offer cards, QR code, and written short URL. The same circle identity should appear on paper and after signup. The short URL is essential for people who cannot scan a code.

An embedded card on the partner's site can show its next public gathering and a join link without exposing member requests. Consider custom domains and deeper white-label branding after partners show willingness to pay for them and the support cost is understood. Keep the shared operator and complaint route visible.

## What "vetted" should mean

Make verification specific, attributed, and reviewable:

| Record | Evidence | What it does not establish |
| --- | --- | --- |
| Hub reviewed | Operator contacted the organization, confirmed its representative and meeting location, and recorded a review date | Safety of every attendee |
| Membership approved | An authorized local host accepted the person's application under published criteria | Identity verification or competence |
| Introduced at a gathering | Existing steward check-in records who met the member and where | Suitability for every kind of exchange |
| Member vouch | A named member describes their actual connection | A platform guarantee |

Record reviewer, method, date, scope, status, and review-due date. Give applicants a reason for a declined membership request and an appeal route. Offer an introduction session for residents without institutional ties.

Show affiliations only with the member's choice; belonging to a church or support group can reveal sensitive information. Do not publish membership rosters by default. Keep a report-to-network route for concerns involving a local host, with access limited to designated reviewers.

Membership, standing, and permissions are separate. A church administrator may manage gatherings without seeing private concerns. Someone Known in one circle can carry the factual introduction and vouch history into another circle without automatically receiving local authority. Scoped standing and cross-circle recognition require a deliberate change to today's global standing model.

## Technical proposal

Keep a single application and shared account system for the first regional network. Preserve the existing personal minute balance and transfer rules. Joining another circle must not create another welcome grant. Do not introduce separate currencies, circle treasuries, or organizational spending accounts in the first phase.

Suggested entities:

- `circles`: name, slug, status, theme, membership policy, and shared-network participation policy.
- `circle_memberships`: user, circle, pending/active/left/suspended status, scoped role, approving person, and timestamps.
- `hubs` and circle–hub relationships: public meeting locations and accessibility details.
- `zones`: optional approximate discovery areas, distinct from membership.
- `circle_invites`: expiring, revocable admission links with a usage limit and server-side checks.
- `hub_reviews`: organization verification evidence with appropriately restricted access.
- Listing, project, and gathering associations with circles; explicit listing visibility and audience.
- Scoped moderator assignments and case access, separate from membership administration.

Begin with circle-only and shared-network listing visibility. Only add selected-circle audiences if members need them. A public circle page can describe the group while its board stays private.

Authorization must cover database reads and writes, API actions, and `security definer` functions. It must also cover profile lookup, vouches and standing context, search, notifications, counts, exports, share previews, and caches. Filtering a browser response after loading every circle's records is insufficient.

Exchange creation must check current membership, listing audience, chosen sharing policy, and any applicable pause. Scope privileged roles explicitly. Leaving a circle should remove access to its current board and stop new circle-only matches, while preserving the member's own historical exchanges, messages, and ledger. An existing exchange needs an explicit completion/cancellation policy rather than disappearing when membership changes. Unpublishing a listing cannot retroactively make information already seen secret.

Before claiming isolation, test with outsiders, pending members, members in two circles, removed members, hosts without steward authority, and cross-circle participants. Test direct record requests as well as normal navigation. Keep existing records in a default founding circle during a rehearsed migration, with a preview, snapshot, and reviewed rollout.

Build order:

1. Circle identity, local home pages, themes, and printed invitations. Describe the shared-community visibility honestly.
2. Membership approval, scoped roles, listing audiences, and complete authorization before private boards launch.
3. Scoped standing and concern routing, with a network appeal path.
4. Opt-in digests, coordinator matching tools, and aggregate reporting after pilots reveal the real workload.
5. Billing, organization accounts, custom domains, and integrations only when demand supports them.

## Income experiments

Sell the work needed to make a circle function. Software alone is a weak distinction: [hOurworld offers free time-bank software](https://www.hourworld.org/index.htm). [Timebanking UK combines software with organizational membership, training, branding affiliation, and tailored support](https://timebanking.org/join-timebanking-uk/), which is a useful precedent for testing a service bundle. These sources do not establish local willingness to pay.

All amounts below are proposed USD prices, not researched market rates:

| Offer | Price to test | What the payer receives |
| --- | --- | --- |
| Founding hub launch | $300–$750 once | Setup, local branding, print-ready kit, orientation, and first-gathering support with explicit limits |
| Supported hub | $100–$200/month | Hosted circle, one scheduled coordinator check-in, bounded support, and aggregate reporting |
| Neighborhood sponsorship | $100–$250/month | Acknowledgment on a public circle page and gathering materials; no member data or matching priority |
| Hosted public workshop | $250–$600/event | A defined event commissioned by an organization; budget presenter pay, supplies, and room costs first |
| Optional individual support | $3–$5/month | A voluntary contribution that does not change membership or standing |

Allow grassroots circles to remain free or have their costs covered by sponsors. Approach prospective partners with a specific service package and ask who controls the budget, what approval is needed, and whether they would pay to continue after a pilot. Record an actual commitment separately from polite interest.

Example at a later six-hub stage: six hubs at $150/month plus two sponsors at $150/month produce $1,200 monthly revenue. Six coordinator hours/week × 4.33 weeks × $25/hour is about $650. A hypothetical $150 operating-cost allowance leaves about $400 before sales, development, taxes, payment fees, and other unbudgeted costs. This is a capacity test, not a profit forecast; six hubs may require more than six hours a week. Track actual work per hub before fixing prices.

Keep cash operating funds separate from the existing community fund of time credits. Cash sponsorship does not mint hours. Existing project contributions record volunteer time without issuing personal credits; do not promise event participants credits without an approved funding and ledger mechanism. If a public workshop is sold for cash, define presenter payment and participation terms separately from ordinary time-bank exchanges.

## Additional ideas to test after the first matches

| Idea | Engagement purpose | Possible financial support |
| --- | --- | --- |
| Traveling neighbor-help table | Take the same welcoming setup to several familiar venues | A host commissions a session |
| Intergenerational phone-and-story afternoon | Pair practical phone help with conversation and skills sharing | Center or local business sponsors materials and coordination |
| Mending and garden-start gatherings | Give people a visible, useful reason to meet | Sponsored supplies or a separately commissioned workshop |
| Language exchange circle | Make multilingual participation part of the network | Cultural association supports facilitation |
| Two-circle gathering | Introduce people beyond their first group after local activity takes hold | Shared host costs |
| Community coordinator training | Help another organization run its own circle competently | Training fee after the playbook is proven |

## First 90 days

**Weeks 1–2:** interview five possible organization hosts and five residents. Gather specific unmet requests, useful offers, venue availability, coordinator capacity, and willingness to pay. Select one organization hub and one grassroots circle in the same reachable area. Confirm founding stewards and a backup contact using the existing process.

**Weeks 3–6:** recruit 15–25 people per circle, with a smaller launch session if needed. Hold an ask-and-offer gathering at each, assist with signup, and facilitate the first matches. Work toward ten completed exchanges across the pilot; treat this as a learning target. Review unmatched requests every week. Use current shared-community features unless real private-circle controls have shipped.

**Weeks 7–10:** help people complete a second exchange, talk to members who went quiet, and hold a joint gathering if the circles want it. Test a clearly priced continuation offer with the organization and a sponsorship offer with a local supporter. Use real stories only with permission.

**Weeks 11–13:** decide whether to continue, adjust, or consolidate. Add a third circle only if existing members are returning and the host workload is sustainable. Prioritize technical work that removes an observed obstacle or delivers privacy already promised.

Track a small set of signals: invited → attended → posted → first completed exchange; time to first match; unmatched requests and why; a second exchange within 30 days of the first; returning participants; coordinator minutes per exchange; concern response and resolution; cash collected and cost per supported hub. Report only suitable aggregates to sponsors and suppress small breakdowns that could identify members. Do not convert logged hours into claimed cash savings or health outcomes without evidence.

The first practical deliverables are a partner one-pager, a circle print kit, a six-week host checklist, a short membership policy, and a weekly matching sheet. The next product decision is whether participants need truly private circle boards or simply a familiar local entrance into the existing shared bank.
