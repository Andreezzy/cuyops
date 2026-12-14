# Diseño del juego v1 (histórico: roguelike de contratos, reemplazado por docs/diseno-juego.md v2)

> **Nombre:** *CuyOps*.
> **Qué es:** un roguelike deckbuilder en el que las cartas son servicios de AWS. Cada ronda es un **contrato** con un cliente: armas la arquitectura con las cartas que te tocan y luego la **simulación corre los días** del contrato, con demanda, capacidad, costos y ganancias.
>
> **Pitch de 10 segundos:** *"Arma con cartas la arquitectura AWS de tu cliente y mira cómo sobrevive una semana de tráfico real. Gana más de lo que gastas, aguanta el Black Friday y no te caigas cuando falle una zona."*

---

## 1. Alternativas de bucle principal

### A. "Manos de arquitectura" (fórmula abstracta)
Juegas una mano de hasta 5 cartas, se puntúa con tráfico × multiplicador por combos y se descarta.
- ✅ Es simple.
- ❌ Se parece demasiado a un juego existente. La suma es artificial porque no hay una "jugada de póker" natural. Se aprende a reconocer combos, no a construir sistemas.

### B. "Duelo contra incidentes"
Incidentes con puntos de vida contra cartas de mitigación.
- ❌ Enseña a reaccionar, no a diseñar. Tiende a la trivia y exige IA de enemigos. No cabe en 14 horas.

### C. "Contrato de N días" ⭐ recomendada
La arquitectura persiste durante el contrato y se **simula día por día**. El puntaje es la **ganancia neta**: lo que cobras por las solicitudes atendidas menos lo que cuesta tu infraestructura.
- ✅ La forma de sumar es natural y la entiende cualquiera: **ganar dinero**.
- ✅ Las lecciones de AWS **salen solas de la simulación**, sin reglas arbitrarias. Por ejemplo: la elasticidad gana con picos, la capacidad fija gana con demanda estable, sin colas te caes, el cuello de botella manda y una AZ caída tumba lo zonal.
- ✅ En video luce muy bien: un gráfico de demanda contra capacidad día a día, monedas que suben, el colapso en rojo.
- ✅ La variedad viene de mazos iniciales, curvas de demanda y eventos aleatorios, ~25 buenas prácticas que rompen reglas (cumplen el papel de los comodines) y jefes con reglas propias.

| Criterio | A | B | **C** |
|---|---|---|---|
| (a) Se explica en 10 s | ✅ | ⚠️ | ✅ |
| (b) Se aprende AWS construyendo | ⚠️ | ⚠️ | ✅✅ |
| (c) Cabe en ~14 h | ✅✅ | ❌ | ✅ |
| (d) Luce en 60–90 s de video | ✅ | ✅ | ✅✅ |
| (e) Invita a rejugar | ✅ | ✅ | ✅✅ |
| Originalidad | ❌ | ✅ | ✅✅ |

---

## 2. Reglas del diseño recomendado

### 2.1 Estructura de una partida
- **Al empezar** eliges un **mazo inicial**, que representa el tipo de empresa. Ver 2.9.
- **3 actos × 3 contratos = 9 contratos.** Cada acto tiene 2 contratos normales y 1 **jefe** (incidente). El jefe se anuncia al inicio del acto para que puedas prepararte.
- Entre contratos hay una **tienda**.
- **Victoria:** cumplir el contrato del jefe final.
- **Derrota:** no llegar a la meta de ganancia sin **presupuesto de errores** disponible. Empiezas con 1. El primer fallo se perdona, pero ese contrato no da recompensa.
- **Duración estimada:** unos 70 s por contrato (3 decisiones más 6 días animados de ~1,5 s cada uno) y 20 s por tienda. Eso da **~13 min** por partida. El modo demo (acto 1 con semilla fija) dura unos 4 min.

### 2.2 Un contrato
1. **El cliente presenta el contrato.** Incluye:
   - nombre;
   - **valor por mil solicitudes** atendidas (en $);
   - **capas obligatorias**;
   - **requisitos** (de 0 a 3 etiquetas);
   - **curva de demanda** de 6 días con eventos;
   - **meta** de ganancia neta.
2. **Pronóstico.** Los 2 días siguientes se ven exactos. Los demás solo muestran la tendencia y los iconos de eventos ("📈 campaña el día 4").
3. Se baraja el mazo y robas **7 cartas**.
4. **3 despliegues, cada uno seguido de 2 días simulados:**
   1. Colocas **de 1 a 4 cartas** en su capa. Cupos: Entrada 2, Cómputo 2, Datos 2, Integración 2, Seguridad y operación 3. También puedes **retirar** cartas del tablero, que vuelven al descarte.
   2. Se simulan 2 días. La ganancia de cada día se acumula.
   3. Repones la mano hasta 7 cartas.
5. **2 rediseños por contrato.** Un rediseño consiste en descartar hasta 3 cartas y robar las mismas.
6. **Cierre:** si la **ganancia neta ≥ meta**, cumples el contrato. Recibes créditos (₵) para la tienda y el tablero se limpia.
7. **Revisión de arquitectura:** un gráfico de los 6 días y qué pasó cada uno ("Día 4: colapso, la demanda duplicó tu capacidad de cómputo y no había cola ni throttling"). Cada punto va ligado a su concepto real de AWS. El texto es estático y, si hay backend, lo explica el mentor de Bedrock.

### 2.3 La simulación de un día
Las unidades son miles de solicitudes (k) y dólares del juego ($).

```
1. Entrada        demanda D. CloudFront sirve una parte en el borde (50 %);
                el resto llega al origen.
2. Capacidad    capacidad = mín(capacidad de Cómputo, capacidad de Datos)
                - Sin ALB solo cuenta UNA carta de cómputo de capacidad fija.
                - S3 no aporta capacidad de base de datos: atiende archivos y sitios estáticos.
                - Falta una capa obligatoria → capacidad 0 ("502 Bad Gateway").
3. Colapso      si lo que llega al origen ≥ 2 × la capacidad de Cómputo
                y no hay API Gateway (throttling) ni SQS (cola), el servicio
                colapsa y ese día atiende 0.
                Lambda nunca colapsa: al llegar a su cuota limita las solicitudes.
4. Atendidas    A = mín(lo que llega, capacidad) + lo servido en el borde.
                Con SQS, el exceso (hasta 200k) pasa a la cola y se atiende otro día.
5. Costo        C = Σ costos fijos por día (EC2, RDS, ALB…)
                  + Σ costos variables × solicitudes (Lambda, DynamoDB, SQS…)
6. Ingreso      I = A × valor × Satisfacción
7. Multa SLA    M = $0,5 por cada 1k solicitudes perdidas (sin contar las que esperan en la cola)
8. Ganancia del día = I − C − M
```

**Satisfacción** (el multiplicador del día):
```
S = 1
  + 0,1 × pilares de Well-Architected cubiertos ese día (0 a 6)
  + 0,3 × combos activos
  + bonos de cartas y buenas prácticas ("+")
  luego × multiplicadores de buenas prácticas ("×")
  luego × 0,5 por cada requisito del cliente incumplido
```

**Pilares.** Cuatro se cubren con cartas: Seguridad, Fiabilidad, Eficiencia del rendimiento y Excelencia operativa. Los otros dos **salen de la simulación de cada día**:
- **Optimización de costos:** costo del día ≤ 60 % del bruto (A × valor).
- **Sostenibilidad:** la capacidad fija se usa al menos al 50 %, o no hay capacidad fija (todo es elástico).

Así, una EC2 ociosa un día tranquilo **pierde** esos dos pilares sin que haga falta una regla especial.

Todo es aritmética determinista con semilla, en un módulo TypeScript puro y con pruebas. **Ningún LLM calcula nada del puntaje.**

### 2.4 Ejemplo numérico de un contrato
**Contrato:** *Tienda de fotos* (acto 1).
- Valor: $1 por cada mil solicitudes.
- Capas obligatorias: Entrada, Cómputo y Datos.
- Requisito: `archivos`.
- Meta: **$500**.
- Demanda (k/día): 40, 50, 60, **200** (campaña), 80 y 60.

**Mazo:** *Corporativo*. **Mano inicial:** API Gateway, Lambda, DynamoDB, S3, ALB, EC2, IAM.

#### Camino 1: serverless
**Despliegue 1** (días 1 y 2): API Gateway, Lambda, DynamoDB y S3.
- Costo variable: 0,05 + 0,35 + 0,10 + 0,01 = **$0,51 por 1k**. No hay costos fijos.
- Pilares: Seguridad, Excelencia operativa, Rendimiento y Fiabilidad salen de las cartas. Costos sale del 51 % ≤ 60 % y Sostenibilidad de no tener capacidad fija. Son **6**.
- Satisfacción: 1 + 0,6 + 0,3 (combo *Serverless*) = **1,9**.

| Día | Demanda | Atendidas | Costo | Ingreso | Ganancia |
|---|---|---|---|---|---|
| 1 | 40 | 40 | 20,4 | 40 × 1,9 = 76 | **55,6** |
| 2 | 50 | 50 | 25,5 | 95 | **69,5** |

**Despliegue 2** (días 3 y 4): robo RDS, SQS y CloudWatch. Juego IAM (+0,2) y CloudWatch (+$1/día, +0,1 por cada combo activo). La Satisfacción sube a **2,2**. El pronóstico avisa de la campaña del día 4, pero Lambda escala hasta 300k.

