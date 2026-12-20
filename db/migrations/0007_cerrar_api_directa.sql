-- Olleando · cierra la API directa para comentarios y reportes.
-- Hasta acá, cualquiera con cuenta podía insertar en comentarios/reportes llamando a Supabase con la
-- clave pública, saltándose la acción del servidor y mandando la huella de IP que quisiera.
-- Ahora solo el servidor de Next (clave service_role, nunca expuesta al navegador) publica,
-- y es él quien aporta el usuario verificado y la huella de IP.
-- Aplicar junto con el despliegue del código nuevo: con esta migración el código viejo deja de poder comentar.

grant usage on schema public to service_role;

-- 1. Nadie publica directo.
drop policy if exists comentarios_crear on public.comentarios;
drop policy if exists reportes_crear on public.reportes;
revoke insert on public.comentarios, public.reportes from anon, authenticated;

-- 2. El contador de IP ya no depende de quién llama: solo lo ejecuta service_role (y las funciones de abajo).
create or replace function public.registrar_uso_ip(p_clave text, p_ip_hash text) returns void
language plpgsql security definer set search_path = public as $$
declare
  limite int := coalesce((public.config('limites_diarios') ->> (p_clave || '_ip'))::int, 1000000);
  hechos int;
begin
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
revoke execute on function public.registrar_uso_ip(text, text) from public, anon, authenticated;
grant execute on function public.registrar_uso_ip(text, text) to service_role;

-- 3. Publicar un comentario. Todo en una transacción: si falla el límite del usuario, el conteo de IP se deshace.
create or replace function public.publicar_comentario(p_usuario uuid, p_receta uuid, p_texto text, p_ip_hash text)
returns void language plpgsql security definer set search_path = public as $$
begin
  -- Los triggers de límite y los permisos leen auth.uid(): lo fijamos al usuario que verificó el servidor.
  perform set_config('request.jwt.claim.sub', p_usuario::text, true);
  if not public.usuario_activo() then
    raise exception 'Tu cuenta no puede comentar.' using errcode = 'P0001';
  end if;
  if length(btrim(p_texto)) not between 1 and 2000 then
    raise exception 'El comentario tiene que tener entre 1 y 2000 caracteres.' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.recetas where id = p_receta and estado = 'publicada') then
    raise exception 'No encontramos la receta.' using errcode = 'P0001';
  end if;
  if p_ip_hash is not null then perform public.registrar_uso_ip('comentarios', p_ip_hash); end if;
  insert into public.comentarios (receta_id, usuario_id, texto) values (p_receta, p_usuario, btrim(p_texto));
end $$;

-- 4. Reportar un comentario. Un usuario no puede tener dos reportes abiertos sobre el mismo comentario.
create or replace function public.publicar_reporte(p_usuario uuid, p_comentario uuid, p_motivo text, p_ip_hash text)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform set_config('request.jwt.claim.sub', p_usuario::text, true);
  if not public.usuario_activo() then
    raise exception 'Tu cuenta no puede reportar.' using errcode = 'P0001';
  end if;
  if length(btrim(p_motivo)) not between 3 and 300 then
    raise exception 'Contanos el motivo en pocas palabras (entre 3 y 300 caracteres).' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.comentarios where id = p_comentario and visible) then
    raise exception 'No encontramos el comentario.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.reportes where usuario_id = p_usuario and comentario_id = p_comentario and estado = 'abierto') then
    return;
  end if;
  if p_ip_hash is not null then perform public.registrar_uso_ip('reportes', p_ip_hash); end if;
  insert into public.reportes (usuario_id, comentario_id, motivo) values (p_usuario, p_comentario, btrim(p_motivo));
end $$;

revoke execute on function public.publicar_comentario(uuid, uuid, text, text) from public, anon, authenticated;
revoke execute on function public.publicar_reporte(uuid, uuid, text, text) from public, anon, authenticated;
grant execute on function public.publicar_comentario(uuid, uuid, text, text) to service_role;
grant execute on function public.publicar_reporte(uuid, uuid, text, text) to service_role;
