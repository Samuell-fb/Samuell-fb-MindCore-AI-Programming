-- MindCore AI Programming
-- Migration draft 0001: core schema.
-- REVIEW ONLY: this file has NOT been applied to the hosted Supabase project.

create extension if not exists pgcrypto;

create sequence if not exists public.user_number_seq
  start with 10000001
  increment by 1
  minvalue 10000001;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  user_number bigint not null unique default nextval('public.user_number_seq'),
  display_name text,
  created_at timestamptz not null default now(),
  constraint profiles_display_name_length check (
    display_name is null or char_length(display_name) between 1 and 60
  )
);

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to service_role;

create table if not exists private.account_directory (
  user_id uuid primary key references auth.users (id) on delete cascade,
  user_number bigint not null unique references public.profiles (user_number) on delete cascade,
  email text not null unique,
  created_at timestamptz not null default now()
);
revoke all on table private.account_directory from public, anon, authenticated;
grant select on table private.account_directory to service_role;

ALTER TABLE private.account_directory
  ENABLE ROW LEVEL SECURITY;

CREATE POLICY "server_can_read_account_directory"
  ON private.account_directory
  FOR SELECT
  TO service_role
  USING (true);

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  assigned_user_number bigint;
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    nullif(left(coalesce(new.raw_user_meta_data ->> 'display_name', ''), 60), '')
  )
  returning user_number into assigned_user_number;

  if new.email is not null then
    insert into private.account_directory (user_id, user_number, email)
    values (new.id, assigned_user_number, lower(new.email));
  end if;

  return new;
end;
$$;

revoke all on function private.handle_new_user() from public, anon, authenticated;
drop trigger if exists on_auth_user_created_mindcore on auth.users;
create trigger on_auth_user_created_mindcore
  after insert on auth.users
  for each row execute function private.handle_new_user();

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null default 'Nueva conversación',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint conversations_title_length check (char_length(title) between 1 and 160)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system', 'tool')),
  content text not null,
  provider text,
  model text,
  created_at timestamptz not null default now()
);

create table if not exists public.memories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  label text not null,
  content text not null,
  category text not null default 'general',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint memories_content_length check (char_length(content) between 1 and 5000),
  constraint memories_label_length check (char_length(label) between 1 and 100)
);

create table if not exists public.user_files (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  bucket_id text not null default 'user-files',
  storage_path text not null unique,
  original_name text not null,
  mime_type text,
  size_bytes bigint not null check (size_bytes >= 0),
  created_at timestamptz not null default now(),
  constraint user_files_original_name_length check (char_length(original_name) between 1 and 255)
);

create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users (id) on delete cascade,
  slug text not null,
  name text not null,
  description text not null default '',
  instructions_md text not null,
  origin text not null default 'custom' check (origin in ('builtin', 'custom')),
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint skills_slug_length check (char_length(slug) between 1 and 80),
  constraint skills_name_length check (char_length(name) between 1 and 100),
  constraint skills_owner_rule check (
    (origin = 'builtin' and owner_id is null) or
    (origin = 'custom' and owner_id is not null)
  )
);

create unique index if not exists skills_builtin_slug_unique
  on public.skills (slug) where origin = 'builtin' and owner_id is null;
create unique index if not exists skills_custom_owner_slug_unique
  on public.skills (owner_id, slug) where origin = 'custom';
create index if not exists conversations_owner_updated_idx
  on public.conversations (user_id, updated_at desc);
create index if not exists messages_conversation_created_idx
  on public.messages (conversation_id, created_at);
create index if not exists memories_owner_active_idx
  on public.memories (user_id, is_active, updated_at desc);
create index if not exists user_files_owner_created_idx
  on public.user_files (user_id, created_at desc);
create index if not exists skills_owner_created_idx
  on public.skills (owner_id, created_at desc);

alter table public.profiles enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.memories enable row level security;
alter table public.user_files enable row level security;
alter table public.skills enable row level security;

grant select on public.profiles to authenticated;
grant select, insert, update, delete on public.conversations to authenticated;
grant select, insert, delete on public.messages to authenticated;
grant select, insert, update, delete on public.memories to authenticated;
grant select, insert, update, delete on public.user_files to authenticated;
grant select, insert, update, delete on public.skills to authenticated;

create policy "profiles_select_own"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

create policy "conversations_select_own"
  on public.conversations for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "conversations_insert_own"
  on public.conversations for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "conversations_update_own"
  on public.conversations for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "conversations_delete_own"
  on public.conversations for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "messages_select_own"
  on public.messages for select to authenticated
  using (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id and c.user_id = (select auth.uid())
    )
  );
create policy "messages_insert_own"
  on public.messages for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and role = 'user'
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id and c.user_id = (select auth.uid())
    )
  );
create policy "messages_delete_own"
  on public.messages for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "memories_select_own"
  on public.memories for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "memories_insert_own"
  on public.memories for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "memories_update_own"
  on public.memories for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "memories_delete_own"
  on public.memories for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "user_files_select_own"
  on public.user_files for select to authenticated
  using (
    (select auth.uid()) = user_id
    and bucket_id = 'user-files'
    and split_part(storage_path, '/', 1) = (select auth.uid())::text
  );
create policy "user_files_insert_own"
  on public.user_files for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and bucket_id = 'user-files'
    and split_part(storage_path, '/', 1) = (select auth.uid())::text
  );
create policy "user_files_update_own"
  on public.user_files for update to authenticated
  using (
    (select auth.uid()) = user_id
    and bucket_id = 'user-files'
    and split_part(storage_path, '/', 1) = (select auth.uid())::text
  )
  with check (
    (select auth.uid()) = user_id
    and bucket_id = 'user-files'
    and split_part(storage_path, '/', 1) = (select auth.uid())::text
  );
create policy "user_files_delete_own"
  on public.user_files for delete to authenticated
  using (
    (select auth.uid()) = user_id
    and bucket_id = 'user-files'
    and split_part(storage_path, '/', 1) = (select auth.uid())::text
  );

create policy "skills_select_visible"
  on public.skills for select to authenticated
  using (
    (origin = 'builtin' and is_public = true)
    or owner_id = (select auth.uid())
  );
create policy "skills_insert_custom_own"
  on public.skills for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and origin = 'custom'
    and is_public = false
  );
create policy "skills_update_custom_own"
  on public.skills for update to authenticated
  using (owner_id = (select auth.uid()) and origin = 'custom')
  with check (owner_id = (select auth.uid()) and origin = 'custom');
create policy "skills_delete_custom_own"
  on public.skills for delete to authenticated
  using (owner_id = (select auth.uid()) and origin = 'custom');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('user-files', 'user-files', false, 20971520, null)
on conflict (id) do update
set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = null;

create policy "user_files_storage_select_own"
  on storage.objects for select to authenticated
  using (bucket_id = 'user-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "user_files_storage_insert_own"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'user-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "user_files_storage_update_own"
  on storage.objects for update to authenticated
  using (bucket_id = 'user-files' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'user-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "user_files_storage_delete_own"
  on storage.objects for delete to authenticated
  using (bucket_id = 'user-files' and (storage.foldername(name))[1] = (select auth.uid())::text);