-- Olleando · límite diario de comentarios por IP (100 por defecto, editable en Configuración)
--
-- La base no ve la IP de quien navega: la manda el servidor de la web, ya convertida en una huella
-- irreversible (HMAC con un secreto que la base no conoce). Acá solo se guarda esa huella y se borra
-- a los 2 días. Nadie la puede leer desde la API: la tabla no tiene permisos ni políticas.
--
-- Límite conocido: quien llame a la API de Supabase directamente puede mandar la huella que quiera.
-- El límite frena el abuso por la web; el límite por usuario (trigger) sigue valiendo en todos los casos.

create table public.uso_ip (
  ip_hash text not null,
  clave text not null,
  creado_en timestamptz not null default now()
);
create index uso_ip_idx on public.uso_ip (ip_hash, clave, creado_en);
alter table public.uso_ip enable row level security;
revoke all on public.uso_ip from anon, authenticated;

create or replace function public.registrar_uso_ip(p_clave text, p_ip_hash text) returns void
language plpgsql security definer set search_path = public as $$
declare
  limite int := coalesce((public.config('limites_diarios') ->> (p_clave || '_ip'))::int, 1000000);
  hechos int;
begin
  if auth.uid() is null then
    raise exception 'Hace falta iniciar sesión.' using errcode = '42501';
  end if;
  if p_clave <> 'comentarios' or p_ip_hash !~ '^[0-9a-f]{64}$' then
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

revoke execute on function public.registrar_uso_ip(text, text) from public, anon;
grant execute on function public.registrar_uso_ip(text, text) to authenticated;

-- El valor ya guardado gana si la clave existe.
update public.configuracion
set valor = '{"comentarios_ip": 100}'::jsonb || valor
where clave = 'limites_diarios';
