# Propuesta: rediseño visual y flujo de selección de contratos (fase 3)

> **Estado:** propuesta, pendiente de aprobación. Todavía no hay código ni assets nuevos.

## 1. Dirección de arte: pixel art propio, no un clon

Queremos lo que hace atractivo al género: pixel art, colores saturados sobre fondo oscuro, cartas con personalidad, números que "explotan" y una mascota. Pero **no podemos copiar la apariencia de Balatro**. Hay tres razones:
- `CLAUDE.md` lo prohíbe explícitamente ("no imitar arte de otros juegos, ni su nombre").
- Las bases del hackathon exigen contenido original y sin infringir derechos de terceros. Arriesgarse puede descalificarnos.
- Los jurados valoran la **Innovación (25 %)**, y una copia evidente resta puntos.

**Qué sí tomamos (convenciones del género):** el estilo pixel art, un efecto de monitor CRT, cartas que se inclinan y rebotan, contadores grandes, una pantalla para elegir el siguiente desafío y una mascota.

**Qué no tomamos:** el bufón ni el arte de sus cartas, su paleta y su tipografía, su disposición exacta de pantallas y sus nombres ("ciega", "comodín", etc.).

### Identidad propuesta: "Terminal de guardia"
- **Ambiente:** el turno de noche en un centro de operaciones. Un monitor CRT con líneas de barrido, verde fósforo y ámbar sobre azul noche, y alarmas en rojo.
- **Toque andino:** bordes de las cartas con patrones geométricos inspirados en textiles peruanos, en pixel art. Nos da una identidad propia y conecta con la mascota.
- **Tipografía pixel con licencia libre (OFL):** *Pixelify Sans* para títulos y *Silkscreen* o *VT323* para los números. Las versiones se verifican antes de instalarlas.
- **Animaciones:** las cartas se mueven en cuadros de pixel art, los números saltan, la pantalla tiembla en un colapso y hay confeti de pixeles al cumplir un contrato.

## 2. Mascota: el Cuy de Guardia 🐹
Un cuy ingeniero de guardia, con audífonos y un pager. Aparece en tres lugares:
- **Pantalla de inicio y logo.**
- **Reacciones durante la simulación:** feliz con ganancia, en pánico con colapso, dormido con capacidad ociosa, con casco en un incidente.
- **En las cartas:** cada capa tiene su ilustración del cuy, que se reutiliza en todas las cartas de esa capa:
  - Borde: cuy portero con linterna.
  - Cómputo: cuy en una rueda que mueve engranajes.
  - Datos: cuy archivista con cajones.
  - Integración: cuy cartero con sobres.
  - Seguridad: cuy guardia con escudo.

  Así basta con 5 ilustraciones de carta en lugar de 26, como recomienda `CLAUDE.md`.

## 3. Íconos oficiales de AWS: recomiendo no usarlos dentro del juego
Revisé la página de los AWS Architecture Icons y las *Trademark Guidelines* de AWS (actualizadas el 5 nov 2026):
- **Lo que está permitido:** AWS permite usar los íconos para crear **diagramas de arquitectura** y en materiales como presentaciones, whitepapers y pósteres.
- **Lo que no:** las guías de marca prohíben alterar los logos e imitar el "look and feel" de AWS, y mencionan explícitamente los íconos de producto. También prohíben sugerir patrocinio o afiliación. Fuera de las licencias que contemplan, exigen permiso escrito. Para terceros, el uso legítimo es **texto plano, sin logos**.
- **Riesgo:** un juego que usa esos íconos como arte de sus cartas queda fuera del uso permitido y aparenta ser un producto de AWS.

**Propuesta:**
- **Dentro del juego:** el nombre del servicio en texto ("Lambda", "S3") e íconos pixel propios por capa, con el cuy.
- **En el README, el diagrama de arquitectura y el video:** sí usamos los íconos oficiales, que es justo el uso permitido.
- Mantener el aviso de "no afiliado a AWS".

## 4. Flujo nuevo: elegir el contrato antes de cada ronda
Hoy el contrato aparece directamente. Propongo agregar una pantalla de **"Tablero de guardia"** al inicio de cada contrato:

```
Inicio (mazo) → Tablero de guardia del acto → Contrato → Revisión → Tienda → Tablero de guardia → …
```

La pantalla muestra el acto entero como **3 tickets de guardia**: Contrato 1, Contrato 2 e Incidente. El incidente se ve desde el principio con su regla.
- **Contratos 1 y 2:**
  - Ofrecen **2 clientes a elegir**, cada uno con sus requisitos, curva de demanda, pago y meta. Eso añade una decisión estratégica: ¿cuál le conviene a mi mazo?
  - Se pueden **delegar** (saltar) a cambio de un **bono**: una mejora gratis, créditos o una buena práctica temporal. Así hay riesgo contra recompensa: te saltas la ganancia y llegas al incidente con un mazo menos preparado.
- **Incidente:** no se puede saltar.

Esto da variedad, decisiones y anticipación, y se diferencia de Balatro porque eliges el cliente y no solo si juegas o saltas.

## 5. Flujo de assets con Gemini ("Nano Banana")
Yo no tengo acceso a Gemini desde aquí y `CLAUDE.md` indica que ustedes generan las imágenes. Propongo esta división del trabajo:
1. **Yo:** escribo `assets/ASSETS.md` con la guía de estilo (paleta exacta en hex, resolución base, estilo), una lista priorizada y **un prompt listo para pegar** por asset. Cada prompt pide fondo de **color sólido magenta #FF00FF**.
2. **Ustedes:** generan las imágenes en Gemini y las guardan en `assets/raw/` con el nombre indicado.
3. **Yo:** escribo un script `scripts/procesar_assets.py` con Pillow (versión verificada) que:
   - quita el fondo por color (*chroma key*). Para pixel art es mejor que la IA o que la herramienta de macOS porque no deja bordes difuminados;
   - reduce la imagen a la cuadrícula de pixeles real con vecino más cercano, para que los pixeles queden nítidos;
   - limita la paleta de colores y exporta **WebP** a `public/assets/`.

   Como alternativa para imágenes que no sean pixel art, macOS trae "Quitar fondo" en Vista Previa y Atajos, o se puede usar `rembg`.
4. **El juego** carga cada asset por nombre de archivo. Si todavía no existe, usa un placeholder en CSS. Así nunca se rompe.

**Lista mínima de assets, por prioridad:**

| # | Asset | Archivo |
|---|---|---|
| 1 | Logo con el cuy | `logo.webp` |
| 2 | Cuy: 5 expresiones (normal, feliz, pánico, dormido, casco) | `cuy-*.webp` |
| 3 | Ilustración de carta por capa (5) | `carta-borde.webp`, … |
| 4 | Marco y reverso de carta | `marco-carta.webp`, `reverso.webp` |
| 5 | Fondo de "sala de operaciones" | `fondo.webp` |
| 6 | Íconos de los 5 jefes | `jefe-*.webp` |
| 7 | Íconos pixel de los 6 pilares | `pilar-*.webp` |

Si el tiempo apremia, lo mínimo son los ítems 1 a 3.

## 6. Orden de implementación (tras aprobar)
1. Tema pixel en CSS con fuentes pixel, paleta, efecto CRT y bordes pixelados. Se nota de inmediato, aun sin assets.
2. Pantalla de Tablero de guardia, con la elección entre 2 clientes y la opción de delegar.
3. `assets/ASSETS.md` con los prompts y el script de procesamiento.
4. Integración de los assets a medida que ustedes los generen.
