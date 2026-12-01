-- MY SPATIAL LIBRARY - Supabase 初始化
-- 在 Supabase 项目的 SQL Editor 中执行本文件。

create table if not exists public.workspace_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  collection text not null,
  item_id text not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, collection, item_id)
);

create index if not exists workspace_items_sync_idx
  on public.workspace_items (user_id, collection, updated_at desc);

alter table public.workspace_items enable row level security;

drop policy if exists "workspace_items_select_own" on public.workspace_items;
create policy "workspace_items_select_own"
  on public.workspace_items for select
  using (auth.uid() = user_id);

drop policy if exists "workspace_items_insert_own" on public.workspace_items;
create policy "workspace_items_insert_own"
  on public.workspace_items for insert
  with check (auth.uid() = user_id);

drop policy if exists "workspace_items_update_own" on public.workspace_items;
create policy "workspace_items_update_own"
  on public.workspace_items for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "workspace_items_delete_own" on public.workspace_items;
create policy "workspace_items_delete_own"
  on public.workspace_items for delete
  using (auth.uid() = user_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'library-assets',
  'library-assets',
  false,
  8388608,
  array['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']::text[]
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "library_assets_select_own" on storage.objects;
create policy "library_assets_select_own"
  on storage.objects for select
  using (
    bucket_id = 'library-assets'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "library_assets_insert_own" on storage.objects;
create policy "library_assets_insert_own"
  on storage.objects for insert
  with check (
    bucket_id = 'library-assets'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "library_assets_update_own" on storage.objects;
create policy "library_assets_update_own"
  on storage.objects for update
  using (
    bucket_id = 'library-assets'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'library-assets'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "library_assets_delete_own" on storage.objects;
create policy "library_assets_delete_own"
  on storage.objects for delete
  using (
    bucket_id = 'library-assets'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
