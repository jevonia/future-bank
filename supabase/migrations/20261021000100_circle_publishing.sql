-- Circle identity publishing only. This does not change bank membership,
-- standing, listings, credit balances, or private exchange permissions.
begin;

create function public.bank_circle_brand_valid(p_brand jsonb)
returns boolean language plpgsql immutable set search_path = '' as $$
declare v_key text; v_limit integer; v_text text; v_length integer;
begin
  if jsonb_typeof(p_brand) is distinct from 'object' then return false; end if;
  if not p_brand ?& array['version','name','kind','area','welcome','host','gathering','place','color','mark','logo']
    or (select count(*) from jsonb_object_keys(p_brand)) <> 11
    or p_brand->'version' <> '1'::jsonb then return false; end if;
  if not coalesce(p_brand->>'kind' in ('Neighborhood','Faith community','Community center'),false)
    or not coalesce(p_brand->>'color' in ('cobalt','leaf','clay','plum'),false)
    or not coalesce(p_brand->>'mark' in ('doorstep','bloom','sunrise'),false) then return false; end if;
  for v_key,v_limit in select * from (values ('name',60),('area',80),('welcome',320),('host',80),('gathering',100),('place',120)) limits(k,n) loop
    if jsonb_typeof(p_brand->v_key) is distinct from 'string' then return false; end if;
    v_text := p_brand->>v_key;
    -- Match JavaScript's UTF-16 field limits, including non-BMP characters.
    select coalesce(sum(case when ascii(substr(v_text,pos,1)) > 65535 then 2 else 1 end),0)
      into v_length from generate_series(1,char_length(v_text)) pos;
    if v_length > v_limit or v_text ~ '[\x01-\x08\x0b-\x1f\x7f]' then return false; end if;
  end loop;
  if p_brand->'logo' <> 'null'::jsonb and (jsonb_typeof(p_brand->'logo') <> 'string'
    or length(p_brand->>'logo') > 24000
    or p_brand->>'logo' !~ '^data:image/(webp|png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$') then return false; end if;
  return true;
end $$;

create table public.circle_sites (
  id uuid primary key,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) between 3 and 60),
  brand jsonb not null check (public.bank_circle_brand_valid(brand)),
  revision integer not null default 1 check (revision > 0),
  review_state text not null default 'draft' check (review_state in ('draft','pending','changes_requested')),
  review_note text check (length(review_note) between 1 and 1000),
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index circle_sites_by_owner on public.circle_sites(owner_id,updated_at desc);
create index circle_sites_pending on public.circle_sites(submitted_at) where review_state='pending';

