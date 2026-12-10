create or replace function public.is_allowlisted(p_email text)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.allowlist a
    where lower(a.email) = lower(trim(p_email))
  );
$$;

revoke all on function public.is_allowlisted(text) from public;
grant execute on function public.is_allowlisted(text) to anon, authenticated;

drop policy if exists "ballots_insert_allowlisted" on public.ballots;
create policy "ballots_insert_allowlisted" on public.ballots
  for insert to anon, authenticated
  with check (public.is_allowlisted(email));

grant insert on public.ballots to anon, authenticated;
