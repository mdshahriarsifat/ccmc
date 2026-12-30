-- CCMC management permissions for editing/deleting notices and event gallery albums.
-- Run this once in Supabase SQL Editor after deploying the updated website.
-- Existing public read and authenticated upload policies are left unchanged.

begin;

-- Notices: administrators and publishers may update or delete published records.
drop policy if exists "ccmc_staff_update_notices" on public.notices;
create policy "ccmc_staff_update_notices"
on public.notices
for update
to authenticated
using (
  exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role in ('admin', 'publisher')
  )
)
with check (
  exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role in ('admin', 'publisher')
  )
);

drop policy if exists "ccmc_staff_delete_notices" on public.notices;
create policy "ccmc_staff_delete_notices"
on public.notices
for delete
to authenticated
using (
  exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role in ('admin', 'publisher')
  )
);

-- Gallery: the admin gallery editor updates all photo rows in an event album.
drop policy if exists "ccmc_staff_update_gallery_items" on public.gallery_items;
create policy "ccmc_staff_update_gallery_items"
on public.gallery_items
for update
to authenticated
using (
  exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role in ('admin', 'publisher')
  )
)
with check (
  exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role in ('admin', 'publisher')
  )
);

drop policy if exists "ccmc_staff_delete_gallery_items" on public.gallery_items;
create policy "ccmc_staff_delete_gallery_items"
on public.gallery_items
for delete
to authenticated
using (
  exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role in ('admin', 'publisher')
  )
);

-- The app stores public notices and gallery images in the ccmc-public bucket.
-- Limit staff deletion to those two folders; membership documents are untouched.
drop policy if exists "ccmc_staff_delete_public_content_files" on storage.objects;
create policy "ccmc_staff_delete_public_content_files"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'ccmc-public'
  and (storage.foldername(name))[1] in ('notices', 'gallery')
  and exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role in ('admin', 'publisher')
  )
);

commit;
