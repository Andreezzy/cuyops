# Diseño del juego v2: CuyOps, consultora de arquitecturas

> Estado: **aprobado e implementado** para los capítulos 1 y 2 (niveles 1 a 9). Los capítulos 3 a 5 quedan como continuación. La v1 (roguelike de contratos con mano aleatoria) quedó en `docs/diseno-juego-v1.md` como histórico.

## 1. Idea en 10 segundos

**Trabajas en CuyOps, una consultora que diseña arquitecturas en AWS.** Cada nivel es un cliente con un caso real. Armas su arquitectura con cartas, la simulas día por día y la corriges cuando algo sale mal. Cada caso te enseña un servicio o una característica nueva, y a veces lo que parece la solución es un señuelo.

Inspiración: los juegos de gestión al estilo Kairosoft (progreso visible, desbloqueos que explican su porqué, sorpresas). Sin copiar nombres, arte ni música.

## 2. Por qué cambiamos

En la v1 había más sistemas de los que el jugador alcanzaba a ver (mazos, mano aleatoria, prácticas, deuda técnica, presupuesto de errores, tienda de cartas). En una partida completa ni siquiera se llegaban a usar las cartas extra. La v2 es **lineal en lo que se aprende**, pero no te lleva de la mano: el cliente habla de necesidades, el catálogo describe servicios y unir las dos cosas es trabajo del jugador.

## 3. Estructura

- **Campaña de niveles** agrupados en capítulos (§7). Cada nivel es un cliente.
- Al empezar solo tienes **EC2 (clase t)**: la base de datos se instala en un servidor propio. RDS es la lección del nivel 1 y S3 la del nivel 3.
- Cada nivel agrega al catálogo **lo nuevo** (el servicio o la característica de la lección) **junto con 1 o 2 señuelos** (§6). El jugador no sabe cuál es cuál.
- Todo lo que entra al catálogo se queda para siempre. El catálogo crece y elegir se vuelve más difícil de forma natural.
- **Fallar un nivel no termina la partida:** se reintenta, y el evento sorpresa puede ser otro.

## 4. Un nivel, paso a paso

1. **Encargo.** El cliente cuenta su caso en sus palabras, sin nombrar servicios. Datos visibles: tráfico esperado, presupuesto diario de nube y pago al terminar.
2. **Armado.** Colocas cartas del catálogo en el tablero, con sus configuraciones (clase, Multi-AZ, etc.), como hoy. No hay mano aleatoria.
3. **Un día a la vez.** Un botón corre **solo el día siguiente** (texto tentativo: «▶ Día 2»). El día se ve animado en pocos segundos.
4. **Reporte del día.** Estado, avance, costo contra presupuesto, métricas y, si hubo un evento, qué pasó.
5. **Vuelta al paso 2.** Antes de cada día puedes cambiar la arquitectura: agregar, quitar o cambiar de clase. Si el día 1 salió mal, el día 2 lo arreglas.

### Resultado de cada día

| Estado | Cuándo | Avance |
|---|---|---|
| 🟢 Bien | Se atendió todo, sin pasarse del presupuesto | +20 % |
| 🟡 Parcial | Se atendió entre 80 % y 99 %, **o** la factura pasó el presupuesto en hasta un 30 % | +13 % |
| 🔴 Mal | Se atendió menos del 80 %, falta una pieza obligatoria, se perdieron datos o la factura pasó el presupuesto en más de un 30 % | −10 % |

- Al llegar a **100 %** el nivel se completa y el cliente paga.
- Hay **8 días como máximo**. Si se acaban, o hay **3 días rojos**, el cliente se va y se reintenta el nivel.
- Un día amarillo vale +13 % para que pasarse del presupuesto todos los días no haga perder: se termina en 8 días con ★.
- **Estrellas:** 5 días ★★★, 6 o 7 días ★★, 8 días ★. **+1 ★** si el evento sorpresa no te hizo daño porque lo anticipaste.

## 5. Lo que hace que no sea fácil

Si lo nuevo se pudiera poner el día 1 sin costo, el jugador lo haría siempre y ganaría sin pensar. Para evitarlo:

1. **Presupuesto ajustado.** Pasarse deja el día en 🟡. Poner todo desde el día 1 no hace perder, pero hace ganar poco. Hay que **escalar en el momento justo**.
2. **Tráfico que cambia y pronóstico.** Cada día trae un pronóstico («mañana hay promoción: el doble de visitas»), y CloudWatch muestra las métricas de ayer (CPU, conexiones a la base, visitas perdidas). Se juega leyendo métricas.
3. **Nada hace magia.** Lo nuevo solo funciona bien armado: un ALB con una sola EC2 no sirve, dos EC2 en la misma zona no sobreviven a que se caiga esa zona, y un ALB con dos EC2 t igual no aguanta el triple de tráfico.
4. **Sorpresa aleatoria.** Cada nivel tiene 2 o 3 eventos posibles y en cada intento cae uno, en un día al azar entre el 2 y el 4. Desde el capítulo 2 también aparecen **eventos de repaso** de lecciones anteriores.
5. **Señuelos** (§6).

## 6. Señuelos y descripciones

- Los señuelos son **servicios reales** que no resuelven el caso de ese nivel. Nunca se inventan servicios.
- **Cada carta tiene una descripción corta en lenguaje simple**: qué es y para qué sirve. Así quien no conoce AWS puede razonar en lugar de adivinar.
- Si colocas un señuelo, cobra su costo y no ayuda. El reporte explica por qué: «CloudFront guarda en caché contenido que se repite; las reservas del gimnasio cambian en cada visita».
- Muchos señuelos son la respuesta de un nivel posterior. Así el jugador conoce un servicio antes de necesitarlo.

## 7. Mapa de niveles

Al empezar: **EC2 t**, con la opción de instalar la base de datos en el servidor. En la implementación, S3 pasó a ser la lección del nivel 3 (con Glacier como señuelo) y la notaría usa KMS como señuelo. «Lo nuevo» es la lección; los señuelos entran al catálogo junto con lo nuevo.

### Capítulo 1: Lo básico

| # | Cliente | Lo que pide | Sorpresas posibles | Lo nuevo | Señuelos | Lección |
|---|---|---|---|---|---|---|
| 1 | Sushi bar | Web con menú y reservas, «no podemos perder una reserva» | Falla el disco de la base | RDS | EC2 m | Base propia en EC2 contra base administrada; responsabilidad compartida |
| 2 | Tienda de ropa | Vender en línea | Campaña en redes: el triple de visitas | Clases EC2 m y c | RDS más grande | Escalar hacia arriba; el cuello de botella manda |
| 3 | Estudio de fotos | Que sus clientes suban fotos | El disco de la EC2 se llena | (S3, ya disponible) | EC2 m, guardar fotos en RDS | Almacenamiento de objetos |
| 4 | Gimnasio | Reservas de clases | Falla una instancia / un influencer triplica el pico | ALB | CloudFront, ElastiCache | Escalar hacia los lados, balanceo de carga |
| 5 | Cine | Venta de entradas | Estreno con pico corto, servidores ociosos el resto del día | Auto Scaling | Savings Plans, EC2 c | Elasticidad: pagar solo lo que usas |

### Capítulo 2: Confiabilidad

| # | Cliente | Lo que pide | Sorpresas posibles | Lo nuevo | Señuelos | Lección |
|---|---|---|---|---|---|---|
| 6 | Clínica | Agenda de citas «que nunca se caiga» | Se cae una zona de disponibilidad | Multi-AZ | AWS Backup, réplica de lectura | Zonas, alta disponibilidad; copia ≠ disponibilidad |
| 7 | Notaría | Guardar contratos escaneados | Alguien sobrescribe un contrato | Control de versiones de S3 | Glacier, KMS | Recuperar objetos |
| 8 | Archivo municipal | Guardar documentos 10 años, casi nunca se leen | La factura de S3 se dispara | Glacier + reglas de ciclo de vida | Savings Plans, S3 One Zone-IA | Clases de almacenamiento por costo |
| 9 | Tienda de ropa (vuelve) | Catálogo con mucho tráfico | La base se satura de lecturas | Réplica de lectura, ElastiCache | EC2 c, Multi-AZ | Separar lecturas, caché |

### Capítulo 3: Seguridad

