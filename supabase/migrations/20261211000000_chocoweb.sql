begin;

create table if not exists public.chocoweb_state (
  id integer primary key check (id = 1),
  version bigint not null default 0 check (version >= 0),
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  advance_at bigint generated always as (
    case when data->>'scene' = 'sorteo' and data #>> '{draw,phase}' = 'result'
      then (data #>> '{draw,result,advanceAt}')::bigint end
  ) stored
);

create table if not exists public.chocoweb_presence (
  client uuid primary key,
  role text not null check (role in ('screen', 'control')),
  expires_at timestamptz not null
);

create table if not exists public.chocoweb_login_attempts (
  fingerprint text primary key,
  hits integer not null,
  expires_at timestamptz not null
);

alter table public.chocoweb_state enable row level security;
alter table public.chocoweb_presence enable row level security;
alter table public.chocoweb_login_attempts enable row level security;

revoke all on table public.chocoweb_state, public.chocoweb_presence, public.chocoweb_login_attempts
  from public, anon, authenticated;
grant select, insert, update on table public.chocoweb_state to service_role;
grant select, insert, update, delete on table public.chocoweb_presence, public.chocoweb_login_attempts to service_role;

create or replace function public.chocoweb_heartbeat(p_client uuid, p_role text)
returns jsonb language plpgsql set search_path = '' as $$
declare
  instant timestamptz := pg_catalog.clock_timestamp();
begin
  delete from public.chocoweb_presence where expires_at <= instant;
  insert into public.chocoweb_presence (client, role, expires_at)
  values (p_client, p_role, instant + interval '35 seconds')
  on conflict (client) do update set role = excluded.role, expires_at = excluded.expires_at;
  return (
    select jsonb_build_object(
      'screens', count(*) filter (where role = 'screen'),
      'controls', count(*) filter (where role = 'control')
    ) from public.chocoweb_presence where expires_at > instant
  );
end;
$$;

create or replace function public.chocoweb_login_hit(p_fingerprint text, p_clear boolean)
returns boolean language plpgsql set search_path = '' as $$
declare
  instant timestamptz := pg_catalog.clock_timestamp();
  hits_now integer;
begin
  delete from public.chocoweb_login_attempts where expires_at <= instant;
  if p_clear then
    delete from public.chocoweb_login_attempts where fingerprint = p_fingerprint;
    return true;
  end if;
  insert into public.chocoweb_login_attempts as attempts (fingerprint, hits, expires_at)
  values (p_fingerprint, 1, instant + interval '10 minutes')
  on conflict (fingerprint) do update set
    hits = case when attempts.expires_at <= instant then 1 else least(attempts.hits + 1, 9) end,
    expires_at = case when attempts.expires_at <= instant then excluded.expires_at else attempts.expires_at end
  returning hits into hits_now;
  return hits_now <= 8;
end;
$$;

revoke all on function public.chocoweb_heartbeat(uuid, text), public.chocoweb_login_hit(text, boolean)
  from public, anon, authenticated;
grant execute on function public.chocoweb_heartbeat(uuid, text), public.chocoweb_login_hit(text, boolean)
  to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('chocoweb-premios', 'chocoweb-premios', false, 8388608, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update set
  public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

commit;

