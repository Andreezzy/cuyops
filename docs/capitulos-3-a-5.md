# Capítulos 3 a 5: plan de implementación

> Estado: **pendiente**. Los capítulos 1 y 2 (niveles 1 a 9) están implementados. Este documento retoma el mapa de `docs/diseno-juego.md` §7 y lo baja a lo que hay que construir, con lo aprendido en los capítulos 1 y 2.

## Reglas de diseño que ya probamos (mantenerlas)

1. **Cada nivel tiene una lección y 1 o 2 señuelos** que llegan juntos al mercado. Los señuelos son servicios reales que no resuelven ese caso; nunca se inventan servicios.
2. **La arquitectura que anticipa la sorpresa y respeta el presupuesto saca ★★★.** La que reacciona tarde, ★★. La que gasta de más, ★. La que nunca reacciona, pierde. Verificarlo con el script de balance antes de cerrar cada nivel.
3. **El encargo insinúa el riesgo con palabras del cliente**, sin nombrar servicios. El pronóstico anuncia los eventos conocidos; la sorpresa no se anuncia.
4. **El mercader y la ficha describen qué es cada cosa, no en qué cliente conviene.** El porqué de un señuelo lo explica el reporte cuando el jugador cae en él.
5. **Exactitud:** todo texto sobre AWS se verifica en la documentación oficial. Los costos son relativos.
6. **Nada de bloqueos:** si un nivel exige comprar algo, comprobar que el dinero de los niveles anteriores alcanza aunque el jugador haya comprado señuelos. Hoy son obligatorios S3 (nivel 3) y ElastiCache, réplica o RDS más grande (nivel 9).
7. **Las sorpresas que dejan algo roto ofrecen cómo arreglarlo** a la vista, como el botón «Reemplazar servidor» del nivel 1.
8. **Si ignorar la lección cuesta un solo día rojo, la sorpresa necesita secuela** (`aftershock` en `levels.ts`): el evento vuelve cada pocos días y el pronóstico avisa el riesgo, sin decir cuándo. Si la repetición exagera lo que pasa en AWS real (fallas de hardware, caída de una zona), se marca como Ficción en el reporte, con cómo es en realidad; si es realista (errores humanos), no. Hoy hay secuelas en los niveles 4, 6 y 7.

## Capítulo 3: Seguridad (niveles 10 a 14)

Es el más barato de construir: casi todo se modela como opciones de servicios existentes y sorpresas que se resisten o no, igual que el versionado de S3 en el nivel 7.

| # | Cliente | Encargo (borrador) | Sorpresa | Lección (se compra) | Señuelos | Cómo se resiste en el motor |
|---|---|---|---|---|---|---|
| 10 | Startup de apps | «Nuestra app guarda fotos de los usuarios. Los desarrolladores trabajan desde sus casas y suben código todos los días.» | Un desarrollador sube por error claves de acceso a un repositorio público | **Rol de IAM** (opción de EC2: el servidor obtiene credenciales temporales, sin claves fijas) | KMS, GuardDuty | Sin rol: datos expuestos → día rojo y nota. Con rol: no hay claves que filtrar |
| 11 | Cooperativa de ahorro | «Nos auditan este mes: los datos de los socios deben ir cifrados con claves que controlemos nosotros.» | La auditoría revisa el cifrado | **KMS** + opción «Cifrado con clave propia» en S3 y RDS | Rol de IAM, Secrets Manager | Sin cifrado con clave administrada por el cliente: multa o día rojo |
| 12 | Farmacia en línea | «Vendemos medicamentos en línea. Ya nos escribieron que hay bots probando cosas raras en el formulario de búsqueda.» | Bots e inyección SQL | **WAF** (exige ALB, CloudFront o API Gateway delante) | Shield, GuardDuty | Sin WAF: parte del tráfico son ataques que llegan a la base. Con WAF asociado: se bloquean |
| 13 | Agencia de viajes | «Heredamos el sistema de otra empresa. No sabemos bien cómo se conecta a la base.» | La contraseña de la base estaba escrita en el código y se filtró | **Secrets Manager** (con rotación) | KMS, CloudTrail | Sin secreto administrado: hay que cambiar la contraseña a mano → día caído |
| 14 | Colegio | «Las notas son privadas. Queremos saber si alguien entra donde no debe.» | Inicios de sesión raros a las 3 a. m. desde otro país | **GuardDuty** | CloudTrail, Inspector | Sin GuardDuty: el acceso pasa días sin detectarse (días rojos). Con GuardDuty: se detecta el mismo día |

**Notas de exactitud (verificar antes de escribir los textos):**
- S3 cifra todo por defecto desde 2023 (SSE-S3). Lo que pide el nivel 11 es **una clave que controla el cliente** (SSE-KMS con clave administrada por el cliente).
- El cifrado en reposo de RDS se elige al crear la base. Activarlo después exige restaurar una copia cifrada, lo que da para una nota del reporte.
- Shield Standard viene incluido y protege contra DDoS de capas 3 y 4. No frena una inyección SQL, que es de capa 7: eso hace WAF.
- GuardDuty detecta amenazas analizando, entre otras fuentes, los eventos de CloudTrail. CloudTrail registra quién hizo qué, pero no avisa solo.
- Inspector busca vulnerabilidades en instancias, contenedores y funciones; no detecta inicios de sesión raros.
- Parameter Store (SecureString) también sirve para guardar secretos. **No usarlo como señuelo del nivel 13**, porque sería una respuesta válida.