| Día | Demanda | Atendidas | Costo | Ingreso | Ganancia |
|---|---|---|---|---|---|
| 3 | 60 | 60 | 31,6 | 132 | **100,4** |
| 4 | **200** | 200 | 103 | 440 | **337** |

**Despliegue 3** (días 5 y 6): juego SQS. Activa el combo *Desacoplado*, CloudWatch ahora suma +0,2 y la Satisfacción queda en **2,6**. El costo sube a $0,55 por 1k (55 %, todavía ≤ 60 %).

| Día | Demanda | Atendidas | Costo | Ingreso | Ganancia |
|---|---|---|---|---|---|
| 5 | 80 | 80 | 45 | 208 | **163** |
| 6 | 60 | 60 | 34 | 156 | **122** |

**Ganancia neta: $847,5 ≥ $500. Contrato cumplido.**

#### Camino 2: el mismo contrato con ALB + EC2 + DynamoDB + S3
- EC2 tiene capacidad fija de 100k y cuesta $18/día; ALB cuesta $4/día.
- Días 1 y 2: con 40 % y 50 % de uso pierde los pilares de costos y sostenibilidad, y gana solo $21,6 y $42,5.
- **Día 4: llegan 200k ≥ 2 × 100k, sin API Gateway ni SQS. El servicio colapsa:** atiende 0, paga $100 de multa y $23 de costo, así que ese día da **−$123**.
- **Total: $260,5. Contrato fallido.**
- Revisión de arquitectura: *"Tu capacidad era fija y no tenías nada que absorbiera el pico. Una cola (SQS) delante habría atendido 100k y guardado el resto, y Auto Scaling habría agregado instancias."*

#### Contraste: un contrato *Intranet* con 100k estables por día
- **Tres capas** (ALB + EC2 + RDS + S3 + IAM + CloudWatch): cuesta unos $39/día, con 100 % de uso. Gana **~$181/día**.
- **Serverless:** cuesta unos $52/día. Gana **~$168/día**.

Con demanda estable y alta, la **capacidad provisionada sale más barata**, y con Instancias reservadas la ventaja crece. No hay una arquitectura que gane siempre: depende de la carga. Esa es la lección central.

> Los valores se calibrarán en la fase 5 con un simulador automático (bots que juegan miles de partidas en Vitest).

### 2.5 Cartas (26)
- Fijo = $/día aunque no haya tráfico. Variable = $ por cada 1k solicitudes.
- Los costos son **relativos y simplificados**, pero respetan qué servicios cobran por capacidad provisionada y cuáles por uso.

| # | Carta | Capa | Capacidad | Costo | Pilar | Efecto |
|---|---|---|---|---|---|---|
| 1 | CloudFront | Entrada | sirve el 50 % en el borde | 0,05 var | Rendimiento | Cumple `global`. |
| 2 | Route 53 | Entrada | — | 1 fijo | Fiabilidad | Con *Multi-Región*: conmutación por error. |
| 3 | API Gateway | Entrada | — | 0,05 var | Seguridad | Throttling: evita el colapso. |
| 4 | Elastic Load Balancing (ALB) | Entrada | — | 4 fijo | Fiabilidad | Suma la capacidad de varias cartas de cómputo. Habilita Auto Scaling y el escalado de Fargate. |
| 5 | EC2 | Cómputo | 100k fija | 18 fijo | Rendimiento | Zonal. |
| 6 | Lambda | Cómputo | escala hasta 300k (cuota) | 0,35 var | Excelencia operativa | Regional. No colapsa. |
| 7 | ECS con Fargate | Cómputo | 80k; con ALB escala hasta 240k (0,25 var sobre 80k) | 12 fijo | Excelencia operativa | Con ALB reparte tareas en varias AZ (resiste *Falla de AZ*). |
| 8 | S3 | Datos | archivos y estáticos | 0,01 var | Fiabilidad | Cumple `archivos`. Regional. |
| 9 | DynamoDB (bajo demanda) | Datos | escala hasta 400k | 0,10 var | Rendimiento | Regional. |
| 10 | RDS | Datos | 120k fija | 15 fijo | Fiabilidad | Cumple `relacional`. Zonal, salvo con *Multi-AZ*. |
| 11 | ElastiCache | Datos | duplica la capacidad de la BD | 8 fijo | Rendimiento | Zonal. |
| 12 | Athena | Datos | — | 0,02 var | Rendimiento | Con S3 cumple `analítica`. |
| 13 | SQS | Integración | cola de hasta 200k | 0,04 var | Fiabilidad | Evita el colapso. Cumple `asíncrono`. Regional. |
| 14 | SNS | Integración | — | 0,02 var | Rendimiento | +0,1 S por cada SQS y cada Lambda. |
| 15 | EventBridge | Integración | — | 0,03 var | Excelencia operativa | +0,1 S por cada Lambda. Cumple `asíncrono`. |
| 16 | Step Functions | Integración | — | 0,05 var | Fiabilidad | Reintentos: recupera el 20 % de las solicitudes perdidas. |
| 17 | Kinesis Data Streams | Integración | — | 6 fijo | Rendimiento | Cumple `tiempo real`. |
| 18 | IAM | Seg. y op. | — | 0 | Seguridad | +0,2 S (roles en vez de claves en el código). |
| 19 | KMS | Seg. y op. | — | 1 fijo | Seguridad | Junto con CloudTrail cumple `cumplimiento`. |
| 20 | AWS WAF | Seg. y op. | — | 3 fijo | Seguridad | Solo funciona asociado a CloudFront, ALB o API Gateway (REST). Filtra el evento *Bots*. |
| 21 | Cognito | Seg. y op. | — | 2 fijo | Seguridad | Cumple `usuarios`. |
| 22 | GuardDuty | Seg. y op. | — | 2 fijo | Seguridad | +0,1 S por cada carta de Seguridad. Reduce a la mitad la multa de *Auditoría*. |
| 23 | CloudWatch | Seg. y op. | — | 1 fijo | Excelencia operativa | +0,1 S por cada combo activo. Los incidentes duran 1 día en vez de 2 (menor tiempo de recuperación). |
| 24 | CloudTrail | Seg. y op. | — | 1 fijo | Seguridad | Junto con KMS cumple `cumplimiento`. |
| 25 | Trusted Advisor | Seg. y op. | — | 1 fijo | Excelencia operativa | Ajuste de tamaño: la capacidad fija usada a menos del 40 % cuesta la mitad ese día. |
| 26 | AWS Budgets | Seg. y op. | — | 0 | — | Muestra el costo proyectado antes de confirmar el despliegue. +₵1 al cierre si ningún día dio pérdida. |

**Combos** (+0,3 S cada uno; son patrones de referencia reales):

| Combo | Cartas |
|---|---|
| Serverless | API Gateway + Lambda + DynamoDB |
| Sitio estático global | CloudFront + S3 (permite contratos sin Cómputo) |
| Tres capas | ALB + EC2 + RDS |
| Contenedores | ALB + Fargate |
| Desacoplado | SQS + cualquier Cómputo |
| Fan-out | SNS + SQS |
| Orquestación | Step Functions + 2 Lambda |
| Perímetro | CloudFront + WAF (Shield Standard viene incluido) |
| Observabilidad | CloudWatch + CloudTrail |
| Cumplimiento | IAM + KMS + CloudTrail |

**Requisitos de contrato** (cada uno incumplido aplica ×0,5 a S): `archivos` (S3), `relacional` (RDS), `global` (CloudFront), `usuarios` (Cognito), `asíncrono` (SQS o EventBridge), `tiempo real` (Kinesis), `analítica` (S3 + Athena), `cumplimiento` (KMS + CloudTrail), `alta disponibilidad` (ninguna carta zonal sin *Multi-AZ*).

**Los antipatrones ya no son reglas inventadas: aparecen solos.**
- *Punto único de falla*: sin ALB solo cuenta una EC2, y además cae con la AZ.
- *Monolito sin desacoplar*: colapsa en los picos.
- *Sobreaprovisionamiento*: pierde los pilares de costos y sostenibilidad.
- *Base de datos como cuello de botella*: el mínimo entre capas la delata.

### 2.6 Buenas prácticas: los comodines (25, máximo 5 equipadas)
Hay de varios tipos: suman (+), multiplican (×), crecen con el tiempo (∞), mueven la economía (₵) o rompen reglas (⚡).

