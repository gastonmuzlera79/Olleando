"""Fotos propias por receta (imágenes generadas con IA).

  python3 tools/fotos.py pendientes N        # las próximas N recetas sin foto (máximo 25), con el prompt de cada una (JSON)
  python3 tools/fotos.py registrar SLUG ARCH # convierte ARCH (jpg/png) a web/public/fotos/SLUG.webp y lo anota en web/datos/fotos.json
  python3 tools/fotos.py estado              # propias, pendientes reales y genéricas a propósito

El orden es el de los slugs, alfabético. La lista de recetas sale de data/recetas/*.json.
"""
import json
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
LISTA = RAIZ / "web/datos/fotos.json"
CARPETA = RAIZ / "web/public/fotos"
ESTILO = ("Fotografía de comida, vista cenital a 45 grados, luz natural suave, mesa de madera clara. "
          "Solo el plato principal, sin guarniciones ni otros platos, sin texto ni manos.")
LOTE_MAX = 25  # tope por corrida: es lo que rinden los créditos gratuitos diarios de Figma
# Recetas cuya foto generada no coincide con el plato: se quedan con la imagen genérica y no se vuelven a pedir.
EXCLUIDAS = {"a101-bocaditos-de-verduras-al-estilo-tailandes"}  # salió como ensalada cruda
BASICOS = {"sal", "pimienta", "sal y pimienta", "agua", "aceite", "aceite de oliva", "azúcar", "sal gruesa"}
# Platos que el modelo dibuja mal si solo recibe el título (waffle con almíbar, chips con cáscara, relleno de otro color).
# A estos se les suma al prompt el aspecto final, armado con los pasos de la receta.
AMBIGUOS = ("chaffle", "chips", "cheesecake", "cintas", "bocaditos")
SIN_AGREGADOS = "Nada que no figure en los ingredientes: sin glaseado, almíbar, salsas, hierbas ni frutos secos de más."
OSCUROS = (("cacao", "chocolate oscuro"), ("chocolate", "chocolate oscuro"), ("café", "café con leche"))


def recetas():
    out = []
    for f in sorted((RAIZ / "data/recetas").glob("*.json")):
        out += json.loads(f.read_text(encoding="utf-8"))
    return sorted(out, key=lambda r: r["slug"])


def ambigua(r):
    t = r["titulo"].lower()
    return t.startswith(AMBIGUOS)


def _color(texto, ings):
    """Color de una mezcla según lo que lleva: si el paso dice 'el resto', cuentan todos los ingredientes."""
    todo = "resto de los ingredientes" in texto or re.search(r"\btodo\b", texto)
    nombres = [i["nombre"] for i in ings] if todo else [
        i["nombre"] for i in ings if i["nombre"] in texto]
    for clave, color in OSCUROS:
        if any(clave in n for n in nombres):
            return color
    return "claro"


