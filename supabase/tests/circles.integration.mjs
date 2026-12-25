// Isolated PostgreSQL checks for draft privacy and approved public snapshots.
import { PGlite } from '@electric-sql/pglite';
import { readFile, readdir } from 'node:fs/promises';
import assert from 'node:assert/strict';

const db = new PGlite();
const users = {
  host: '00000000-0000-4000-8000-000000000001',
  outsider: '00000000-0000-4000-8000-000000000002',
  coordinator: '00000000-0000-4000-8000-000000000003',
  unconfirmed: '00000000-0000-4000-8000-000000000004',
};
const siteId = '10000000-0000-4000-8000-000000000001';
const foundingId = '10000000-0000-4000-8000-000000000002';
const brand = { version: 1, name: 'Alder Neighbors', kind: 'Neighborhood', area: 'A place to meet', welcome: 'Everyone has something to give. Let us get to know our neighbors.', host: 'Local hosts', gathering: 'Saturday at the public hall', place: 'The public community hall', color: 'cobalt', mark: 'doorstep', logo: null };
const run = (sql, params = []) => db.query(sql, params);
const scalar = async (sql, params = []) => Object.values((await run(sql, params)).rows[0])[0];
const as = async (id, work, role = 'authenticated') => {
  await db.exec(`set role ${role}`);
  await run(`select set_config('request.jwt.claim.sub',$1,false)`, [id || '']);
  try { return await work(); }
  finally { await db.exec('reset role'); await run(`select set_config('request.jwt.claim.sub','',false)`); }
};
const denied = async (work, label, code) => {
  let error;
  try { await work(); } catch (caught) { error = caught; }
  assert.ok(error, label);
  if (code) assert.equal(error.code, code, label);
};
const save = (id, revision, value = brand, slug = 'alder-neighbors') => scalar('select public.bank_circle_save($1,$2,$3,$4)', [id, revision, slug, value]);
const submit = (id, revision, authorized = true) => scalar('select public.bank_circle_submit($1,$2,$3)', [id, revision, authorized]);
const review = (id, revision, action, note = null) => scalar('select public.bank_circle_review($1,$2,$3,$4)', [id, revision, action, note]);
const workspace = () => scalar('select public.bank_circle_workspace()');
const published = () => run('select site_id,slug,brand,revision,published_at from public.circle_publications');

