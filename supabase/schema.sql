-- FOY ballots + Dec 27 reveal (Asia/Kuala_Lumpur)
-- Run this in Supabase SQL Editor

create extension if not exists "pgcrypto";

create table if not exists public.ballots (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  voter text not null,
  votes jsonb not null,
  submitted_at timestamptz not null default now(),
  constraint ballots_email_unique unique (email)
);

create index if not exists ballots_email_idx on public.ballots (email);

-- Allowlisted circle emails (extend as friends are mapped)
create table if not exists public.allowlist (
  email text primary key
);

insert into public.allowlist (email) values
  ('elairil76@gmail.com')
on conflict (email) do nothing;

alter table public.ballots enable row level security;
alter table public.allowlist enable row level security;

-- Nobody reads allowlist or raw ballots from the anon client directly
drop policy if exists "allowlist_no_select" on public.allowlist;
create policy "allowlist_no_select" on public.allowlist
  for select to anon, authenticated
  using (false);

drop policy if exists "ballots_no_select" on public.ballots;
create policy "ballots_no_select" on public.ballots
  for select to anon, authenticated
  using (false);

drop policy if exists "ballots_no_update" on public.ballots;
create policy "ballots_no_update" on public.ballots
  for update to anon, authenticated
  using (false);

drop policy if exists "ballots_no_delete" on public.ballots;
create policy "ballots_no_delete" on public.ballots
  for delete to anon, authenticated
  using (false);

-- Allowlist check must be security definer: anon cannot SELECT allowlist
-- (RLS + missing GRANT), so a plain EXISTS in the insert policy fails.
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

-- Insert only allowlisted emails, one ballot each (unique email enforces once)
drop policy if exists "ballots_insert_allowlisted" on public.ballots;
create policy "ballots_insert_allowlisted" on public.ballots
  for insert to anon, authenticated
  with check (public.is_allowlisted(email));

grant insert on public.ballots to anon, authenticated;

-- Has this email already sealed?
create or replace function public.has_ballot(p_email text)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.ballots b
    where lower(b.email) = lower(trim(p_email))
  );
$$;

revoke all on function public.has_ballot(text) from public;
grant execute on function public.has_ballot(text) to anon, authenticated;

-- Reveal status + tallies (TEMP unlock for testing: 11 Dec 2026 MYT)
create or replace function public.get_reveal()
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  unlocked boolean;
  ballot_count int;
  winners json;
begin
  unlocked := (
    (timezone('Asia/Kuala_Lumpur', now()))::date >= date '2026-12-11'
  );

  select count(*)::int into ballot_count from public.ballots;

  if not unlocked then
    return json_build_object(
      'unlocked', false,
      'reveal_at', '2026-12-11T00:00:00+08:00',
      'ballot_count', ballot_count,
      'winners', null
    );
  end if;

  with exploded as (
    select
      kv.key as award_id,
      kv.value #>> '{}' as friend_name
    from public.ballots b
    cross join lateral jsonb_each(b.votes) as kv
  ),
  counted as (
    select
      award_id,
      friend_name,
      count(*)::int as votes
    from exploded
    where friend_name is not null and friend_name <> ''
    group by award_id, friend_name
  ),
  ranked as (
    select
      award_id,
      friend_name,
      votes,
      rank() over (partition by award_id order by votes desc, friend_name asc) as rnk
    from counted
  ),
  tops as (
    select
      award_id,
      json_agg(
        json_build_object('name', friend_name, 'votes', votes)
        order by friend_name
      ) as leaders,
      max(votes) as top_votes
    from ranked
    where rnk = 1
    group by award_id
  )
  select coalesce(json_object_agg(award_id, json_build_object(
    'leaders', leaders,
    'votes', top_votes,
    'tie', json_array_length(leaders) > 1
  )), '{}'::json)
  into winners
  from tops;

  return json_build_object(
    'unlocked', true,
    'reveal_at', '2026-12-11T00:00:00+08:00',
    'ballot_count', ballot_count,
    'winners', winners
  );
end;
$$;

revoke all on function public.get_reveal() from public;
grant execute on function public.get_reveal() to anon, authenticated;