-- A separate snapshot is essential: changing a draft cannot change a live page.
create table public.circle_publications (
  site_id uuid primary key references public.circle_sites(id) on delete cascade,
  slug text not null unique,
  brand jsonb not null check (public.bank_circle_brand_valid(brand)),
  revision integer not null,
  active boolean not null default true,
  published_at timestamptz not null default now(),
  approved_by uuid references public.profiles(id) on delete set null
);
create table public.circle_site_events (
  id bigint generated always as identity primary key,
  site_id uuid not null references public.circle_sites(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  revision integer not null,
  action text not null check (action in ('saved','submitted','published','changes_requested','unpublished')),
  note text check (length(note) between 1 and 1000),
  created_at timestamptz not null default now()
);

alter table public.circle_sites enable row level security;
alter table public.circle_publications enable row level security;
alter table public.circle_site_events enable row level security;

create policy circle_sites_read on public.circle_sites for select to authenticated
  using (public.bank_is_member() and (owner_id=auth.uid() or (review_state='pending' and public.bank_is_facilitator())));
create policy circle_publications_read on public.circle_publications for select to anon,authenticated
  using (active);
create policy circle_events_read on public.circle_site_events for select to authenticated
  using (exists(select 1 from public.circle_sites s where s.id=site_id
    and public.bank_is_member() and (s.owner_id=auth.uid() or (s.review_state='pending' and public.bank_is_facilitator()))));

revoke all on public.circle_sites,public.circle_publications,public.circle_site_events from public,anon,authenticated;
revoke all on sequence public.circle_site_events_id_seq from public,anon,authenticated;
grant select on public.circle_sites,public.circle_site_events to authenticated;
grant select(site_id,slug,brand,revision,published_at) on public.circle_publications to anon,authenticated;

-- Revision conflicts use PT409, which PostgREST returns as HTTP 409. Do not use
-- 40001 here: PostgREST treats it as transient and keeps retrying the call.
create function public.bank_circle_save(p_id uuid,p_expected_revision integer,p_slug text,p_brand jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_actor uuid := public.bank_actor(); v_site public.circle_sites;
begin
  if p_id is null or p_expected_revision is null or p_expected_revision < 0
    or p_slug is null or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(p_slug) not between 3 and 60
    or not coalesce(public.bank_circle_brand_valid(p_brand),false)
    or length(btrim(p_brand->>'name')) < 3 then raise exception 'Check the circle name and branding fields.'; end if;
  select * into v_site from public.circle_sites where id=p_id for update;
  if found then
    if v_site.owner_id <> v_actor then raise exception 'Only the circle owner can edit this draft.' using errcode='42501'; end if;
    if v_site.revision <> p_expected_revision then raise exception 'This draft changed in another window. Reload the saved version before saving.' using errcode='PT409'; end if;
    if v_site.slug <> p_slug then raise exception 'A saved circle keeps its original address.'; end if;
    update public.circle_sites set brand=p_brand,revision=revision+1,review_state='draft',submitted_at=null,updated_at=clock_timestamp()
      where id=p_id returning * into v_site;
  else
    if p_expected_revision <> 0 then raise exception 'This saved draft is no longer available.' using errcode='PT409'; end if;
    -- Serialize draft creation per owner so parallel requests cannot evade the cap.
    perform 1 from public.profiles where id=v_actor for update;
    if (select count(*) from public.circle_sites where owner_id=v_actor) >= 10 then raise exception 'You can keep up to ten circle drafts. Contact the coordinator for more.'; end if;
    if p_slug='newark-neighbors' and not public.bank_is_facilitator() then raise exception 'The Newark Neighbors address is held for the founding circle.'; end if;
    insert into public.circle_sites(id,owner_id,slug,brand) values(p_id,v_actor,p_slug,p_brand) returning * into v_site;
  end if;
  insert into public.circle_site_events(site_id,actor_id,revision,action) values(p_id,v_actor,v_site.revision,'saved');
  return p_id;
end $$;

create function public.bank_circle_submit(p_id uuid,p_expected_revision integer,p_authorized boolean)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_actor uuid := public.bank_actor(); v_site public.circle_sites;
begin
  select * into v_site from public.circle_sites where id=p_id for update;
  if not found or v_site.owner_id <> v_actor then raise exception 'Only the circle owner can submit this draft.' using errcode='42501'; end if;
  if v_site.revision is distinct from p_expected_revision then raise exception 'This draft changed. Reload it before submitting.' using errcode='PT409'; end if;
  if p_authorized is distinct from true then raise exception 'Confirm that you have permission to represent this circle.'; end if;
  if length(btrim(v_site.brand->>'welcome')) < 20 or length(btrim(v_site.brand->>'host')) < 3
    or length(btrim(v_site.brand->>'gathering')) < 3 or length(btrim(v_site.brand->>'place')) < 3
    then raise exception 'Add a welcome, host, gathering, and public meeting place before review.'; end if;
  if v_site.review_state='pending' then return p_id; end if;
  update public.circle_sites set review_state='pending',submitted_at=clock_timestamp(),updated_at=clock_timestamp() where id=p_id;
  insert into public.circle_site_events(site_id,actor_id,revision,action) values(p_id,v_actor,v_site.revision,'submitted');
  return p_id;
end $$;

create function public.bank_circle_review(p_id uuid,p_expected_revision integer,p_action text,p_note text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_actor uuid := public.bank_actor(); v_site public.circle_sites; v_public public.circle_publications;
begin
  if p_action is null or p_action not in ('publish','changes_requested','unpublish') then raise exception 'Choose a supported review action.'; end if;
  if p_action <> 'unpublish' and not public.bank_is_facilitator() then raise exception 'Only a coordinator can review a circle.' using errcode='42501'; end if;
  if p_note is not null and (length(btrim(p_note)) < 1 or length(p_note) > 1000) then raise exception 'Keep the review note between 1 and 1000 characters.'; end if;
  select * into v_site from public.circle_sites where id=p_id for update;
  if not found then raise exception 'That circle is not available.' using errcode='42501'; end if;
  if p_action='unpublish' then
    if v_site.owner_id <> v_actor and not public.bank_is_facilitator() then raise exception 'Only the owner or a coordinator can take this page offline.' using errcode='42501'; end if;
    select * into v_public from public.circle_publications where site_id=p_id for update;
    if not found or not v_public.active then return p_id; end if;
    if v_public.revision is distinct from p_expected_revision then raise exception 'The public page changed. Reload before taking it offline.' using errcode='PT409'; end if;
    update public.circle_publications set active=false where site_id=p_id;
    -- An already-open review must not silently republish a page the host withdrew.
    update public.circle_sites set review_state='draft',review_note=coalesce(btrim(p_note),review_note),submitted_at=null,updated_at=clock_timestamp() where id=p_id;
    insert into public.circle_site_events(site_id,actor_id,revision,action,note) values(p_id,v_actor,v_public.revision,'unpublished',btrim(p_note));
    return p_id;
  end if;
  if v_site.revision is distinct from p_expected_revision then raise exception 'This draft changed after you opened it. Reload before reviewing.' using errcode='PT409'; end if;
  if v_site.review_state <> 'pending' then raise exception 'This circle is not waiting for review.'; end if;
  if p_action='publish' then
    insert into public.circle_publications(site_id,slug,brand,revision,approved_by)
      values(v_site.id,v_site.slug,v_site.brand,v_site.revision,v_actor)
      on conflict(site_id) do update set brand=excluded.brand,revision=excluded.revision,active=true,published_at=clock_timestamp(),approved_by=v_actor;
    update public.circle_sites set review_state='draft',review_note=btrim(p_note),submitted_at=null,updated_at=clock_timestamp() where id=p_id;
    insert into public.circle_site_events(site_id,actor_id,revision,action,note) values(p_id,v_actor,v_site.revision,'published',btrim(p_note));
  else
    if p_note is null then raise exception 'Tell the host what needs to change.'; end if;
    update public.circle_sites set review_state='changes_requested',review_note=btrim(p_note),submitted_at=null,updated_at=clock_timestamp() where id=p_id;
    insert into public.circle_site_events(site_id,actor_id,revision,action,note) values(p_id,v_actor,v_site.revision,'changes_requested',btrim(p_note));
  end if;
  return p_id;
end $$;

create function public.bank_circle_workspace()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_actor uuid := public.bank_actor(); v_review boolean := public.bank_is_facilitator(); v_own jsonb; v_queue jsonb; v_live jsonb;
begin
  select coalesce(jsonb_agg(record order by updated_at desc),'[]'::jsonb) into v_own from (
    select s.*,to_jsonb(s) || jsonb_build_object('is_published',coalesce(p.active,false),'published_revision',p.revision,'published_at',p.published_at) as record
    from public.circle_sites s left join public.circle_publications p on p.site_id=s.id where s.owner_id=v_actor
  ) owned;
  if v_review then
    select coalesce(jsonb_agg(record order by submitted_at),'[]'::jsonb) into v_queue from (
      select s.*,to_jsonb(s) || jsonb_build_object('is_published',coalesce(p.active,false),'published_revision',p.revision,'published_at',p.published_at) as record
      from public.circle_sites s left join public.circle_publications p on p.site_id=s.id where s.review_state='pending'
    ) pending;
    -- Public snapshots only, so a coordinator can withdraw any live page
    -- without seeing the host's unsent draft.
    select coalesce(jsonb_agg(jsonb_build_object('site_id',p.site_id,'slug',p.slug,'brand',p.brand,'revision',p.revision,'published_at',p.published_at)
      order by p.published_at desc),'[]'::jsonb) into v_live from public.circle_publications p where p.active;
  end if;
  return jsonb_build_object('sites',v_own,'reviewQueue',coalesce(v_queue,'[]'::jsonb),'published',coalesce(v_live,'[]'::jsonb),'canReview',v_review);
end $$;

revoke all on function public.bank_circle_brand_valid(jsonb) from public,anon,authenticated;
revoke all on function public.bank_circle_save(uuid,integer,text,jsonb),public.bank_circle_submit(uuid,integer,boolean),
  public.bank_circle_review(uuid,integer,text,text),public.bank_circle_workspace() from public,anon,authenticated;
grant execute on function public.bank_circle_save(uuid,integer,text,jsonb),public.bank_circle_submit(uuid,integer,boolean),
  public.bank_circle_review(uuid,integer,text,text),public.bank_circle_workspace() to authenticated;
grant all on public.circle_sites,public.circle_publications,public.circle_site_events to service_role;
grant usage,select on sequence public.circle_site_events_id_seq to service_role;
grant execute on function public.bank_circle_brand_valid(jsonb) to service_role;

commit;
