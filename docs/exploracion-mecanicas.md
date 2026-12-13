# Exploración de mecánicas de juegos de cartas y balance arquitectónico

> **Documento histórico (v3, 12 dic 2026).** Describe el juego antes de la v4 y la v5 (35 cartas, 11 condiciones, 5 jefes). Varias mecánicas de este catálogo ya se adoptaron (M5, M7, M10 y M11, ver `docs/diseno-juego.md` §7) y la v5 cambió cartas, condiciones y jefes (§8). Para el estado actual, ver `docs/diseno-juego.md` y `docs/decisiones.md`.

> **Estado:** documento vivo de exploración (actualizado el 12 dic 2026 tras los commits `c089083` y `b569180` — **v3**). Ninguna propuesta nueva está cerrada todavía; registramos la auditoría del estado v3 y el catálogo ampliado de mecánicas de juegos de cartas.

---

## 1. Re-análisis tras la actualización v3 (`c089083` y `b569180`)

### 1.1 Grandes aciertos de diseño en v3
1. **Caja única (`cash` en `$`) con Quiebra ([run.ts](../src/engine/run.ts)):** unificar ganancia, billetera de tienda, "barra de vida" (quiebra si `< $0`) y puntaje final (*valor de la empresa*) le da a *CuyOps* una tensión económica auténtica que ni *AWS Card Clash* ni *Balatro* tienen. Cada compra en la tienda es ahora una decisión de inversión real (*Capex/Opex vs. valoración final*).
2. **Familias de EC2 con personalidad mecánica ([cards.ts](../src/content/cards.ts), [simulate.ts](../src/engine/simulate.ts)):** especialmente **`EC2 t`** (que recuerda la demanda del día anterior y agota sus créditos de CPU cayendo a `40k`) y **`EC2 r`** (que multiplica `×1.5` la capa de Datos). `EC2 t` introduce por primera vez **estado temporal entre días**, que es oro puro de diseño.
3. **El Cuy ya no resuelve gratis + "Llamar a soporte" ([ContractScreen.tsx](../src/ui/screens/ContractScreen.tsx)):** convierte las pistas en una mecánica temática conectada con los planes de soporte de AWS.

---

### 1.2 Auditoría de v3: ¿Por qué `Startup` (Serverless) sigue ganando el `47 %` con bot frente a `Corporativo` (`20 %`) y `Fintech` (`2,5 %`)?

Incluso con las 11 condiciones del cliente y las 9 cartas nuevas, los datos del propio simulador (`Startup 47 % / Corporativo 20 % / Fintech 2,5 %`) revelan que el desbalance estructural sigue vivo, además de aparecer **4 problemas nuevos de diseño de juegos de cartas**:

