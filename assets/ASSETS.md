# Assets: guía de estilo y prompts

Las imágenes se generan con Gemini (Nano Banana) y se procesan con `scripts/procesar_assets.py`:
1. Se quita el fondo magenta por color.
2. Se reduce la imagen a la cuadrícula real de pixeles (vecino más cercano).
3. Se exporta en WebP a `public/assets/`.

Los originales van en `assets/raw/`, que está fuera de git.

## Guía de estilo
- **Estilo:** pixel art de videojuego retro (16 bits), pixeles nítidos sin antialiasing, contorno oscuro de 1 px, sombreado con pocos tonos. **Sin texto, sin marcas de agua y sin logos.**
- **Fondo:** siempre **magenta sólido #FF00FF**, plano y sin sombras ni degradados, para quitarlo por color.
- **Paleta base:**
  - azul noche #0B1020 y #1B2A4A;
  - verde fósforo #3DDC97;
  - ámbar #FFB547;
  - rojo alarma #FF5D6C;
  - crema #F4E9D8;
  - marrones del cuy #8B5A2B, #C68642 y #F1D3B3.
- **Mascota, el Cuy de Guardia:** un cuy peruano regordete y tierno, con manchas marrón y blanco. Lleva audífonos negros con micrófono y un pager en la cintura. Es expresivo y de ojos grandes.
- **Prohibido:** logos oficiales de AWS y personajes o arte de otros juegos.

## Prefijo común (va al inicio de cada prompt)
> Pixel art game sprite, 16-bit retro style, crisp hard-edged pixels, no anti-aliasing, 1-pixel dark outline, limited palette, centered subject, solid flat magenta background #FF00FF filling the whole canvas, no text, no watermark, no logos.

## Lista priorizada

| # | Archivo final | Prompt (después del prefijo) |
|---|---|---|
| 1 | `cuy-normal.webp` | A cute chubby Peruvian guinea pig mascot with brown and white patches, wearing black headphones with a microphone and a small pager clipped to its belt, standing, friendly confident expression, full body. |
| 2 | `cuy-feliz.webp` | The same guinea pig mascot, jumping with joy, arms up, big smile, small sparkles. |
| 3 | `cuy-panico.webp` | The same guinea pig mascot, panicking, eyes wide, sweat drops, holding its headphones, red alarm light glow. |
| 4 | `cuy-dormido.webp` | The same guinea pig mascot, sleeping sitting down, "zzz" bubble drawn as pixel shapes (no letters), relaxed. |
| 5 | `cuy-casco.webp` | The same guinea pig mascot, wearing a yellow hard hat and holding a flashlight, determined expression, ready for an emergency. |
| 6 | `carta-borde.webp` | The same guinea pig mascot as a doorman at a glowing gate, holding a lantern, welcoming arrows of light. |
| 7 | `carta-computo.webp` | The same guinea pig mascot running inside a hamster wheel that powers glowing gears and a small server rack. |
| 8 | `carta-datos.webp` | The same guinea pig mascot as an archivist pulling a drawer from a tall filing cabinet full of glowing cubes. |
| 9 | `carta-integracion.webp` | The same guinea pig mascot as a mail carrier with a bag of envelopes, envelopes flying in a queue line. |
| 10 | `carta-seguridad.webp` | The same guinea pig mascot as a guard with a round shield with a keyhole symbol, standing firm. |
| 11 | `jefe-black_friday.webp` | A giant wave of tiny shopping bags and shopping carts crashing, chaotic sale frenzy. |
| 12 | `jefe-factura.webp` | A huge long paper invoice receipt unrolling with an angry face, coins flying away. |
| 13 | `jefe-falla_az.webp` | A server building split in three blocks, one block cracked and sparking, lightning. |
| 14 | `jefe-auditoria.webp` | A stern inspector magnifying glass with a clipboard checklist, red and green marks. |
| 15 | `jefe-region_caida.webp` | A small island with server towers sinking into the sea under a volcano eruption. |

**Nota para los jefes:** con prompts detallados Gemini genera escenas que se vuelven ruido a 64 px. Lo que funcionó fue pedir *"bold, simple pixel art boss icon readable at 64x64 pixels, few large shapes, thick dark outline"* con un solo sujeto. Por ejemplo, Black Friday quedó como "una bolsa de compras monstruo enojada con etiqueta de precio, rodeada de tres carritos".

**Estado:** 25 assets generados (15 iniciales + 10 de cartas: carta-ec2-t/m/c/r/i/g, carta-glacier, carta-macie, carta-codedeploy, carta-rds-proxy) y procesados en `public/assets/`. Los íconos por servicio quedan pendientes de decisión (ver `docs/rediseno-visual.md`).

## Créditos
Assets generados con IA (Google Gemini) para este proyecto. Este proyecto no está afiliado a Amazon Web Services.
