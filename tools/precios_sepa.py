"""Arma data/catalogo/precios.json: precio de referencia por kilo de cada ingrediente del catálogo.

Fuente: Precios Claros, base SEPA (Secretaría de Comercio), publicada todos los días en
https://datos.produccion.gob.ar/dataset/sepa-precios (un ZIP por día de la semana, de unos 340 MB).
Datos abiertos: los comercios los informan por obligación legal. Condiciones: https://www.preciosclaros.gob.ar/terminos_y_condiciones.html

Uso:
  python3 tools/precios_sepa.py <sepa_dia.zip> [--provincia AR-Q] [--salida data/catalogo/precios.json] [--ver papa]

`--ver <ingrediente>` muestra los productos que quedaron para ese ingrediente, para revisar si el precio tiene sentido.

Cómo elige: un producto cuenta para un ingrediente si su descripción EMPIEZA con el nombre (o un sinónimo) del
ingrediente; si coincide con varios, gana el nombre más largo ("harina de maiz" antes que "harina"). Se descartan
snacks, productos en polvo, light, para mascotas y similares (ver EXCLUIR).

Cómo sale el precio por kilo (cada cadena carga los campos a su manera, y Cencosud —Disco, Jumbo, Vea— los carga mal:
un paquete de 1 kg figura como "1 gr" y el precio por 100 g sale multiplicado por 100):
  1. Si la descripción termina con el tamaño ("... PAQ-1000-gr."), precio de góndola / ese tamaño.
  2. Si no, el precio de referencia que informa el comercio. Si además se puede calcular con el tamaño de
     presentación y los dos difieren más de 25 %, se descarta el renglón.
El litro se toma como un kilo. Un ingrediente solo tiene precio si lo respaldan al menos MIN_PRODUCTOS productos
distintos; no se inventa ninguno. El estimado `kg` es la mediana del 40 % más barato (ver el cálculo abajo).
"""
import argparse
import csv
import io
import json
import re
import statistics
import sys
import zipfile
from collections import defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from catalogo import cargar_catalogo, norm  # noqa: E402

RAIZ = Path(__file__).resolve().parent.parent
MIN_PRODUCTOS = 5
PISO_KG = 500  # por debajo de esto, en pesos de 2026, es un error de carga y no un precio
FUENTE = "https://datos.produccion.gob.ar/dataset/sepa-precios"
csv.field_size_limit(10_000_000)


def tokens(texto):
    """Palabras sin tildes y con el plural simple quitado, para comparar 'tomates' con 'tomate'."""
    return [re.sub(r"(es|s)$", "", t) if len(t) > 3 else t for t in re.findall(r"[a-z0-9]+", norm(texto))]


def frases(cat):
    """(tokens de la frase, ingrediente) de todos los nombres y sinónimos, de la frase más larga a la más corta."""
    f = [(tuple(tokens(n)), n) for n in cat] + [(tuple(tokens(s)), n) for n, ficha in cat.items() for s in ficha[2]]
    return sorted({x for x in f if x[0]}, key=lambda x: -len(x[0]))


def ingrediente_de(descripcion, lista):
    t = tokens(descripcion)
    for frase, nombre in lista:
        if tuple(t[: len(frase)]) == frase:
            propios = set(frase)
            if any(x.startswith(e) for x in t for e in EXCLUIR if e not in propios and not any(p.startswith(e) for p in propios)):
                return None
            return nombre
    return None


# Palabras que indican que el producto no es el ingrediente en sí. No se aplican si están en el nombre del ingrediente
# ("ajo en polvo" sí admite "polvo").
EXCLUIR = {"frit", "pringles", "lay", "chip", "snack", "saborizad", "chocolatad", "condensad", "polvo", "deshidratad",
           "escama", "light", "diet", "sorpresa", "lavavajilla", "infantil", "bebida", "gaseosa", "perro", "gato",
           "mascota", "organic", "ahumad", "pure", "congelad", "pizza", "empanada", "sopa", "caldo", "cubeteado",
           "picad", "rallad", "enlatad", "lata", "conserva", "salsa", "dulce", "jugo", "yogur", "bombon", "alfajor",
           "galletit", "cereal", "barra", "shampoo", "crema", "jabon", "noisette", "smile", "rustic", "mccain", "cain",
           "simplot", "bastone", "gajo", "precocid", "baby", "ensalada", "mix", "tortilla", "hamburguesa", "nugget"}

TAMANIO = re.compile(r"-(\d+(?:[.,]\d+)?)-(gr|g|kg|lt|l|ml|cc|un)\.?\s*$", re.I)


def numero(s):
    try:
        v = float(str(s).strip().replace(",", "."))
        return v if v > 0 else None
    except ValueError:
        return None


def a_kilos(cantidad, unidad, g_unidad):
    """`cantidad` de `unidad` en kilos (el litro vale un kilo); None si la unidad no se entiende."""
    n = numero(cantidad)
    u = re.sub(r"[^a-z0-9]", "", norm(unidad))
    u = u.replace("precioxunidad", "un").replace("precioxkg", "kg").replace("precioxlt", "lt")
    if not n:
        return None
    if u in ("kg", "kgm", "kgr", "kgs", "kilo", "lt", "l", "lts", "ltr", "litro"):
        return n
    if u in ("gr", "grm", "g", "grs", "gm", "ml", "cc", "cm3"):
        return n / 1000
    if u in ("un", "uni", "unidad", "unidades", "ea", "u") and g_unidad:
        return n * g_unidad / 1000
    return None


