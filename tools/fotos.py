"""Fotos propias por receta (imágenes generadas con IA).

  python3 tools/fotos.py pendientes N        # las próximas N recetas sin foto (máximo 25), con el prompt de cada una (JSON)
  python3 tools/fotos.py registrar SLUG ARCH # convierte ARCH (jpg/png) a web/public/fotos/SLUG.webp y lo anota en web/datos/fotos.json
  python3 tools/fotos.py estado              # cuántas hay y cuántas faltan

El orden es el de los slugs, alfabético. La lista de recetas sale de data/recetas/*.json.
"""
import json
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


def recetas():
    out = []
    for f in sorted((RAIZ / "data/recetas").glob("*.json")):
        out += json.loads(f.read_text(encoding="utf-8"))
    return sorted(out, key=lambda r: r["slug"])


def prompt(r):
    ings = [i["nombre"] for i in r["ingredientes"] if i["nombre"] not in BASICOS and not i.get("opcional")][:5]
    return f"{ESTILO} Plato: {r['titulo']}. {r['descripcion']} Ingredientes visibles: {', '.join(ings)}."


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
        h, total = hechas(), len(recetas())
        print(f"{len(h)} con foto propia, {total - len(h)} pendientes de {total}")


if __name__ == "__main__":
    main(sys.argv[1:])
