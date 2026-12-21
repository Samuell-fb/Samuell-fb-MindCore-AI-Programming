-- MindCore plugin and extension catalog.
-- This migration is prepared in GitHub for review. Apply to Supabase only after approval.

create table if not exists public.plugins (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users (id) on delete cascade,
  slug text not null,
  name text not null,
  description text not null default '',
  provider text not null default 'community',
  category text not null default 'integration',
  auth_type text not null default 'none'
    check (auth_type in ('none', 'api_key', 'oauth2', 'service_token')),
  required_scopes text[] not null default '{}',
  website_url text,
  documentation_url text,
  origin text not null default 'custom'
    check (origin in ('builtin', 'custom')),
  status text not null default 'pending'
    check (status in ('pending', 'active', 'disabled')),
  visibility text not null default 'private'
    check (visibility in ('private', 'public')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint plugins_slug_length check (char_length(slug) between 1 and 100),
  constraint plugins_name_length check (char_length(name) between 1 and 120),
  constraint plugins_description_length check (char_length(description) <= 2000),
  constraint plugins_owner_rule check (
    (origin = 'builtin' and owner_id is null) or
    (origin = 'custom' and owner_id is not null)
  ),
  constraint plugins_builtin_public_rule check (
    origin <> 'builtin' or (status = 'active' and visibility = 'public')
  )
);

create unique index if not exists plugins_builtin_slug_unique
  on public.plugins (slug) where origin = 'builtin' and owner_id is null;
create unique index if not exists plugins_custom_owner_slug_unique
  on public.plugins (owner_id, slug) where origin = 'custom';

create index if not exists plugins_catalog_status_idx
  on public.plugins (status, visibility, category, name);

alter table public.plugins enable row level security;

grant select, insert, update, delete on public.plugins to authenticated;

drop policy if exists "plugins_select_visible_catalog" on public.plugins;
create policy "plugins_select_visible_catalog"
  on public.plugins
  for select
  to authenticated
  using (
    (origin = 'builtin' and status = 'active' and visibility = 'public')
    or (origin = 'custom' and owner_id = (select auth.uid()))
  );

drop policy if exists "plugins_insert_custom_pending" on public.plugins;
create policy "plugins_insert_custom_pending"
  on public.plugins
  for insert
  to authenticated
  with check (
    owner_id = (select auth.uid())
    and origin = 'custom'
    and status = 'pending'
    and visibility = 'private'
  );

drop policy if exists "plugins_update_custom_pending" on public.plugins;
create policy "plugins_update_custom_pending"
  on public.plugins
  for update
  to authenticated
  using (
    owner_id = (select auth.uid())
    and origin = 'custom'
    and status = 'pending'
    and visibility = 'private'
  )
  with check (
    owner_id = (select auth.uid())
    and origin = 'custom'
    and status = 'pending'
    and visibility = 'private'
  );

drop policy if exists "plugins_delete_custom_own" on public.plugins;
create policy "plugins_delete_custom_own"
  on public.plugins
  for delete
  to authenticated
  using (owner_id = (select auth.uid()) and origin = 'custom');

comment on table public.plugins is
  'Catalog metadata for integrations and extensions. OAuth tokens and API secrets must never be stored in this table.';
