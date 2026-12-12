-- EXCAVAL · Almacenamiento privado (Fase 2). Ver docs/DATOS.md §6 y D-010, D-017.
-- Ruta de cada archivo: {org_id}/{uuid}.{ext}. Nada es público: se ve con URL firmada.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('maquinas', 'maquinas', false, 10485760,
   array['image/jpeg', 'image/png', 'image/webp', 'image/heic']),
  ('soportes', 'soportes', false, 10485760,
   array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Rol del usuario actual en la empresa dueña de la carpeta.
create function private.folder_role(p_name text)
returns public.app_role
language sql
stable
security definer
set search_path = ''
as $$
  select m.role from public.memberships m
  where m.user_id = (select auth.uid())
    and m.active
    and m.org_id::text = (storage.foldername(p_name))[1];
$$;
revoke all on function private.folder_role(text) from public, anon, authenticated;
grant execute on function private.folder_role(text) to authenticated;

-- Ver: cualquier miembro de la empresa.
create policy excaval_files_read on storage.objects
for select to authenticated
using (
  bucket_id in ('maquinas', 'soportes')
  and (select private.folder_role(name)) is not null
);

-- Subir: socios y secretaria, solo en la carpeta de su empresa.
create policy excaval_files_insert on storage.objects
for insert to authenticated
with check (
  bucket_id in ('maquinas', 'soportes')
  and private.folder_role(name) in ('owner', 'secretary')
);

-- Borrar la foto vieja de una máquina al cambiarla. Los soportes no se borran.
create policy excaval_machine_photos_delete on storage.objects
for delete to authenticated
using (
  bucket_id = 'maquinas'
  and private.folder_role(name) in ('owner', 'secretary')
);
