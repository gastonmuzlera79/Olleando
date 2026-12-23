"""Circuito de recetas externas (de medios y canales), de cualquier técnica de cocción.

Comandos:
  listar <url_de_seccion>      Muestra los links de recetas de una sección que todavía no se vieron.
  leer <url>                   Baja la nota y muestra título, fecha y el texto desde "Ingredientes", para reescribirla.
                               El texto completo queda en fuentes/externas/ (esa carpeta no se sube al repositorio).
  agregar <receta.json>        Controla la receta ya reescrita y la suma a data/recetas/externas_<hoy>.json.
  descartar <url> <motivo>     Anota un link leído que no se carga, con el motivo.

Reglas del circuito (detalle en docs/proceso-recetas-externas.md):
  - La receta se reescribe: título, descripción, pasos y consejo con palabras propias. Cantidades y tiempos se conservan,
    son datos. Nada de fotos ni del texto de la nota.
  - `agregar` rechaza la receta si repite 6 palabras seguidas de la fuente (salvo listas de ingredientes y
    verbos de cocina), si la fuente ya se vio, si el slug o el título ya existen o si no pasa el validador.
  - Los links vistos quedan en data/fuentes/vistas.json, cargados o descartados.
"""
import hashlib
import html
import json
import re
import sys
import urllib.request
from datetime import date
from html.parser import HTMLParser
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from recetario import es_enumeracion, ngramas, norm  # noqa: E402
from validar_recetario import TECNICAS, validar  # noqa: E402

RAIZ = Path(__file__).resolve().parent.parent
VISTAS = RAIZ / "data/fuentes/vistas.json"
CACHE = RAIZ / "fuentes/externas"  # en .gitignore: material con derechos de autor
UA = {"User-Agent": "Mozilla/5.0 (compatible; Olleando/1.0)"}

# Medios aprobados y cómo se reconocen sus notas de receta dentro de una sección.
MEDIOS = {
    "www.lanacion.com.ar": (r"/recetas/[a-z0-9-]+-nid\d+/?", "ln"),
    "www.lmneuquen.com": (r"/el-comedor/[a-z0-9-]+-n\d+", "lmn"),
    "www.diariouno.com.ar": (r"/recetas/[a-z0-9-]+-n\d+", "du"),
    "www.paulinacocina.net": (r"/[a-z0-9-]+/\d{4,6}", "pc"),
}


def bajar(url):
    host = re.match(r"https://([^/]+)/", url + "/")
    if not host or host.group(1) not in MEDIOS:
        sys.exit(f"Medio no aprobado: {url}\nLos aprobados están en MEDIOS (tools/externas.py) y en data/fuentes/referentes.md.")
    req = urllib.request.Request(url, headers=UA)
    return urllib.request.urlopen(req, timeout=40).read().decode("utf-8", errors="replace")


class Texto(HTMLParser):
    """Texto visible de la nota: sin scripts, estilos, menús ni pie."""
    OMITIR = {"script", "style", "nav", "footer", "header", "aside", "noscript", "svg", "form", "button"}
    BLOQUES = {"p", "li", "h1", "h2", "h3", "h4", "div", "br", "tr", "section", "article"}

    def __init__(self):
        super().__init__()
        self.lineas, self.actual, self.omitiendo = [], [], 0

    def handle_starttag(self, tag, attrs):
        if tag in self.OMITIR:
            self.omitiendo += 1
        if tag in self.BLOQUES:
            self.corte()

    def handle_endtag(self, tag):
        if tag in self.OMITIR and self.omitiendo:
            self.omitiendo -= 1
        if tag in self.BLOQUES:
            self.corte()

    def handle_data(self, data):
        if not self.omitiendo:
            self.actual.append(data)

    def corte(self):
        t = re.sub(r"\s+", " ", html.unescape("".join(self.actual))).strip()
        if len(t) > 1:
            self.lineas.append(t)
        self.actual = []


def meta(pagina, *claves):
    for c in claves:
        m = re.search(rf'<meta[^>]+(?:property|name)="{c}"[^>]+content="([^"]*)"', pagina) or \
            re.search(rf'<meta[^>]+content="([^"]*)"[^>]+(?:property|name)="{c}"', pagina)
        if m:
            return html.unescape(m.group(1))
    return None


def leer_pagina(url):
    pagina = bajar(url)
    p = Texto()
    p.feed(pagina)
    p.corte()
    fecha = meta(pagina, "article:published_time", "datePublished") or \
        (re.search(r'"datePublished"\s*:\s*"([^"]+)"', pagina) or [None, None])[1]
    titulo = meta(pagina, "og:title") or (re.search(r"<title>(.*?)</title>", pagina, re.S) or [None, ""])[1]
    return {"url": url, "titulo": html.unescape(titulo).strip(), "fecha": (fecha or "")[:10], "lineas": p.lineas}


def archivo_cache(url):
    return CACHE / f"{hashlib.sha1(url.encode()).hexdigest()[:12]}.txt"


def cargar_vistas():
    return json.loads(VISTAS.read_text(encoding="utf-8"))


