# Registro de decisiones

## 2026-12-12 · Fase 1 (MVP web offline)

- **Stack aprobado:** React 19.3, Vite 8.4 + @vitejs/plugin-react 6.3, TypeScript 7.0 (`strict`), Zustand 5.1, motion 15 (`motion/react`). Versiones verificadas con `npm view` ese día.
- **Sin pruebas automatizadas por ahora** (decisión del equipo: es un MVP). La simulación se verifica a mano con el ejemplo de `docs/diseno-juego.md`: serverless = $847,5 y EC2 = $260,5 (ambos coinciden).
- **Dependencias y por qué:**
  - `zustand`: store mínimo; solo envuelve al motor. Persiste la partida en `localStorage` para no perderla al recargar.
  - `motion`: animaciones (cartas, contadores, simulación de días).
  - `oxlint` y `prettier`: lint y formato; oxlint viene en la plantilla oficial y soporta TypeScript 7.
- **Primer contrato siempre cumplible:** el cliente del contrato 1 se elige entre los que el mazo inicial puede satisfacer.
- **Metas calibradas con un bot miope** (planifica solo el día siguiente y compra al azar): llega en general al acto 2–3. Un humano que planifica debería ganar más seguido. Pendiente: balance con partidas reales.
- **Solo web por ahora:** despliegue, Cognito, ranking (API Gateway + Lambda + DynamoDB) y Bedrock quedan para la fase de backend.

## 2026-12-12 · Fase 3 (rediseño visual)

- **Estilo:** pixel art inspirado en el género (CRT, números grandes, cartas que flotan), con assets 100 % propios y el **Cuy de Guardia** como mascota. Decisión del equipo: el estilo pixel no es exclusivo de ningún juego. Lo que no copiamos son los assets, el nombre ni la presentación concreta de otro juego.
- **Imágenes:** a pedido del equipo, Claude las genera con Gemini (Nano Banana) desde el navegador y las procesa con `scripts/procesar_assets.py` (Pillow 13: chroma key magenta, reducción a la cuadrícula de pixeles y WebP). Esto reemplaza lo que decía `CLAUDE.md` ("tú no generas las imágenes").
- **Íconos oficiales de AWS:** no se usan dentro del juego, porque las guías de marca de AWS prohíben alterarlos e imitar el look and feel de sus productos. Sí se usarán en el diagrama de arquitectura del README y del video, que es el uso permitido.
- **Fuentes:** `@fontsource/pixelify-sans` 5.3.1 para los títulos y `@fontsource/vt323` 5.3.1 para el texto y los números. Pixelify se lee mal en tamaños chicos (la "C" parece "O" y el "3" parece "8").
- **Tablero de guardia:** antes de cada contrato se elige entre 2 clientes o se delega a cambio de un bono (créditos, una mejora o una carta). El incidente no se puede delegar.
- **URL de inicio directo:** `?semilla=DEMO&mazo=corporativo&contrato=0` inicia una partida. Sirve para compartir semillas y para grabar el video.

## 2026-12-12 · v3: caja única, condiciones y cartas nuevas

- **Caja única con quiebra** (decisión del equipo). La ganancia entra a la caja, la tienda cobra de la caja y, si queda en negativo al cerrar un contrato, la empresa quiebra. El puntaje final es el valor de la empresa. Detalle en `docs/diseno-juego.md` §6.
- **11 condiciones del cliente**, una por contrato normal (60 % en el acto 1, siempre desde el acto 2; nunca en el primer contrato).
- **6 cartas nuevas:** EC2 t y EC2 c (la EC2 original pasa a llamarse EC2 m), S3 Glacier, RDS Proxy, Macie y CodeDeploy.
- **Mano inicial garantizada:** cada contrato reparte al menos una carta de cada capa obligatoria; en apps dinámicas, una base de datos real (no solo S3). Sin esto, un mal robo llevaba a quebrar en el primer contrato.
- **Fintech** suma API Gateway, porque tenía una sola carta de Entrada.
- **Dificultad por mazo** medida con un bot miope (200 partidas por mazo): Startup gana el 50 % (Fácil), Corporativo el 15 % (Normal) y Fintech el 5 % (Difícil). Las quiebras quedaron en 1–4 %.
- **El cuy** solo reacciona y avisa de errores fatales. Los consejos de estrategia cuestan $25 (×acto) con «Llamar a soporte», gratis con *Soporte Business*.

