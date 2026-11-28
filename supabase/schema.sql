-- Lord ExDee Studio: initial Supabase schema
-- Apply only after connecting a Supabase project and reviewing its project settings.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role text not null default 'customer' check (role in ('customer','admin')),
  created_at timestamptz not null default now()
);

create or replace function public.create_customer_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, role)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', ''), 'customer')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
after insert on auth.users
for each row execute procedure public.create_customer_profile();

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  service text not null check (service in ('mixing','mastering')),
  title text not null,
  instructions text,
  status text not null default 'received'
    check (status in ('received','in_progress','revision_requested','completed','declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.project_files (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  uploaded_by uuid not null references public.profiles(id),
  storage_path text not null unique,
  original_name text not null,
  file_kind text not null check (file_kind in ('customer_audio','reference','final_delivery')),
  created_at timestamptz not null default now()
);

create table if not exists public.project_messages (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  sender_id uuid not null references public.profiles(id),
  body text not null check (length(body) between 1 and 5000),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_files enable row level security;
alter table public.project_messages enable row level security;

-- Customers can read their own profile. Admins can read all profiles.
create policy "profile_read_self_or_admin" on public.profiles
for select to authenticated
using (id = (select auth.uid()) or exists (
  select 1 from public.profiles p
  where p.id = (select auth.uid()) and p.role = 'admin'
));

-- A customer can read and create only their own projects.
create policy "project_read_owner_or_admin" on public.projects
for select to authenticated
using (customer_id = (select auth.uid()) or exists (
  select 1 from public.profiles p
  where p.id = (select auth.uid()) and p.role = 'admin'
));
create policy "project_create_owner" on public.projects
for insert to authenticated
with check (customer_id = (select auth.uid()));

-- Only admins may update project status or other order details.
create policy "project_update_admin" on public.projects
for update to authenticated
using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'))
with check (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'));

create policy "file_read_project_owner_or_admin" on public.project_files
for select to authenticated
using (exists (
  select 1 from public.projects pr
  where pr.id = project_id and (
    pr.customer_id = (select auth.uid()) or exists (
      select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'
    )
  )
));
create policy "file_add_to_own_project" on public.project_files
for insert to authenticated
with check (
  uploaded_by = (select auth.uid()) and exists (
    select 1 from public.projects pr
    where pr.id = project_id and pr.customer_id = (select auth.uid())
  )
);
create policy "file_delete_admin" on public.project_files
for delete to authenticated
using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'));

create policy "message_read_project_owner_or_admin" on public.project_messages
for select to authenticated
using (exists (
  select 1 from public.projects pr
  where pr.id = project_id and (
    pr.customer_id = (select auth.uid()) or exists (
      select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'
    )
  )
));
create policy "message_send_as_project_owner_or_admin" on public.project_messages
for insert to authenticated
with check (
  sender_id = (select auth.uid()) and exists (
    select 1 from public.projects pr
    where pr.id = project_id and (
      pr.customer_id = (select auth.uid()) or exists (
        select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'
      )
    )
  )
);

-- Important setup notes:
-- 1. Keep customer uploads and final deliveries in a PRIVATE Storage bucket.
-- 2. Add Storage object policies that verify the project owner/admin before access.
-- 3. Promote the owner's profile to role='admin' manually from the Supabase SQL editor
--    after the owner account is created. Never expose the service-role key in browser code.
-- 4. Configure allowed file types and size limits in Storage; validate uploads server-side.
-- 5. Configure email confirmation and password reset in Supabase Auth.