| # | Cliente | Lo que pide | Sorpresas posibles | Lo nuevo | Señuelos | Lección |
|---|---|---|---|---|---|---|
| 10 | Startup de apps | Su backend | Un desarrollador sube claves de acceso a GitHub | Roles de IAM | KMS, GuardDuty | Sin claves fijas, menor privilegio |
| 11 | Cooperativa de ahorro | Pasar una auditoría | «Los datos deben ir cifrados con claves que controlemos» | KMS | IAM, Secrets Manager | Cifrado en reposo |
| 12 | Farmacia en línea | Vender medicamentos | Bots / inyección SQL | WAF (exige ALB o CloudFront) | Shield, GuardDuty | Firewall de aplicaciones |
| 13 | Agencia de viajes | Sistema de reservas | La contraseña de la base estaba en el código | Secrets Manager | KMS, CloudTrail | Guardar y rotar secretos |
| 14 | Colegio | Notas en línea | Inicios de sesión raros a las 3 a. m. | GuardDuty | CloudTrail, Inspector | Detección de amenazas |

### Capítulo 4: Desacoplar y llegar lejos

| # | Cliente | Lo que pide | Sorpresas posibles | Lo nuevo | Señuelos | Lección |
|---|---|---|---|---|---|---|
| 15 | Delivery de pollos | Pedidos en hora punta | Se pierden pedidos en el pico | SQS | SNS, EC2 c | Colas que absorben picos |
| 16 | Delivery (vuelve) | Avisar a cocina, repartidor y cliente | Un aviso falla y nadie se entera | SNS | SQS, CloudWatch | Publicar y suscribir |
| 17 | Tienda de ropa (vuelve) | Abre en Chile | Las fotos cargan lento allá | CloudFront | EC2 c, ElastiCache | CDN, ubicaciones de borde |
| 18 | Startup (vuelve) | — | Se enteran de la caída por redes sociales | Alarmas de CloudWatch | CloudTrail, GuardDuty | Observabilidad |

### Capítulo 5: Serverless y costos

| # | Cliente | Lo que pide | Sorpresas posibles | Lo nuevo | Señuelos | Lección |
|---|---|---|---|---|---|---|
| 19 | Panadería | Página con el menú, casi sin presupuesto | Una EC2 se come el presupuesto | Sitio estático en S3 | EC2 t, Lambda | El servicio más simple que alcanza |
| 20 | Concurso de TV | Votos solo durante el programa | Mucho tráfico una hora, nada el resto | Lambda + API Gateway | Auto Scaling, Spot | Serverless, pago por uso |
| 21 | Concurso (vuelve) | Millones de votos | RDS no aguanta las escrituras | DynamoDB | RDS más grande, ElastiCache | Clave-valor que escala sola |
| 22 | Productora de video | Procesar videos | La factura de cómputo es enorme | Spot, Savings Plans | Auto Scaling | Modelos de precio |

Los 22 niveles cubren los cuatro dominios del examen Cloud Practitioner (CLF-C02). El plan de implementación de los capítulos 3 a 5 está en `docs/capitulos-3-a-5.md`.

## 8. Ejemplo: nivel 4, gimnasio (números implementados; tamaños desde la ronda de pruebas)

Presupuesto: $13 al día. Tráfico: 14 mil visitas diarias, pico de noche ≈ 1.167 visitas por hora. Lo nuevo: ALB ($2 al día). Señuelos: CloudFront y ElastiCache. Sorpresa: falla un servidor de noche, o una influencer trae 2,5 veces el tráfico de la noche.

| Arquitectura | Costo | Falla un servidor | Influencer (≈ 2.900/h) | Resultado típico |
|---|---|---|---|---|
| Una EC2 m5.large (1.600/h) + RDS | $7 | 🔴 la web se cae de noche | — | 7 días, ★★ |
| Una EC2 m5.xlarge (3.200/h) + RDS | $11 | 🔴 la web se cae de noche | — | 7 días, ★★ |
| ALB + 2 EC2 t3.small + RDS | $9 | 🟡 queda 800/h | — | 6 o 7 días, ★★ |
| **ALB + 2 EC2 m5.large + RDS** | **$13** | 🟢 el ALB deja de enviar al caído | — | **5 días, ★★★** |
| ALB + 2 EC2 m5.large + RDS + CloudFront | $15 | 🟢 | — | 🟡 todos los días: 8 días, ★ |