- **Familias de EC2:** t, m, c, r, i y g, cada una con una mecánica propia. Se agregan el requisito «IA» (solo lo cumple EC2 g) y el cliente *Editor de fotos con IA*. Se dejaron fuera Mac, HPC y FPGA porque no aportan una mecánica distinta.
- **Arte propio** para 10 cartas: los 6 tipos de EC2, Glacier, Macie, CodeDeploy y RDS Proxy. Si falta la imagen de una carta, se usa la de su capa.
- **Balance tras agregarlas (bot, 200 partidas por mazo):** Startup gana el 47 %, Corporativo el 20 % y Fintech el 2,5 %.

## 2026-12-13 · v5 (Fase A implementada)

- **Los servicios son reales, el mundo es una caricatura.** Los eventos y jefes pueden ser ficción si se marcan como tal y dejan una lección real. Se actualizó `.claude/rules/contenido-y-aws.md`.
- **Configuraciones por carta** (backup, Multi-AZ, versionado, rotación…) como tercera línea de progresión. Cada evento sorpresa tiene una configuración o carta que lo anula. Detalle en `docs/diseno-juego.md` §8.
- **Corrección técnica:** el material de una clave KMS no sale del servicio, así que "se filtró la clave KMS" no es un evento correcto. Lo que se filtra son los secretos (Secrets Manager); la rotación de KMS se pide en una auditoría.
- **Compute Savings Plans sigue siendo global:** en AWS el compromiso es por cuenta, así que no se volvió una configuración por carta.
- **Oferta segura en el Tablero de guardia:** una oferta, y el cliente del jefe, siempre se pueden atender con el mazo actual. Con el mazo inicial clásico, sin esto la mitad de las partidas morían en el contrato 2.
- **Factura sorpresa pasa al acto 2:** en el acto 1 todos tienen costos fijos y no había defensa posible.
- **Balance v5** (bot miope, 300 partidas por mazo): Startup 11 %, Corporativo 11 %, Fintech 3 %. El ejemplo de referencia queda en $611,6 (serverless) y $171,1 (EC2).

## 2026-12-13 · v5 Fase B: el Equipo

- **El Equipo como comodines:** 5 puestos, 10 personajes ficticios, 1 oferta por tienda. Las buenas prácticas se quedan como mejoras globales permanentes.
- **Metas exponenciales recalibradas** para compensar los multiplicadores del Equipo. Bot: Startup 22 %, Corporativo 19 %, Fintech 6 %.
- **Retratos propios** del Equipo generados con Gemini: un cuy distinto por personaje (pelaje y atuendo), a 64 px.

## 2026-12-13 · v5 Fase C: cartas con mecánica propia

- **Aurora, OpenSearch, SES, Bedrock, EKS, Compute Optimizer y Security Hub.** Los requisitos ahora admiten alternativas: «relacional» se cumple con RDS o Aurora, e «IA» con EC2 g o Bedrock.
- **Bedrock no tiene capacidad propia:** es una API que llama tu cómputo. Así se enseña que la IA generativa administrada no reemplaza a la aplicación.
- **SES empieza en sandbox,** como en AWS: salir requiere la configuración *Acceso a producción*, que en la vida real es un caso de soporte.

## 2026-12-13 · Tutorial: consejos del cuy

