-- Lord ExDee catalogue: lets the admin (private.is_studio_admin()) add products and upload
-- cover art and previews from the Queen ExDee app so they appear on the website automatically.
-- Anonymous visitors can still only read products with status = 'published'.
-- Paid files (full MP3/WAV) are NOT stored in this public bucket.
alter table public.products add column if not exists category text not null default 'beat' check (category in ('beat','drumkit','preset'));

create policy "Admin can read all products" on public.products for select to authenticated using (private.is_studio_admin());
create policy "Admin can add products" on public.products for insert to authenticated with check (private.is_studio_admin());
create policy "Admin can edit products" on public.products for update to authenticated using (private.is_studio_admin()) with check (private.is_studio_admin());
create policy "Admin can delete products" on public.products for delete to authenticated using (private.is_studio_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-media','product-media', true, 31457280,
  array['image/jpeg','image/png','image/webp','audio/mpeg','audio/mp3','audio/wav','audio/x-wav','audio/mp4','audio/aac'])
on conflict (id) do update set public = true, file_size_limit = 31457280, allowed_mime_types = excluded.allowed_mime_types;

create policy "product_media_admin_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'product-media' and private.is_studio_admin());
create policy "product_media_admin_update" on storage.objects for update to authenticated
  using (bucket_id = 'product-media' and private.is_studio_admin()) with check (bucket_id = 'product-media' and private.is_studio_admin());
create policy "product_media_admin_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'product-media' and private.is_studio_admin());