def precio_por_kg(r, descripcion, g_unidad):
    lista = numero(r["productos_precio_lista"])
    if not lista:
        return None
    m = TAMANIO.search(descripcion.strip())
    if m:
        return lista / a_kilos(m.group(1), m.group(2), g_unidad) if a_kilos(m.group(1), m.group(2), g_unidad) else None
    ref_kg = a_kilos(r["productos_cantidad_referencia"], r["productos_unidad_medida_referencia"], g_unidad)
    ref = numero(r["productos_precio_referencia"])
    if not ref_kg or not ref:
        return None
    por_ref = ref / ref_kg
    pres_kg = a_kilos(r["productos_cantidad_presentacion"], r["productos_unidad_medida_presentacion"], g_unidad)
    if pres_kg and abs(lista / pres_kg - por_ref) > 0.25 * por_ref:
        return None
    return por_ref


def leer(zip_externo, provincia):
    """Genera (clave del producto, descripción, precio por kg) de todos los comercios del ZIP del día."""
    with zipfile.ZipFile(zip_externo) as ext:
        for nombre in sorted(n for n in ext.namelist() if n.endswith(".zip")):
            with zipfile.ZipFile(io.BytesIO(ext.read(nombre))) as z:
                archivos = {Path(n).name: n for n in z.namelist()}
                if "productos.csv" not in archivos or "sucursales.csv" not in archivos:
                    print(f"  {nombre}: sin productos.csv o sucursales.csv, se saltea", file=sys.stderr)
                    continue
                with z.open(archivos["sucursales.csv"]) as f:
                    suc = csv.DictReader(io.TextIOWrapper(f, encoding="utf-8-sig", errors="replace"), delimiter="|")
                    ok = {(r["id_comercio"], r["id_bandera"], r["id_sucursal"]) for r in suc
                          if not provincia or r.get("sucursales_provincia", "").strip() == provincia}
                if not ok:
                    continue
                with z.open(archivos["productos.csv"]) as f:
                    for r in csv.DictReader(io.TextIOWrapper(f, encoding="utf-8-sig", errors="replace"), delimiter="|"):
                        if (r["id_comercio"], r["id_bandera"], r["id_sucursal"]) in ok:
                            yield r


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("zip_sepa")
    ap.add_argument("--provincia", help="código de provincia de SEPA, por ejemplo AR-Q (Neuquén); sin esto, todo el país")
    ap.add_argument("--salida", default=str(RAIZ / "data/catalogo/precios.json"))
    ap.add_argument("--ver", help="ingrediente cuyos productos elegidos se muestran para revisar")
    a = ap.parse_args()

    cat = cargar_catalogo()
    lista = frases(cat)
    cache = {}
    por_producto = defaultdict(lambda: defaultdict(list))  # ingrediente -> (bandera, producto) -> precios por kg
    banderas = defaultdict(set)
    muestras = defaultdict(dict)  # ingrediente -> clave de producto -> descripción
    leidas = 0
    for r in leer(a.zip_sepa, a.provincia):
        leidas += 1
        d = r["productos_descripcion"]
        if d not in cache:
            cache[d] = ingrediente_de(d, lista)
        ing = cache[d]
        if not ing:
            continue
        p = precio_por_kg(r, d, cat[ing][4])
        if p is None:
            continue
        clave = (r["id_comercio"], r["id_bandera"], r["id_producto"])
        por_producto[ing][clave].append(p)
        muestras[ing][clave] = d
        banderas[ing].add((r["id_comercio"], r["id_bandera"]))

    if a.ver:
        prods = por_producto.get(a.ver, {})
        fila = sorted(((statistics.median(v), muestras[a.ver][k]) for k, v in prods.items()))
        paso = max(1, len(fila) // 25)
        print(f"{a.ver}: {len(fila)} productos; de barato a caro, una muestra:")
        for precio, desc in fila[::paso]:
            print(f"  ${precio:>9,.0f}/kg  {desc[:80]}")
        return

    precios = {}
    for ing, prods in sorted(por_producto.items()):
        valores = sorted(v for v in (statistics.median(v) for v in prods.values()) if v >= PISO_KG)  # sin errores de carga
        if len(valores) < MIN_PRODUCTOS:
            continue
        # El estimado es la mediana del 40 % más barato: a un ingrediente de receta se lo compra en su versión
        # común, y entre los productos que empiezan igual se cuelan snacks y preparados mucho más caros.
        baratos = valores[: max(MIN_PRODUCTOS, round(len(valores) * 0.4))]
        q = statistics.quantiles(valores, n=4)
        precios[ing] = {"kg": round(statistics.median(baratos)), "mediana": round(statistics.median(valores)),
                        "p25": round(q[0]), "p75": round(q[2]), "productos": len(valores), "cadenas": len(banderas[ing])}

    m = re.search(r"\d{4}-\d{2}-\d{2}", Path(a.zip_sepa).name) or re.search(r"\d{4}-\d{2}-\d{2}", " ".join(zipfile.ZipFile(a.zip_sepa).namelist()))
    salida = {
        "_meta": {"fecha": m.group(0) if m else None, "fuente": FUENTE, "zona": a.provincia or "todo el país",
                  "moneda": "ARS por kg (el litro se toma como kilo)", "renglones_leidos": leidas,
                  "ingredientes_con_precio": len(precios), "ingredientes_del_catalogo": len(cat)},
        "precios": precios,
    }
    Path(a.salida).write_text(json.dumps(salida, ensure_ascii=False, indent=1, sort_keys=True) + "\n", encoding="utf-8")
    print(f"{leidas} renglones leídos; {len(precios)} de {len(cat)} ingredientes con precio -> {a.salida}")


if __name__ == "__main__":
    main()