- **Consejos en contexto en vez de un tutorial guionado.** El cuy explica cada concepto (Tablero, armar la arquitectura, pronóstico, despliegue, cálculo del día, evento sorpresa, aviso de CloudWatch o GuardDuty, segundo despliegue, escalar el SLA, revisión, tienda, Equipo, deuda y jefe) la primera vez que aparece, en cualquier partida, y resalta esa parte de la pantalla. Cada consejo se muestra una sola vez y se guarda en `localStorage` (`cuyops-tutorial`).
- **Botón «Tutorial» en la portada:** reinicia los consejos y empieza la semilla `TUTO0` con el mazo Corporativo. El primer cliente trae un DROP TABLE el día 3 (su RDS con PITR lo defiende y CloudWatch lo avisa) y un phishing el día 5 (golpea si IAM no tiene MFA).
- **Casilla «Consejos del cuy»** para activarlos o desactivarlos, y botón «Saltar consejos» en cada globo.
- **Arreglo:** el botón Desplegar queda fijo al fondo del panel de pronóstico; en pantallas de 728 px de alto quedaba cortado.

## 2026-12-13 · Tipos de EC2 desbloqueables

- **Problema (prueba de juego):** el tipo de instancia era una configuración permanente de la carta. Una EC2 pasada a tipo c quedaba cara para siempre, aunque el siguiente cliente fuera chico.
- **Cambio:** comprar un tipo (t, c, r, i o g) lo **desbloquea para todas las EC2**. En el tablero, cada EC2 tiene un botón para recorrer m y los tipos desbloqueados, y el mazo recuerda la última elección. El tipo ya no ocupa una de las 2 ranuras de configuración.
- **Exactitud:** en AWS el tipo de instancia se elige según la carga y se puede cambiar deteniendo e iniciando la instancia.
- **Partidas guardadas (v6 → v7):** los tipos que ya estaban puestos en una carta quedan desbloqueados.
- **Spot y Multi-AZ también se desbloquean** (13 dic, tras la prueba de juego). Comprarlos los habilita para todas las cartas compatibles: Spot para EC2; Multi-AZ para EC2, RDS y ElastiCache. Cada carta del tablero los activa o desactiva con un botón y el mazo recuerda la elección. Multi-AZ cobra $6/día solo cuando está activo. No ocupan ranura. El costo que muestra la carta refleja Spot (−70 %) y Multi-AZ. Las partidas v6 y v7 se migran: lo que ya estaba puesto en una carta queda desbloqueado.

## 2026-12-13 · Sonido

- **Efectos sintetizados con WebAudio**, estilo chiptune (`src/ui/sound.ts`): sin archivos de audio, sin dependencias y sin licencias que revisar. Suenan los clics, colocar y quitar cartas, desplegar, cada día de la simulación (moneda, pérdida, colapso, alarma de evento o escudo si lo defendiste), cumplir o fallar un contrato, comprar, contratar Equipo, victoria, derrota y cada consejo del cuy.
- **Botón de silencio** en la barra superior («♪ Sí / ♪ No») y casilla «Sonido» en la portada; se guarda en `localStorage` (`cuyops-sonido`). El contexto de audio se crea con el primer clic, como exigen los navegadores.

## 2026-12-13 · Manual de cartas y portada en dos columnas (PR #1, Noe)

- **Manual de Guardia:** catálogo de los servicios, el Equipo, la deuda técnica, los jefes y las buenas prácticas, con un visor 3D y una mesa para probar configuraciones. Se abre desde la portada o desde la barra superior durante una partida, sin perderla.
- **Una sola fuente de verdad:** el manual toma nombres, efectos, costos y configuraciones de `src/content/`. Los precios por acto usan `priceForAct` (la misma fórmula del motor) y la mesa usa `configBlocker`, las mismas reglas de ranuras que el juego. Las tablas de qué carta defiende cada evento (`src/content/catalog.ts`) replican los matices de `src/engine/incidents.ts` (defiende, solo atenúa o defiende con una condición): si cambia el motor, hay que actualizarlas.
- **Portada en dos columnas** que entra sin scroll a 1268×728; si la ventana es más baja, se desplaza en vez de cortarse.

## 2026-12-13 · Ajustes de EC2 y mazos tras la prueba de juego