1. **Las condiciones anti-Serverless se pueden esquivar; los Jefes no (y siguen siendo anti-EC2):**
   - En [GuardBoardScreen.tsx](../src/ui/screens/GuardBoardScreen.tsx) los contratos normales ofrecen **2 clientes distintos** + el botón **Delegar**. De las 11 condiciones, solo ~3 incomodan de verdad a Serverless puro (`cuota_concurrencia`, `arranques_frio`, `particion_caliente`). La probabilidad de que *ambas* ofertas traigan una condición dura contra Serverless es `< 8 %`, y aun así puedes delegar.
   - En cambio, en los **Jefes obligatorios**, `pickCondition` devuelve `none` ([contract.ts](../src/engine/contract.ts#L181)), y 3 de los 5 Jefes (`black_friday`, `factura`, `falla_az`) siguen castigando lo fijo/zonal y premiando Serverless.
2. **El mazo inicial `Startup` ya viene blindado contra sus propios counters:**
   - Empieza con **`2× Lambda` + `CloudFront` + `SQS`** ([world.ts](../src/content/world.ts#L409-L420)). Incluso bajo `cuota_concurrencia` (`100k` por Lambda), suma `200k` en cómputo + `50 %` descargado en borde por `CloudFront` + `200k` en `SQS` (**`600k` efectivos** desde el Contrato 1).
   - En `ddos` (`+200k` basura), como `Startup` empieza con `CloudFront`, reduce el DDoS a la mitad (`+100k`) de fábrica ([simulate.ts](../src/engine/simulate.ts#L157)), mientras `Corporativo` y `Fintech` arrancan sin `CloudFront`, reciben `+200k` de golpe y su `EC2 m` (`100k`) **colapsa a `0`**.
   - Además, `startup_credits` regala `+$40 × 3 = +$120` en Acto 1 (`$60 + $120 = $180`, superando la caja inicial de `Corporativo` y `Fintech`).
   - Y `valueByAct: [1, 1.5, 2]` sigue haciendo que el costo variable Serverless (`~$0.50/k`) pese cada vez *menos* en Actos 2 y 3, regalándole los pilares de `costos` y `sostenibilidad` todos los días.
3. **La trampa matemática que hunde a `Fintech` al `2,5 %` (`maxPerDeploy: 4`):**
   - Desde el Acto 2, `Fintech` exige `cumplimiento` (`KMS + CloudTrail`) en **todos** los contratos ([contract.ts](../src/engine/contract.ts#L116-L118)).
   - Para no dar `502 Bad Gateway` en el Despliegue 1 necesitas `Entrada + Cómputo + Datos` (**3 cartas**), más `KMS + CloudTrail` (**2 cartas**) = **mínimo 5 cartas** (sin contar `Cognito`, `S3` o `Kinesis` que pida el cliente).
   - Pero `maxPerDeploy` es **`4`** ([world.ts](../src/content/world.ts#L17)). Sin `Plantillas IaC`, es **matemáticamente imposible** para `Fintech` cumplir sus requisitos en los Días 1 y 2: empieza casi todos los contratos de Acto 2 y 3 comiéndose `×0.5` de Satisfacción forzada durante un tercio del contrato.
4. **Dilución de tienda (35 cartas en 2 huecos) y el problema de las "Cartas Bala de Plata" (*Silver Bullets*):**
   - Cartas como `Macie` (*"Anula Filtración de datos"*), `CodeDeploy` (*"Anula Despliegue defectuoso"*) o `Glacier` (*"Anula Avalancha de fotos"*) son respuestas **1-a-1 de llave y cerradura**:
     - Si no salió su condición (10 de cada 11 contratos), son **cartas muertas en la mano** y nadie quiere gastar `$188–$450` de su puntaje final (`cash`) en comprarlas "por si acaso".
     - Esto acerca el juego accidentalmente al modelo de trivia de *AWS Card Clash* (*"problema X → inserte carta Y"*), en vez de mecánicas sistémicas emergentes como `EC2 t`, `SQS` o `ElastiCache`.
   - **Caso crítico con `editor_ia` y `ec2_g`:** `editor_ia` es `dinamico`, así que **puede tocar en un Jefe obligatorio** de Acto 2 o 3 ([contract.ts](../src/engine/contract.ts#L74)). Exige `ia`, que **solo cumple `ec2_g`** (rareza `rara`, peso `1` entre 35 cartas ≈ `1,4 %` de probabilidad de aparecer por tienda). En >90 % de las partidas es imposible haberla comprado a tiempo. *(Nota menor de código: `editor_ia` tiene `emoji: ''` en [world.ts](../src/content/world.ts#L285), y `canRetire` en [run.ts](../src/engine/run.ts#L317) solo bloquea `card.id === 'ec2'` con `Instancias reservadas`, olvidando `EC2_IDS`).*

---

## 2. Catálogo ampliado de mecánicas de juegos de cartas (`M1`–`M16`)

Mantenemos las 12 mecánicas exploradas anteriormente (sin haber adoptado ninguna) y sumamos **4 mecánicas nuevas (`M13`–`M16`) diseñadas específicamente a partir de lo que reveló v3**.

### Eje E · Mecánicas nuevas nacidas del análisis v3 (`M13`–`M16`)

#### M13. Cartas Duales: "Desplegar en Tablero" vs. "Ejecutar Acción Táctica" (*Gloomhaven Top/Bottom* · *MTG Adventure / Channel / Cycling*) ⭐ *Resuelve cartas muertas y Despliegue 3 vacío*
- **El problema actual en v3:**
  1. Cartas nicho (`CodeDeploy`, `Macie`, `Glacier`, `RDS Proxy`, `WAF`, `Athena`) estorban en la mano cuando no toca su condición.
  2. Cuando llenas tus cupos del tablero en los Despliegues 1 y 2, **las 7 cartas que tienes en la mano en el Despliegue 3 no sirven absolutamente para nada**.
- **Mecánica en juegos de cartas:** en *Gloomhaven* toda carta tiene mitad superior y mitad inferior; en *Magic* (*Channel / Cycling / Adventure*) puedes bajar la criatura a la mesa **o descartarla desde la mano por un efecto instantáneo de un solo uso**.
- **Traducción a *CuyOps*:** cada carta (o las cartas de operación/datos/integración) tiene un botón secundario **"Ejecutar / Acción de Sprint"** (la descarta de la mano sin ocupar tablero):
  - **`CodeDeploy` (Acción):** *"Pipeline Express: en este despliegue puedes colocar **+2 cartas adicionales** por encima del límite de 4"* (¡utilísima siempre, y salva a `Fintech` en Turno 1!).
  - **`Macie` / `GuardDuty` (Acción):** *"Auditoría Express: cobra un bono inmediato de `+$35` del cliente si hoy cubres Seguridad, o revela eventos ocultos"*.
  - **`S3 Glacier` (Acción):** *"Purga de fríos: tus costos totales bajan un `30 %` durante los próximos 2 días"*.
  - **`EC2` sobrante en mano (Acción):** *"Burst temporal / Spot Worker: suma `+80k` de cómputo solo por el próximo día sin ocupar slot permanente"*.
- **Impacto:** cero cartas muertas en el mazo de 35 cartas, decisiones tácticas vivas en los 3 despliegues y se aleja por completo de *AWS Card Clash* y *Balatro*.

#### M14. Estado Temporal entre Días y "Gravedad de Datos" (*EC2 t* generalizado · *MTG Counters*) ⭐ *Profundiza la mejor idea de v3*
- **Inspiración:** lo que lograron con `EC2 t` (créditos de CPU que se gastan un día y pasan factura al siguiente) es brillante porque hace que los 6 días estén conectados, no sean 6 fotos independientes.
- **Cómo extenderlo a todo el sistema (y equilibrar Serverless de forma orgánica):**
  - **Gravedad de Datos (*Data Gravity* en `RDS` / `DynamoDB` / `S3`):** cada día que una BD procesa tráfico acumula **1 contador de Datos** (dando `+$` o `+Satisfacción` por madurez), **pero retirar una BD con datos acumulados a mitad de contrato provoca migración dolorosa** (pierdes capacidad ese día o pagas `$` de migración, salvo con `AWS Backup` / `S3`). En cambio, el Cómputo es *stateless* y se rota libremente.
  - **Calentamiento vs. Arranque en Frío en `Lambda`:** en vez de que `arranques_frio` sea solo una condición aleatoria 1 de cada 11 veces, `Lambda` entra **"Fría"** el primer día que la bajas o tras un día de poco tráfico (penalizando latencia en saltos bruscos `> 2×`), mientras `EC2` / `Fargate` mantienen contenedores **"Calientes"**.

#### M15. Draft por Categorías en Tienda + "Infraestructura Heredada / Prestada del Cliente" (*Monster Train Banners* · *Arkham Horror* · *Booster Draft*)
- **El problema actual en v3:** 35 cartas compitiendo por 2 slots planos en la tienda diluyen las sinergias y vuelven casi imposible conseguir `ec2_g` antes de cruzarte con `editor_ia`.
- **Mecánica en juegos de cartas:**
  1. **Sobres / Nodos tipados (*Monster Train* / *Slay the Spire*):** la tienda no muestra 2 cartas al azar de las 35, sino **1 Pack de Infraestructura Core (Cómputo/Datos: elige 1 de 3)** + **1 Pack de Arquitectura/Seguridad (elige 1 de 3)**. Triplicas la agencia del jugador para construir un arquetipo real sin inflar el tamaño del mazo.
  2. **Carta Prestada / Alquilada del Cliente (*Loaner Card*):** si aceptas un contrato con requisito duro (como `ia` o `tiempo_real`) o un contrato *Brownfield*, el cliente te ofrece/impone una instancia temporal preinstalada con sobrecosto de alquiler (*"GPU alquilada On-Demand cara"*), a menos que tú traigas tu propia carta optimizada en tu mazo. Nunca hay callejones sin salida por RNG, pero tener el mazo preparado te hace ganar el doble.

#### M16. Póker de Caja Única (*Table Stakes* · *Texas Hold'em* · *Subasta Spot*)
- **Por qué ahora encaja 10 veces mejor que en v2:** al existir una única moneda **`cash` ($)** que causa **quiebra (`< $0`)** y define tu **puntaje final**, el dinero en caja es literalmente tus fichas de póker en la mesa.
- **Aplicaciones directas durante el contrato:**
  - **Inyección de Emergencia (*Hotfix / Over-provisioning en caliente*):** entre el Despliegue 1 y 2, o 2 y 3, puedes quemar `$` de tu caja para hacer *Scale-Up* de emergencia, comprar un *burst* de cuota o activar soporte/mitigación.
  - **Puja de Instancias Spot:** elegir cuánto `$` máximo por día estás dispuesto a pujar por capacidad Spot; si el mercado sube ese día (según la demanda global de la semilla), conservas o pierdes la instancia.
  - **Cláusula de SLA Variable (Antes de aceptar el contrato):** elegir entre firmar el contrato en modo **Conservador** (meta baja, multa SLA normal) o **Enterprise SLA 99.99 %** (pago `×1.35`, pero multa SLA `×3` directo contra tu caja con riesgo real de quiebra).

---

### Resumen del catálogo previo (`M1`–`M12`, conservado para cruzar ideas)

- **Eje A · Economía de Despliegue:**
  - **`M1` · Maná de Ingeniería (`⚡`, *MTG / Hearthstone*):** presupuesto de integración por despliegue (`3⚡ → 5⚡ → 7⚡`). Un monolito cuesta `1⚡`, cablear Serverless distribuido cuesta `2⚡–3⚡` (y además resuelve la trampa de `maxPerDeploy: 4` de `Fintech`, porque cartas livianas como `IAM`, `KMS` o `CloudTrail` pueden costar `0.5⚡` o `0⚡`!).
  - **`M2` · Cartas como Moneda (*Race for the Galaxy / Marvel Champions*):** descartar cartas de la mano como horas de ingeniería para pagar despliegues complejos.
  - **`M3` · Mano Finita de 3 Sprints (*Gwent*):** administrar una sola mano a lo largo de toda la semana sin recarga gratuita a 7.
  - **`M4` · Tributo / Migración *Brownfield* (*Yu-Gi-Oh!*):** contratos que inician con piezas *Legacy* en mesa que debes mantener o refactorizar por etapas.
- **Eje B · Física del Tablero y Topología:**
  - **`M5` · Pisos + Paquetes de Colores (`🟢 Lecturas`, `🔵 Escrituras`, `🔴 Bots` — *Monster Train / Netrunner*):** el tráfico cae piso por piso filtrándose físicamente (`CloudFront`/`ElastiCache` solo atrapan `🟢`; `WAF` atrapa `🔴`; `Lambda`/`DynamoDB` cobran por `🔴` si pasa).
  - **`M6` · Tablero de Doble Carril (*Inscryption / Marvel Snap*):** 2 rutas de carga simultáneas (`/web` volátil + `/core` pesado/SQL) o 2 columnas de Zona (`AZ-a` | `AZ-b` con costo Cross-AZ), forzando arquitecturas híbridas reales.
- **Eje C · Información Oculta y Reacción:**
  - **`M7` · Línea de Tiempo Boca Abajo + *Scry* (*Texas Hold'em + MTG*):** eventos/condiciones futuros tapados (`[ ? ]`) que `CloudWatch`, `GuardDuty` y `Pruebas de carga` permiten espiar antes que ocurran.
  - **`M8` · *Runbooks* Boca Abajo (*Yu-Gi-Oh! Trampas*):** automatizaciones que saltan solas cuando estalla un incidente en plena simulación.
  - **`M9` · *Scope Creep* (*Fluxx*):** *(¡Ya incorporado parcialmente en v3 como la condición `cambio_requisitos`!).*
- **Eje D · Mazo y Apuestas:**
  - **`M10` · Deuda Técnica en el Mazo (*Slay the Spire / Dominion*):** tomar atajos o colapsar mete cartas basura (*Hotfix*, *CVE*) en tu pila de robo.
  - **`M11` · *Retruco* / Escalada en Día 3 (*Truco / Snap*):** doblar el contrato a mitad de semana.
  - **`M12` · *Blackjack* Overbooking:** pedir tráfico promocional rozando el 100 % de utilización sin pasarse al colapso.

---

## 3. Cómo encajan las mejores piezas sobre la base v3 actual

Con el motor v3 ya construido, las **3 sinergias más potentes** que aprovechan todo el trabajo que acaban de subir (las 35 cartas, las familias EC2 y la caja única `$`) son:

1. **`M13` (Cartas Duales: Mesa vs. Acción de Mano) + `M1` (Puntos de Sprint `⚡` en vez de tope rígido de 4 cartas):**
   - Convierte de inmediato las 35 cartas en herramientas versátiles (nunca más una mano muerta en el Despliegue 3 ni cartas "bala de plata" inútiles), destraba el `2,5 %` de `Fintech` (cartas pequeñas de seguridad cuestan poco `⚡`) y frena el despliegue instantáneo de Serverless pesado en el Día 1.
2. **`M5` (Paquetes `🟢 Lecturas / 🔵 Escrituras / 🔴 Bots` por pisos) + `M14` (Estado entre días como `EC2 t`):**
   - Aprovecha las 6 familias de EC2 (`r` devora lecturas en memoria, `c`/`g` procesan cómputo pesado, `t` sufre en días consecutivos altos) y hace que las condiciones nazcan de la proporción de paquetes (`🔴` DDoS que sí cobra *Denial of Wallet* a Serverless, `🔵` escrituras pesadas donde CDN no salva), reduciendo la sensación de "llave-cerradura".
3. **`M15` (Tienda por Packs / Sobres de 3) + `M16` (Cláusula SLA sobre la Caja Única `$`):**
   - Arregla la dilución de las 35 cartas en la tienda y exprime al máximo la nueva mecánica de **Caja Única con Quiebra**.
