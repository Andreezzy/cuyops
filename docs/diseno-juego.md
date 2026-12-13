# Diseño del juego (fase 0, v2: simulación de días)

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