- **El tipo t está disponible desde el inicio** (13 dic, prueba de juego: «tengo EC2 m y no puedo bajarle»). Toda EC2 del tablero muestra el botón «m ⇄» desde el primer contrato para bajar a la instancia barata; en la tienda solo se desbloquean los tipos potentes (c, r, i, g). Un consejo del cuy señala el botón la primera vez.
- **Mazos iniciales con EC2 t** (13 dic, prueba de juego: «¿no deberíamos comenzar con el tipo t?»). En el acto 1 la demanda ronda 50k por día y dos EC2 m (200k) era pagar de más. Startup empieza con 2 EC2 t; Corporativo y Fintech, con 1 EC2 m y 1 EC2 t. Para compensar, la meta del acto 1 sube a 0,8 / 0,95 / 1,4. Bot (300 partidas): Startup 20 %, Corporativo 20 %, Fintech 2 %.
- **Todos los mazos empiezan con la misma arquitectura base** (13 dic, prueba de juego: el mazo no debe decidir qué instancias «puedes pagar»). Todos traen ALB, 2 EC2 t, RDS, S3, SQS, IAM y CloudWatch, sin configuraciones; lo que se mejora se compra en la tienda. El mazo solo cambia la caja y una ventaja:
  - Startup: $100 y Créditos de startup.
  - Corporativo: $150 y +1 cupo de Seguridad.
  - Fintech: $120 y pago ×1,3, con cumplimiento obligatorio desde el acto 2.
  - Bot (300 partidas): Corporativo 20 % (Fácil), Startup 17 % (Normal), Fintech 3 % (Difícil).
  - En el tutorial, el DROP TABLE del día 3 ahora golpea (la RDS ya no trae PITR) y la revisión enseña la defensa.
- **Configurar antes de colocar** (13 dic, prueba de juego: «hago clic y luego edito en el tablero; debería ser antes, por pasos»). Al hacer clic en una carta de la mano que tiene algo que elegir se abre un panel con pasos: 1) tipo de instancia (EC2; los bloqueados en gris), 2) opciones desbloqueadas (Spot, Multi-AZ) y un resumen con la capacidad y el costo que tendrá; se confirma con «Colocar en el tablero». Las cartas sin opciones se colocan con un clic. Antes de desplegar, tocar la carta en el tablero abre el mismo panel. Se quitaron los botones pequeños del tablero.
- **Barra superior en una línea:** con el botón «Cartas» del manual la barra se partía en dos a 1268 px; se compactaron separaciones y casillas vacías.
- **La Entrada deja de ser obligatoria** (13 dic, prueba de juego: «una EC2 sirve sola, ¿por qué siempre hace falta Entrada?»). En AWS una EC2 con IP pública, un sitio en S3 o una Lambda con URL atienden directo a internet. Ahora solo Cómputo y Datos son obligatorias (en sitios estáticos, solo Datos). Sin Entrada hay consecuencias:
  - cuenta un solo servidor, porque no hay balanceador;
  - WAF no tiene dónde asociarse;
  - un pico sin throttling ni cola colapsa;
  - la revisión lo explica con la nota «Servidor expuesto directo a internet».
  - El bot miope baja (Startup 12 %, Corporativo 17 %, Fintech 1 %) porque se ahorra el ALB y después no puede escalar; una persona aprende de la nota.
