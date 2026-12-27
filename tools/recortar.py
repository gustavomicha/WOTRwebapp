"""Recorta las cartas de la Sombra, los personajes y los dados del mod en español (Workshop 1518887040).
Uso: python tools/recortar.py <carpeta Mods de Tabletop Simulator> [carpeta para hojas de lectura]"""
import sys, os
from PIL import Image, ImageFilter
Image.MAX_IMAGE_PIXELS = None
mods, hojas = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None
AQ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img')
def hoja(n): return Image.open(f'{mods}/Images/httpiimgurcom{n}jpg.jpg').convert('RGB')
def celda(im, i):
    w, h = im.width / 10, im.height / 7
    x, y = (i % 10) * w, (i // 10) * h
    return im.crop((round(x) + 8, round(y) + 8, round(x + w) - 8, round(y + h) - 8))
def tanda(im, ids, pre):
    cs = [celda(im, i) for i in ids]
    for i, c in zip(ids, cs): c.save(f'{AQ}/{pre}{i:02d}.webp', quality=82)
    if hojas:
        for k in range(0, len(cs), 8):
            g = cs[k:k + 8]; w, h = g[0].size
            M = Image.new('RGB', (w * 4, h * 2))
            for j, c in enumerate(g): M.paste(c.resize((w, h)), ((j % 4) * w, (j // 4) * h))
            M.save(f'{hojas}/{pre.replace("/", "_")}{k // 8}.png')
tanda(hoja('QVyeUZZ'), range(24), 'cartas/E')
tanda(hoja('JvbOlRG'), range(24), 'cartas/P')
tanda(hoja('BkBZLbJ'), range(14), 'personajes/t')
tanda(hoja('6WHa6nX'), range(14), 'personajes/a')
# Dados: las seis caras de cada bando, con la letra que usa el motor (W = Voluntad del Oeste).
# El mod los trae cabeza abajo: se giran como en el reglamento (pág. 20-21). Sombra: estandarte = Ejército (A), yelmo con garras = Alistar (M).
def mitades(q):
    # En Alistar/Ejército el yelmo va a la izquierda: intercambia los dos símbolos, con bordes difuminados.
    r = q.copy(); m = Image.new('L', (143, 330), 0); m.paste(255, (0, 12, 143, 318)); m = m.filter(ImageFilter.GaussianBlur(5))
    izq, der = q.crop((62, 40, 205, 370)), q.crop((205, 40, 348, 370))
    r.paste(der, (62, 40), m); r.paste(izq, (205, 40), m)
    return r
os.makedirs(f'{AQ}/dados', exist_ok=True)
for pre, f, caras in [('S', 'httpswwwdropboxcomsr3skjbq4vbamvw8evildicejpgdl1.jpg', ['EHO', 'CAM']), ('L', 'httpswwwdropboxcomso13jdnetf5cbgjsfreedicejpgdl1.jpg', ['WHE', 'MC'])]:
    im = Image.open(f'{mods}/Images/{f}').convert('RGB')
    for fila, letras in enumerate(caras):
        for k, c in enumerate(letras):
            cx, cy = [213, 640, 1067][k], [620, 1053][fila]
            q = im.crop((cx - 205, cy - 205, cx + 205, cy + 205))
            if pre + c == 'SH': q = mitades(q)
            q.rotate(180).resize((256, 256)).save(f'{AQ}/dados/{pre}_{c}.webp', quality=85)
for n, f in [('UyelImU', 'dorso_E'), ('bhK2VWB', 'dorso_P')]: hoja(n).save(f'{AQ}/cartas/{f}.webp', quality=82)
