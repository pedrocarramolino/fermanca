-- La semana, el mes y la racha de cada amigo, en SU hora local.
--
-- La función contaba los días en UTC, como hacía entonces la app: quien
-- practicaba a las 00:30 en España sumaba al día anterior. La app ya cuenta
-- en hora local (ver src/core/domain/calendar-day.ts) y aquí tiene que salir
-- el mismo número que ve cada uno en su pantalla de Rachas.
--
-- La zona es user_settings.timezone. "UTC" es el valor por defecto de la
-- columna, o sea "no se sabe": cuenta como Europe/Madrid, igual que en
-- reengagement_time_zone() y en storedTimeZone() (src/lib/time-zone.ts).
--
-- Misma firma que antes, así que conserva los permisos ya concedidos.
create or replace function public.friends_progress()
returns table (
  friendship_id uuid,
  friend_owner_id uuid,
  username text,
  avatar_url text,
  weekly_seconds bigint,
  monthly_seconds bigint,
  current_streak integer
)
language sql
security definer
set search_path = public
stable
as $$
  with me as (
    select auth.uid() as uid
  ),
  accepted as (
    select
      f.id as friendship_id,
      case when f.requester_id = me.uid then f.addressee_id else f.requester_id end as friend_owner_id
    from public.friendships f
    cross join me
    where f.status = 'accepted'
      and (f.requester_id = me.uid or f.addressee_id = me.uid)
  ),
  -- pg_timezone_names es lenta (lee los ficheros de zonas): se cruza una sola
  -- vez para todos los amigos en vez de consultarla por cada uno.
  zoned as (
    select a.*, coalesce(n.name, 'Europe/Madrid') as tz
    from accepted a
    left join public.user_settings us on us.owner_id = a.friend_owner_id
    left join pg_timezone_names n on n.name = us.timezone and us.timezone <> 'UTC'
  ),
  friends as (
    select z.*, (now() at time zone z.tz)::date as today from zoned z
  ),
  finished as (
    select
      fr.friend_owner_id,
      fr.today,
      (s.started_at at time zone fr.tz)::date as day,
      s.actual_duration_seconds as seconds,
      date_trunc('week', s.started_at at time zone fr.tz) as week_start,
      date_trunc('month', s.started_at at time zone fr.tz) as month_start
    from friends fr
    join public.sessions s
      on s.owner_id = fr.friend_owner_id
     and s.status <> 'in_progress'
  ),
  totals as (
    select
      f.friend_owner_id,
      sum(f.seconds) filter (
        where f.week_start = date_trunc('week', f.today::timestamp)
      ) as weekly_seconds,
      sum(f.seconds) filter (
        where f.month_start = date_trunc('month', f.today::timestamp)
      ) as monthly_seconds
    from finished f
    group by f.friend_owner_id
  ),
  practice_days as (
    select distinct friend_owner_id, day from finished
  ),
  -- Islas y huecos: al numerar los días de más reciente a más antiguo,
  -- "día + nº de fila" es constante dentro de un tramo consecutivo.
  runs as (
    select
      friend_owner_id,
      day,
      day + (row_number() over (partition by friend_owner_id order by day desc)) * interval '1 day' as run_key
    from practice_days
  ),
  last_days as (
    select friend_owner_id, max(day) as last_day from practice_days group by friend_owner_id
  ),
  streaks as (
    select r.friend_owner_id, count(*)::int as current_streak
    from runs r
    join last_days l on l.friend_owner_id = r.friend_owner_id
    join runs anchor
      on anchor.friend_owner_id = r.friend_owner_id
     and anchor.day = l.last_day
    join friends fr on fr.friend_owner_id = r.friend_owner_id
    where l.last_day >= fr.today - 1
      and r.run_key = anchor.run_key
    group by r.friend_owner_id
  )
  select
    fr.friendship_id,
    fr.friend_owner_id,
    p.username,
    p.avatar_url,
    coalesce(t.weekly_seconds, 0) as weekly_seconds,
    coalesce(t.monthly_seconds, 0) as monthly_seconds,
    coalesce(st.current_streak, 0) as current_streak
  from friends fr
  join public.profiles p on p.owner_id = fr.friend_owner_id
  left join totals t on t.friend_owner_id = fr.friend_owner_id
  left join streaks st on st.friend_owner_id = fr.friend_owner_id
  -- Orden estable: la lista de amigos se pinta tal cual llega, y sin esto
  -- dependía del orden en que Postgres recorriera friendships.
  order by lower(p.username);
$$;