- **Textos de cartas sin ayudas:** el efecto dice qué hace el servicio en el juego, con números, sin «Cumple «x»», «Anula «evento»» ni advertencias. El concepto da un dato real de AWS que no repite el efecto. Qué servicio cumple cada requisito se ve en la lista de requisitos del contrato.
- **El cliente pide necesidades, no servicios** (13 dic, prueba de juego: «el juego es libre, ¿por qué pides algo específico?»). El panel del contrato ya no muestra las capas ni «Relacional · RDS o Aurora». Cada requisito se describe en palabras del cliente («datos con relaciones entre sí y transacciones (SQL)») con su ✓/✗, y las 15 descripciones de clientes pasan a ser encargos que dejan entrever esas necesidades. Qué servicio cumple cada requisito solo lo revela «Llamar a soporte». «Pago $1 / mil» pasa a «Tarifa: $1 por cada mil solicitudes atendidas».
- **Sin «Contra:» en condiciones y jefes** (13 dic). Las condiciones del cliente y los jefes solo describen el problema: se quitó el «Contra: …» del Tablero, el contrato, la tienda y la pestaña Jefes del manual, y se reescribieron las reglas que traían la solución dentro (por ejemplo «DynamoDB rinde al 40 % (salvo con claves con sufijo…)» pasa a «Casi todas las solicitudes van a la misma clave: DynamoDB rinde al 40 %»). Las contramedidas solo las revela «Llamar a soporte», igual que los servicios de cada requisito. Las fichas de servicios del manual siguen mostrando qué defiende cada carta, porque son material de consulta.
- **Clases para más servicios** (13 dic, prueba de juego: «¿por qué solo EC2 tiene clases?»). El sistema de tipos de EC2 se generalizó: se eligen al colocar la carta, la clase económica viene gratis y el resto se desbloquea en la tienda.
  - **S3:** guardar cuesta $0,10 y servir $0,01 por mil. Standard es la base; Intelligent-Tiering viene gratis ($1/día de monitoreo, guardar ×0,6). En la tienda: Standard-IA (guardar ×0,4, leer ×2,5), One Zone-IA (guardar ×0,3, leer ×2, cae con su zona) y Glacier (guardar ×0,1; un sitio estático sirve solo 20k al día y una app pierde 0,3 de Satisfacción).
  - **RDS:** db.m es la base; db.t viene gratis ($7/día, 50k tras un día de más de 60k); db.r en la tienda (220k, $28/día).
  - **DynamoDB:** bajo demanda es la base; aprovisionada viene gratis (×0,6, tope 200k).
  - **Lambda:** x86 es la base; arm64 en la tienda (−20 %).
  - **Aurora:** aprovisionada es la base; Serverless v2 en la tienda (hasta 400k, $8/día más $0,08 por mil).
  - **Se quitaron** la configuración «Ciclo de vida a Glacier» y la mejora «DynamoDB aprovisionada», porque ahora son clases. La práctica Graviton queda solo para EC2 y Fargate.
  - **Avalancha de fotos** se defiende con cualquier clase de S3 que no sea Standard. Las partidas guardadas se migran solas (v9).
  - **Bot (300 partidas):** Startup 11 %, Corporativo 15 %, Fintech 3 %. El ejemplo de referencia no cambia ($611,6 / $171,1).
