-- Olleando · límite diario de reportes por IP (100 por defecto, editable en Configuración)
-- Reutiliza registrar_uso_ip y la tabla uso_ip de la migración 0005; solo acepta una clave más.

create or replace function public.registrar_uso_ip(p_clave text, p_ip_hash text) returns void
language plpgsql security definer set search_path = public as $$
declare
  limite int := coalesce((public.config('limites_diarios') ->> (p_clave || '_ip'))::int, 1000000);
  hechos int;
begin
  if auth.uid() is null then
    raise exception 'Hace falta iniciar sesión.' using errcode = '42501';
  end if;
  if p_clave not in ('comentarios', 'reportes') or p_ip_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Datos inválidos.' using errcode = '22023';
  end if;
  delete from public.uso_ip where creado_en < now() - interval '2 days';
  select count(*) into hechos from public.uso_ip
  where ip_hash = p_ip_hash and clave = p_clave and creado_en >= date_trunc('day', now());
  if hechos >= limite then
    raise exception 'Desde tu conexión se llegó al límite diario de % (%). Probá mañana.', p_clave, limite
      using errcode = 'P0001';
  end if;
  insert into public.uso_ip (ip_hash, clave) values (p_ip_hash, p_clave);
end $$;

-- El valor ya guardado gana si la clave existe.
update public.configuracion
set valor = '{"reportes_ip": 100}'::jsonb || valor
where clave = 'limites_diarios';