| Buena práctica | ₵ | Tipo | Efecto |
|---|---|---|---|
| Multi-AZ | 6 | ⚡ | EC2, RDS y ElastiCache resisten la *Falla de AZ*. Cumple `alta disponibilidad`. |
| Auto Scaling | 5 | ⚡ | Con ALB, EC2 escala hasta 3 veces su capacidad pagando 0,20 variable por lo extra. |
| Menor privilegio | 4 | + | IAM da +0,5 S en vez de +0,2. |
| Compute Savings Plans | 6 | ₵ | EC2, Fargate y Lambda cuestan −30 %. |
| Instancias reservadas | 5 | ⚡ | EC2 y RDS cuestan −50 %, pero no puedes retirarlas en todo el contrato (compromiso). |
| Instancias Spot | 4 | ⚡ | EC2 cuesta −70 %. Cada día, con 1 probabilidad en 6 (según la semilla), se interrumpe y da 0. |
| Nivel gratuito | 3 | ₵ | Los primeros 20k diarios de Lambda, DynamoDB y SQS son gratis. Solo en el acto 1 (beneficio limitado). |
| Plantillas IaC | 6 | ⚡ | Empiezas cada contrato con 2 cartas del anterior ya desplegadas (infraestructura reproducible). |
| Graviton | 5 | × | EC2, Fargate y Lambda: +20 % de capacidad y −20 % de costo. |
| Responsabilidad compartida | 5 | + | +0,1 S por cada servicio administrado o serverless en el tablero. |
| Soporte Business | 7 | ⚡ | +1 rediseño por contrato. Trusted Advisor cuesta $0. |
| Multi-Región | 8 | ⚡ | Con Route 53, inmune a *Región caída*. +0,3 S. |
| Etiquetas de asignación de costos | 4 | ₵ | +₵2 al cierre si ningún día dio pérdida. |
| Game Day (ingeniería del caos) | 6 | ⚡ | +1 presupuesto de errores. |
| Cultura DevOps | 6 | ∞ | +0,05 S permanente por cada día sin solicitudes perdidas. |
| Caché agresiva | 5 | × | ElastiCache triplica la capacidad de la BD en vez de duplicarla. |
| Arquitectura orientada a eventos | 6 | × | ×1,5 S si hay 2 o más cartas de Integración. |
| Producto mínimo viable | 4 | + | +0,8 S si el tablero tiene 4 cartas o menos. |
| Pruebas de carga | 4 | ⚡ | El pronóstico muestra los 6 días exactos. |
| Revisión Well-Architected | 7 | × | ×2 S los días en que cubres los 6 pilares. |
| AWS Backup | 4 | ⚡ | Los días de incidente no pagan multa SLA. |
| Créditos de startup | 3 | ₵ | +₵1 por contrato. Al tener ₵10 o más se agota y desaparece. |
| Landing zone (multicuenta) | 5 | ⚡ | +1 cupo en Seguridad y operación. |
| Región cercana a tus usuarios | 4 | + | +0,2 S (menor latencia). |
| Monitoreo sintético | 5 | ∞ | +0,1 S permanente por cada contrato cumplido sin colapsos. |

**Mejoras de servicio** (consumibles de la tienda; mejoran permanentemente un tipo de carta, por ₵3):
- *Nueva generación de EC2*: +50 % de capacidad.
- *Réplica de lectura de RDS*: +100k de capacidad y +$6 fijos.
- *Aumento de cuota de Lambda*: +300k de capacidad.
- *Capacidad aprovisionada de DynamoDB*: −40 % de costo, pero la capacidad queda fija en 200k.
- *TTL de caché más largo*: CloudFront sirve el 70 % en el borde.
- *S3 Intelligent-Tiering*: S3 cuesta −50 %.

### 2.7 Variedad entre partidas
- **Curvas de demanda por semilla:** estable, creciente, fin de semana o picos.
- **Eventos de día:**
  - *Campaña*: demanda ×3.
  - *Viral*: demanda ×5.
  - *Feriado*: demanda ×0,3.
  - *Bots*: +100k de tráfico basura que consume capacidad sin generar ingreso; WAF lo filtra.
- **Banco de clientes** (~12, ampliable con Bedrock): Blog personal (estático, `global`), Tienda de fotos, Reservas de clínica (`relacional`, `usuarios`), Torneo de videojuegos (picos, `usuarios`, `global`), Delivery en vivo (`tiempo real`, `asíncrono`), Panel de ventas (`analítica`, `archivos`), Fintech (`cumplimiento`, `relacional`, `alta disponibilidad`), Intranet (estable), Plataforma de cursos…

### 2.8 Jefes: incidentes que cambian las reglas
Su meta es mayor (×1,5).

| Acto | Jefe | Regla | Contramedidas |
|---|---|---|---|
| 1 (sale uno al azar) | **Black Friday** | Demanda ×4 los días 4 y 5. | Lambda, SQS, API Gateway, Auto Scaling, CloudFront |
| 1 (sale uno al azar) | **Factura sorpresa** | Todos los costos fijos ×1,5 durante el contrato. | Serverless, Savings Plans, Trusted Advisor |
| 2 (sale uno al azar) | **Falla de una zona de disponibilidad** | El día 3 (y el 4 si no hay CloudWatch), las cartas zonales sin *Multi-AZ* dan capacidad 0. S3, DynamoDB, Lambda y SQS siguen funcionando. | Multi-AZ, servicios regionales, Fargate con ALB |
| 2 (sale uno al azar) | **Auditoría de seguridad** | Al cierre, si no tienes IAM + KMS + CloudTrail, pierdes el 30 % de la ganancia. La Seguridad cuenta doble como pilar. | Combo *Cumplimiento*, GuardDuty |
| 3 (final) | **Región caída** | El día 4 (y el 5 si no hay CloudWatch), toda la capacidad es 0, salvo con Route 53 + *Multi-Región*. La tienda previa siempre ofrece una de las dos. | Route 53, Multi-Región, AWS Backup |

### 2.9 Mazos iniciales (tipo de empresa)
| Mazo | Cartas (10) | Ventaja |
|---|---|---|
| **Startup** | API Gateway, Lambda ×2, DynamoDB, S3, SQS, IAM, CloudWatch, CloudFront, Cognito | Empieza con *Créditos de startup* y ₵2. |
| **Corporativo** | ALB, EC2, RDS, DynamoDB, S3, SQS, IAM, CloudWatch, API Gateway, Lambda | Empieza con ₵6. |
| **Fintech** | ALB, EC2, Lambda, RDS, DynamoDB, S3, IAM, KMS, CloudTrail, CloudWatch | +1 cupo de Seguridad. Sus contratos pagan ×1,2, pero casi todos piden `cumplimiento`. |

### 2.10 Economía y tienda
La **ganancia ($)** es el puntaje. Los **créditos (₵)** son la moneda de la tienda; van separados para que la economía no se dispare.
- **Ingresos de créditos:** cumplir un contrato da ₵3 (jefe: ₵5). Además, ₵1 por cada rediseño sin usar y ₵1 por cada 25 % de ganancia sobre la meta (máx. ₵3). Hay interés: ₵1 por cada ₵5 ahorrados (máx. ₵3).
- **Tienda:**
  - 2 cartas: común ₵3, poco común ₵5, rara ₵7.
  - 2 buenas prácticas.
  - 1 mejora de servicio.
  - **Desmantelar** (₵2): elimina una carta del mazo.
  - **Refrescar** (₵2, +₵1 cada vez).

### 2.11 Metas iniciales de ganancia neta (a calibrar)
La demanda y el valor por solicitud crecen en cada acto.

| Acto | Contrato 1 | Contrato 2 | Jefe |
|---|---|---|---|
| 1 | $300 | $500 | $800 |
| 2 | $1 500 | $2 200 | $3 300 |
| 3 | $5 000 | $7 000 | $10 000 |

### 2.12 "Jugo" para el video
- Las cartas vuelan a su capa y se dibujan flechas entre capas.
- Cada día dibuja una barra de demanda contra la línea de capacidad. Viajan paquetes por el diagrama y un contador muestra cómo suben los ingresos y restan los costos.
- El colapso se muestra con la pantalla en rojo, un "503" y una alarma.
- La cola de SQS se ve llenándose y vaciándose.
- Los combos aparecen como banner ("PATRÓN SERVERLESS +0,3").

---

## 3. Correspondencia con AWS real (para que un arquitecto no encuentre errores)

| Regla del juego | Concepto real |
|---|---|
| Costos fijos y variables | EC2, RDS, ElastiCache y ALB cobran por hora provisionada. Lambda, DynamoDB bajo demanda, SQS y API Gateway cobran por uso. |
| Serverless gana con picos; EC2 gana con carga estable | Compensación real entre elasticidad y capacidad aprovisionada. A alta utilización sostenida, la capacidad provisionada (y aún más la reservada o con Savings Plans) suele costar menos por solicitud. |
| Cuello de botella (mínimo entre capas) | El rendimiento de un sistema lo limita su componente más lento, por ejemplo la base de datos. |
| Colapso sin throttling ni cola | Fallas en cascada por sobrecarga. Se mitigan descartando carga (throttling, HTTP 429) y desacoplando con colas. |
| Lambda limita al llegar a la cuota | Lambda tiene una cuota de concurrencia por región. Al superarla devuelve errores de throttling y no se cae. La cuota puede aumentarse (mejora *Aumento de cuota*). |
| SQS pasa el exceso a otros días | Las colas absorben ráfagas a cambio de latencia. Solo sirve para cargas asíncronas. |
| Sin ALB solo cuenta una instancia | El balanceador reparte el tráfico entre instancias y es requisito práctico de Auto Scaling para servicios web. |
| ElastiCache duplica la capacidad de la BD | Una caché en memoria descarga lecturas de la base de datos. |
| CloudFront sirve parte en el borde | Una CDN atiende contenido en caché desde ubicaciones de borde y descarga el origen. |
| Pilar de costos ligado al margen | Optimización de costos: pagar por lo que usas y ajustar el tamaño. |
| Pilar de sostenibilidad ligado a la utilización | El pilar de Sostenibilidad recomienda maximizar la utilización y evitar recursos ociosos. |
| Zonal contra regional (*Falla de AZ*) | EC2, RDS Single-AZ y los nodos de ElastiCache viven en una AZ. S3, DynamoDB, Lambda y SQS son regionales y están replicados en varias AZ. |
| CloudWatch acorta los incidentes | Con observabilidad se detecta antes y baja el tiempo medio de recuperación. |
| *Región caída*, Route 53 + Multi-Región | Recuperación ante desastres con conmutación por error de DNS. El mentor aclara que solo conviene si el RTO/RPO lo justifica. |
| Instancias Spot interrumpibles | Spot ofrece capacidad sobrante con gran descuento, pero AWS puede interrumpirla. |
| Instancias reservadas y Savings Plans | Descuento a cambio de un compromiso de uso. |
| WAF solo asociada a CloudFront, ALB o API Gateway | WAF se asocia a recursos concretos (CloudFront, ALB, API Gateway **REST**, AppSync, Cognito…). Las API HTTP de API Gateway no la admiten directamente. |
| Shield Standard incluido | Viene sin costo adicional. Shield Advanced es de pago y no se incluye. |
| IAM y Budgets cuestan $0 | IAM no tiene costo. Los presupuestos de monitoreo de AWS Budgets tampoco. |
| Trusted Advisor y Soporte Business | Las comprobaciones completas de Trusted Advisor requieren el plan Business o superior. |
| Auditoría | Cifrado (KMS), trazabilidad (CloudTrail) y menor privilegio (IAM). AWS Artifact entrega los informes de cumplimiento *de AWS*; los controles de tu carga son responsabilidad tuya. |
| Game Day | Probar los procedimientos de recuperación (pilar de Fiabilidad), por ejemplo con AWS Fault Injection Service. |