- **Instancias T y db.t corregidas según AWS** (13 dic, pregunta del equipo: «¿esto es real?»). Antes, tras un día de mucha demanda, la EC2 t y la RDS db.t perdían capacidad. Eso solo pasa en el «modo estándar», que hay que elegir a propósito. Las EC2 T3 y T4g arrancan en modo ilimitado por defecto, y las RDS db.t3 y db.t4g funcionan en modo ilimitado: no pierden rendimiento, pero cobran créditos de CPU excedentes. Ahora, si en el día atienden más de 60k por servidor, pagan créditos excedentes (+$9 la EC2 t, +$8 la RDS db.t). Con carga sostenida terminan costando como una m o una db.m. Bot (300 partidas): Startup 23 %, Corporativo 24 %, Fintech 4 %.
- **Música de fondo** (13 dic). Un loop original sintetizado con WebAudio (`src/ui/music.ts`): unos 92 BPM con swing, progresión ii–V–I–vi en Do mayor, bajo sincopado, acordes de fondo, arpegio suave, percusión ligera y una frase melódica en la segunda mitad de cada vuelta de 8 compases, todo con un filtro cálido. Busca la sensación relajada y adictiva de los roguelikes de cartas sin copiar música de ningún juego. Tiene su propio volumen, por debajo de los efectos, y su propio interruptor: «♫» en la barra superior y «Música» en la portada, guardado en `cuyops-sonido`. Arranca con el primer clic, porque los navegadores no permiten audio antes de un gesto del usuario.
- **Rediseño v2: campaña de niveles estilo consultora** (14 dic, aprobado por el equipo). Jugando la v1 no se llegaba a usar las cartas extra: había más sistemas de los que el jugador alcanzaba a ver. La v2 deja la mano aleatoria, los mazos, las prácticas, el Equipo, los jefes y la deuda técnica, y pasa a una campaña lineal de clientes: un día simulado a la vez, avance de +20 % por día bueno, máximo 8 días, presupuesto del cliente, pronóstico y métricas, sorpresas aleatorias y señuelos (servicios reales que no resuelven el caso). El diseño v1 queda en `docs/diseno-juego-v1.md`. Detalle en `docs/diseno-juego.md`.
- **v2 implementada: capítulos 1 y 2** (14 dic). Motor nuevo (`sim.ts`, `campaign.ts`), 9 niveles, mercado, reporte por bloques y mapa de clientes. Se borró el código de la v1 (queda en el historial de git). Ajustes respecto al diseño, tras correr todas las combinaciones de sorpresas con un script de balance:
  - Un día amarillo suma **+13 %** (no +5 %): pasarse del presupuesto todos los días termina en 8 días con ★ en vez de perder.
  - El cliente se va con **3 días rojos** (no al llegar a 0 %), porque el avance empieza en 0 % y un mal día 1 perdía de inmediato.
  - Se empieza con EC2 y RDS; **S3 es la lección del nivel 3**.
  - Todo lo del mercado se aprende pagando; el pago trae un **bono por ahorro** (días verdes por debajo del presupuesto). Repetir un nivel ya completado paga solo el bono.
  - Savings Plans descuenta solo el gasto mínimo por hora (lo comprometido): rinde con flota fija, poco con Auto Scaling.
  - Resultado del balance: en cada nivel, la arquitectura que anticipa la sorpresa y respeta el presupuesto saca ★★★; las que no, ★★ o ★, y las que no resuelven el caso pierden.
  - El Equipo, las prácticas, los jefes y el manual 3D de la v1 quedan fuera por ahora.
