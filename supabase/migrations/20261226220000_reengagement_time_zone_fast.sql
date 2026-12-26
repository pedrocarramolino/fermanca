-- Los avisos para volver a practicar no llegaban a salir: esta función
-- miraba pg_timezone_names (que lee del disco todos los ficheros de zonas,
-- unos 0,3 s) una vez por persona, y claim_reengagement_pushes se cortaba
-- siempre por tiempo. Ahora se comprueba la zona usándola: si no existe,
-- Postgres da error y se toma la de España, como antes.
set lock_timeout = '5s';

create or replace function public.reengagement_time_zone(p_tz text)
returns text
language plpgsql
stable
set search_path = public
as $$
begin
  if p_tz is null or p_tz in ('', 'UTC') then
    return 'Europe/Madrid';
  end if;
  perform now() at time zone p_tz;
  return p_tz;
exception
  when invalid_parameter_value then
    return 'Europe/Madrid';
end;
$$;

revoke all on function public.reengagement_time_zone(text) from public, anon, authenticated;
grant execute on function public.reengagement_time_zone(text) to service_role;
