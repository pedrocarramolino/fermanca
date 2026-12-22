-- Probespiel Room (traído de Opus): solos y pasajes orquestales con su
-- estado de preparación, eventos (pruebas, audiciones, clases…) con los
-- solos que piden y en qué orden, y el historial de estudio de cada uno.
--
-- El historial sale de dos sitios: las fases practicadas en Fermança
-- (session_blocks.solo_id) y lo que se apunta a mano por haberlo estudiado
-- sin la app (probespiel_study_sessions). Lo apuntado a mano no cuenta para
-- rachas, objetivos ni estadísticas, que solo miran `sessions`.

create table if not exists public.probespiel_solos (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  composer text check (char_length(composer) <= 200),
  section text check (char_length(section) <= 200),
  notes text check (char_length(notes) <= 10000),
  status text not null default 'pending'
    check (status in ('pending', 'studying', 'progressing', 'ready', 'review')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists probespiel_solos_owner_id_idx on public.probespiel_solos (owner_id);

create table if not exists public.probespiel_events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  type text check (char_length(type) <= 60),
  event_date date,
  event_time time,
  place text check (char_length(place) <= 200),
  notes text check (char_length(notes) <= 5000),
  finished boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists probespiel_events_owner_id_idx on public.probespiel_events (owner_id);

create table if not exists public.probespiel_event_solos (
  event_id uuid not null references public.probespiel_events (id) on delete cascade,
  solo_id uuid not null references public.probespiel_solos (id) on delete cascade,
  position integer not null default 0,
  primary key (event_id, solo_id)
);
create index if not exists probespiel_event_solos_solo_id_idx
  on public.probespiel_event_solos (solo_id);

create table if not exists public.probespiel_study_sessions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  solo_id uuid not null references public.probespiel_solos (id) on delete cascade,
  studied_at timestamptz not null default now(),
  minutes integer check (minutes between 1 and 1440),
  notes text check (char_length(notes) <= 5000),
  created_at timestamptz not null default now()
);
create index if not exists probespiel_study_sessions_owner_id_idx
  on public.probespiel_study_sessions (owner_id);
create index if not exists probespiel_study_sessions_solo_id_idx
  on public.probespiel_study_sessions (solo_id);

-- Borrar un solo no toca la sesión que se practicó: solo pierde el enlace.
alter table public.session_blocks add column if not exists solo_id uuid
  references public.probespiel_solos (id) on delete set null;
create index if not exists session_blocks_solo_id_idx
  on public.session_blocks (solo_id) where solo_id is not null;
alter table public.template_blocks add column if not exists solo_id uuid
  references public.probespiel_solos (id) on delete set null;
create index if not exists template_blocks_solo_id_idx
  on public.template_blocks (solo_id) where solo_id is not null;

alter table public.probespiel_solos enable row level security;
alter table public.probespiel_events enable row level security;
alter table public.probespiel_event_solos enable row level security;
alter table public.probespiel_study_sessions enable row level security;

drop policy if exists "probespiel_solos_all_own" on public.probespiel_solos;
create policy "probespiel_solos_all_own" on public.probespiel_solos
for all to authenticated
using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()));

drop policy if exists "probespiel_events_all_own" on public.probespiel_events;
create policy "probespiel_events_all_own" on public.probespiel_events
for all to authenticated
using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()));

-- El evento y el solo tienen que ser los dos de quien escribe.
drop policy if exists "probespiel_event_solos_all_own" on public.probespiel_event_solos;
create policy "probespiel_event_solos_all_own" on public.probespiel_event_solos
for all to authenticated
using (exists (
  select 1 from public.probespiel_events e
  where e.id = event_id and e.owner_id = (select auth.uid())
))
with check (
  exists (
    select 1 from public.probespiel_events e
    where e.id = event_id and e.owner_id = (select auth.uid())
  )
  and exists (
    select 1 from public.probespiel_solos s
    where s.id = solo_id and s.owner_id = (select auth.uid())
  )
);

drop policy if exists "probespiel_study_sessions_all_own" on public.probespiel_study_sessions;
create policy "probespiel_study_sessions_all_own" on public.probespiel_study_sessions
for all to authenticated
using (owner_id = (select auth.uid()))
with check (
  owner_id = (select auth.uid())
  and exists (
    select 1 from public.probespiel_solos s
    where s.id = solo_id and s.owner_id = (select auth.uid())
  )
);

grant select, insert, update, delete on
  public.probespiel_solos, public.probespiel_events,
  public.probespiel_event_solos, public.probespiel_study_sessions
to authenticated, service_role;
revoke all on
  public.probespiel_solos, public.probespiel_events,
  public.probespiel_event_solos, public.probespiel_study_sessions
from anon;
