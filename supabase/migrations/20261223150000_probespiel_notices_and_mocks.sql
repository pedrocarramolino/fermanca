-- Probespiel Room: avisos antes de cada evento y simulacros de prueba.
--
-- * A 14, 7 y 1 días del evento sale un push con lo que falta por preparar,
--   a partir de las 10:00 en la hora de cada persona. Cada evento se puede
--   silenciar (notify). La fecha va en la clave de los enviados: si se
--   mueve el evento, los avisos de la fecha nueva vuelven a salir.
-- * Un simulacro deja una entrada en el historial de cada solo tocado, con
--   si salió bien o no (mock_ok; null en lo demás).

alter table public.probespiel_events
  add column if not exists notify boolean not null default true;
alter table public.probespiel_study_sessions
  add column if not exists mock_ok boolean;

create index if not exists probespiel_events_notify_date_idx
  on public.probespiel_events (event_date) where notify and not finished;

create table if not exists public.probespiel_event_notices (
  event_id uuid not null references public.probespiel_events (id) on delete cascade,
  event_date date not null,
  days_before smallint not null check (days_before in (14, 7, 1)),
  sent_at timestamptz not null default now(),
  primary key (event_id, event_date, days_before)
);
-- Sin políticas: solo la toca la función de abajo.
alter table public.probespiel_event_notices enable row level security;
revoke all on public.probespiel_event_notices from anon, authenticated;

/** Los avisos que tocan en `p_now`, apuntados ya como enviados. La llama
 * cada minuto /api/cron/notifications. */
create or replace function public.claim_probespiel_notices(p_now timestamptz default now())
returns table (
  owner_id uuid,
  event_id uuid,
  name text,
  days_before smallint,
  total integer,
  ready integer,
  locale text
)
language sql
security definer
set search_path = public
as $$
  with candidates as (
    select
      e.id, e.owner_id, e.name, e.event_date, e.created_at,
      coalesce(us.locale, 'es') as locale,
      public.reengagement_time_zone(us.timezone) as tz
    from public.probespiel_events e
    left join public.user_settings us on us.owner_id = e.owner_id
    where e.notify
      and not e.finished
      -- En cualquier zona horaria la fecha local se aparta un día como mucho.
      and (e.event_date - p_now::date in (0, 1, 2, 6, 7, 8, 13, 14, 15))
      -- Quien lo está editando ahora mismo no necesita que se lo recuerden.
      and e.updated_at < p_now - interval '2 hours'
      -- Sin notificaciones no se gasta el aviso: puede activarlas luego.
      and exists (select 1 from public.push_subscriptions ps where ps.owner_id = e.owner_id)
  ),
  due as (
    select c.*, (c.event_date - (p_now at time zone c.tz)::date)::smallint as days
    from candidates c
    where c.event_date - (p_now at time zone c.tz)::date in (14, 7, 1)
      and extract(hour from p_now at time zone c.tz) between 10 and 20
      -- Creado hoy: acaba de escribir la fecha.
      and (c.created_at at time zone c.tz)::date < (p_now at time zone c.tz)::date
  ),
  claimed as (
    insert into public.probespiel_event_notices (event_id, event_date, days_before, sent_at)
    select d.id, d.event_date, d.days, p_now from due d
    on conflict do nothing
    returning probespiel_event_notices.event_id
  )
  select
    d.owner_id, d.id, d.name, d.days,
    (select count(*)::integer from public.probespiel_event_solos es where es.event_id = d.id),
    (select count(*)::integer
     from public.probespiel_event_solos es
     join public.probespiel_solos s on s.id = es.solo_id
     where es.event_id = d.id and s.status = 'ready'),
    d.locale
  from due d
  join claimed on claimed.event_id = d.id;
$$;

revoke all on function public.claim_probespiel_notices(timestamptz) from public, anon, authenticated;
grant execute on function public.claim_probespiel_notices(timestamptz) to service_role;
