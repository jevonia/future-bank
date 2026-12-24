-- Read-only assertions. Reports no draft content or member details.
do $$
declare v_table text; v_function text;
begin
  foreach v_table in array array['circle_sites','circle_publications','circle_site_events'] loop
    if not exists(select 1 from pg_class where oid=to_regclass('public.'||v_table) and relrowsecurity) then
      raise exception 'RLS missing on %',v_table;
    end if;
    if has_table_privilege('authenticated','public.'||v_table,'INSERT,UPDATE,DELETE') then
      raise exception 'Unexpected direct client writes on %',v_table;
    end if;
  end loop;
  if has_column_privilege('anon','public.circle_sites','brand','SELECT')
    or has_column_privilege('anon','public.circle_site_events','note','SELECT')
    or has_column_privilege('anon','public.circle_publications','approved_by','SELECT') then
    raise exception 'Private circle records are exposed to anonymous clients';
  end if;
  if not has_column_privilege('anon','public.circle_publications','brand','SELECT') then
    raise exception 'Approved branding is not publicly readable';
  end if;
  foreach v_function in array array['bank_circle_save(uuid,integer,text,jsonb)','bank_circle_submit(uuid,integer,boolean)',
    'bank_circle_review(uuid,integer,text,text)','bank_circle_workspace()'] loop
    if has_function_privilege('anon','public.'||v_function,'EXECUTE')
      or not has_function_privilege('authenticated','public.'||v_function,'EXECUTE') then
      raise exception 'Unexpected execute grants on %',v_function;
    end if;
  end loop;
  if exists(select 1 from pg_proc p where p.pronamespace='public'::regnamespace and p.proname like 'bank_circle_%'
    and not coalesce(p.proconfig @> array['search_path=""'],false)) then
    raise exception 'A circle function has an unpinned search path';
  end if;
end $$;

select (select count(*) from public.circle_sites) as saved_circles,
       (select count(*) from public.circle_sites where review_state='pending') as awaiting_review,
       (select count(*) from public.circle_publications where active) as published_circles;
