#!/usr/bin/env python3
"""Prueba tools/consejos_comunidad.py contra una base ya migrada, con una API simulada. Limpia lo que crea."""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import consejos_comunidad as cc

URL = os.environ["DATABASE_URL"]
U, R = "00000000-0000-0000-0000-0000000000f1", "20000000-0000-0000-0000-0000000000f1"
q = lambda sql, **v: cc.psql(URL, sql, **v)

try:
    q(f"""
      insert into auth.users (id, email) values ('{U}', 'consejos@test.ar');
      insert into public.recetas (id, slug, titulo, estado, origen, categoria, tiempo_coccion_min)
        values ('{R}', 'consejo-prueba', 'Receta de prueba', 'publicada', 'recetario', 'Postres', 5);
      insert into public.comentarios (receta_id, usuario_id, texto, creado_en, visible)
        select '{R}', '{U}', 'bueno ' || g, now() - interval '3 days', true from generate_series(1, 5) g;
      insert into public.comentarios (receta_id, usuario_id, texto, creado_en, visible) values
        ('{R}', '{U}', 'OCULTO', now() - interval '3 days', false),
        ('{R}', '{U}', 'RECIENTE', now(), true),
        ('{R}', '{U}', 'REPORTADO', now() - interval '3 days', true);
      insert into public.reportes (comentario_id, motivo) select id, 'x' from public.comentarios where texto = 'REPORTADO';
      update public.configuracion set valor = jsonb_set(valor, '{{comunidad}}', 'false') where clave = 'agentes';
    """)
    vistos = []

    def falso(r, respuesta="Dejala 2 minutos más."):
        vistos.append(r)
        return respuesta, 1000, 100

    assert cc.correr(URL, 5, 1.0, 5.0, falso) == 0 and not vistos, "agente apagado: no debe hacer nada"
    q("update public.configuracion set valor = jsonb_set(valor, '{comunidad}', 'true') where clave = 'agentes';")

    # Respuesta con link: se descarta, pero el gasto queda registrado.
    assert cc.correr(URL, 5, 1.0, 5.0, lambda r: falso(r, "Mirá http://malo.ar")) == 0
    assert len(vistos) == 1 and vistos[0]["n"] == 5, "solo cuentan los 5 comentarios visibles, viejos y sin reporte"
    assert not any(t in " ".join(vistos[0]["comentarios"]) for t in ("OCULTO", "RECIENTE", "REPORTADO"))
    assert q(f"select count(*) from public.consejos_comunidad where receta_id = '{R}'") == "0"

    assert cc.correr(URL, 5, 1.0, 5.0, falso) == 1
    assert q(f"select texto || '|' || comentarios_usados from public.consejos_comunidad where receta_id = '{R}'") == "Dejala 2 minutos más.|5"
    assert q("select count(*), round(sum(costo_usd), 6) from public.uso_claude where agente = 'comunidad'") == "2|0.003000"

    n = len(vistos)
    assert cc.correr(URL, 5, 1.0, 5.0, falso) == 0 and len(vistos) == n, "sin comentarios nuevos no se regenera"
    # Un consejo oculto por un moderador no vuelve solo mientras no cambien los comentarios.
    q(f"update public.consejos_comunidad set visible = false where receta_id = '{R}'")
    assert cc.correr(URL, 5, 1.0, 5.0, falso) == 0 and len(vistos) == n
    assert q(f"select visible from public.consejos_comunidad where receta_id = '{R}'") == "f"
    print("Consejos de la comunidad: OK")
finally:
    q(f"""
      delete from public.recetas where id = '{R}';
      delete from public.uso_claude where agente = 'comunidad';
      delete from auth.users where id = '{U}';
      update public.configuracion set valor = jsonb_set(valor, '{{comunidad}}', 'false') where clave = 'agentes';
    """)
