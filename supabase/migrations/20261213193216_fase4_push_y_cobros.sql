-- EXCAVAL · Fase 4 (1/2): suscripciones push, notificaciones diarias y registro
-- de cobros por WhatsApp. Las llaves VAPID y el secreto del trabajo diario viven
-- en Vault: nunca en el repositorio ni en variables del navegador.

create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

-- ── Celulares que reciben avisos ────────────────────────────────────────
create table public.push_subscriptions (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references public.organizations (id) on delete cascade,
  user_id     uuid not null references auth.users (id) on delete cascade,
  endpoint    text not null unique,
  p256dh      text not null,
  auth        text not null,
  user_agent  text,
  created_at  timestamptz not null default now(),
  last_ok_at  timestamptz
);
create index push_subscriptions_user_idx on public.push_subscriptions (user_id);
create index push_subscriptions_org_idx on public.push_subscriptions (org_id);
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon, authenticated;
grant select on public.push_subscriptions to authenticated;
-- Cada quien ve solo sus propios celulares.
create policy push_subscriptions_read_own on public.push_subscriptions
for select to authenticated using (user_id = (select auth.uid()));

-- ── Notificaciones (una por persona por día) ────────────────────────────
create table public.notifications (
  id          bigint generated always as identity primary key,
  org_id      uuid not null references public.organizations (id) on delete cascade,
  user_id     uuid not null references auth.users (id) on delete cascade,
  day         date not null,
  kind        text not null default 'resumen',
  title       text not null,
  body        text not null,
  url         text not null default '/dashboard',
  created_at  timestamptz not null default now(),
  sent_at     timestamptz,
  unique (user_id, day, kind)
);
create index notifications_org_idx on public.notifications (org_id);
create index notifications_pending_idx on public.notifications (day) where sent_at is null;
alter table public.notifications enable row level security;
revoke all on public.notifications from anon, authenticated;
grant select on public.notifications to authenticated;
create policy notifications_read_own on public.notifications
for select to authenticated using (user_id = (select auth.uid()));

-- ── "Cobrar por WhatsApp" queda registrado (D-015) ──────────────────────
create table public.collection_attempts (
  id            uuid primary key default gen_random_uuid(),
  org_id        uuid not null references public.organizations (id) on delete cascade,
  obligation_id uuid not null references public.obligations (id),
  user_id       uuid not null references auth.users (id),
  channel       text not null default 'whatsapp' check (channel in ('whatsapp', 'llamada')),
  created_at    timestamptz not null default now()
);
create index collection_attempts_obligation_idx on public.collection_attempts (obligation_id);
create index collection_attempts_org_idx on public.collection_attempts (org_id);
create index collection_attempts_user_idx on public.collection_attempts (user_id);
alter table public.collection_attempts enable row level security;
revoke all on public.collection_attempts from anon, authenticated;
grant select on public.collection_attempts to authenticated;
create policy collection_attempts_read_members on public.collection_attempts
for select to authenticated using (org_id in (select private.member_org_ids()));

create function public.log_collection_attempt(p_obligation_id uuid, p_channel text default 'whatsapp')
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me record;
begin
  select * into v_me from private.require_role(array['owner', 'secretary']::public.app_role[]);
  if not exists (
    select 1 from public.obligations o
    where o.id = p_obligation_id and o.org_id = v_me.org_id and o.direction = 'receivable'
  ) then
    raise exception 'No encontramos esa factura.';
  end if;
  -- Un toque repetido en el mismo minuto no cuenta dos veces.
  if exists (
    select 1 from public.collection_attempts a
    where a.obligation_id = p_obligation_id and a.user_id = (select auth.uid())
      and a.created_at > now() - interval '1 minute'
  ) then
    return;
  end if;
  insert into public.collection_attempts (org_id, obligation_id, user_id, channel)
  values (v_me.org_id, p_obligation_id, (select auth.uid()), coalesce(p_channel, 'whatsapp'));
end;
$$;

-- ── Suscribirse / quitar un celular ─────────────────────────────────────
create function public.save_push_subscription(
  p_endpoint text, p_p256dh text, p_auth text, p_user_agent text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me record;
begin
  select * into v_me from private.require_role(array['owner', 'secretary', 'accountant']::public.app_role[]);
  if p_endpoint is null or p_endpoint !~ '^https://' or length(p_endpoint) > 1000
     or coalesce(length(p_p256dh), 0) not between 20 and 200
     or coalesce(length(p_auth), 0) not between 10 and 100 then
    raise exception 'No se pudo activar los avisos en este celular.';
  end if;
  insert into public.push_subscriptions (org_id, user_id, endpoint, p256dh, auth, user_agent)
  values (v_me.org_id, (select auth.uid()), p_endpoint, p_p256dh, p_auth, left(p_user_agent, 300))
  on conflict (endpoint) do update
    set org_id = excluded.org_id, user_id = excluded.user_id, p256dh = excluded.p256dh,
        auth = excluded.auth, user_agent = excluded.user_agent;
end;
$$;

create function public.delete_push_subscription(p_endpoint text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.push_subscriptions s
  where s.endpoint = p_endpoint and s.user_id = (select auth.uid());
$$;

-- Llave pública VAPID (no es secreta): el navegador la necesita para suscribirse.
create function public.push_public_key()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select s.decrypted_secret from vault.decrypted_secrets s where s.name = 'excaval_vapid_public';
$$;

-- Pide a la Edge Function que envíe lo pendiente (lo usa el trabajo diario y la
-- prueba al activar). Solo envía lo que ya está en la tabla: no crea avisos.
create function private.request_push_send()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text := (select s.decrypted_secret from vault.decrypted_secrets s where s.name = 'excaval_project_url');
  v_secret text := (select s.decrypted_secret from vault.decrypted_secrets s where s.name = 'excaval_cron_secret');
begin
  if v_url is null or v_secret is null then
    return;
  end if;
  perform net.http_post(
    url := v_url || '/functions/v1/enviar-avisos',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-excaval-secret', v_secret),
    body := jsonb_build_object('action', 'send'),
    timeout_milliseconds := 30000
  );
end;
$$;

-- Al activar los avisos, una notificación de prueba para confirmar que llegan.
create function public.send_test_push()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me record;
begin
  select * into v_me from private.require_role(array['owner', 'secretary', 'accountant']::public.app_role[]);
  insert into public.notifications (org_id, user_id, day, kind, title, body, url)
  values (v_me.org_id, (select auth.uid()), private.today_co(), 'prueba-' || extract(epoch from now())::bigint,
          'Avisos activados', 'Desde mañana a las 6:00 a.m. te avisamos lo que hay que cobrar y pagar.', '/dashboard');
  perform private.request_push_send();
end;
$$;

-- ── Permisos ────────────────────────────────────────────────────────────
revoke execute on function public.log_collection_attempt(uuid, text) from public, anon;
revoke execute on function public.save_push_subscription(text, text, text, text) from public, anon;
revoke execute on function public.delete_push_subscription(text) from public, anon;
revoke execute on function public.push_public_key() from public, anon;
revoke execute on function public.send_test_push() from public, anon;
revoke execute on function private.request_push_send() from public, anon, authenticated;
grant execute on function public.log_collection_attempt(uuid, text) to authenticated;
grant execute on function public.save_push_subscription(text, text, text, text) to authenticated;
grant execute on function public.delete_push_subscription(text) to authenticated;
grant execute on function public.push_public_key() to authenticated;
grant execute on function public.send_test_push() to authenticated;
