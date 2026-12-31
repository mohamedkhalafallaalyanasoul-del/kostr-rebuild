-- Public campaign listings expose display fields only. Provider references,
-- payment state internals, budget, and agency linkage remain authenticated-only.
revoke select on public.advertising_campaigns from anon;
grant select (id, title, description, destination_url, starts_at, ends_at)
  on public.advertising_campaigns to anon;
