-- Lord ExDee Studio orders and private audio storage.
-- Apply only after reviewing the live schema. This migration is safe to re-run.
-- Requires supabase/schema.sql first (profiles + is_studio_admin()).

create table if not exists public.studio_orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  customer_email text,
  service_name text not null default 'Mixing + Mastering Package',
  amount numeric(10,2) not null check (amount > 0),
  currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  status text not null default 'pending'
    check (status in ('pending','created','paid','in_progress','revision_requested','completed','cancelled','refunded','failed')),
  is_sandbox boolean not null default false,
  paypal_order_id text unique,
  paypal_capture_id text unique,
  paid_at timestamptz,
  song_title text check (song_title is null or length(song_title) <= 120),
  instructions text check (instructions is null or length(instructions) <= 3000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Keep an existing table compatible with the current Edge Functions.
alter table public.studio_orders add column if not exists is_sandbox boolean not null default false;
alter table public.studio_orders add column if not exists paypal_capture_id text;
alter table public.studio_orders add column if not exists paid_at timestamptz;
alter table public.studio_orders add column if not exists song_title text;
alter table public.studio_orders add column if not exists instructions text;
alter table public.studio_orders add column if not exists paypal_order_id text;
alter table public.studio_orders add column if not exists customer_email text;
alter table public.studio_orders add column if not exists service_name text not null default 'Mixing + Mastering Package';
alter table public.studio_orders add column if not exists amount numeric(10,2);
alter table public.studio_orders add column if not exists currency text not null default 'USD';
alter table public.studio_orders add column if not exists status text not null default 'pending';
alter table public.studio_orders add column if not exists created_at timestamptz not null default now();
alter table public.studio_orders add column if not exists updated_at timestamptz not null default now();

create unique index if not exists studio_orders_paypal_capture_id_uidx
  on public.studio_orders(paypal_capture_id) where paypal_capture_id is not null;

create table if not exists public.studio_order_files (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.studio_orders(id) on delete cascade,
  uploaded_by uuid not null references public.profiles(id),
  storage_path text not null unique,
  original_name text not null,
  mime_type text,
  size_bytes bigint check (size_bytes is null or size_bytes <= 52428800),
  file_kind text not null check (file_kind in ('customer_audio','reference','final_delivery')),
  created_at timestamptz not null default now()
);

alter table public.studio_orders enable row level security;
alter table public.studio_order_files enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='studio_orders' and policyname='order_read_owner_or_admin') then
    create policy order_read_owner_or_admin on public.studio_orders
      for select to authenticated using (customer_id = (select auth.uid()) or public.is_studio_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='studio_orders' and policyname='order_update_owner_or_admin') then
    create policy order_update_owner_or_admin on public.studio_orders
      for update to authenticated
      using (customer_id = (select auth.uid()) or public.is_studio_admin())
      with check (customer_id = (select auth.uid()) or public.is_studio_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='studio_order_files' and policyname='ofile_read_owner_or_admin') then
    create policy ofile_read_owner_or_admin on public.studio_order_files
      for select to authenticated using (
        exists (select 1 from public.studio_orders o
          where o.id = order_id and (o.customer_id = (select auth.uid()) or public.is_studio_admin()))
      );
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='studio_order_files' and policyname='ofile_customer_upload') then
    create policy ofile_customer_upload on public.studio_order_files
      for insert to authenticated with check (
        uploaded_by = (select auth.uid()) and file_kind in ('customer_audio','reference')
        and exists (select 1 from public.studio_orders o
          where o.id = order_id and o.customer_id = (select auth.uid())
          and o.status in ('paid','in_progress','revision_requested') and not o.is_sandbox and o.service_name not like 'SANDBOX TEST%')
      );
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='studio_order_files' and policyname='ofile_admin_delivery') then
    create policy ofile_admin_delivery on public.studio_order_files
      for insert to authenticated with check (
        public.is_studio_admin() and uploaded_by = (select auth.uid()) and file_kind = 'final_delivery'
      );
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='studio_order_files' and policyname='ofile_delete_admin') then
    create policy ofile_delete_admin on public.studio_order_files
      for delete to authenticated using (public.is_studio_admin());
  end if;
end $$;

create or replace function public.studio_orders_guard()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  jwt_role text := coalesce(current_setting('request.jwt.claim.role', true), '');
begin
  if jwt_role = 'service_role' then
    new.updated_at := now();
    return new;
  end if;
  if new.id is distinct from old.id
     or new.customer_id is distinct from old.customer_id
     or new.customer_email is distinct from old.customer_email
     or new.service_name is distinct from old.service_name
     or new.amount is distinct from old.amount
     or new.currency is distinct from old.currency
     or new.is_sandbox is distinct from old.is_sandbox
     or new.paypal_order_id is distinct from old.paypal_order_id
     or new.paypal_capture_id is distinct from old.paypal_capture_id
     or new.paid_at is distinct from old.paid_at
     or new.created_at is distinct from old.created_at then
    raise exception 'Payment and ownership fields cannot be changed from the browser';
  end if;
  if new.status is distinct from old.status then
    if not public.is_studio_admin() then
      raise exception 'Only the studio owner can change order status';
    end if;
    if old.status not in ('paid','in_progress','revision_requested')
       or new.status not in ('in_progress','revision_requested','completed') then
      raise exception 'Only active paid orders can be advanced by the studio owner';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists studio_orders_guard on public.studio_orders;
create trigger studio_orders_guard before update on public.studio_orders
for each row execute function public.studio_orders_guard();

revoke execute on function public.is_studio_admin() from public, anon;
grant execute on function public.is_studio_admin() to authenticated;\n\ngrant select, update on public.studio_orders to authenticated;\ngrant select, insert, delete on public.studio_order_files to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('studio-audio','studio-audio',false,52428800,
  array['audio/wav','audio/x-wav','audio/mpeg','audio/flac','audio/x-flac','audio/aiff','audio/x-aiff','application/zip','application/x-zip-compressed','application/octet-stream'])
on conflict (id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='studio_audio_customer_upload') then
    create policy studio_audio_customer_upload on storage.objects for insert to authenticated
      with check (bucket_id='studio-audio' and (storage.foldername(name))[1]='customer'
        and (storage.foldername(name))[2]=(select auth.uid())::text
        and exists (select 1 from public.studio_orders o
          where o.id::text=(storage.foldername(name))[3] and o.customer_id=(select auth.uid())
          and o.status in ('paid','in_progress','revision_requested') and not o.is_sandbox and o.service_name not like 'SANDBOX TEST%'));
  end if;
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='studio_audio_admin_upload') then
    create policy studio_audio_admin_upload on storage.objects for insert to authenticated
      with check (bucket_id='studio-audio' and (storage.foldername(name))[1]='delivery' and public.is_studio_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='studio_audio_read') then
    create policy studio_audio_read on storage.objects for select to authenticated using (
      bucket_id='studio-audio' and (
        public.is_studio_admin()
        or ((storage.foldername(name))[1]='customer' and (storage.foldername(name))[2]=(select auth.uid())::text
          and exists (select 1 from public.studio_orders o
            where o.id::text=(storage.foldername(name))[3] and o.customer_id=(select auth.uid())))
        or ((storage.foldername(name))[1]='delivery' and exists (select 1 from public.studio_orders o
          where o.id::text=(storage.foldername(name))[2] and o.customer_id=(select auth.uid())))
      ));
  end if;
end $$;

-- Sandbox orders created by the sandbox Edge Function remain blocked from real uploads.
-- Before enabling sandbox upload testing, update that function to set is_sandbox=true.