Quien pone una sola EC2 c grande aguanta el pico, pero cae si falla la instancia: escalar hacia arriba no es lo mismo que escalar hacia los lados. Quien pone CloudFront paga de más sin ganar nada, y el reporte le explica por qué. El nivel 5 (Auto Scaling) resuelve la molestia de ajustar la capacidad a mano.

Este ejemplo sirve de verificación manual de la simulación: si un cambio lo rompe, revisar el balance.

## 9. Economía

- **Dinero de la consultora:** entra con el pago de cada nivel más un **bono por ahorro**: lo que la factura quedó por debajo del presupuesto en los días verdes. Repetir un nivel ya completado paga solo el bono.
- **Se gasta en el mercado:** cada nivel trae al mercado su lección y sus señuelos, y todo se aprende pagando (servicios, clases y opciones). Aprender un señuelo no rompe nada, pero gasta dinero. Lo aprendido queda para siempre.
- **La factura de AWS la paga el cliente** con su presupuesto diario. Por eso el costo se mide contra ese presupuesto.
- Los costos son relativos y la interfaz lo dice. No se citan precios reales.

## 10. Qué se reutiliza y qué se va

- **Se reutiliza:** el motor de simulación (capacidad por capa, costos, cuello de botella, caída de zona), las cartas y sus descripciones, las clases e interruptores, los eventos con CloudWatch y GuardDuty, el arte, la música, el sonido y la pantalla final por dominios del examen.
- **Se va:** elegir mazo, la mano aleatoria, los despliegues de 2 días, la tienda de cartas, las prácticas, el Equipo, los jefes, la deuda técnica y el presupuesto de errores.
- **Cambia:** el motor (`src/engine/sim.ts` y `campaign.ts`) simula **un día por llamada** en tres bloques (madrugada, día y noche) y devuelve, por bloque, lo que llegó, lo atendido, el uso de CPU y de la base, y el cuello de botella. Los niveles son datos (`src/content/levels.ts`): cliente, tráfico, presupuesto, eventos posibles, lo nuevo y los señuelos.

## 11. Preguntas abiertas

1. ¿El Equipo vuelve más adelante (por ejemplo, personajes que dan una pista o una habilidad por nivel), o se queda fuera?
2. ¿Qué capítulos forman el primer demo? Propuesta: capítulos 1 y 2 completos (9 niveles).
3. ¿Hay un modo libre al terminar la campaña (clientes y eventos aleatorios con todo el catálogo)? Le daría rejugabilidad estilo roguelike sin complicar el aprendizaje.

## 12. Ajustes tras la ronda de pruebas (14 dic)

Dos testers (uno novato en AWS y uno experto) jugaron la campaña completa. Cambios:

- **EC2 y RDS por tamaño:** t3.small, m5.large y m5.xlarge (cada tamaño duplica capacidad y precio); RDS db.t3.small y db.m5.large. Escalar hacia arriba es subir de tamaño. Antes había clases t, m y c, y presentar c como «más grande» que m era incorrecto.
- **Días distintos:** el tráfico cambia de un día a otro y el pronóstico anuncia eventos conocidos el día anterior (feriado, semana de inscripciones, viernes de estreno). La sorpresa sigue aparte.
- **Economía más ajustada:** precios del mercado más altos; no alcanza para todo.
- **Castigos:** atender menos del 80 % es rojo (antes 85 %); pasarse del presupuesto en más de un 30 % es rojo.
- **Sorpresas que persisten:** la base en EC2 que pierde su disco queda dañada hasta reemplazarla; los filtros nuevos del nivel 9 siguen; la factura de S3 sube desde el día del aviso.
- **La zona que cae** es la que más arriesga la arquitectura (cualquier zona puede fallar, el juego prueba la peor).
- **Repasos** solo entre el día 2 y el 4.
- **Salir al mapa no reinicia el nivel:** queda «en curso» y se retoma igual.
- **Pantalla de fin de campaña** con el resumen por dominio del examen.
- **Exactitud:** Glacier Flexible Retrieval (no todo Glacier es lento), AWS Backup respalda S3 si el versionado está activo, Auto Scaling necesita un balanceador para repartir (no para existir), CloudFront «ayuda poco» en webs dinámicas, RDS no pierde datos ante una falla de disco (Multi-AZ además evita la caída).
