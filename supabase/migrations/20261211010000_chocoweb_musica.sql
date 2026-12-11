begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('chocoweb-musica', 'chocoweb-musica', false, 52428800, array['audio/mpeg', 'audio/ogg', 'audio/mp4', 'audio/wav'])
on conflict (id) do update set
  public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

commit;
