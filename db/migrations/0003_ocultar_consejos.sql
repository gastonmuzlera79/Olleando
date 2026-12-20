-- Olleando · los moderadores pueden ocultar un consejo de la comunidad
--
-- Se oculta y no se borra: si se borrara, tools/consejos_comunidad.py lo volvería a generar en la
-- corrida siguiente, porque la receta quedaría otra vez sin consejo. Oculto, la fila conserva
-- comentarios_usados y la receta no se regenera hasta que cambie la cantidad de comentarios.

alter table public.consejos_comunidad add column visible boolean not null default true;

drop policy consejos_leer on public.consejos_comunidad;
create policy consejos_leer on public.consejos_comunidad for select
  using (visible or public.tiene_permiso('moderar_comentarios'));

-- Solo la columna visible: el texto lo escribe únicamente el generador.
grant update (visible) on public.consejos_comunidad to authenticated;
create policy consejos_ocultar on public.consejos_comunidad for update
  using (public.tiene_permiso('moderar_comentarios'))
  with check (public.tiene_permiso('moderar_comentarios'));

create trigger auditar_consejos after update of visible on public.consejos_comunidad
for each row execute function public.auditar();
