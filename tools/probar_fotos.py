#!/usr/bin/env python3
"""Prueba tools/fotos.py con recetas inventadas: el conteo y el prompt. No genera imágenes ni gasta créditos."""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import fotos


def receta(slug, titulo, ings, pasos, desc="Descripción."):
    return {"slug": slug, "titulo": titulo, "descripcion": desc, "pasos": pasos,
            "ingredientes": [{"nombre": n} for n in ings]}


chaffle = receta("x-chaffle", "Chaffle de vainilla", ["huevo", "mozzarella", "esencia de vainilla", "canela"], [
    "Batí el huevo con la mozzarella y la vainilla.",
    "Volcalo en un molde de waffle aceitado y cociná 8 minutos.",
    "Recién salido, cubrilo con canela."])
chaffle_cacao = receta("x-chaffle-cacao", "Chaffle de cacao", ["huevo", "cacao amargo", "queso"], [
    "Batí el huevo y sumá el resto de los ingredientes.", "Volcalo en un molde de waffle y cociná 8 minutos."])
cheesecake = receta("x-cheesecake", "Cheesecake de galletitas de chocolate",
                    ["galletitas de chocolate", "manteca", "queso untable", "azúcar", "huevo"], [
    "Procesá las galletitas con la manteca y apretalas en el fondo del molde.",
    "Batí el queso con el azúcar y los huevos.",
    "Cociná 30 minutos; servilo con más galletita molida arriba."])
sin_base = receta("x-cheesecake-sin-base", "Cheesecake tibio", ["queso untable", "huevo", "café"], [
    "Batí todo y pasalo a un molde chico.", "Cociná 9 minutos."])
chips = receta("x-chips", "Chips de calabaza", ["calabaza", "aceite"], [
    "Pelá la calabaza y cortala en láminas finas.", "Cocinalas 10 minutos."])
bocaditos = receta("x-bocaditos", "Bocaditos de verdura", ["repollo", "zanahoria"], [
    "Mezclá las verduras.", "Armá bolitas chicas y cociná 10 minutos."])
comun = receta("x-tarta", "Tarta de choclo", ["choclo", "huevo"], ["Batí el huevo con el choclo.", "Cociná 20 minutos."])
cookies = receta("x-cookies", "Cookies con chips de chocolate", ["harina", "chips de chocolate"], ["Cociná 10 minutos."])

fallas = []


def igual(nombre, obtenido, esperado):
    if obtenido != esperado:
        fallas.append(f"{nombre}: esperaba {esperado!r}, salió {obtenido!r}")


igual("chaffle", fotos.aspecto(chaffle), [
    "masa de color dorado claro", "un waffle chico con la cuadrícula marcada", "terminado con canela"])
igual("chaffle de cacao, 'el resto de los ingredientes' cuenta el cacao", fotos.aspecto(chaffle_cacao),
      ["masa de color chocolate oscuro", "un waffle chico con la cuadrícula marcada"])
igual("cheesecake: el relleno es claro aunque la base sea de chocolate", fotos.aspecto(cheesecake), [
    "base compacta de galletitas de chocolate molidas", "relleno de color blanco crema", "terminado con más galletita molida"])
igual("cheesecake sin base", fotos.aspecto(sin_base), ["relleno de color café con leche", "sin base de galletitas"])
igual("chips pelados", fotos.aspecto(chips), ["calabaza sin cáscara", "en láminas finas"])
igual("bocaditos cocidos", fotos.aspecto(bocaditos), ["formado en bolitas chicas", "ya cocido, no crudo"])

igual("tarta no es ambigua: prompt sin agregados", "Aspecto final" in fotos.prompt(comun) or fotos.SIN_AGREGADOS in fotos.prompt(comun), False)
igual("'chips' en el medio del título no cuenta", fotos.ambigua(cookies), False)
p = fotos.prompt(chips)
igual("prompt de chips", p.endswith("Aspecto final: calabaza sin cáscara; en láminas finas. " + fotos.SIN_AGREGADOS), True)

todas = [chaffle, cheesecake, chips, bocaditos, comun]
c = fotos.conteo(todas, {"x-chaffle", "x-chips", "x-vieja"}, {"x-bocaditos", "x-borrada"})
igual("conteo", c, {"total": 5, "propias": 2, "pendientes": 2, "genericas": 1, "huerfanas": ["x-vieja"]})
c = fotos.conteo(todas, {"x-bocaditos"}, {"x-bocaditos"})
igual("si tiene foto propia y está excluida, cuenta como propia", (c["propias"], c["genericas"], c["pendientes"]), (1, 0, 4))
igual("las tres listas suman el total", c["propias"] + c["genericas"] + c["pendientes"], c["total"])

if fallas:
    sys.exit("\n".join(fallas))
print("ok: conteo y prompt de fotos")
