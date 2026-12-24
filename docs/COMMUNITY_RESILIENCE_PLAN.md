# Growing the web of help in New Future Bank

Proposal for the first community pilot · [Gathering and weekly review guide](RESILIENCE_PILOT.md) · [Launch roadmap](ROADMAP.md)

**Can more neighbors get the help they ask for, even when the usual helper takes a break?** That is the first test of the spiderweb idea. A busy time bank could complete every exchange through one exhausted volunteer. We want to see whether people have choices, can say no, and can learn from one another.

Keep minutes as the unit for settling exchanges. Use a member's own account of whether their need was met to learn how well the community is doing. Someone can make a request, receive help and belong here without ever publishing an offer.

## What this could feel like

At a gathering, Ana asks for help fixing a torn coat pocket. Jo says she has no particular skills. Asked what friends bring her, she laughs and says, “Anything with a hole in it.” She offers half an hour of mending at the library, once this month. They agree on the job and record the exchange. Ana confirms the pocket is fixed. Jo wants a break.

Two more mending requests come in. The host asks the group whether anyone would enjoy learning or teaching a simple repair. Another neighbor runs a practice table. A learner later offers to sew on a button. The next request can go to someone new, and Jo never has to explain why she stopped.

The pocket getting fixed, Jo's ability to step away and the new offer are three different outcomes. The ledger records only the half hour.

**What counts as a thread?** An offer describes a possibility. A thread forms when people actually help one another. A class can create more possibilities, and a second willing helper gives the community another way to meet a need. The practical test is whether help remains available when circumstances change.

Some useful things have no sensible duration. For example, borrowing a drill for three days should never cost 72 time credits. Keep equipment loans outside the minute ledger during the pilot. If they recur, design a separate lend-and-return flow with agreed terms. A lesson in using the tool can already be an ordinary time exchange.

## Start with what exists

| In the repository today | Proposed next step |
| --- | --- |
| [Welcome checklist](../src/components/dashboard/GettingStarted.tsx) counts an offer, a request and an exchange separately. | Replace the unfinished-task count with three equally valid choices. “Ask for help”, “Offer something” and “Look around”. |
| [Offer](../src/components/modals/AddOfferModal.tsx) and [request](../src/components/modals/AddWantModal.tsx) forms already capture a description, category and who can respond. Requests also have preferences. | Help someone draft a specific listing with a comfortable limit. Keep the existing publishing flow. |
| [Exchange desk](../src/components/dashboard/ExchangeDesk.tsx) handles agreement, cancellation and two confirmations. A listing can lead to several exchanges. | Ask the requester separately whether the underlying need remains. Never infer success from an archive or a transfer. |
| [Dashboard constellation](../src/app/dashboard-client.tsx) draws stars for positive exchange credits and project contributions. | Include help received in the member's own view. Build a separate community view only when it can guide an action safely. |
| Gatherings, stewards and volunteer projects already support group work. | Use gatherings for teaching and introductions. Use projects for shared work, with clear expectations that project minutes earn no personal credits. |

