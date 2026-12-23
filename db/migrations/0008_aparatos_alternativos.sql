-- Otros aparatos con los que también se puede hacer una receta (además de `tecnica`, que es el principal).
-- Los tiempos y temperaturas de la ficha son los del aparato principal.
alter table public.recetas add column if not exists aparatos_alt text[] not null default '{}';
create index if not exists recetas_aparatos_alt_idx on public.recetas using gin (aparatos_alt);