**Nota de honestidad visible en la interfaz:** los costos y las capacidades son relativos y simplificados para el juego. El mentor nunca cita precios exactos.

### Cobertura del examen Cloud Practitioner (CLF-C02)
| Dominio | Dónde aparece en el juego |
|---|---|
| 1. Conceptos de la nube | Elasticidad contra capacidad fija (toda la simulación), pago por uso, Well-Architected (Satisfacción), infraestructura global: regiones, AZ y bordes (*Falla de AZ*, *Región caída*, CloudFront) |
| 2. Seguridad y cumplimiento | Responsabilidad compartida, IAM y menor privilegio, KMS, CloudTrail, GuardDuty, WAF y Shield, Cognito, *Auditoría*, Artifact |
| 3. Tecnología y servicios | Las 26 cartas (cómputo, almacenamiento, bases de datos, red, integración, analítica, monitoreo) e IaC |
| 4. Facturación, precios y soporte | Costos fijos y variables, Savings Plans, reservas, Spot, nivel gratuito, Budgets, etiquetas de costos, planes de soporte y Trusted Advisor |

---

## 4. Dónde entra AWS (fase 4, siempre con respaldo offline)
- **Reto diario con semilla compartida y ranking verificable.** El cliente envía la semilla y el registro de acciones. Una **Lambda vuelve a ejecutar la misma simulación TypeScript** y valida la ganancia antes de guardarla en **DynamoDB**. Nadie puede inventarse un puntaje.
- **Bedrock (Converse):**
  1. El **mentor** explica la revisión de arquitectura del contrato en español, con `max_tokens` acotado y texto estático de respaldo.
  2. **Clientes generados**: curva, eventos, requisitos y narrativa en JSON validado por esquema y dentro de rangos que el motor ya conoce. Hay un banco pregenerado de respaldo.
- **Hosting:** S3 + CloudFront. **API:** API Gateway HTTP API con throttling + Lambda. **Cuentas:** Cognito opcional; se juega como invitado con apodo. **IaC:** CDK en TypeScript, el mismo lenguaje que el motor. **Gasto:** AWS Budgets con alerta.
- Un guiño para el video: la arquitectura del propio juego es un combo *Serverless* + *Sitio estático global*, y le cuesta casi nada porque su tráfico es variable.

---

## 5. Recorte: versión mínima jugable de punta a punta
Si el tiempo aprieta, se recorta en este orden, **de abajo hacia arriba**:

**P0, núcleo obligatorio (meta: sábado por la noche):**
- Simulación con pruebas: capacidad, cuello de botella, colapso, cola SQS, costos fijos y variables, pilares emergentes, Satisfacción y multa SLA.
- Despliegues, rediseños y requisitos.
- **15 cartas**: CloudFront, API Gateway, ALB, EC2, Lambda, S3, DynamoDB, RDS, ElastiCache, SQS, IAM, KMS, CloudTrail, CloudWatch y Cognito. **6 combos**.
- **1 mazo** (Corporativo) y **2 actos × 3 contratos** con 2 jefes fijos: Black Friday y Falla de AZ.
- Tienda con cartas, Desmantelar y **8 buenas prácticas**: Multi-AZ, Auto Scaling, Savings Plans, Reservadas, Spot, IaC, Cultura DevOps y Revisión Well-Architected.
- Gráfico simple por día, victoria y derrota, revisión con texto estático y placeholders en CSS/SVG.

**P1:** 26 cartas, 25 buenas prácticas, 3 mazos, mejoras de servicio, eventos, 3 actos con 5 jefes, presupuesto de errores, interés, refrescar tienda y modo demo con semilla fija.

**P2:** animación de paquetes y de la cola, contadores, sonido e integración de assets.

**P3 (AWS):** hosting, ranking diario con validación por repetición en Lambda + DynamoDB, mentor con Bedrock, clientes generados y Cognito.
- **Si hay que recortar dentro de P3:** primero los clientes generados, luego Cognito (solo invitado). El ranking validado y el mentor se mantienen porque son la evidencia principal del uso de AWS (35 %).

---

## 6. Cambios v3 (12 dic 2026, tras la primera prueba de juego)

La primera prueba mostró tres problemas:
- **Dos monedas que confundían:** la ganancia ($) solo servía como puntaje y la tienda cobraba en créditos (₵).
- **Era muy fácil:** el mismo stack serverless ganaba siempre.
- **El cuy resolvía el juego por ti** con sus consejos.

### 6.1 Caja única con quiebra
- **Una sola moneda: la caja de la empresa ($).** La ganancia (o pérdida) de cada contrato entra a la caja, y con esa caja se compra en la tienda.
- **Quiebra:** si al cerrar un contrato la caja queda en negativo, la empresa quiebra y se pierde la partida. Fallar la meta sigue consumiendo el presupuesto de errores.
- **Precios de la tienda en $**, que suben por acto (×1, ×2,5, ×6) para que la caja no se dispare.
- **Bonos al cumplir un contrato:** +20 % de la meta como bono del cliente; además, *Etiquetas de costos* (+10 % de la ganancia sin días en pérdida), *AWS Budgets* (+5 %) y *Créditos de startup* (+$40 durante los 3 primeros contratos).
- **Puntaje final:** el **valor de la empresa**, es decir, la caja al terminar.

### 6.2 Condiciones del cliente: el "ya no puntúan los reyes"
Cada contrato normal trae **una condición** que se ve en el Tablero de guardia antes de elegir cliente. Castigan especializaciones concretas, así que el mismo stack no gana siempre:

| Condición | Efecto | Concepto real | Contramedida |
|---|---|---|---|
| Cuota de concurrencia | Lambda escala solo hasta 100k | Límite de concurrencia de Lambda | SQS, Fargate, *Aumento de cuota* |
| Arranques en frío | El cliente exige baja latencia: cada Lambda resta 0,3 de Satisfacción | *Cold starts* | Fargate, EC2 |
| Partición caliente | DynamoDB rinde al 40 % | Claves calientes con throttling | ElastiCache |
| Mantenimiento de RDS | RDS cae el día 4 | Ventana de mantenimiento en Single-AZ | Multi-AZ, DynamoDB |
| Conexiones agotadas | Lambda + RDS: la capacidad de RDS baja a la mitad | Antipatrón de conexiones desde Lambda | RDS Proxy, Fargate o EC2 |
| Incidente de servicio | El servicio que más se repite en tu mazo da 0 durante un día | Eventos en el AWS Health Dashboard | Diversificar |
| Despliegue defectuoso | Un error sin rollback: tu cómputo da 0 el día 3 | Despliegues sin estrategia de reversión | CodeDeploy, *Plantillas IaC* |
| Cambio de requisitos | Desde el día 3 el cliente exige un requisito nuevo | Cambios de alcance | Mazo variado, rediseños |
| Ataque DDoS | Dos días con +200k de tráfico basura | Denegación de servicio | WAF (lo filtra), CloudFront con Shield Standard (la mitad) |
| Avalancha de fotos | El costo de S3 se multiplica ×4 | El almacenamiento crece sin control | S3 Glacier, *Intelligent-Tiering* |
| Filtración de datos | Al cierre pierdes el 30 % de la ganancia | Datos sensibles expuestos | KMS + IAM, o Macie |

### 6.3 Cartas nuevas
- **Familias de EC2**, cada una con su mecánica:

| Carta | Capacidad | Costo/día | Mecánica (real) |
|---|---|---|---|
| EC2 t (ráfaga) | 100k | $8 | Si el día anterior la demanda superó 60k, se quedó sin créditos de CPU y rinde 40k |
| EC2 m (general) | 100k | $18 | La EC2 de siempre |
| EC2 c (cómputo) | 200k | $34 | El doble de capacidad |
| EC2 r (memoria) | 120k | $28 | La capa de Datos atiende ×1,5 (consultas en memoria) |
| EC2 i (almacenamiento) | 100k | $30 | Cumple «Analítica» sin Athena (discos NVMe locales) |
| EC2 g (GPU) | 60k | $60 | La única que cumple el requisito nuevo **«IA»** (cliente *Editor de fotos con IA*) |

