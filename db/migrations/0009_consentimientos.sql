-- Olleando · registro del consentimiento (Ley 25.326, arts. 5 y 12).
-- Una fila por persona y versión de la política. La fecha la pone la base, y desde la API
-- no se puede modificar ni borrar. Se elimina junto con la cuenta.

create table public.consentimientos (
  usuario_id uuid not null references public.perfiles (id) on delete cascade,
  version text not null check (char_length(version) between 1 and 20),
  aceptado_en timestamptz not null default now(),
  primary key (usuario_id, version)
);

alter table public.consentimientos enable row level security;
revoke all on public.consentimientos from anon, authenticated;
grant select on public.consentimientos to authenticated;
grant insert (usuario_id, version) on public.consentimientos to authenticated;

create policy consentimientos_ver on public.consentimientos
  for select to authenticated using (usuario_id = auth.uid());
create policy consentimientos_aceptar on public.consentimientos
  for insert to authenticated with check (usuario_id = auth.uid());
