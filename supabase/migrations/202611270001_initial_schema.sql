-- Kode Pagi Studio Mini Store: Initial Schema, RLS, RPCs, Storage, and Scheduled Cleanup

create extension if not exists pgcrypto;

-- Admin profiles
create table if not exists public.admin_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admin_profiles where user_id = auth.uid());
$$;

create or replace function public.assert_admin()
returns void
language plpgsql
stable
as $$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
end;
$$;

-- Catalog
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name_id text not null,
  name_en text not null,
  sort_order int not null default 0
);

create table if not exists public.packages (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  category_id uuid references public.categories(id),
  name_id text not null,
  name_en text not null,
  summary_id text not null,
  summary_en text not null,
  deliverables_id text[] not null default '{}',
  deliverables_en text[] not null default '{}',
  base_price int not null check (base_price >= 0),
  base_days int not null check (base_days > 0),
  is_monthly boolean not null default false,
  rush_allowed boolean not null default true,
  image_path text,
  image_alt_id text,
  image_alt_en text,
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.addons (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name_id text not null,
  name_en text not null,
  description_id text,
  description_en text,
  price int not null check (price >= 0),
  extra_days int not null default 0 check (extra_days >= 0),
  target_step_key text not null default 'build',
  is_active boolean not null default true
);

create table if not exists public.package_addons (
  package_id uuid references public.packages(id) on delete cascade,
  addon_id uuid references public.addons(id) on delete cascade,
  primary key (package_id, addon_id)
);

create table if not exists public.timeline_steps (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null references public.packages(id) on delete cascade,
  step_key text not null check (step_key in ('brief', 'design', 'build', 'review', 'launch', 'onboarding')),
  label_id text not null,
  label_en text not null,
  days int not null check (days > 0),
  sort_order int not null,
  unique (package_id, step_key)
);

-- Package Finder
create table if not exists public.finder_questions (
  id uuid primary key default gen_random_uuid(),
  sort_order int not null,
  text_id text not null,
  text_en text not null
);

create table if not exists public.finder_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.finder_questions(id) on delete cascade,
  label_id text not null,
  label_en text not null,
  sort_order int not null,
  budget_max int,
  days_max int
);

create table if not exists public.finder_weights (
  option_id uuid references public.finder_options(id) on delete cascade,
  package_id uuid references public.packages(id) on delete cascade,
  points int not null,
  primary key (option_id, package_id)
);

-- Saved Quotes
create table if not exists public.quotes (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  request_id uuid unique not null,
  package_id uuid references public.packages(id) on delete set null,
  package_snapshot jsonb not null,
  addons_snapshot jsonb not null default '[]',
  timeline_snapshot jsonb not null default '[]',
  rush boolean not null default false,
  subtotal int not null,
  rush_fee int not null default 0,
  total int not null,
  delivery_days int not null,
  locale text not null check (locale in ('id', 'en')),
  session_id uuid,
  status text not null default 'new' check (status in ('new', 'contacted', 'closed')),
  admin_note text,
  lead_score int check (lead_score between 0 and 100),
  expires_at timestamptz not null default now() + interval '30 days',
  created_at timestamptz not null default now()
);

create index if not exists quotes_created_idx on public.quotes (created_at desc);

-- Privacy-First Events
create table if not exists public.events (
  id bigint generated always as identity primary key,
  session_id uuid not null,
  name text not null check (name in (
    'page_view', 'package_view', 'quote_started', 'addon_toggled', 'quote_saved',
    'whatsapp_click', 'finder_started', 'finder_completed', 'language_changed'
  )),
  props jsonb not null default '{}' check (octet_length(props::text) <= 1024),
  locale text check (locale in ('id', 'en')),
  path text check (char_length(path) <= 200),
  created_at timestamptz not null default now()
);

create index if not exists events_name_created_idx on public.events (name, created_at);
create index if not exists events_session_idx on public.events (session_id);
create index if not exists events_created_brin on public.events using brin (created_at);

-- Portable Serverless Rate Limits
create table if not exists public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits int not null default 1,
  primary key (key, window_start)
);

-- Row Level Security
alter table public.admin_profiles enable row level security;
alter table public.categories enable row level security;
alter table public.packages enable row level security;
alter table public.addons enable row level security;
alter table public.package_addons enable row level security;
alter table public.timeline_steps enable row level security;
alter table public.finder_questions enable row level security;
alter table public.finder_options enable row level security;
alter table public.finder_weights enable row level security;
alter table public.quotes enable row level security;
alter table public.events enable row level security;
alter table public.rate_limits enable row level security;

create policy "admin reads own profile"
  on public.admin_profiles for select
  to authenticated
  using (user_id = auth.uid());

create policy "public reads categories"
  on public.categories for select
  to anon, authenticated
  using (true);

create policy "admin manages categories"
  on public.categories for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "public reads active packages"
  on public.packages for select
  to anon, authenticated
  using (is_active = true or public.is_admin());

create policy "admin manages packages"
  on public.packages for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "public reads active addons"
  on public.addons for select
  to anon, authenticated
  using (is_active = true or public.is_admin());

create policy "admin manages addons"
  on public.addons for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "public reads package_addons"
  on public.package_addons for select
  to anon, authenticated
  using (true);

create policy "admin manages package_addons"
  on public.package_addons for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "public reads timeline_steps"
  on public.timeline_steps for select
  to anon, authenticated
  using (true);

create policy "admin manages timeline_steps"
  on public.timeline_steps for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "public reads finder_questions"
  on public.finder_questions for select
  to anon, authenticated
  using (true);

create policy "admin manages finder_questions"
  on public.finder_questions for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "public reads finder_options"
  on public.finder_options for select
  to anon, authenticated
  using (true);