- **S3 Glacier:** ciclo de vida a almacenamiento de archivo. Reduce el costo de S3 a la mitad y anula la *Avalancha de fotos*. Pilar de Sostenibilidad.
- **Macie:** detecta datos sensibles en S3 y anula la *Filtración de datos*.
- **CodeDeploy:** despliegue azul/verde con rollback que anula el *Despliegue defectuoso*.
- **RDS Proxy:** grupo de conexiones que anula *Conexiones agotadas* y da +0,2 de Satisfacción con Lambda + RDS.

### 6.4 El cuy reacciona, no resuelve
- El cuy reacciona a lo que pasa y solo avisa de **errores fatales**: falta una capa obligatoria o no hay base de datos.
- Los consejos de estrategia se piden con el botón **"Llamar a soporte"**. Cuesta $ (gratis con *Soporte Business*) y conecta con los planes de soporte de AWS.

---

## 7. Cambios v4: tráfico por tipos, futuro oculto, deuda técnica y escalada de SLA
Tomados del catálogo de mecánicas del equipo (`exploracion-mecanicas.md`: M5, M7, M10 y M11).

### 7.1 Tráfico por tipos (M5)
Cada cliente trae una **mezcla** de lecturas, escrituras y bots. Por ejemplo, un blog es 90/10/0, una billetera 15/85/0 y un torneo 60/20/20. Cada servicio actúa sobre un tipo de paquete:
- **Entrada:** WAF (asociado a CloudFront, ALB o API Gateway) bloquea **todos los bots**. CloudFront sirve el 50 % (70 % con mejora) de las **lecturas** desde caché; las escrituras siempre pasan.
- **Cómputo:** procesa todo lo que llega, **bots incluidos**. Los bots se pagan como tráfico (Lambda, API Gateway, DynamoDB), pero no generan ingreso.
- **Datos:** ElastiCache absorbe el 60 % (80 %) de las **lecturas**; las **escrituras** siempre llegan a la base de datos. EC2 r da ×1,5 de capacidad a la base.
- **Cola:** SQS solo guarda **escrituras**. Las lecturas no se pueden encolar: el usuario espera la respuesta.
- La meta del contrato se calcula sin los bots, porque no pagan.
- La simulación muestra la animación de paquetes por pisos.

**Ejemplo de referencia (§2.4) recalculado:** como SQS ahora solo cobra escrituras, con 100 % lecturas el camino serverless da **$853,1** y el de EC2 **$266,1** (antes $847,5 y $260,5).

### 7.2 El futuro boca abajo (M7)
- Solo se ve el **día siguiente**. Con **CloudWatch** se ven 2 días más, y con *Pruebas de carga* todo el contrato.
- **GuardDuty** marca los días con bots o DDoS.
- En el Tablero de guardia ya no se listan los eventos, solo la forma de la demanda (estable, con picos, creciente…).

### 7.3 Deuda técnica (M10)
Al cerrar un contrato, los atajos meten cartas de deuda en el mazo:

| Atajo | Carta | Efecto en la mano |
|---|---|---|
| Hubo un colapso | Hotfix de madrugada | −0,15 Satisfacción |
| Cómputo sin IAM | CVE sin parchear | −0,3 Satisfacción |
| 2 o más Lambdas sin CloudWatch | Fatiga de guardia | −0,15 Satisfacción |

Se eliminan **refactorizándolas** (clic en la carta: $25×acto y un cupo del despliegue) o **desmantelándolas** en la tienda.

### 7.4 Escalar el SLA (M11)
Antes del segundo despliegue, botón **"Escalar SLA"**: los días 3 a 6 el cliente paga ×1,5, pero cada solicitud perdida cuesta el triple en multas.

---

## 8. v5: configura, sobrevive y escala (13 dic 2026; fases A, B y C implementadas, ver §8.12 a §8.14)

### 8.0 Por qué cambiar
Lo que encontramos al jugar la v4:
- **El acto 1 es trivial:** con un par de combos la Satisfacción llega a ×3 y se gana $831 contra una meta de $100.
- **El acto 3 es casi imposible** para quien no armó nada.
- **Todas las partidas se parecen:** con un mazo de 10 cartas y una mano de 7 se ve casi todo el mazo en cada contrato.
- **Los eventos no tienen defensa:** pasan, y no se pudo hacer nada para evitarlos.
- **Usamos pocos servicios** y casi nada de lo que hace interesante a cada uno: backups, réplicas, rotación de claves, colas FIFO…

### 8.1 Principio: los servicios son reales, el mundo es una caricatura
- **Lo que hace cada servicio y cada configuración es correcto.** Ahí está el aprendizaje.
- **Los eventos, jefes y personajes pueden exagerar o ser imposibles,** por ejemplo "AWS cerró EC2 por mantenimiento".
- **Todo evento ficticio lleva la etiqueta «Ficción»** en la revisión, junto a la lección real. Ejemplo: *"En la vida real AWS no cierra EC2, pero sí hay caídas de una zona o una región. Quien no dependía de un solo servicio siguió atendiendo."*

### 8.2 Tres líneas de progresión
| Línea | Qué es | Equivalente en el género | Dónde vive |
|---|---|---|---|
| **Cartas** | Qué servicios tienes | Las cartas del mazo | Mazo |
| **Configuraciones** | Cómo está configurada *esa* carta | Mejoras aplicadas a una carta | Cada carta, para siempre |
| **Equipo** | Personas con poderes pasivos raros (5 puestos) | Comodines | Global |

Las **prácticas** que son globales de verdad (IaC, Landing Zone, Soporte Business…) se quedan como mejoras permanentes de la tienda.

Pasan a ser configuraciones, porque en AWS se configuran recurso por recurso:
- las prácticas por recurso: Multi-AZ, Auto Scaling, backup y réplica de RDS;
- las cartas que en realidad son variantes de otra: EC2 t/c/r/i/g, Glacier y RDS Proxy.

El arte que ya existe se reutiliza como ícono de la configuración.

### 8.3 Configuraciones
**Reglas:**
- Cada carta tiene **2 ranuras**: no se puede configurar todo, hay que elegir.
- La configuración **queda en esa carta** entre contratos. Dos RDS del mismo mazo pueden ser distintas.
- **Cada configuración cuesta por día**, como en AWS: el backup es almacenamiento y la réplica es otra instancia.
- **Algunas tienen requisitos o restricciones reales:**
  - *Object Lock* exige *Versionado*, así que ocupa las 2 ranuras.
  - *Cifrado de RDS* solo se puede poner en una RDS nueva.
- **Cómo se consiguen:**
  - *Paquete de configuración* en la tienda: eliges 1 de 3 y la aplicas a una carta.
  - Premio al cumplir un contrato.
  - Algunas cartas (por ejemplo AWS Backup) aplican una configuración a varias cartas a la vez.
- **La interfaz:** la carta muestra sus configuraciones como chips debajo del nombre, y al pasar el mouse se explica cada una.

**Catálogo.** La columna "Dato de nicho" es lo que explica la revisión cuando la configuración salva el día, o cuando faltaba.