- **Fuente de títulos: Tiny5** (`@fontsource/tiny5` 5.3.2, sin peerDependencies; 14 dic). Reemplaza a Pixelify Sans, cuya «C» tiene una abertura tan chica que se leía como «O» en todos los pesos («Olientes», «OuyOps»). Tiny5 mantiene el estilo pixel grueso con una «C» abierta.
- **Nivel 1 con decisión y sorpresa** (14 dic, el equipo lo pasó «sin más esfuerzo»). Se empieza solo con EC2 y la opción «Base de datos propia» (instalar MySQL en el servidor: barato, pero las copias y fallas corren por tu cuenta). RDS llega al mercado como lección, con EC2 m de señuelo. El evento «Falló el disco de la base» pierde las reservas del día si la base vive en una EC2; con RDS se restaura sola desde la copia automática, y con AWS Backup se recupera la copia de anoche. Balance: con RDS ★★★; con base propia, el golpe deja ★★. El mismo evento entra a los repasos del capítulo 2.
- **Ronda de pruebas con dos testers** (14 dic, agentes: un jugador novato en AWS y un arquitecto experto). Jugaron la campaña completa unas 25 veces. Se corrigieron bugs (opciones que se arrastraban entre servicios, diagnóstico de cuello de botella con problemas de archivos, días rojos sin explicación, factura de S3 un día tarde, costo previsto distinto de la factura, salir al mapa reiniciaba el nivel) y errores de exactitud. Decisiones aprobadas por el equipo: tamaños de EC2 y RDS en vez de clases, días con tráfico variable y eventos anunciados, precios más altos, rojo al pasar el presupuesto en más de 30 %, pantalla de fin de campaña y títulos en mayúsculas. Detalle en `docs/diseno-juego.md` §12. Las partidas guardadas anteriores se reinician (persistencia v11).
- **Visor del Libro sin repeticiones** (14 dic, análisis UX sobre el PR #2 de Noe). La configuración aparecía cuatro veces (carta, franja, aviso y fila) y había tres botones a la Tienda. Ahora la carta se voltea al tocarla: el anverso muestra la configuración del juego y el reverso una ficha de AWS (cómo cobra, dominio del examen y un dato real, en `src/content/awsFacts.ts`). La columna derecha tiene un solo botón de compra, el bloque «AWS se encarga de / Tú te encargas de» (responsabilidad compartida), las configuraciones y un historial con los clientes donde usaste el servicio y las sorpresas que viviste (la campaña guarda los servicios de cada nivel completado y el nivel de cada evento). Sin giro automático ni controles de giro.
- **Libro: tabla de comparación en vez de «Mesa de pruebas»** (14 dic, decisión del equipo). Elegir tamaños y opciones en el Libro no tenía consecuencias y repetía el panel de colocar del nivel y la Tienda. Ahora son tablas de solo lectura (qué es, capacidad, costo y estado) para comparar de un vistazo. La carta muestra la configuración base, o la que se vino a mirar desde la Tienda.
- **El mercader describe, no aconseja** (14 dic). Sus comentarios en la Tienda decían en qué caso convenía cada cosa («Rinde mejor con tráfico estable», «no mantiene la web en pie») y resolvían los señuelos antes de jugar el nivel. Ahora cuentan qué es cada servicio; el porqué de cada señuelo lo explica el reporte cuando el jugador cae en él.
- **«Ficha» en vez de «visor 3D»** (14 dic). Tras el rediseño, la carta solo se voltea y ya no se prueba nada, así que «Visualizador 3D» y «Probar en 3D» prometían más de lo que había. Textos y nombres internos pasan a «ficha» (`FlipCard`, `ServiceSheet`).
- **Reemplazar el servidor dañado con un botón** (14 dic, el equipo no sabía cómo seguir tras «Falló el disco de la base»). La única salida era quitar la carta y volver a ponerla, sin que nada lo dijera. Ahora el reporte del día y el panel de la carta dañada ofrecen «Reemplazar servidor»: vuelve uno nuevo con la base vacía (lo perdido no se recupera).
- **Aviso legal solo en la portada y más corto** (14 dic). Queda «No es un producto oficial de AWS · Costos y capacidades simplificados, no son los reales · Arte generado con IA». Se quitó la mención del hackathon (al jugador no le aporta y el README ya la tiene) y «No afiliado a AWS», que al lado de «Hackathon AWS desde Cero» sonaba contradictorio. El mapa ya no repite el aviso.
- **Barra de arriba más clara** (14 dic). El logo lleva a la portada (convención de un logo arriba a la izquierda), así que se quitó el botón «Portada». Los botones «♪ Sí / ♫ Sí» pasan a ser interruptores con nombre, «Música» y «Efectos», iguales a los de la portada (componente `PxToggle`); en la portada «Sonido» pasa a llamarse «Efectos», porque solo silencia los efectos. La esquina derecha queda reservada para la cuenta cuando llegue Cognito.
- **Cada servicio muestra todos sus tamaños y opciones** (14 dic, decisión del equipo). El panel de colocar y el Libro escondían lo que aún no llegaba al mercado: en el nivel 1, EC2 mostraba m5.large pero RDS solo db.t3.small, y parecía un error. Ahora se ve el menú completo, con capacidad y costo; lo que no tienes va apagado con «Sin aprender» (ya está en el mercado) o «Aún no llega» (llega con un cliente más adelante). Se adelanta que existen Multi-AZ, la réplica o el versionado, pero no cuándo conviene usarlos. El panel pasó a 760 px para que el de EC2 entre sin scroll; las clases de S3 muestran su costo diario (el mismo en las tres).
- **La falla del gimnasio deja secuela** (14 dic, prueba del equipo: «solo te castigan una vez y lo pasas igual con lo más básico»). Después de la primera falla, otro servidor vuelve a caer cada dos noches (`aftershock` del nivel 4, evento `falla_repetida`) y el pronóstico avisa «Riesgo: desde la falla, otro servidor puede caer cualquier noche», sin decir cuándo. El reporte de la repetición la marca como Ficción: en AWS real las fallas de hardware son poco comunes y una EC2 compatible se recupera sola en otro equipo (recuperación automática, activada por defecto). Balance: ALB + 2 m5.large desde el inicio ★★★; reaccionar tras la primera falla ★★; tras la segunda ★; no reaccionar nunca pierde (antes ★★). Se descartó pagar según estrellas (se podía farmear) y una tabla de puntajes en la campaña (es lineal y tiene un máximo fijo); la tabla irá con el modo libre.
- **Secuelas también en la clínica y la notaría** (14 dic, mismo problema que el gimnasio). Nivel 6: después de la caída, una zona vuelve a caer cada dos días (`caida_az_repetida`, marcada como Ficción: en AWS real la caída de una zona completa es muy rara). Nivel 7: alguien vuelve a perder un contrato cada dos días (`archivo_repetido`, sin Ficción, porque los errores humanos se repiten de verdad). Balance en los dos: anticipar ★★★, reaccionar tras la primera ★★, tras la segunda ★, no reaccionar nunca pierde. Los señuelos (Backup y réplica en el 6, KMS en el 7) ya no alcanzan para ganar, porque no resuelven el caso.
- **Fichas de AWS verificadas** (14 dic, contra la documentación oficial). Se corrigieron cuatro datos: un objeto de S3 puede pesar hasta **50 TB** (subió de 5 TB en diciembre de 2025); S3 **ya cifra por defecto** desde 2023, así que lo que eliges es el tipo de cifrado, no activarlo; EC2 cobra por segundo con un mínimo de 60 en la mayoría de los sistemas operativos (no solo Linux; SUSE cobra por hora); CloudFront también tiene planes mensuales de tarifa fija, además del pago por uso. Se confirmaron sin cambios: motores de RDS (incluido Db2), hasta 72 % de Savings Plans (EC2 Instance; Compute llega a 66 % y cubre Fargate y Lambda), Shield Standard incluido sin costo, motores de ElastiCache (Valkey, Redis OSS, Memcached) y que las claves de KMS no salen del servicio sin cifrar.
- **Modo libre, primera versión** (14 dic, decisión del equipo). Dos modos en la portada, los dos disponibles desde el inicio: Campaña y Modo libre. El modo libre trae clientes al azar generados con la semilla (`src/engine/generador.ts`), uno tras otro, cada uno más exigente, y la partida termina con el primer cliente que se va. Se empieza con EC2 y $100, todo el catálogo está a la venta y el presupuesto de cada cliente sale de la arquitectura más barata que lo resuelve, con un margen que se achica (desde el cliente 12 baja de 1, así toda partida termina). El tráfico se mide por el pico por hora para que todos los rubros empiecen parejo. «Empezar de cero» de la campaña pasó al mapa, con confirmación, para que la portada tenga solo los dos botones de modo. Persistencia v12: la campaña guardada se conserva.
- **Puntaje del modo libre** (14 dic, decisión del equipo). Por cada cliente completado, 100 puntos por estrella y 10 por cada $1 de ahorro; se ve en la barra de arriba, al terminar cada cliente y en una pantalla de fin de partida con el detalle por cliente y el récord. El récord se mide por puntaje (persistencia v13: la partida libre y el récord anteriores se descartan; la campaña se conserva).
- **El ahorro vale 5 puntos por $1, no 10** (14 dic). Medido con el script en 60 clientes: con 10, en 25 la jugada de más puntos tenía menos estrellas (convenía ahorrar ignorando la sorpresa); con 5, en 5; con 2, en ninguno. Se eligió 5 para que el ahorro siga pesando sin premiar lo contrario de lo que enseña el juego.
