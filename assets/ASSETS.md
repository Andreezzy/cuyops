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

## Cartas nuevas de la v5 (fases A y C)
Mismo Cuy de Guardia de cuerpo entero. Primer prompt: el prefijo común + *"Full body character: a cute chubby Peruvian guinea pig mascot with brown and white patches, wearing black headphones with a microphone and a small pager on its belt."* Los siguientes, en el mismo chat: *"Generate a new image in exactly the same style with the same guinea pig mascot (full body, headphones, pager, compact square composition, solid flat magenta background #FF00FF, no text). Pose: …"*. Pedir *compact square composition* evita que el objeto ocupe todo y el cuy quede diminuto.

| Archivo final | Pose |
|---|---|
| `carta-secretsmanager.webp` | Holds a small locked steel safe box with a golden key in the keyhole, a small circular arrow floating above the safe. |
| `carta-shield.webp` | Holds up a huge glowing golden round shield, many tiny red arrows bounce off it. |
| `carta-inspector.webp` | Wears a white lab coat and points a scanner with a green beam at a small server box where a tiny bug is found. |
| `carta-awsconfig.webp` | Holds a clipboard with green check marks and one red cross, next to an old camera on a tripod taking a snapshot of a big gear. |
| `carta-backup.webp` | Pushes a hand truck carrying a stack of identical blue storage boxes, a circular arrow above. |
| `carta-ssm.webp` | Points a glowing retro remote control at a small server tower a few steps away, a dotted sparkle line and no cables. |
| `carta-vpc-endpoint.webp` | Miner helmet with a lamp, holds a short metal pipe like a mini tunnel under one arm, a small blue bucket at its feet. |
| `carta-aurora.webp` | Stands next to a glowing database cylinder with green and purple northern lights above and three tiny copies around. |
| `carta-opensearch.webp` | Stands on a pile of documents looking through binoculars, a yellow spotlight searching the papers. |
| `carta-ses.webp` | Pulls the lever of a retro letter-sending machine, three envelopes with tiny wings fly out. |
| `carta-bedrock.webp` | Small purple wizard hat, holds a glowing crystal ball with a tiny brain shape inside. |
| `carta-eks.webp` | Sailor cap, guides a stack of three colorful shipping containers like a dock captain. |
| `carta-compute-optimizer.webp` | A tailor measuring a small server box with a yellow tape measure, big scissors in the other paw. |
| `carta-securityhub.webp` | Sits in a swivel chair in front of three little monitors with green and red dots, holding a round radar screen. |

## Jefes nuevos (v5)
Prefijo: el general de pixel art más *"Bold, simple pixel art boss icon readable at 64x64 pixels, few large shapes, thick dark outline"* y *"no text, no letters, no numbers"*.

| Archivo final | Sujeto |
|---|---|
| `jefe-savings_vencido.webp` | An angry green price tag monster with sharp teeth and a torn discount coupon in its claws, a few gold coins flying away from it. |
| `jefe-ceo_blog.webp` | A pompous boss character made of a giant folded newspaper with an excited face, wearing a red necktie, holding a megaphone, with three small boxes floating around its head. |
| `jefe-mundo_reves.webp` | A dizzy upside-down server tower monster with swirly spiral eyes and a goofy wobbly smile, standing on its head, with two big curved arrows circling around it. |

## Retratos del Equipo (v5, Fase B)
Cada personaje es un cuy distinto (pelaje y atuendo propios), en primer plano de cabeza y hombros. Prefijo:

> Generate a new image in exactly the same style (pixel art, 16-bit, crisp pixels, 1-pixel dark outline, solid flat magenta background #FF00FF, head and shoulders portrait, no text).

| Archivo final | Prompt (después del prefijo) |
|---|---|
| `equipo-becaria.webp` | A cute chubby guinea pig with cream and light brown fur: a young eager intern with big round glasses and a lanyard ID badge, hugging a stack of books, excited sparkling eyes. |
| `equipo-finops.webp` | A cute chubby guinea pig with gray and white fur: a meticulous finance analyst wearing a green visor cap and a white shirt, holding a small calculator in one paw and a coffee mug in the other, focused satisfied expression. |
| `equipo-ingeniero_3am.webp` | A cute chubby guinea pig with black and white fur: a tired night-shift engineer wearing a dark hoodie, with dark circles under the eyes and messy fur, holding a huge coffee cup, the face lit by a blue laptop glow, determined half-smile. |
| `equipo-minimalista.webp` | A cute chubby guinea pig with pure white fur: a calm elegant architect wearing a black turtleneck and thin round black glasses, holding a single small white cube in one paw, serene confident expression, very clean simple design. |
| `equipo-microservicios.webp` | A cute chubby guinea pig with orange and white fur: an enthusiastic developer wearing a colorful t-shirt covered in many tiny boxes, juggling several small colorful cubes above its head, huge excited grin. |
| `equipo-pasante_root.webp` | A cute chubby guinea pig with tan and brown fur: a nervous young intern wearing a backwards cap, proudly holding up a giant shiny golden key, one sweat drop on the forehead, mischievous grin. |
| `equipo-paranoica.webp` | A cute chubby guinea pig with dark brown fur: a very cautious security specialist wearing a shiny silver helmet and a dark blue jacket, holding a big padlock close to its chest, narrowed suspicious eyes looking to the side. |
| `equipo-no_documenta.webp` | A cute chubby guinea pig with long shaggy gray fur: a laid-back senior developer with headphones around the neck and a scruffy beard, wearing a flannel shirt, several blank yellow sticky notes stuck on its fur, eyes half closed with a smug relaxed smile. |
| `equipo-cuy_produccion.webp` | A cute chubby guinea pig with brown and white patched fur: a battle-hardened veteran wearing a scratched yellow hard hat covered in small colorful stickers, a red bandana around the neck and a tiny scar over one eye, arms crossed, proud calm smile. |
| `equipo-consultor.webp` | A cute chubby guinea pig with sleek golden fur: a fancy expensive consultant in a sharp navy suit with a red tie and a golden pocket square, holding a small presentation clicker, slick confident smile, one eyebrow raised. |

**Descarga desde Gemini:** el botón «Download» del menú en el chat a veces solo abre el editor. Lo fiable es abrir la imagen en el editor, esperar unos 5 segundos y usar «⋯ → Download».

**Estado:** 52 assets generados (25 anteriores, 10 retratos del Equipo, 3 jefes nuevos y 14 cartas nuevas). Todas las cartas del juego tienen arte propio o el de su capa. Antes: 25 assets generados (15 iniciales + 10 de cartas: carta-ec2-t/m/c/r/i/g, carta-glacier, carta-macie, carta-codedeploy, carta-rds-proxy) y procesados en `public/assets/`. Los íconos por servicio quedan pendientes de decisión (ver `docs/rediseno-visual.md`).

## Créditos
Assets generados con IA (Google Gemini) para este proyecto. Este proyecto no está afiliado a Amazon Web Services.