| Servicio | Configuración | Efecto en el juego | Protege de | Dato de nicho (real) |
|---|---|---|---|---|
| RDS | Backups automáticos (PITR) | Pierdes solo medio día en lugar de 2 | `DROP TABLE` | Se puede restaurar a cualquier segundo dentro de la retención (hasta 35 días), pero se restaura **en una instancia nueva**: hay que apuntar la app al nuevo endpoint |
| RDS | Multi-AZ | La base sobrevive si cae una AZ | Caída de AZ | En la modalidad clásica de una instancia, el standby **no atiende lecturas**: solo espera el failover. Para leer está la réplica |
| RDS | Réplica de lectura | +50 % de capacidad de lectura | Pico de lecturas | La replicación es asíncrona: una réplica puede devolver datos con unos segundos de atraso |
| RDS | Cifrado con KMS | Pilar de seguridad, requisito de los clientes regulados | Auditoría | Se activa **al crear** la base. Para cifrar una que ya existe hay que copiar un snapshot cifrado y restaurarlo |
| RDS | Protección contra borrado | La base no se puede borrar | Script de limpieza borra recursos | Con la protección activa, la API rechaza el borrado hasta desactivarla |
| RDS | RDS Proxy | Lambda no agota las conexiones | Conexiones agotadas | Reúne y reutiliza conexiones: miles de Lambdas comparten pocas conexiones a la base |
| DynamoDB | PITR | Igual que en RDS | Borrado masivo | Respaldo continuo con restauración a cualquier segundo de los últimos 35 días |
| DynamoDB | DAX | Caché de lecturas en microsegundos | Pico de lecturas | Solo guarda en caché las lecturas **eventualmente consistentes**; las fuertemente consistentes van directo a la tabla |
| DynamoDB | TTL | Menos costo de almacenamiento | Factura de almacenamiento | Los ítems vencidos se borran sin consumir capacidad de escritura |
| DynamoDB | Tablas globales | La tabla sigue viva si cae la región | Región caída | Réplicas activo-activo en varias regiones |
| DynamoDB | Claves con sufijo (write sharding) | Reparte las escrituras | Partición caliente | Una sola clave muy usada se limita aunque la tabla tenga capacidad de sobra |
| S3 | Versionado | Recuperas archivos borrados o cifrados | Ransomware, borrado accidental | Una vez activado **no se puede desactivar**, solo suspender. Y guardas todas las versiones: sin regla de ciclo de vida, la factura crece |
| S3 | Ciclo de vida a Glacier | Almacenamiento mucho más barato | Avalancha de fotos | Glacier Flexible tarda **de minutos a horas** en devolver un archivo y cobra un mínimo de 90 días guardado. Glacier Instant Retrieval responde en milisegundos |
| S3 | Bloqueo de acceso público | El bucket nunca queda público | Bucket expuesto | Desde abril de 2023 viene activado por defecto en los buckets nuevos |
| S3 | Object Lock | Nadie puede borrar ni pisar archivos, ni siquiera un admin | Ransomware | Modelo WORM (se escribe una vez, se lee muchas). **Requiere versionado** |
| S3 | Replicación entre regiones | Los archivos sobreviven a la caída de la región | Región caída | Exige versionado en el bucket de origen y en el de destino |
| EC2 | Tipo de instancia (t/m/c/r/i/g) | La mecánica de cada familia, ya implementada | Según la familia | t: créditos de CPU que se agotan · c: CPU · r: memoria · i: disco local · g: GPU |
| EC2 | Auto Scaling | Capacidad que sigue a la demanda | Picos | Escala con retraso: las instancias tardan minutos en arrancar, así que el primer día del pico sufre |
| EC2 | Spot | −70 % de costo | — | AWS puede recuperar la instancia con **2 minutos de aviso**. Evento: *Recuperación de capacidad Spot* |
| EC2 | Savings Plan | −40 % de costo fijo | Inflación en la nube | Es un compromiso a 1 o 3 años: **pagas aunque no uses la carta** |
| EC2 | IMDSv2 | Pilar de seguridad | Robo de credenciales por SSRF | La versión 2 del servicio de metadatos exige un token de sesión, y eso frena los ataques SSRF que roban las credenciales del rol |
| EC2 | Varias AZ | Sobrevive a la caída de una AZ con la mitad de la capacidad | Caída de AZ | — |
| Lambda | Concurrencia reservada | Pone tope al costo | Bucle infinito | Limita cuántas copias corren a la vez. AWS ya corta algunos bucles recursivos (por ejemplo entre Lambda, SQS y SNS), pero no todos |
| Lambda | Concurrencia aprovisionada | Sin arranques en frío; cuesta aunque no se use | Arranques en frío | Mantiene entornos ya iniciados |
| Lambda | Destino de fallas (DLQ) | Los mensajes que fallan no se pierden | Mensaje veneno | — |
| SQS | Cola de mensajes fallidos (DLQ) | La cola no se traba | Mensaje veneno | Tras N intentos fallidos (`maxReceiveCount`), el mensaje se aparta para revisarlo después |
| SQS | FIFO | Orden y sin duplicados, con menos capacidad | Cobro duplicado | La cola estándar entrega **al menos una vez**: puede repetir mensajes. FIFO procesa exactamente una vez |
| ALB | Health checks | No manda tráfico a instancias rotas | Despliegue roto | — |
| API Gateway | Throttling | Frena a los clientes abusivos | Cliente abusivo | — |
| API Gateway | Caché | Atiende lecturas repetidas | Pico de lecturas | Solo existe en las **REST API**, no en las HTTP API |
| CloudFront | Origin Access Control | El bucket solo se lee a través de CloudFront | Bucket expuesto | — |
| CloudFront | URLs firmadas | El contenido pago no se comparte | Contenido pirateado | — |
| CloudFront | TTL corto | Menos caché, pero los errores no quedan publicados | Error publicado en caché | Las primeras 1.000 invalidaciones de rutas al mes son gratis |
| IAM | MFA | — | Phishing a la consola | — |
| IAM | Roles en lugar de llaves de acceso | — | Llave subida a GitHub | Hay bots que buscan llaves en repos públicos en minutos. AWS puede aplicar una política de cuarentena a una llave expuesta |
| KMS | Rotación automática | Requisito de los clientes regulados | Auditoría exige rotar | Rota el material de la clave cada año, o entre 90 y 2.560 días. El material viejo se guarda para descifrar lo anterior y **no se re-cifran los datos** |
| KMS | Alarma de borrado programado | Cancelas el borrado a tiempo | Alguien programó borrar la clave | Borrar una clave KMS tiene una espera obligatoria de 7 a 30 días. Sin la clave, los datos cifrados no se recuperan |

**Sobre el ejemplo del equipo** ("se filtró la clave de KMS porque no rotaba"): el material de una clave KMS **nunca sale** del servicio sin cifrar, así que no se puede filtrar. Lo que sí se filtra son **secretos**: contraseñas de la base de datos o tokens de APIs. Por eso agregamos **Secrets Manager**, con rotación automática. La rotación de KMS entra por otro lado: es lo que exige una auditoría.

### 8.4 Cartas nuevas: más servicios, cada uno con un evento que lo justifica
| Carta | Capa | Rareza | Mecánica | Dato real |
|---|---|---|---|---|
| Secrets Manager | Seguridad | Poco común | Anula *Contraseña filtrada en un log* | Rota secretos de forma automática; para RDS la rotación ya viene gestionada |
| Shield Advanced | Seguridad | Legendaria | Anula el DDoS y devuelve el costo extra de escalar durante el ataque | Shield Standard es gratis y siempre está activo. Advanced suma protección de costos y un equipo de respuesta |
| Inspector | Seguridad | Poco común | Elimina 1 carta *CVE sin parchear* por contrato | Escanea vulnerabilidades en EC2, imágenes de contenedores y Lambda |
| Security Hub | Seguridad | Rara | Muestra antes del contrato a qué eventos eres vulnerable | Reúne hallazgos y controles de buenas prácticas |
| AWS Config | Seguridad | Poco común | Anula *Alguien cambió el security group* | Registra cada cambio de configuración y evalúa reglas de cumplimiento |
| AWS Backup | Seguridad | Rara | Pone backup a todas tus cartas de Datos | Centraliza los respaldos de RDS, DynamoDB, EBS, S3 y otros |
| Systems Manager | Seguridad | Común | Anula *Puerto 22 abierto al mundo* | Session Manager da acceso a la instancia sin abrir puertos ni usar SSH |
| Aurora | Datos | Legendaria | Base con Multi-AZ incluido y mucha capacidad de lectura | Guarda 6 copias en 3 AZ y admite hasta 15 réplicas |
| OpenSearch | Datos | Poco común | Cumple el requisito nuevo «búsqueda» | Motor de búsqueda y análisis |
| Bedrock | Cómputo | Rara | Cumple «IA» pagando por uso, en lugar del costo fijo de EC2 g | Modelos de base por API, sin administrar GPUs |
| SES | Integración | Común | Cumple el requisito nuevo «correos» | Las cuentas nuevas empiezan en **sandbox**: solo envían a direcciones verificadas. Evento: *Sigues en el sandbox* |
| Compute Optimizer | Seguridad | Común | −20 % de costo en las EC2 que sobran | Recomienda el tamaño correcto según el uso real |
| EKS | Cómputo | Rara | Mucha capacidad, pero un costo fijo extra por clúster | El plano de control se cobra por hora |
| VPC Endpoint | Integración | Común | Anula *Factura de NAT Gateway* | Los endpoints de gateway para S3 y DynamoDB son gratis; el NAT Gateway cobra por GB procesado |

Contando las cartas que pasan a ser configuraciones, el juego queda con unos **40 servicios y unas 40 configuraciones**.

### 8.5 Eventos sorpresa
- **Cada día** hay una probabilidad de evento: 25 % en el acto 1, 40 % en el acto 2 y 55 % en el acto 3.
- **Está oculto** hasta que pasa. CloudWatch (alarmas) o GuardDuty avisan un día antes.
- **Los bots dejan de ser parte de la mezcla del cliente:** llegan como evento.
- **Las condiciones de la v3 se reparten:** las que son incidentes pasan a este mazo de eventos, con su defensa; las que son rasgos del cliente (por ejemplo, cuota de concurrencia) quedan visibles en la oferta.
- **La simulación lo celebra:**
  - si hay defensa, *"¡DROP TABLE! Tu RDS tenía PITR: recuperada en medio día"*;
  - si no, *"Sin backup: perdiste 2 días de pedidos"*.

