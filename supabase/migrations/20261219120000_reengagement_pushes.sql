-- Avisos para recuperar a quien ha dejado de practicar: a los 7, 21 y 45
-- días sin sesión (etapas 1, 2 y 3), y uno solo para quien se registró y
-- nunca llegó a practicar (etapa 0). El despachador de cada minuto
-- (/api/cron/notifications) los reclama con claim_reengagement_pushes y los
-- manda por push. Cada etapa sale como mucho una vez por ausencia: si la
-- persona vuelve a practicar, el ciclo empieza de cero la próxima vez que
-- lo deje.

create table if not exists public.reengagement_pushes (
  owner_id uuid not null references auth.users (id) on delete cascade,
  stage smallint not null check (stage between 0 and 3),
  sent_at timestamptz not null default now(),
  primary key (owner_id, stage, sent_at)
);

-- Solo la clave de servicio: sin políticas, nadie más puede leer ni tocar.
alter table public.reengagement_pushes enable row level security;

create or replace function public.claim_reengagement_pushes(p_now timestamptz default now())
returns table (
  owner_id uuid,
  stage smallint,
  days_away integer,
  total_seconds bigint,
  session_count integer,
  top_category text
)
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Solo por la tarde en España (18:00–20:59): ni de madrugada ni a la hora
  -- de trabajar. El primer minuto de la franja reparte los de ese día.
  if extract(hour from p_now at time zone 'Europe/Madrid') not between 18 and 20 then
    return;
  end if;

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
  due as (
    select c.*
    from candidates c
    where exists (select 1 from public.push_subscriptions ps where ps.owner_id = c.owner_id)
      -- Ni la misma etapa ni una posterior desde que lo dejó.
      and not exists (
        select 1 from public.reengagement_pushes r
        where r.owner_id = c.owner_id and r.sent_at > c.since and r.stage >= c.stg
      )
  ),
  claimed as (
    insert into public.reengagement_pushes (owner_id, stage, sent_at)
    select d.owner_id, d.stg, p_now from due d
    returning reengagement_pushes.owner_id
  )
  select
    d.owner_id,
    d.stg,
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
    )
  from due d
  where d.owner_id in (select claimed.owner_id from claimed);
end;
$$;

revoke all on function public.claim_reengagement_pushes(timestamptz) from public, anon, authenticated;
grant execute on function public.claim_reengagement_pushes(timestamptz) to service_role;
