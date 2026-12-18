-- Avisos del equipo programados para una fecha (la felicitación de Año
-- Nuevo, por ejemplo): el despachador de cada minuto
-- (/api/cron/notifications) los reclama con claim_due_broadcasts y los
-- manda a todos los dispositivos. Reclamar los marca como enviados en la
-- misma sentencia, así que nunca salen dos veces.

create table if not exists public.scheduled_broadcasts (
  id uuid primary key default gen_random_uuid(),
  send_at timestamptz not null,
  title text not null,
  body text not null,
  url text not null default '/',
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

-- Solo la clave de servicio: sin políticas, nadie más puede leer ni tocar.
alter table public.scheduled_broadcasts enable row level security;

create or replace function public.claim_due_broadcasts(p_now timestamptz default now())
returns table (id uuid, title text, body text, url text)
language sql
security definer
set search_path = public
as $$
  update public.scheduled_broadcasts b set sent_at = p_now
  where b.sent_at is null
    and b.send_at <= p_now
    -- Si el despachador estuvo caído, un aviso de hace más de 6 horas ya
    -- no viene a cuento (una felicitación de Nochevieja el 2 de enero).
    and b.send_at > p_now - interval '6 hours'
  returning b.id, b.title, b.body, b.url;
$$;

revoke all on function public.claim_due_broadcasts(timestamptz) from public, anon, authenticated;
grant execute on function public.claim_due_broadcasts(timestamptz) to service_role;

-- Felicitación de Año Nuevo: 31/12/2026 a las 17:00 en Madrid.
insert into public.scheduled_broadcasts (send_at, title, body, url)
select
  timestamptz '2026-12-31 17:00 Europe/Madrid',
  '¡Feliz Año Nuevo! 🎆',
  'Pedro y Alejandro, del equipo de Fermança, te deseamos un próspero 2027. Entra a ver tu 2026 en Fermança: te hemos preparado algo.',
  '/'
where not exists (
  select 1 from public.scheduled_broadcasts where send_at = timestamptz '2026-12-31 17:00 Europe/Madrid'
);