| Evento | Defensa | Sin defensa | ¿Ficción? |
|---|---|---|---|
| Alguien hizo `DROP TABLE` | PITR o AWS Backup | La base vale 0 por 2 días y hay multa | No |
| Ransomware cifra tus archivos | Versionado u Object Lock | S3 vale 0 por 1 día y hay multa | No |
| Bucket expuesto en redes sociales | Bloqueo de acceso público u OAC | Filtración: multa y −0,5 de Satisfacción | No |
| Caída de una AZ | Multi-AZ o varias AZ | La capa sin defensa queda a la mitad | No |
| Región caída | Tablas globales, replicación entre regiones o Route 53 con failover | Todo a 0 por 1 día | No |
| Bucle infinito en Lambda | Concurrencia reservada | Lambda cuesta ×10 ese día | No |
| Un influencer te mencionó | Réplica, DAX, caché de API Gateway o CloudFront | Demanda ×5 de lecturas | No |
| Mensaje veneno | DLQ en SQS o Lambda | La cola se traba por 1 día | No |
| Cobro duplicado | Cola FIFO | Multa y −0,3 de Satisfacción | No |
| Despliegue roto | Health checks o CodeDeploy | Cómputo en 0 por 1 día | No |
| Llave subida a GitHub | Roles en lugar de llaves, o GuardDuty | Criptominero: costo ×3 en EC2 | No |
| Contraseña filtrada en un log | Secrets Manager | Filtración y multa | No |
| Phishing a la consola | MFA | Un servicio al azar se apaga por 1 día | No |
| Puerto 22 abierto al mundo | Systems Manager | Entra una carta *CVE sin parchear* | No |
| Factura de NAT Gateway | VPC Endpoint | +$ de costo ese día | No |
| Recuperación de capacidad Spot | No usar Spot, o tener Auto Scaling | Las EC2 Spot se apagan por 1 día | No |
| Sigues en el sandbox de SES | Haber pedido salir del sandbox (configuración de SES) | No se cumple «correos» ese día | No |
| Error publicado en caché | TTL corto | −0,3 de Satisfacción por 1 día | No |
| AWS cerró EC2 por mantenimiento | Cómputo que no sea EC2 | Las EC2 valen 0 por 1 día | **Sí** |
| Tráfico interplanetario | Auto Scaling o SQS | Demanda ×10 por 1 día | **Sí** |
| Final del Mundial | — | Nadie entra: demanda ×0,2 (bueno para ahorrar costos) | No |

### 8.6 Jefes visibles desde la tienda
El jefe del acto **se ve antes de entrar a la tienda**, así puedes comprar para enfrentarlo:

| Jefe | Regla | Defensa | Lección |
|---|---|---|---|
| Black Friday | Demanda ×4 en los días 5 y 6 | Auto Scaling, colas, caché | Elasticidad |
| Venció tu Savings Plan | Lo que más usas cuesta ×3 | Variedad de servicios | No casarse con un solo diseño |
| El CEO leyó un blog | Mínimo 7 cartas en el tablero o −50 % de Satisfacción | Cartas baratas | Complejidad accidental |
| Mundo al revés (ficción) | Las lecturas se vuelven escrituras | Bases que escriben bien, SQS | Elegir la base según el patrón de acceso |
| Migración forzada (ficción) | EC2 se convierte en Lambda y Lambda en EC2 | Configurar ambas | Trade-offs entre servidor y serverless |
| Auditoría | Cada configuración de seguridad que falte cuesta $ | Cifrado, MFA, CloudTrail, rotación | Cumplimiento |
| Región caída | Un día entero sin la región | Multi-región | Recuperación ante desastres |

### 8.7 Equipo (los comodines)
- Hay **5 puestos**.
- Se compran en la tienda, con rareza, y se pueden vender.
- Todos son personajes ficticios.

| Personaje | Rareza | Efecto |
|---|---|---|
| Becaria entusiasta | Común | +0,2 de Satisfacción por cada carta común en el tablero |
| Ingeniero de las 3 a.m. | Común | Días con pico ×2; días tranquilos ×0,5 |
| Arquitecta minimalista | Poco común | ×3 si hay 4 cartas o menos en el tablero |
| Fan de los microservicios | Poco común | +0,1 por carta en el tablero, pero cada carta cuesta +10 % |
| El que no documenta | Rara | ×2; si lo vendes, pierdes 2 cartas al azar |
| Pasante con acceso root | Poco común | +2 cartas por mano; 10 % diario de filtración salvo que tengas IAM |
| Cuy de producción | Rara | +×0,5 permanente por cada evento al que sobrevives |
| Experta en FinOps | Común | −15 % de costo variable |
| Paranoica de seguridad | Poco común | Los eventos de seguridad sin defensa solo cuestan la mitad |
| Consultor carísimo | Rara | ×1,5 de Satisfacción; cobra $ fijo por contrato |

### 8.8 Inicio, tienda y rarezas
**Mazo inicial clásico, sin serverless:** ALB, EC2 m ×2, RDS, S3, SQS, IAM y CloudWatch (8 cartas), sin configuraciones. Lambda y API Gateway pasan a ser raras.

**Los 3 mazos:**
- **Startup:** más caja y créditos.
- **Corporativo:** una ranura de seguridad extra y su RDS empieza con backup.
- **Fintech:** empieza con KMS y CloudTrail; sus clientes pagan ×1,5, pero exigen cifrado.

**Tienda después de cada contrato:**
- 2 cartas;
- 1 paquete de configuración (eliges 1 de 3);
- 1 persona del Equipo;
- 1 práctica;
- volver a sortear (cuesta $);
- desmantelar una carta.

**Rareza según el acto:**

| Acto | Común | Poco común | Rara | Legendaria |
|---|---|---|---|---|
| 1 | 70 % | 25 % | 5 % | 0 % |
| 2 | 50 % | 35 % | 13 % | 2 % |
| 3 | 35 % | 35 % | 25 % | 5 % |

**Mano:** 6 cartas en lugar de 7, para que no se vea todo el mazo en cada contrato.

### 8.9 Balance: metas exponenciales
- **La Satisfacción base baja:** cada pilar suma +0,05 y cada combo +0,15, la mitad que en la v4. Los multiplicadores grandes salen del Equipo y de las configuraciones.
- **Metas orientativas**, a calibrar con el bot:

| Acto | Contrato 1 | Contrato 2 | Jefe |
|---|---|---|---|
| 1 | $100 | $150 | $250 |
| 2 | $500 | $800 | $1.200 |
| 3 | $2.500 | $4.000 | $6.000 |

Sin construir nada, se pierde en el acto 2. Con una buena combinación de configuraciones y Equipo, las ganancias crecen más rápido que las metas.

### 8.10 Los dominios del examen Cloud Practitioner como columna del contenido
Cada evento sale de un "¿por qué usarías X?" del examen CLF-C02. La revisión del contrato muestra el **dominio** de cada evento junto al porqué real. El final de la partida resume qué dominios dominó el jugador y en cuáles cayó: es lo que le conviene repasar.

| Dominio del examen | Eventos | Cómo te cuidas |
|---|---|---|
| **Conceptos de nube** | Pico viral, Black Friday, caída de una AZ o de una región, tráfico interplanetario | Elasticidad (Auto Scaling), alta disponibilidad (Multi-AZ), varias regiones, colas |
| **Seguridad y cumplimiento** | Phishing, llave filtrada, contraseña en un log, DDoS, bucket público, ransomware, auditoría | MFA, roles de IAM, Secrets Manager, Shield o WAF, bloqueo de acceso público, versionado, Config, Inspector, Macie. El **modelo de responsabilidad compartida** explica qué parte del incidente te toca a ti y cuál es de AWS |
| **Tecnología y servicios** | `DROP TABLE`, despliegue roto, mensaje veneno, cobro duplicado, AWS cerró EC2 | PITR o AWS Backup, health checks o CodeDeploy, DLQ, colas FIFO, cómputo variado |
| **Facturación, precios y soporte** | Bucle infinito en Lambda, factura del NAT Gateway, venció tu Savings Plan, recuperación de Spot | Concurrencia reservada, VPC Endpoint, Savings Plans o Spot bien usados, Budgets, planes de soporte |

Servicios del temario para fases siguientes: Artifact (reportes de cumplimiento), Organizations y SCP, Snowball, Storage Gateway, DMS, Direct Connect o VPN, Elastic Beanstalk, Lightsail, Global Accelerator y AWS Health.

### 8.11 Fases de implementación
- **Fase A:**
  1. configuraciones (motor e interfaz);
  2. eventos sorpresa con su defensa;
  3. jefes visibles desde la tienda;
  4. mazo inicial clásico y rarezas en la tienda;
  5. metas exponenciales;
  6. cartas nuevas cuya mecánica es solo "anula el evento X" (baratas de agregar).
- **Fase B:** el Equipo.
- **Fase C:** el resto de las cartas nuevas con mecánica propia (Aurora, EKS, Bedrock, OpenSearch, SES).

### 8.12 Estado de la implementación (Fase A, 13 dic 2026)
Implementado y con diferencias respecto de la propuesta:

- **Configuraciones (33):** las de la tabla §8.3, salvo el *Savings Plan* por carta. *Compute Savings Plans* se queda como buena práctica global, porque en AWS el compromiso es a nivel de cuenta, no de instancia. *Cifrado de RDS* solo llega con bases nuevas de la tienda o en el mazo Fintech.
- **Pasaron a ser configuraciones:**
  - los tipos de EC2 (t, c, r, i, g);
  - Glacier (ciclo de vida de S3);
  - RDS Proxy;
  - Multi-AZ, Auto Scaling y Spot, que eran prácticas;
  - la réplica de lectura, que era una mejora.

  *AWS Backup* pasó a ser una carta, que aplica PITR y versionado a todo el mazo. Se quitaron la práctica *Backup* y la mejora *S3 Intelligent-Tiering*.
- **Eventos sorpresa (22):** los de §8.5, más *Script de limpieza*, *SSRF*, *Ola de bots* y *DDoS*. El evento «Un influencer te mencionó» no se agregó porque ya existe *Viral*.
  - **Frecuencia por día:** 20 % en el acto 1, 33 % en el 2 y 45 % en el 3. Nunca hay evento el día 1; en el primer contrato la probabilidad es la mitad, y en los jefes también.
  - **Las condiciones del cliente** «Incidente de servicio», «Despliegue defectuoso» y «DDoS» pasaron a ser eventos.
