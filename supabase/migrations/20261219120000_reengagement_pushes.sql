-- Recuperar a quien ha dejado de practicar.
--
-- * Avisos a los 7, 21 y 45 días sin sesión (etapas 1, 2 y 3) y uno solo
--   para quien se registró y nunca practicó (etapa 0). Por push si tiene
--   las notificaciones activadas; si no, por correo (solo cuando la app
--   tiene configurado un remitente con dominio verificado, ver
--   send-user-email.ts) y con un tope diario. Cada etapa sale como mucho una
--   vez por ausencia: si vuelve a practicar, el ciclo empieza de cero.
-- * Las aperturas desde un aviso (enlaces con ?desde=...) se apuntan en
--   push_opens, para saber si los avisos sirven (ver reengagement_stats).
-- * Las bajas de los correos, en email_preferences.
--
-- El despachador de cada minuto (/api/cron/notifications) llama a
-- claim_reengagement_pushes; solo devuelve a quien está entre las 18:00 y
-- las 20:59 en su zona horaria.

create table if not exists public.reengagement_pushes (
  owner_id uuid not null references auth.users (id) on delete cascade,
  stage smallint not null check (stage between 0 and 3),
  channel text not null default 'push' check (channel in ('push', 'email')),
  sent_at timestamptz not null default now(),
  primary key (owner_id, stage, sent_at)
);
create index if not exists reengagement_pushes_sent_at_idx
  on public.reengagement_pushes (sent_at);
alter table public.reengagement_pushes enable row level security;

create table if not exists public.email_preferences (
  owner_id uuid primary key references auth.users (id) on delete cascade,
  opted_out boolean not null default false,
  -- Va en el enlace de baja de cada correo: quien lo tenga puede darse de
  -- baja sin iniciar sesión, y no sirve para nada más.
  unsubscribe_token uuid not null unique default gen_random_uuid(),
  updated_at timestamptz not null default now()
);
alter table public.email_preferences enable row level security;

create table if not exists public.push_opens (
  id bigint generated always as identity primary key,
  owner_id uuid not null references auth.users (id) on delete cascade,
  source text not null check (source ~ '^(comeback-[0-3]|email-[0-3]|streak)$'),
  opened_at timestamptz not null default now()
);
create index if not exists push_opens_opened_at_idx on public.push_opens (opened_at);
alter table public.push_opens enable row level security;

-- Sin políticas en las tres tablas: solo la clave de servicio y las
-- funciones de abajo las tocan.

-- La zona horaria guardada si es válida; si no hay (se guarda 'UTC' por
-- defecto hasta que el navegador la sincroniza), la de España, que es
-- donde está casi todo el mundo.
create or replace function public.reengagement_time_zone(p_tz text)
returns text
language sql
stable
set search_path = public
as $$
  select case
    when p_tz is not null and p_tz <> 'UTC'
      and exists (select 1 from pg_timezone_names where name = p_tz)
    then p_tz
    else 'Europe/Madrid'
  end;
$$;