The [circle publishing work](CIRCLE_PUBLISHING.md) is documented as local. It gives a group a public identity. Confirmed members across the bank can read listings. “Who can say yes?” restricts responses only. A Newark Neighbors gathering could host this pilot if the group accepts that audience. If members need a private board, address [circle membership and access](COMMUNITY_ENGAGEMENT_PLAN.md#technical-proposal) before collecting those posts.

## 1. Run a six-week experiment with the existing bank

Start with one group of roughly 10–20 people, a host, a backup and a named steward contact. This is a proposed first session within the wider [engagement plan](COMMUNITY_ENGAGEMENT_PLAN.md#first-90-days). Complete the [launch checks](ROADMAP.md#p0--establish-a-safe-launch-boundary) first. No new software is required for this experiment.

| When | Who does what | What we learn |
| --- | --- | --- |
| Week 1 | The host runs the [gathering](RESILIENCE_PILOT.md). Invite an ask, an offer, both or neither. Anyone can keep a draft on paper. | Which prompts uncover something people actually want to share? Can someone ask without apologizing or promising a return favor? |
| Weeks 2–3 | The host holds a weekly matching hour. Check with both people before an introduction. Ask privately about outstanding needs and manageable limits. | Is a request waiting for a willing helper, a better time, a trusted introduction or enough available minutes? |
| Weeks 4–5 | Pick one recurring gap. Try a general invitation, a smaller task or a practice table. The usual helper can sit it out. | Does someone else volunteer or learn enough to offer a specific task? Does that lead to help? |
| Week 6 | Members and hosts review outcomes and workload together. Choose one change to try next. | Would the group continue? What made it easier or harder to ask, help or decline? |

**Keep the credit constraint visible.** New accounts receive two hours. Posting a request does not reserve time. Acceptance requires enough available minutes, and both people confirm before transfer. A member short of time can still ask. Explain the constraint privately and count the obstacle if they choose to share it. Use the fund only after hosted approval testing and agreement on its rules. If this repeatedly prevents help, review the funding model with members before expanding.

## 2. Build the smallest useful changes

### First release — help people find the words

Start here if people struggle to name an offer or feel they owe one. Change the welcome panel and the two existing forms. No new profile fields, AI service or database migration.

- Offer optional sentence starters. “What do people come to you for?” can lead to “I can sit with someone for 30 minutes while we sort a pile of paperwork.” “What would make this week easier?” can lead to “I'd like company for a short walk on Saturday.”
- Let members choose an example, edit it, set limits in their own words and review the audience before publishing. Keep reflections off the server. Never replace text already entered. Keep current preferences and standing controls.
- Let members skip the prompts. Retain direct access to posting and browsing. If members later request AI help, evaluate it separately with explicit consent, a data-handling review and a manual path.

**Release check.** Use the [dashboard fixtures](../src/app/qa/dashboard/page.tsx) for new and returning views and a disposable signed-in environment for writes. Test keyboard and phone use, skipping, cancelling, editing, archiving and publishing only a request. No unfinished offer obligation should reappear. Verify that only the chosen listing goes through the existing save action.

### Next releases — choose by what actually got in the way

| Observed problem | Smallest change to try | Acceptance check |
| --- | --- | --- |
| Helpers keep getting asked after reaching a limit. | Add “Take a break” and “Resume” to offers. Keep the reason private. A member controls when to return. | Hide the offer from matching and block new requests on the server, including from a stale tab. Leave pending invitations for explicit decisions and existing commitments intact. Keep this independent of steward pauses. |
| A completed exchange leaves the request partly open. | After confirmation, offer the requester “All set”, “Still need help” or “Skip”. Offer to archive separately. For recurring needs ask about this occasion. | Skipping never blocks settlement. Multiple responses to one request never inflate the number of needs met. An exchange started from an offer has no automatic link to a posted request. |
| People who receive help see an empty constellation. | Show both sides of completed exchanges with neutral labels and a readable list. Keep project contributions distinct. | A receive-only member sees the connection. Each exchange appears once per participant. No net generosity score, public history or change to balances. |
| The same gap keeps returning. | Invite willing members to “Learn together” at a gathering and help learners draft an optional first offer afterward. | Track whether a new person subsequently offers or provides help. Attendance alone says nothing about competence. |

For stored changes, update [the privacy page](../src/app/privacy/page.tsx) first. Specify who can read, change and remove each field. Use additive migrations, owner checks, direct database access tests and regression tests for reservations, cancellation, standing and confirmation. Follow the [database rollout process](DATABASE.md). Ship each change independently.

## 3. Show where the community could use help

### What the first local version does

Open `/constellation` for the fictional sample, linked from “What neighbors share” on the home page. Select Mending, then Host a workshop. The example assumes three participants each offer one repair. The three-request gap becomes even. Switch among Heat map, Stars and Compare, then undo the preview. The example stays in the page and writes nothing to the bank.

Signed-in members can follow “See where neighbors could use a hand” to the dashboard map. The sample is always available there, including when there are too few posts for the community view. The personal constellation remains separate.

The community map compares active posts across the bank using the member's existing listing access. It includes the viewer's posts. Selecting “See requests” or “See offers” opens the directory for that category, where members see other people's listings. Counts say nothing about how many distinct volunteers are available or whether a need has been met.

The initial display rule skips custom categories and any category where just one or two distinct people posted on either nonempty side. The map can show zero offers if at least three neighbors made requests, and vice versa. Incomplete reads, including a listing count over the dashboard limit, withhold the whole summary. These choices restrict the summary only. Existing listing visibility and response permissions still apply.

### Further experiments

Try a host-written invitation before building a map. “Would anyone like to practice simple clothing repairs together on Saturday?” gives people a way to act without identifying who asked or who needs relief.

If members use these invitations, prototype a **member-only view organized by activity**. Each area of the web should answer a question and offer a next step.

| Area | What members might see | Next step |
| --- | --- | --- |
| Mending | A practice table is forming | Join a gathering |
| Everyday tech | Neighbors welcome another occasional helper | Draft an offer |
| Language practice | Conversation partners are available | Browse offers |

These are illustrative messages. Start with manually approved wording and a plain list. Add the visual web only if it helps members find something useful faster. Keep the list available to keyboard and screen reader users.

For a first sketch, put activities around the outside of the web and shared opportunities in the middle. A library repair day could connect mending, bike repair, translation and welcoming newcomers. Selecting a strand would show what that gathering needs and how to take part. A person who has never repaired anything can see where they fit. Test the sketch with fictional examples before using real listings.

Before automating, distinguish a fresh, willing offer from a stale listing. Count distinct willing helpers, since one person can post several offers. Confirm a potential shortage with members before prompting anyone. Never infer burnout from hours, rank people, assign a substitute or assume a related skill qualifies someone for care work.

Compute any future summaries from complete, authorized records on the server. The [dashboard loader](../src/lib/community-state.ts) caps results and sees only permitted rows. Avoid individual nodes, relationship lines, exact locations, small counts and comparisons that reveal a person by subtraction. If a category would identify someone, omit it. Keep the first pilot free of automated breakdowns and public reports.

## How we decide whether this works

Review the [weekly sheet](RESILIENCE_PILOT.md#weekly-review) with the host. Use counts and participant feedback while the group is small.

- **Needs met.** Of distinct, voluntary one-time asks followed for two weeks, how many did the requester say were fully met? Keep partial, still open, withdrawn and unknown outcomes visible. Count help arranged outside the bank separately from confirmed bank exchanges.
- **Room to say no.** Could someone step back without pressure? Did another willing person help with a recurring need? A repeated match can also be a deliberate preference.
- **New capacity.** Did someone who learned a task choose to offer it and later help someone else? Keep those steps separate.
- **Cost of coordination.** How much time did the host and backup spend? Would they do it again? Drop tracking that takes more effort than the decision it informs.

The current [Known criteria](../supabase/migrations/20261015000100_standing.sql) already consider completed exchanges and distinct partners. Both giving and receiving count. Review that requirement with the founding group, especially for people with limited opportunities to exchange. Keep new measures, availability, refusals, kudos and balances out of standing.

**At week six**, continue the practices that helped, choose one release for a repeated obstacle and defer the rest. If people felt exposed or pressured, change the audience or the invitation process before growing. If introductions and a weekly gathering did the job, keep running them.