- **Cartas nuevas (7):** Secrets Manager, Shield Advanced, Inspector, AWS Config, AWS Backup, Systems Manager y VPC Endpoint. Quedan para la Fase C: Security Hub, Compute Optimizer, Aurora, OpenSearch, Bedrock, SES y EKS.
- **Jefes nuevos:**
  - *Venció tu descuento*: el servicio más repetido triplica su costo fijo.
  - *El CEO leyó un blog*: desde el día 3, con menos de 6 cartas en el tablero la Satisfacción cae a la mitad.
  - *Mundo al revés* (ficción).

  Reparto por acto: en el acto 1, Black Friday o el CEO; en el acto 2, Falla de AZ, Auditoría, Factura sorpresa, Venció tu descuento o Mundo al revés; en el acto 3, Región caída. *Factura sorpresa* pasó al acto 2: con una arquitectura de costo fijo no tenía defensa en el acto 1.
- **Auditoría:** cada control que falte cuesta el 10 % de la ganancia. Los controles son IAM con MFA, KMS con rotación, CloudTrail y la RDS cifrada; GuardDuty reduce la multa a la mitad.
- **Oferta segura:** en el Tablero de guardia una de las dos ofertas, y siempre el cliente del jefe, puede atenderse con el mazo actual. Sin esto, la mitad de las partidas morían en el contrato 2 por falta de cartas.
- **Tienda:**
  - 2 servicios (35 % llegan con una configuración ya puesta);
  - 3 configuraciones aplicables a tu mazo;
  - 1 buena práctica;
  - 1 mejora;
  - la opción de desmantelar.
- **Rarezas por acto:** las de la tabla §8.8. Lambda, API Gateway y DynamoDB son raras; Shield Advanced es legendaria.
- **Mazos** (actualizado tras la prueba de juego):
  - Base de todos: ALB, RDS, S3, SQS, IAM y CloudWatch, más 2 EC2: Startup con 2 EC2 t; Corporativo y Fintech con 1 EC2 m y 1 EC2 t.
  - Startup: $100 y créditos de startup.
  - Corporativo: $150, +1 cupo de Seguridad y RDS con PITR. *(Reemplazado: ver la nota sobre mazos iguales en `docs/decisiones.md`.)*
  - Fintech: $100, KMS, CloudTrail, RDS cifrada y pago ×1,3.
- **Mano** de 6 cartas.
- **Balance:**
  - Satisfacción: +0,05 por pilar y +0,15 por combo. Las configuraciones también suman pilares.
  - Las metas siguen siendo un factor de la demanda: acto 1 = 0,7 / 0,8 / 0,8; acto 2 = 0,6 / 0,7 / 0,7; acto 3 = 0,5 / 0,55 / 0,6.
  - El bot miope (300 partidas por mazo, compra lo que piden los clientes) gana el 11 % con Startup, el 11 % con Corporativo y el 3 % con Fintech.
  - En el acto 1 el bot gana entre 1,3 y 1,7 veces la meta (antes, 2,6 veces). El jefe final es el gran filtro: lo supera el 42 % de quienes llegan.
- **Ejemplo de referencia de §2.4 recalculado** (100 % lecturas, sin eventos): serverless **$611,6** y EC2 **$171,1**. Baja por la nueva Satisfacción.
- **Cartas con mecánica propia:** ver §8.14 (Fase C).

### 8.13 Estado de la implementación (Fase B: el Equipo, 13 dic 2026)
- **5 puestos.** La tienda ofrece **1 integrante** por visita, en primer lugar y con rareza: común $100, poco común $150 y rara $200 en el acto 1, multiplicado por el acto. Despedir devuelve la mitad del precio.
- **Valores finales** (cambian respecto de la tabla de §8.7):

| Personaje | Rareza | Efecto implementado |
|---|---|---|
| Becaria entusiasta | Común | +0,1 de Satisfacción por cada carta común o inicial en el tablero |
| Experta en FinOps | Común | −20 % de costo variable |
| Ingeniero de las 3 a.m. | Común | ×2 en días con pico (campaña, viral, Black Friday, tráfico interplanetario); ×0,5 en días tranquilos (feriado, Mundial) |
| Arquitecta minimalista | Poco común | ×2,5 con 4 cartas o menos en el tablero |
| Fan de los microservicios | Poco común | +0,15 por carta en el tablero; costos fijos +10 % |
| Pasante con acceso root | Poco común | +2 cartas en la mano; sin IAM en el tablero, 10 % diario de filtración (multa y −0,3) |
| Paranoica de seguridad | Poco común | Los eventos de seguridad que te golpean cuestan la mitad |
| El que no documenta | Rara | ×1,5; si lo despides, pierdes 2 cartas al azar |
| Cuy de producción | Raro | +0,2 permanente por cada evento defendido mientras está en el equipo |
| Consultor carísimo | Raro | ×2; cobra 3 unidades de precio al cerrar cada contrato |

- **Retratos:** 10 retratos propios generados con Gemini (`public/assets/equipo-*.webp`, prompts en `assets/ASSETS.md`).
- **Metas exponenciales:** con el Equipo los multiplicadores se acumulan y las metas del §8.12 quedaron cortas (el bot ganaba el 54 %). Factores nuevos:
  - acto 1: 0,7 / 0,8 / 1,2;
  - acto 2: 1,3 / 1,8 / 2,2;
  - acto 3: 1,6 / 2,0 / 1,3.

  Como la demanda y el pago también crecen por acto, la meta absoluta sube mucho más rápido que antes.
- **Balance (bot miope, 300 partidas por mazo, contrata Equipo cuando puede):**
  - Gana el 22 % con Startup, el 19 % con Corporativo y el 6 % con Fintech.
  - Con el Consultor gana el 51 % y con El que no documenta el 42 % (son raros). Con la Arquitecta minimalista gana el 17 %: el bot no planifica tableros chicos.
- **El ejemplo de referencia** sigue igual, porque se calcula sin Equipo: $611,6 y $171,1.

### 8.14 Estado de la implementación (Fase C: cartas con mecánica propia, 13 dic 2026)

| Carta | Capa | Rareza | Mecánica implementada |
|---|---|---|---|
| Aurora | Datos | Legendaria | 300k de capacidad relacional ($32/día). Cumple «relacional», sobrevive a la caída de una AZ y al mantenimiento sin configurar nada. Admite PITR, Protección contra borrado, Cifrado y RDS Proxy |
| OpenSearch | Datos | Poco común | Cumple el requisito nuevo «búsqueda» y responde el 20 % de las lecturas antes de la base |
| SES | Integración | Común | Cumple el requisito nuevo «correos». Evento *Sigues en el sandbox*, defensa: configuración *Acceso a producción* |
| Bedrock | Cómputo | Rara | Cumple «IA» pagando por uso ($0,25 por mil), sin capacidad propia: necesita otro cómputo. Evento *Cuota de tokens agotada*, defensa: *Throughput aprovisionado* ($10/día) |
| EKS | Cómputo | Rara | 150k de base (450k con ALB, $0,15 por mil extra) y $30/día por el clúster. Con ALB sobrevive a la caída de una AZ |
| Compute Optimizer | Seguridad y operación | Común | Si el cómputo fijo se usa a menos del 70 %, EC2, Fargate y EKS cuestan −25 % |
| Security Hub | Seguridad y operación | Rara | El contrato muestra a qué eventos sorpresa del acto es vulnerable la arquitectura desplegada, con su defensa |

- **Requisitos nuevos:** «búsqueda» (OpenSearch) y «correos» (SES).
- **Requisitos con alternativas:** «relacional» se cumple con RDS o Aurora, e «IA» con EC2 g o Bedrock. La oferta segura del Tablero ya considera estas alternativas.
- **Clientes nuevos:**
  - *Boletín de ofertas* (correos y archivos; actos 1 a 3).
  - *Bolsa de empleo* (búsqueda y usuarios; actos 2 y 3).
- **Eventos nuevos (2):** *Sigues en el sandbox de SES* (facturación y soporte) y *Cuota de tokens agotada* (tecnología). En total son 24 eventos.
- **Balance (bot, 300 partidas por mazo):** gana el 22 % con Startup, el 26 % con Corporativo y el 8 % con Fintech. El ejemplo de referencia no cambia: $611,6 y $171,1.
- **Arte:** las 14 cartas nuevas de la v5 tienen ilustración propia generada con Gemini (prompts en `assets/ASSETS.md`).

### 8.15 Ajuste tras la prueba de juego: tipos de EC2
Comprar un tipo de instancia lo desbloquea para todas las EC2, y cada una lo elige en el tablero con el botón «m ⇄». Así una EC2 puede ser t (barata) para un cliente chico y c (potente) para un pico, sin quedar cara para siempre. El tipo no ocupa ranura de configuración. Lo mismo vale para **Spot** (EC2) y **Multi-AZ** (EC2, RDS y ElastiCache): se desbloquean una vez y cada carta los activa o desactiva en el tablero, porque son decisiones que dependen del cliente (Spot es barato pero frágil; Multi-AZ cuesta más pero sobrevive a la caída de una zona). Detalle en `docs/decisiones.md`.