def guardar_vistas(v):
    VISTAS.write_text(json.dumps(v, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def vistas_urls(v):
    return {x["url"] for x in v["cargadas"]} | {x["url"] for x in v["descartadas"]}


def cmd_listar(url):
    host = re.match(r"https://([^/]+)/", url + "/").group(1)
    patron = MEDIOS[host][0] if host in MEDIOS else sys.exit(f"Medio no aprobado: {host}")
    vistas = vistas_urls(cargar_vistas())
    enlaces = []
    for h in re.findall(r'href="([^"]+)"', bajar(url)):
        u = h if h.startswith("http") else f"https://{host}{h}"
        if re.fullmatch(rf"https://{re.escape(host)}{patron}", u.rstrip("/") if "nid" in u else u) and u not in enlaces:
            enlaces.append(u)
    nuevos = [u for u in enlaces if u not in vistas and u.rstrip("/") not in vistas]
    for u in nuevos:
        print(u)
    print(f"{len(nuevos)} links sin ver de {len(enlaces)} en la sección", file=sys.stderr)


def cmd_leer(url):
    n = leer_pagina(url)
    CACHE.mkdir(parents=True, exist_ok=True)
    archivo_cache(url).write_text("\n".join(n["lineas"]), encoding="utf-8")
    texto = n["lineas"]
    desde = next((i for i, l in enumerate(texto) if re.fullmatch(r"(?i)ingredientes( \([^)]*\))?:?", l.strip())), None)
    if desde is None:
        desde = next((i for i, l in enumerate(texto) if l.lower().startswith("ingredientes")), 0)
    print(f"{n['titulo']}\nfecha: {n['fecha'] or 'no encontrada'}\n{url}\n")
    print("\n".join(texto[max(0, desde - 6): desde + 70])[:7000])
    print(f"\n(texto completo guardado en {archivo_cache(url).relative_to(RAIZ)})", file=sys.stderr)


def controlar_copia(r, fuente):
    orig = ngramas(fuente)
    vocab = set(norm(" ".join(i["nombre"] for i in r["ingredientes"])).split())
    nuevo = " ".join(r["pasos"] + [r.get("descripcion", ""), r.get("consejo") or "", r["titulo"]])
    return sorted(g for g in ngramas(nuevo) & orig if not es_enumeracion(g, vocab))


def cmd_agregar(archivo):
    datos = json.loads(Path(archivo).read_text(encoding="utf-8"))
    recetas = datos if isinstance(datos, list) else [datos]
    hoy = date.today().isoformat()
    destino = RAIZ / f"data/recetas/externas_{hoy}.json"
    existentes = json.loads(destino.read_text(encoding="utf-8")) if destino.exists() else []
    todas = [r for f in sorted((RAIZ / "data/recetas").glob("*.json")) for r in json.loads(f.read_text(encoding="utf-8"))]
    slugs = {r["slug"] for r in todas}
    titulos = {r["titulo"].strip().lower() for r in todas}
    vistas = cargar_vistas()
    errores = []
    for r in recetas:
        r.setdefault("origen", "web")
        r.setdefault("origen_ref", r.get("fuente_url"))
        nombre = r.get("slug", "?")
        url = r.get("fuente_url") or ""
        e = validar(r, archivo)
        if not url:
            e.append(f"{nombre}: falta fuente_url")
        if not r.get("fecha_fuente") and r.get("origen") != "video":
            e.append(f"{nombre}: falta fecha_fuente (la fecha de publicación de la nota; los posts de video pueden no traerla)")
        if not r.get("fuente_visible"):
            e.append(f"{nombre}: falta fuente_visible (cómo se muestra la fuente)")
        if r.get("tecnica") not in TECNICAS:
            e.append(f"{nombre}: técnica inválida {r.get('tecnica')!r}; usá una de {sorted(TECNICAS)}")
        if url in vistas_urls(vistas):
            e.append(f"{nombre}: la fuente ya se vio ({url})")
        if r.get("slug") in slugs:
            e.append(f"{nombre}: el slug ya existe")
        if r.get("titulo", "").strip().lower() in titulos:
            e.append(f"{nombre}: el título ya existe")
        if url and not e:
            cache = archivo_cache(url)
            if not cache.exists():
                e.append(f"{nombre}: primero leé la fuente con `leer {url}` (hace falta para controlar que no se copió)")
            else:
                copiado = controlar_copia(r, cache.read_text(encoding="utf-8"))
                if copiado:
                    e.append(f"{nombre}: repite frases de la fuente, reescribilas: {copiado[:3]}")
        errores += e
    if errores:
        print("\n".join(errores))
        sys.exit(f"No se agregó nada: {len(errores)} problemas.")
    for r in recetas:
        existentes.append(r)
        vistas["cargadas"].append({"url": r["fuente_url"], "archivo": str(destino.relative_to(RAIZ)), "corrida": hoy})
    destino.write_text(json.dumps(existentes, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    guardar_vistas(vistas)
    print(f"{len(recetas)} recetas agregadas a {destino.relative_to(RAIZ)}. Faltan: python3 tools/generar_seed.py && python3 tools/generar_demo.py")


def cmd_descartar(url, motivo):
    v = cargar_vistas()
    if url in vistas_urls(v):
        sys.exit("Ese link ya está anotado.")
    v["descartadas"].append({"url": url, "motivo": motivo})
    guardar_vistas(v)
    print("Anotado.")


if __name__ == "__main__":
    cmds = {"listar": (cmd_listar, 1), "leer": (cmd_leer, 1), "agregar": (cmd_agregar, 1), "descartar": (cmd_descartar, 2)}
    if len(sys.argv) < 2 or sys.argv[1] not in cmds or len(sys.argv) - 2 != cmds[sys.argv[1]][1]:
        sys.exit(__doc__)
    cmds[sys.argv[1]][0](*sys.argv[2:])