def aspecto(r):
    """Descripción breve del plato terminado, sacada de los pasos. Lista vacía si los pasos no dicen nada visible."""
    pasos = [p.lower() for p in r.get("pasos", [])]
    ings, frases = r["ingredientes"], []
    con_base = any("fondo de" in p or "apretalas en el molde" in p for p in pasos)
    for p in pasos:
        if "molde de waffle" in p:
            frases.append("un waffle chico con la cuadrícula marcada")
        m = re.search(r"\bpelá (?:la|las|el|los) (\w+)", p)
        if m:
            frases.append(f"{m.group(1)} sin cáscara")
        m = re.search(r"\b(rodajas|láminas|cintas|tiras|bastones)(?: (muy|bien))?(?: (finas|finos|largas|largos|de .+?mm))?\b", p)
        if m and "cort" in p:
            frases.append("en " + " ".join(x for x in m.groups() if x))
        m = re.search(r"\barmá ([^,.;]+?)(?:[,.;]| y |$)", p)
        if m:
            frases.append(f"formado en {m.group(1)}")
        if "fondo de" in p or "apretalas en el molde" in p:
            base = next((i["nombre"] for i in ings if "galletit" in i["nombre"]), "galletitas")
            frases.append(f"base compacta de {base} molidas")
        if p.startswith("batí") and any(x in p for x in ("queso", "huevo", "todo")):
            nombre = "relleno" if "cheesecake" in r["titulo"].lower() else "masa"
            color = _color(p, ings)
            if color == "claro":
                color = "blanco crema" if nombre == "relleno" else "dorado claro"
            frases.append(f"{nombre} de color {color}")
        for patron in (r"cubrilo con ([^.;]+)", r"pasalos por ([^.;]+)", r"servilo con ([^.;]+?) arriba",
                       r"repartí (?:las |los )?([^,.;]+) encima"):
            m = re.search(patron, p)
            if m:
                frases.append("terminado con " + m.group(1).replace("el resto de ", "").strip())
    if "cheesecake" in r["titulo"].lower() and not con_base:
        frases.append("sin base de galletitas")
    if any(re.search(r"\bcocin(á|alo|alos|alas|ala)\b", p) for p in pasos) and "formado en" in " ".join(frases):
        frases.append("ya cocido, no crudo")
    return list(dict.fromkeys(frases))


def prompt(r):
    ings = [i["nombre"] for i in r["ingredientes"] if i["nombre"] not in BASICOS and not i.get("opcional")][:5]
    texto = f"{ESTILO} Plato: {r['titulo']}. {r['descripcion']} Ingredientes visibles: {', '.join(ings)}."
    if ambigua(r):
        frases = aspecto(r)
        if frases:
            texto += " Aspecto final: " + "; ".join(frases) + "."
        texto += " " + SIN_AGREGADOS
    return texto


def conteo(todas, hechas_, excluidas):
    """Separa las recetas en las tres listas que importan. Una foto anotada de una receta que ya no existe queda aparte."""
    slugs = {r["slug"] for r in todas}
    propias = hechas_ & slugs
    genericas = (excluidas & slugs) - propias
    pendientes = slugs - propias - genericas
    return {"total": len(slugs), "propias": len(propias), "pendientes": len(pendientes),
            "genericas": len(genericas), "huerfanas": sorted(hechas_ - slugs)}


def hechas():
    return set(json.loads(LISTA.read_text(encoding="utf-8")))


def main(args):
    cmd = args[0] if args else "estado"
    if cmd == "pendientes":
        n, h = min(int(args[1]), LOTE_MAX), hechas()
        pend = [r for r in recetas() if r["slug"] not in h and r["slug"] not in EXCLUIDAS]
        print(json.dumps([{"slug": r["slug"], "prompt": prompt(r)} for r in pend[:n]], ensure_ascii=False, indent=1))
    elif cmd == "registrar":
        from PIL import Image
        slug, arch = args[1], Path(args[2])
        if slug not in {r["slug"] for r in recetas()}:
            sys.exit(f"slug inexistente: {slug}")
        im = Image.open(arch).convert("RGB")
        im.thumbnail((960, 640))
        CARPETA.mkdir(parents=True, exist_ok=True)
        im.save(CARPETA / f"{slug}.webp", "WEBP", quality=78)
        LISTA.write_text(json.dumps(sorted(hechas() | {slug}), ensure_ascii=False, indent=0) + "\n", encoding="utf-8")
        print("ok", slug)
    else:
        c = conteo(recetas(), hechas(), EXCLUIDAS)
        print(f"{c['propias']} con foto propia, {c['pendientes']} pendientes reales, "
              f"{c['genericas']} con la genérica a propósito ({c['total']} recetas)")
        if c["huerfanas"]:
            print("anotadas en fotos.json sin receta:", ", ".join(c["huerfanas"]))


if __name__ == "__main__":
    main(sys.argv[1:])
