"""Genera la diapositiva 'Referencias' (1920x1080) con la paleta del video CUCEA."""
import sys
from PIL import Image, ImageDraw, ImageFont

NAVY, NAVY2, GOLD, WHITE, MUTED = (9, 35, 68), (20, 52, 94), (244, 165, 34), (255, 255, 255), (190, 204, 224)
F = "/usr/share/fonts/opentype/inter/"
font = lambda n, s: ImageFont.truetype(F + n, s)

REFS = [
    ("Universidad de Guadalajara, Centro Universitario de Ciencias Económico Administrativas. (2026).",
     "Coordinación de Control Escolar CUCEA. https://www.cucea.udg.mx"),
    ("Universidad de Guadalajara. (2026). Coordinación General de Control Escolar:",
     "trámites y servicios escolares. https://www.escolar.udg.mx"),
    ("Universidad de Guadalajara. (2026). SIIAU Escolar — Sistema Integral de Información",
     "y Administración Universitaria. https://siiauescolar.siiau.udg.mx"),
    ("Fiscalía del Estado de Jalisco. (2026). Constancia de extravío de documentos.",
     "https://fiscalia.jalisco.gob.mx"),
]

W, H = 1920, 1080
im = Image.new("RGB", (W, H), NAVY)
d = ImageDraw.Draw(im)
d.ellipse((1560, -420, 2340, 360), fill=NAVY2)                 # círculo decorativo como en el video
d.ellipse((-260, 820, 260, 1340), outline=(40, 72, 115), width=3)
d.rectangle((0, 0, 14, H), fill=GOLD)                           # franja lateral
d.rectangle((0, H - 10, W, H), fill=GOLD)                       # barra inferior
d.text((120, 70), "CUCEA · Reposición de credencial", font=font("Inter-Medium.otf", 30), fill=MUTED)
d.text((120, 150), "Referencias", font=font("Inter-ExtraBold.otf", 96), fill=WHITE)
d.rectangle((124, 280, 284, 288), fill=GOLD)

y = 345
for i, (l1, l2) in enumerate(REFS, 1):
    d.ellipse((120, y, 176, y + 56), fill=GOLD)
    n = str(i); fb = font("Inter-ExtraBold.otf", 30)
    tw = d.textlength(n, font=fb); d.text((148 - tw / 2, y + 9), n, font=fb, fill=NAVY)
    d.text((210, y + 2), l1, font=font("Inter-SemiBold.otf", 32), fill=WHITE)
    d.text((210, y + 46), l2, font=font("Inter-Regular.otf", 30), fill=MUTED)
    y += 150

d.text((120, 990), "CUCEA · Universidad de Guadalajara", font=font("Inter-SemiBold.otf", 30), fill=GOLD)
im.save(sys.argv[1])
