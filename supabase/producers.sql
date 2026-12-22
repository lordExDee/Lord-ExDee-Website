-- Producer selling, phase 1: sign up, upload, owner approval. No payments yet.

create table public.producers (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  display_name text not null check (length(btrim(display_name)) between 2 and 60),
  payout_email text check (length(payout_email) <= 200),
  status text not null default 'pending' check (status in ('pending','approved','suspended')),
  created_at timestamptz not null default now()
);
alter table public.producers enable row level security;
revoke all on public.producers from anon, authenticated;
grant select on public.producers to authenticated;
grant insert (user_id, display_name, payout_email) on public.producers to authenticated;
grant update (display_name, payout_email) on public.producers to authenticated;

create policy "producer_read_own_or_admin" on public.producers for select to authenticated
  using (user_id = (select auth.uid()) or private.is_studio_admin());
create policy "producer_apply" on public.producers for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'pending');
create policy "producer_edit_own" on public.producers for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Only the owner can approve or suspend. Suspending also hides that producer's products.
create function private.set_producer_status(target uuid, new_status text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_studio_admin() then raise exception 'Owner only'; end if;
  update public.producers set status = new_status where user_id = target;
  if new_status = 'suspended' then
    update public.products set status = 'archived', updated_at = now() where seller_id = target;
  end if;
end $$;
create function public.set_producer_status(target uuid, new_status text) returns void
language sql security invoker set search_path = '' as $$ select private.set_producer_status(target, new_status) $$;
revoke execute on function private.set_producer_status(uuid,text), public.set_producer_status(uuid,text) from public, anon;
grant execute on function private.set_producer_status(uuid,text), public.set_producer_status(uuid,text) to authenticated;

alter table public.products add column seller_id uuid references auth.users(id) on delete set null;
alter table public.products add column producer_name text;
alter table public.products drop constraint products_status_check;
alter table public.products add constraint products_status_check check (status in ('draft','pending','published','archived'));

-- The shop shows the producer's registered name; it cannot be typed in by hand.
create function private.set_producer_name() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.producer_name := (select display_name from public.producers where user_id = new.seller_id);
  return new;
end $$;
create trigger products_producer_name before insert or update on public.products
  for each row execute function private.set_producer_name();

create function private.is_approved_producer() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.producers where user_id = (select auth.uid()) and status = 'approved')
$$;
revoke execute on function private.is_approved_producer() from public, anon;
grant execute on function private.is_approved_producer() to authenticated;

-- Needed for both the owner and producers; row rules below decide which rows.
grant insert, update, delete on public.products to authenticated;

create policy "producer_read_own_products" on public.products for select to authenticated
  using (seller_id = (select auth.uid()) or status = 'published');
create policy "producer_add_products" on public.products for insert to authenticated
  with check (
    private.is_approved_producer() and seller_id = (select auth.uid()) and status in ('draft','pending')
    -- may only point at files in their own folders
    and (cover_image_path is null or cover_image_path like 'producers/' || (select auth.uid()) || '/%')
    and (preview_path is null or preview_path like 'producers/' || (select auth.uid()) || '/%')
    and (mp3_path is null or mp3_path like 'producers/' || (select auth.uid()) || '/%')
    and (wav_path is null or wav_path like 'producers/' || (select auth.uid()) || '/%')
    and (stems_path is null or stems_path like 'producers/' || (select auth.uid()) || '/%')
    and mp4_path is null
  );
-- Producers cannot change a product after sending it (so it can't be swapped after approval); they can delete it.
create policy "producer_delete_own_products" on public.products for delete to authenticated
  using (seller_id = (select auth.uid()) and private.is_approved_producer());

create policy "producer_media_insert" on storage.objects for insert to authenticated
  with check (bucket_id in ('product-media','product-downloads') and private.is_approved_producer()
    and (storage.foldername(name))[1] = 'producers' and (storage.foldername(name))[2] = (select auth.uid())::text);
create policy "producer_media_read_own" on storage.objects for select to authenticated
  using (bucket_id in ('product-media','product-downloads')
    and (storage.foldername(name))[1] = 'producers' and (storage.foldername(name))[2] = (select auth.uid())::text);

-- Producer stores (applied as migration "producer_stores")
alter table public.producers add column bio text check (length(bio) <= 500);
grant update (bio) on public.producers to authenticated;

create function private.store_list() returns table(id uuid, name text, bio text)
language sql stable security definer set search_path = '' as $$
  select user_id, display_name, bio from public.producers where status = 'approved' order by display_name
$$;
create function public.store_list() returns table(id uuid, name text, bio text)
language sql stable security invoker set search_path = '' as $$ select * from private.store_list() $$;
grant usage on schema private to anon;
revoke execute on function private.store_list(), public.store_list() from public;
grant execute on function private.store_list(), public.store_list() to anon, authenticated;

create function private.keep_sold_products() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.order_items i join public.orders o on o.id = i.order_id
             where i.product_id = old.id and o.status = 'paid') then
    raise exception 'This product has been sold, so it cannot be deleted.';
  end if;
  return old;
end $$;
create trigger products_keep_sold before delete on public.products
  for each row execute function private.keep_sold_products();