try {
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin;
    create schema auth; grant usage on schema auth to authenticated,anon;
    create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,raw_user_meta_data jsonb not null default '{}');
    create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
  `);
  const root = new URL('../migrations/', import.meta.url);
  for (const file of (await readdir(root)).filter(file => file.endsWith('.sql')).sort()) await db.exec(await readFile(new URL(file, root), 'utf8'));
  for (const [name, id] of Object.entries(users)) await run('insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) values($1,$2,$3,$4)', [id, `${name}@example.test`, name === 'unconfirmed' ? null : new Date(), { username: name }]);
  await run(`insert into public.member_roles(user_id,role) values($1,'facilitator')`, [users.coordinator]);

  await as(null, async () => {
    assert.equal((await published()).rows.length, 0);
    await denied(workspace, 'anonymous workspace access', '42501');
    await denied(() => save(siteId, 0), 'anonymous save', '42501');
    await denied(() => run('select * from public.circle_sites'), 'anonymous draft access', '42501');
  }, 'anon');
  await as(users.unconfirmed, () => denied(() => save(siteId, 0), 'unconfirmed save', '28000'));
  await as(users.host, async () => {
    assert.equal(await save(siteId, 0), siteId);
    assert.equal((await workspace()).sites.length, 1);
    assert.equal((await published()).rows.length, 0);
    await denied(() => run(`update public.circle_sites set review_state='pending' where id=$1`, [siteId]), 'direct status mutation', '42501');
    await denied(() => run(`insert into public.circle_publications(site_id,slug,brand,revision) values($1,'forged',$2,1)`, [siteId, brand]), 'direct publication', '42501');
    await denied(() => submit(siteId, 1, false), 'submission permission acknowledgment');
    await denied(() => review(siteId, 1, 'publish'), 'self-approval by host', '42501');
    await denied(() => save(foundingId, 0, { ...brand, name: 'Newark Neighbors' }, 'newark-neighbors'), 'founding address impersonation');
  });
  await as(users.outsider, async () => {
    assert.equal((await workspace()).sites.length, 0);
    assert.equal((await run('select * from public.circle_sites')).rows.length, 0);
    await denied(() => save(siteId, 1), 'cross-owner edit', '42501');
    await denied(() => submit(siteId, 1), 'cross-owner submission', '42501');
  });
  await as(users.coordinator, async () => {
    assert.equal((await run('select * from public.circle_sites')).rows.length, 0, 'unsent drafts remain private even to reviewers');
    assert.equal((await workspace()).reviewQueue.length, 0);
    await denied(() => review(siteId, 1, 'publish'), 'publication before submission');
  });

  await as(users.host, () => submit(siteId, 1));
  await as(users.coordinator, async () => {
    assert.equal((await workspace()).reviewQueue.length, 1);
    await review(siteId, 1, 'changes_requested', 'Please confirm the public meeting place.');
  });
  await as(users.host, async () => {
    const site = (await workspace()).sites[0];
    assert.equal(site.review_state, 'changes_requested');
    assert.match(site.review_note, /meeting place/);
    await save(siteId, 1, { ...brand, place: 'Confirmed public hall' });
    await denied(() => save(siteId, 1), 'stale window save', 'PT409');
    await submit(siteId, 2);
  });
  await as(users.coordinator, () => review(siteId, 2, 'publish', 'Approved. Please confirm the hall booking.'));
  await as(users.host, async () => {
    const mine = await workspace();
    assert.match(mine.sites[0].review_note, /hall booking/, 'a note written at approval reaches the host');
    assert.deepEqual(mine.published, [], 'members do not get the coordinator list of live pages');
  });
  await as(null, async () => {
    const pages = (await published()).rows;
    assert.equal(pages.length, 1);
    assert.equal(pages[0].brand.place, 'Confirmed public hall');
    await denied(() => run('select approved_by from public.circle_publications'), 'private reviewer identity', '42501');
  }, 'anon');

  await as(users.host, async () => {
    await save(siteId, 2, { ...brand, name: 'Private revised title' });
    await denied(() => save(siteId, 3, brand, 'another-address'), 'canonical address change');
  });
  await as(null, async () => assert.equal((await published()).rows[0].brand.name, 'Alder Neighbors'), 'anon');
  await as(users.coordinator, async () => {
    const live = (await workspace()).published;
    assert.equal(live.length, 1);
    assert.equal(live[0].site_id, siteId);
    assert.equal(live[0].brand.name, 'Alder Neighbors', 'the coordinator list shows the public snapshot, never the unsent draft');
  });
  await as(users.host, () => submit(siteId, 3));
  await as(users.coordinator, () => denied(() => review(siteId, 2, 'publish'), 'stale review approval', 'PT409'));
  await as(users.host, () => save(siteId, 3, { ...brand, name: 'Another private revision' }));
  await as(users.coordinator, () => denied(() => review(siteId, 3, 'publish'), 'edit after review opened', 'PT409'));
  await as(users.host, () => submit(siteId, 4));
  await as(users.outsider, () => denied(() => review(siteId, 2, 'unpublish'), 'unrelated member taking page offline', '42501'));
  await as(users.host, () => review(siteId, 2, 'unpublish'));
  await as(users.coordinator, () => denied(() => review(siteId, 4, 'publish'), 'withdrawal cancels an already-open pending review'));
  await as(null, async () => assert.equal((await published()).rows.length, 0), 'anon');
  await as(users.host, async () => {
    assert.equal((await workspace()).sites[0].brand.name, 'Another private revision');
    await submit(siteId, 4);
  });
  await as(users.coordinator, () => review(siteId, 4, 'publish'));
  // A coordinator can withdraw another host's page with nothing pending, and explain why.
  await as(users.coordinator, () => review(siteId, 4, 'unpublish', ' Please remove the private address. '));
  await as(null, async () => assert.equal((await published()).rows.length, 0), 'anon');
  await as(users.coordinator, async () => assert.equal((await workspace()).published.length, 0));
  await as(users.host, async () => {
    assert.equal((await workspace()).sites[0].review_note, 'Please remove the private address.');
    await submit(siteId, 4);
  });
  await as(users.coordinator, () => review(siteId, 4, 'publish'));

  for (const type of ['webp', 'png', 'jpeg']) {
    assert.equal(await scalar('select public.bank_circle_brand_valid($1)', [{ ...brand, logo: `data:image/${type};base64,AAAA` }]), true, type);
  }
  for (const invalid of [{ ...brand, color: null }, { ...brand, mark: null }, { ...brand, kind: null }, { ...brand, verified: true }, { ...brand, logo: 'data:image/svg+xml,<svg/>' }, { ...brand, name: '🌱'.repeat(31) }]) {
    await as(users.host, () => denied(() => save(siteId, 4, invalid), 'direct RPC brand validation'));
  }
  await as(users.coordinator, () => save(foundingId, 0, { ...brand, name: 'Newark Neighbors' }, 'newark-neighbors'));
  assert.equal(Number(await scalar('select count(*) from public.accounts where balance_minutes <> 120')), 0, 'publishing never changes credits');
  assert.equal(Number(await scalar(`select count(*) from public.circle_site_events where site_id=$1 and action='published'`, [siteId])), 3);
  for (const name of ['bank_circle_save','bank_circle_submit','bank_circle_review','bank_circle_workspace','bank_circle_brand_valid']) {
    assert.equal(await scalar(`select proconfig @> array['search_path=""'] from pg_proc where pronamespace='public'::regnamespace and proname=$1`, [name]), true, name);
  }
  await db.exec(await readFile(new URL('../inspect/circles-postflight.sql', import.meta.url), 'utf8'));
  console.log('Circle publishing/privacy integration tests passed');
} finally { await db.close(); }