**Trabajo de motor:**
- Servicios nuevos en el carril Gestión: GuardDuty, CloudTrail, Inspector, Shield, Secrets Manager. WAF va en Entrada y exige ALB, CloudFront o API Gateway en el tablero.
- Opciones nuevas: rol de IAM (EC2) y cifrado con clave propia (S3 y RDS; exige KMS).
- Sorpresas nuevas: `llave_filtrada`, `auditoria_cifrado`, `bots_sqli`, `secreto_en_codigo` y `acceso_sospechoso`, con su lección y dominio del examen (casi todas de Seguridad y cumplimiento).
- Arte: Inspector, Shield y Secrets Manager ya tienen carta en `public/assets/` (de la v1). Faltan GuardDuty, CloudTrail, WAF e IAM.

## Capítulo 4: Desacoplar y llegar lejos (niveles 15 a 18)

Esfuerzo medio: cada nivel necesita una pieza nueva de simulación.

| # | Cliente | Encargo (borrador) | Sorpresa | Lección | Señuelos | Qué falta simular |
|---|---|---|---|---|---|---|
| 15 | Delivery de pollos | «En la hora del almuerzo y de la cena llegan cientos de pedidos a la vez.» | Se pierden pedidos en el pico | **SQS** | SNS, EC2 más grande | **Cola:** las escrituras que la base no alcanza a procesar esperan en la cola y se atienden después, en vez de perderse |
| 16 | Delivery (vuelve) | «Cada pedido tiene que avisar a la cocina, al repartidor y al cliente.» | Un aviso falla y nadie se entera | **SNS** (publicar y suscribir, envío a varios) | SQS, CloudWatch | **Avisos a varios destinos:** sin SNS, cada destino es una integración aparte que puede fallar |
| 17 | Tienda de ropa (vuelve) | «¡Abrimos en Chile! Allá nos dicen que las fotos tardan en cargar.» | Los usuarios de lejos abandonan por lentitud | **CloudFront** (ya existe como señuelo) | EC2 más grande, ElastiCache | **Distancia:** una parte de las visitas viene de lejos y una parte de ellas se va si no hay CDN |
| 18 | Startup (vuelve) | «La semana pasada nos enteramos por redes sociales de que la app estaba caída.» | Una falla que nadie ve dura horas | **Alarmas de CloudWatch** (y aviso por SNS) | CloudTrail, GuardDuty | **Duración de las fallas:** con alarma, la falla se corrige en minutos (amarillo en vez de rojo) |

**Notas:** el monitoreo básico de CloudWatch (métricas) ya viene incluido y el reporte lo muestra. Lo que se aprende aquí son las **alarmas**, que hay que crear. SQS estándar entrega cada mensaje al menos una vez; FIFO garantiza el orden. No hace falta para el nivel, pero es un buen dato para la ficha.

## Capítulo 5: Serverless y costos (niveles 19 a 22)

El de más esfuerzo: introduce modelos de cómputo y de cobro nuevos.

| # | Cliente | Encargo (borrador) | Sorpresa | Lección | Señuelos | Qué falta simular |
|---|---|---|---|---|---|---|
| 19 | Panadería | «Solo queremos una página con el menú y fotos. Casi no tenemos presupuesto.» | Una EC2 sola ya pasa el presupuesto | **Sitio estático en S3** (opción de S3) | EC2 t3.small, Lambda | **Nivel sin servidor ni base:** solo exige S3. Presupuesto de $1 al día |
| 20 | Concurso de TV | «Los votos llegan solo durante el programa: una hora a la semana, millones de personas.» | Todo el tráfico en una hora, nada el resto | **Lambda + API Gateway** | Auto Scaling, Spot | **Cómputo por solicitud:** Lambda escala por concurrencia y cobra por invocación y duración; no cuesta nada sin tráfico |
| 21 | Concurso (vuelve) | «Ahora son millones de votos y cada uno se guarda.» | La base relacional no aguanta las escrituras | **DynamoDB** (bajo demanda) | RDS más grande, ElastiCache | **Base clave-valor** que escala escrituras sola y cobra por solicitud |
| 22 | Productora de video | «Procesamos videos de noche. No importa si un trabajo tarda un poco más.» | La factura de cómputo es enorme | **Spot** y Savings Plans | Auto Scaling | **Trabajos por lotes:** Spot tiene un gran descuento, pero AWS puede recuperar la instancia con 2 minutos de aviso; el trabajo se reintenta |

**Notas:** Savings Plans ya existe (señuelo del nivel 5) y aquí pasa a ser parte de la respuesta para la carga base estable. Lambda tiene un límite de concurrencia por cuenta y región que se puede ampliar; da para una sorpresa futura.

## Orden recomendado

1. **Capítulo 3 completo:** reutiliza el modelo de sorpresas del nivel 7, aporta mucho al dominio de Seguridad del examen y casi no toca la simulación.
2. **Nivel 19 (sitio estático)** y **nivel 17 (CloudFront):** cambios chicos.
3. **Niveles 15, 16 y 18:** cola, avisos y duración de fallas.
4. **Niveles 20 a 22:** modelos nuevos de cómputo y de base.

Para cada nivel: datos en `src/content/levels.ts`, servicios y opciones en `services.ts`, sorpresas en `events.ts`, notas en `notes.ts`, ficha en `awsFacts.ts`, lógica en `src/engine/sim.ts`. Correr el script de balance y una ronda corta de tester antes de dar el capítulo por cerrado.
