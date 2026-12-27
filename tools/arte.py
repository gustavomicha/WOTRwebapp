"""Ilustraciones, texturas, escudos y miniaturas de Asentamientos.
Uso: python tools/arte.py <WOTR001-Rulebook-EN.pdf> <carpeta Mods de Tabletop Simulator>   (necesita pymupdf y pillow)"""
import sys, os, io
import pymupdf
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
pdf, mods = sys.argv[1], sys.argv[2]
AQ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img')
for s in ('arte', 'lugares', 'naciones', 'retratos'): os.makedirs(f'{AQ}/{s}', exist_ok=True)
d = pymupdf.open(pdf)
def im(x):
    p = pymupdf.Pixmap(d, x)
    if p.colorspace is None or p.colorspace.n != 3: p = pymupdf.Pixmap(pymupdf.csRGB, p)
    if p.alpha: p = pymupdf.Pixmap(p, 0)
    return Image.frombytes('RGB', (p.width, p.height), p.samples)
for x, n, w in [(2475, 'portada', 1100), (10, 'rey_brujo', 508), (690, 'portadores', 1000), (800, 'torre', 497), (810, 'rivendel', 495), (821, 'gandalf', 1000)]:
    i = im(x); i.thumbnail((w, 2000)); i.save(f'{AQ}/arte/{n}.webp', quality=80)
fondo = im(1067); print('fondo', fondo.size); fondo.save(f'{AQ}/arte/_fondo.png')
im(1063).resize((1270, 18)).save(f'{AQ}/arte/friso.webp', quality=88)
M = Image.open(f'{mods}/Images/httpiimgurcomNZKUDvkjpg.jpg').convert('RGB'); W, H = M.size
Z = {'nw': (.05, 0, .37), 'ne': (.40, 0, .55), 'sw': (.12, .45, .44), 'se': (.50, .45, .50)}
def rec(z, x, y, r, ruta):
    a, b, w = Z[z]; k = W * w / 1900; cx, cy = W * a + x * k, H * b + y * k
    M.crop((round(cx - r), round(cy - r), round(cx + r), round(cy + r))).resize((128, 128), Image.LANCZOS).save(f'{AQ}/{ruta}.webp', quality=86)
for k, z, x, y, r in [('puertos','nw',930,885,60),('comarca','nw',1340,800,58),('angmar','nw',1637,118,60),('gundabad','ne',288,133,62),('rivendel','ne',362,358,62),('moria','ne',432,685,62),
    ('lorien','ne',538,850,62),('dolguldur','ne',868,875,62),('bosque','ne',973,435,62),('erebor','ne',1173,237,62),('valle','ne',1172,478,58),('orthanc','sw',1482,225,62),('helm','sw',1642,480,62),
    ('dolamroth','sw',1812,938,62),('edoras','se',293,445,58),('minastirith','se',612,625,62),('pelargir','se',437,932,58),('morannon','se',1056,425,62),('baraddur','se',1355,413,62),
    ('minasmorgul','se',1024,640,62),('umbar','se',272,1328,62),('lejanoharad','se',1163,1182,60)]: rec(z, x, y, r, f'lugares/{k}')
for k, z, x, y in [('elfos','ne',330,328),('enanos','nw',967,607),('norte','nw',1717,582),('rohan','se',237,271),('gondor','se',310,669),('isengard','ne',209,920),('sauron','se',1144,920),('sureste','se',731,1344)]: rec(z, x, y, 27, f'naciones/{k}')
for i, n in enumerate(['gimli','trancos','pippin','legolas','boromir','merry','aragorn','gandalfB','saruman','brujo','boca','portadores','gollum','gandalf']):
    c = Image.open(f'{AQ}/personajes/a{i:02d}.webp'); w, h = c.size; m = int(w * .115)
    c = c.crop((m, m, w - m, m + int((w - 2 * m) * 1.25))); c.thumbnail((220, 275)); c.save(f'{AQ}/retratos/{n}.webp', quality=84)
# Cuero de la banda y pergamino, separados
w, h = fondo.size; corte = next(y for y in range(60, h) if fondo.getpixel((w // 2, y))[2] > 150)
fondo.crop((0, 0, w, corte - 3)).resize((1600, round((corte - 3) * 1600 / w))).save(f'{AQ}/arte/cuero.webp', quality=85)
fondo.crop((0, corte + 6, w, h)).resize((1600, round((h - corte - 6) * 1600 / w))).save(f'{AQ}/arte/pergamino.webp', quality=80)
c = fondo.crop((0, 0, w, corte - 3)).resize((1600, round((corte - 3) * 1600 / w))); v = c.transpose(Image.FLIP_TOP_BOTTOM); g = Image.new('RGB', (1600, c.height * 12))
for i in range(12): g.paste(v if i % 2 else c, (0, i * c.height))
g.save(f'{AQ}/arte/cuero_grande.webp', quality=78)
im(1063).resize((1270, 18)).rotate(90, expand=True).save(f'{AQ}/arte/friso_v.webp', quality=88)
os.remove(f'{AQ}/arte/_fondo.png'); print('corte', corte)
ojo = Image.open(f'{AQ}/dados/S_O.webp').convert('RGB')
for n in (192, 512): ojo.resize((n, n), Image.LANCZOS).save(f'{AQ}/icono-{n}.png')
