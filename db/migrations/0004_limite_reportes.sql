-- Olleando · límite diario de reportes por usuario (20 por defecto, editable en Configuración)

-- El valor ya guardado gana si la clave existe.
update public.configuracion
set valor = '{"reportes": 20}'::jsonb || valor
where clave = 'limites_diarios';

create trigger limite_reportes before insert on public.reportes
for each row execute function public.controlar_limite_diario('reportes', 'usuario_id');