create or replace function public.claim_reengagement_pushes(
  p_now timestamptz default now(),
  -- Cuántos correos se pueden mandar como mucho en 24 h. 0 = sin correo:
  -- entonces quien no tiene push ni siquiera se reclama (no se gasta su
  -- etapa sin avisarle).
  p_email_limit integer default 0
)
returns table (
  owner_id uuid,
  stage smallint,
  channel text,
  days_away integer,
  total_seconds bigint,
  session_count integer,
  top_category text,
  locale text,
  username text,
  email text,
  unsubscribe_token uuid
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email_budget integer;
begin
  -- El día que sale un aviso del equipo para todos (la felicitación de Año
  -- Nuevo, por ejemplo), no se manda además este: espera al día siguiente.
  if exists (
    select 1 from public.scheduled_broadcasts b
    where b.sent_at > p_now - interval '20 hours'
  ) then
    return;
  end if;

  -- Dos llamadas solapadas del despachador no pueden repartir dos veces:
  -- la segunda espera aquí y luego ya ve lo que apuntó la primera.
  perform pg_advisory_xact_lock(hashtext('claim_reengagement_pushes'));

  select greatest(0, p_email_limit - count(*))::integer into v_email_budget
  from public.reengagement_pushes r
  where r.channel = 'email' and r.sent_at > p_now - interval '24 hours';

  return query
  with stats as (
    select
      s.owner_id,
      max(s.started_at) as last_at,
      count(*)::integer as n,
      coalesce(sum(s.actual_duration_seconds), 0)::bigint as secs
    from public.sessions s
    where s.status <> 'in_progress'
    group by s.owner_id
  ),
  candidates as (
    -- Practicaron alguna vez y llevan 7 días o más sin hacerlo.
    select
      st.owner_id,
      st.last_at as since,
      (case
        when p_now - st.last_at >= interval '45 days' then 3
        when p_now - st.last_at >= interval '21 days' then 2
        else 1
      end)::smallint as stg,
      floor(extract(epoch from p_now - st.last_at) / 86400)::integer as days,
      st.secs,
      st.n
    from stats st
    where p_now - st.last_at >= interval '7 days'
      -- Con una sesión a medias ya está practicando.
      and not exists (
        select 1 from public.sessions open_s
        where open_s.owner_id = st.owner_id and open_s.status = 'in_progress'
      )
    union all
    -- Se registraron hace 3 días o más y nunca practicaron.
    select p.owner_id, p.created_at, 0::smallint, 0, 0::bigint, 0
    from public.profiles p
    where p.created_at <= p_now - interval '3 days'
      and not exists (select 1 from public.sessions s where s.owner_id = p.owner_id)
  ),
  enriched as (
    select
      c.*,
      exists (select 1 from public.push_subscriptions ps where ps.owner_id = c.owner_id) as has_push,
      coalesce(us.locale, 'es') as loc,
      public.reengagement_time_zone(us.timezone) as tz,
      u.email::text as mail,
      coalesce(ep.opted_out, false) as opted_out
    from candidates c
    left join public.user_settings us on us.owner_id = c.owner_id
    left join auth.users u on u.id = c.owner_id
    left join public.email_preferences ep on ep.owner_id = c.owner_id
    -- Ni la misma etapa ni una posterior desde que lo dejó.
    where not exists (
      select 1 from public.reengagement_pushes r
      where r.owner_id = c.owner_id and r.sent_at > c.since and r.stage >= c.stg
    )
  ),
  in_window as (
    select e.*
    from enriched e
    where extract(hour from p_now at time zone e.tz) between 18 and 20
  ),
  by_email as (
    -- Los más recientes primero: es más fácil que vuelva quien lo dejó hace
    -- poco. El resto espera a otro día si se acaba el cupo.
    select e.owner_id
    from in_window e
    where not e.has_push and e.mail is not null and not e.opted_out
    order by e.since desc
    limit v_email_budget
  ),
  due as (
    select
      e.*,
      case when e.has_push then 'push' else 'email' end as chan
    from in_window e
    where e.has_push or e.owner_id in (select by_email.owner_id from by_email)
  ),
  claimed as (
    insert into public.reengagement_pushes (owner_id, stage, channel, sent_at)
    select d.owner_id, d.stg, d.chan, p_now from due d
    returning reengagement_pushes.owner_id
  ),
  prefs as (
    insert into public.email_preferences (owner_id)
    select d.owner_id from due d where d.chan = 'email'
    on conflict on constraint email_preferences_pkey
      do update set updated_at = email_preferences.updated_at
    returning email_preferences.owner_id, email_preferences.unsubscribe_token
  )
  select
    d.owner_id,
    d.stg,
    d.chan,
    d.days,
    d.secs,
    d.n,
    (
      select b.name
      from public.session_blocks b
      join public.sessions s on s.id = b.session_id
      where s.owner_id = d.owner_id and s.status <> 'in_progress'
      group by b.category_id, b.name
      order by sum(b.actual_duration_seconds) desc nulls last
      limit 1
    ),
    d.loc,
    pr.username,
    case when d.chan = 'email' then d.mail end,
    prefs.unsubscribe_token
  from due d
  left join public.profiles pr on pr.owner_id = d.owner_id
  left join prefs on prefs.owner_id = d.owner_id
  where d.owner_id in (select claimed.owner_id from claimed);
end;
$$;

revoke all on function public.claim_reengagement_pushes(timestamptz, integer) from public, anon, authenticated;
grant execute on function public.claim_reengagement_pushes(timestamptz, integer) to service_role;
revoke all on function public.reengagement_time_zone(text) from public, anon, authenticated;
grant execute on function public.reengagement_time_zone(text) to service_role;

-- La app apunta que se abrió desde un aviso (?desde=...). Como mucho una
-- vez cada 10 minutos por persona y origen, para que una recarga no cuente
-- doble.
create or replace function public.record_push_open(p_source text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or p_source !~ '^(comeback-[0-3]|email-[0-3]|streak)$' then
    return;
  end if;
  if exists (
    select 1 from public.push_opens o
    where o.owner_id = auth.uid() and o.source = p_source
      and o.opened_at > now() - interval '10 minutes'
  ) then
    return;
  end if;
  insert into public.push_opens (owner_id, source) values (auth.uid(), p_source);
end;
$$;

revoke all on function public.record_push_open(text) from public, anon;
grant execute on function public.record_push_open(text) to authenticated;

-- Darse de baja de los correos con el token del enlace, sin sesión.
create or replace function public.unsubscribe_emails(p_token uuid)
returns boolean
language sql
security definer
set search_path = public
as $$
  with updated as (
    update public.email_preferences
    set opted_out = true, updated_at = now()
    where unsubscribe_token = p_token
    returning 1
  )
  select exists (select 1 from updated);
$$;

revoke all on function public.unsubscribe_emails(uuid) from public, anon, authenticated;
grant execute on function public.unsubscribe_emails(uuid) to service_role;

-- Para la página de administración: por etapa y canal, en los últimos
-- `p_days` días, cuántos avisos salieron, a cuántos se les abrió la app
-- desde el aviso en los 3 días siguientes y cuántos volvieron a practicar
-- en los 7 días siguientes.
create or replace function public.reengagement_stats(p_days integer default 90)
returns table (
  stage smallint,
  channel text,
  sent integer,
  opened integer,
  returned integer
)
language sql
security definer
set search_path = public
as $$
  select
    r.stage,
    r.channel,
    count(*)::integer,
    count(*) filter (where exists (
      select 1 from public.push_opens o
      where o.owner_id = r.owner_id
        and o.source = (case when r.channel = 'email' then 'email-' else 'comeback-' end) || r.stage
        and o.opened_at between r.sent_at and r.sent_at + interval '3 days'
    ))::integer,
    count(*) filter (where exists (
      select 1 from public.sessions s
      where s.owner_id = r.owner_id
        and s.started_at between r.sent_at and r.sent_at + interval '7 days'
    ))::integer
  from public.reengagement_pushes r
  where r.sent_at > now() - make_interval(days => p_days)
  group by r.stage, r.channel
  order by r.channel, r.stage;
$$;

revoke all on function public.reengagement_stats(integer) from public, anon, authenticated;
grant execute on function public.reengagement_stats(integer) to service_role;
