-- Cada persona registra y ve solo su consentimiento; la fecha no la elige el cliente.
\set ON_ERROR_STOP on
\o /dev/null
begin;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000d1', 'carla@test.ar'),
  ('00000000-0000-0000-0000-0000000000d2', 'dani@test.ar');

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000d1', false);
set role authenticated;

insert into public.consentimientos (usuario_id, version)
values ('00000000-0000-0000-0000-0000000000d1', 'prueba');

do $$
declare sentencia text;
begin
  foreach sentencia in array array[
    $s$insert into public.consentimientos (usuario_id, version) values ('00000000-0000-0000-0000-0000000000d2', 'prueba')$s$,
    $s$insert into public.consentimientos (usuario_id, version, aceptado_en) values ('00000000-0000-0000-0000-0000000000d1', 'otra', now() - interval '1 year')$s$,
    $s$update public.consentimientos set version = 'otra'$s$,
    $s$delete from public.consentimientos$s$
  ] loop
    begin
      execute sentencia;
    exception when insufficient_privilege then
      continue;
    end;
    raise exception 'No se debió permitir: %', sentencia;
  end loop;
end $$;

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000d2', false);
do $$ begin
  if exists (select 1 from public.consentimientos) then
    raise exception 'Se ve el consentimiento de otra persona';
  end if;
end $$;

rollback;