create policy "admin manages finder_options"
  on public.finder_options for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "public reads finder_weights"
  on public.finder_weights for select
  to anon, authenticated
  using (true);

create policy "admin manages finder_weights"
  on public.finder_weights for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "admin reads quotes"
  on public.quotes for select
  to authenticated
  using (public.is_admin());

create policy "admin reads events"
  on public.events for select
  to authenticated
  using (public.is_admin());

-- Rate Limiter RPC (service_role only)
create or replace function public.check_rate_limit(
  p_key text,
  p_limit int,
  p_window_seconds int
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_window timestamptz :=
    to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_hits int;
begin
  insert into public.rate_limits as r (key, window_start, hits)
  values (p_key, v_window, 1)
  on conflict (key, window_start) do update set hits = r.hits + 1
  returning r.hits into v_hits;

  return v_hits <= p_limit;
end;
$$;

revoke all on function public.check_rate_limit(text, int, int) from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, int, int) to service_role;

-- Analytics Dashboard RPCs (admin only)
create or replace function public.funnel_counts(p_from timestamptz, p_to timestamptz)
returns table (stage text, sessions bigint)
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.assert_admin();
  return query
  select e.name, count(distinct e.session_id)
  from public.events e
  where e.name in ('page_view', 'package_view', 'quote_started', 'quote_saved', 'whatsapp_click')
    and e.created_at >= p_from
    and e.created_at < p_to
  group by e.name;
end;
$$;

create or replace function public.daily_sessions(p_from timestamptz, p_to timestamptz)
returns table (visit_day date, sessions bigint)
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.assert_admin();
  return query
  select (e.created_at at time zone 'Asia/Jakarta')::date, count(distinct e.session_id)
  from public.events e
  where e.name = 'page_view'
    and e.created_at >= p_from
    and e.created_at < p_to
  group by 1
  order by 1;
end;
$$;

create or replace function public.top_packages(p_from timestamptz, p_to timestamptz, p_limit int default 5)
returns table (package_slug text, sessions bigint)
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.assert_admin();
  return query
  select e.props->>'slug', count(distinct e.session_id)
  from public.events e
  where e.name = 'package_view'
    and e.props ? 'slug'
    and e.created_at >= p_from
    and e.created_at < p_to
  group by 1
  order by 2 desc
  limit p_limit;
end;
$$;

create or replace function public.top_addons(p_from timestamptz, p_to timestamptz, p_limit int default 5)
returns table (addon_slug text, addon_name_en text, quote_count bigint)
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.assert_admin();
  return query
  select a.item->>'slug', a.item->>'name_en', count(*)
  from public.quotes q
  cross join lateral jsonb_array_elements(q.addons_snapshot) as a(item)
  where q.created_at >= p_from
    and q.created_at < p_to
  group by 1, 2
  order by 3 desc
  limit p_limit;
end;
$$;

create or replace function public.language_split(p_from timestamptz, p_to timestamptz)
returns table (locale text, sessions bigint)
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.assert_admin();
  return query
  select coalesce(e.locale, 'id'), count(distinct e.session_id)
  from public.events e
  where e.name = 'page_view'
    and e.created_at >= p_from
    and e.created_at < p_to
  group by 1;
end;
$$;

create or replace function public.finder_results(p_from timestamptz, p_to timestamptz)
returns table (package_slug text, completions bigint)
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.assert_admin();
  return query
  select e.props->>'result', count(*)
  from public.events e
  where e.name = 'finder_completed'
    and e.props ? 'result'
    and e.created_at >= p_from
    and e.created_at < p_to
  group by 1
  order by 2 desc;
end;
$$;

revoke all on function public.funnel_counts(timestamptz, timestamptz) from public, anon;
grant execute on function public.funnel_counts(timestamptz, timestamptz) to authenticated;

revoke all on function public.daily_sessions(timestamptz, timestamptz) from public, anon;
grant execute on function public.daily_sessions(timestamptz, timestamptz) to authenticated;

revoke all on function public.top_packages(timestamptz, timestamptz, int) from public, anon;
grant execute on function public.top_packages(timestamptz, timestamptz, int) to authenticated;

revoke all on function public.top_addons(timestamptz, timestamptz, int) from public, anon;
grant execute on function public.top_addons(timestamptz, timestamptz, int) to authenticated;

revoke all on function public.language_split(timestamptz, timestamptz) from public, anon;
grant execute on function public.language_split(timestamptz, timestamptz) to authenticated;

revoke all on function public.finder_results(timestamptz, timestamptz) from public, anon;
grant execute on function public.finder_results(timestamptz, timestamptz) to authenticated;

-- Storage bucket: package-images (300 KB limit, webp only)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('package-images', 'package-images', true, 307200, array['image/webp'])
on conflict (id) do update
  set public = true,
      file_size_limit = 307200,
      allowed_mime_types = array['image/webp'];

create policy "public reads package images"
  on storage.objects for select
  using (bucket_id = 'package-images');

create policy "admin uploads package images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'package-images' and public.is_admin());

create policy "admin updates package images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'package-images' and public.is_admin());

create policy "admin deletes package images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'package-images' and public.is_admin());

-- Scheduled Cleanup (runs cleanly when pg_cron is available)
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule(
      'delete-old-events',
      '0 3 * * *',
      $job$ delete from public.events where created_at < now() - interval '90 days' $job$
    );
    perform cron.schedule(
      'delete-old-rate-limits',
      '15 3 * * *',
      $job$ delete from public.rate_limits where window_start < now() - interval '1 day' $job$
    );
    perform cron.schedule(
      'delete-old-quotes',
      '30 3 * * *',
      $job$ delete from public.quotes where created_at < now() - interval '180 days' $job$
    );
  end if;
end $$;

