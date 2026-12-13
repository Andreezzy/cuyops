"""Procesa assets generados con Gemini (pixel art sobre fondo magenta).

1. Quita el fondo magenta por color (chroma key) a resolución completa.
2. Reduce a una cuadrícula de pixeles real promediando cada celda (sin mezclar el fondo).
3. Deja el alfa binario (pixeles nítidos) y limpia el ruido JPEG con una paleta acotada.
4. Recorta al contenido, centra en un lienzo cuadrado y exporta WebP sin pérdida.

Uso:
  .venv/bin/python scripts/procesar_assets.py            # procesa todo assets/raw/*
  .venv/bin/python scripts/procesar_assets.py cuy-normal # solo uno (por nombre base)
"""

from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "assets" / "raw"
OUT = ROOT / "public" / "assets"

# Tamaño (en pixeles de pixel art) del lado mayor según el prefijo del archivo.
SIZES = {"cuy": 96, "carta": 96, "jefe": 64, "equipo": 64, "logo": 160, "icono": 32, "pilar": 32}
DEFAULT_SIZE = 96
PALETTE_COLORS = 32


def is_key(r: int, g: int, b: int) -> bool:
    """Magenta y sus bordes contaminados por la compresión JPEG."""
    return r > 150 and b > 150 and g < 110 and abs(r - b) < 90


def process(src: Path) -> Path:
    name = src.stem
    target = next((v for k, v in SIZES.items() if name.startswith(k)), DEFAULT_SIZE)

    img = Image.open(src).convert("RGBA")
    px = img.load()
    w, h = img.size
    for y in range(h):
        for x in range(w):
            r, g, b, _ = px[x, y]
            if is_key(r, g, b):
                px[x, y] = (0, 0, 0, 0)

    # Recorte al contenido antes de reducir (aprovecha toda la cuadrícula).
    bbox = img.getbbox()
    if bbox:
        img = img.crop(bbox)
    w, h = img.size
    scale = target / max(w, h)
    small_size = (max(1, round(w * scale)), max(1, round(h * scale)))

    # Promedio premultiplicado: el fondo transparente no tiñe los bordes.
    small = img.convert("RGBa").resize(small_size, Image.Resampling.BOX).convert("RGBA")

    # Alfa binario y paleta acotada.
    alpha = small.getchannel("A").point(lambda a: 255 if a >= 140 else 0)
    rgb = small.convert("RGB").quantize(colors=PALETTE_COLORS, method=Image.Quantize.MEDIANCUT).convert("RGB")
    result = rgb.copy()
    result.putalpha(alpha)

    # Lienzo cuadrado con 2 px de margen.
    side = max(result.size) + 4
    canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    canvas.paste(result, ((side - result.width) // 2, (side - result.height) // 2), result)

    OUT.mkdir(parents=True, exist_ok=True)
    dest = OUT / f"{name}.webp"
    canvas.save(dest, "WEBP", lossless=True)
    return dest


def main() -> None:
    only = set(sys.argv[1:])
    files = sorted(p for p in RAW.glob("*") if p.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp"})
    for src in files:
        if only and src.stem not in only:
            continue
        dest = process(src)
        print(f"{src.name} -> {dest.relative_to(ROOT)} ({Image.open(dest).size[0]} px)")


if __name__ == "__main__":
    main()
