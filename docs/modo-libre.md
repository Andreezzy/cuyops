# Modo libre

> Estado: **implementado** (primera versión, 14 dic). La tabla de líderes llega con Cognito, cuando el juego esté terminado.

## 1. Idea en 10 segundos

**Clientes al azar, uno tras otro, cada uno más exigente.** Armas su arquitectura, cobras, aprendes servicios con lo que ganas y sigues hasta que un cliente se te va. No hay un final: la meta es llegar lo más lejos posible.

La campaña enseña paso a paso; el modo libre pone a prueba lo aprendido y le da sentido a una tabla de líderes, porque no tiene un máximo fijo.

## 2. Lo que ya decidimos

- **Dos modos en la portada, los dos disponibles desde el inicio:** Campaña (aprender) y Modo libre (sin fin). Ninguno se desbloquea.
- **Progreso separado:** la campaña y el modo libre no comparten dinero, servicios ni estrellas.
- **Se empieza con lo básico y se compra con lo que pagan los clientes,** como en un roguelike: en cada partida decides qué aprender y cuándo.
- **Las fichas del Libro están todas disponibles** como referencia, porque el modo libre no se trata de descubrir servicios.
- **Un aviso corto en la portada:** «¿Nuevo en AWS? Empieza por la campaña».
- **La partida termina con el primer cliente que se va.** Sin vidas ni reputación: cada cliente cuenta.
- **Todas las partidas son al azar y entran en la tabla;** no hay desafío del día. Cuenta tu mejor partida, no la primera.
- **Llega un cliente por vez.** Elegir entre dos (uno que paga más pero es más difícil) queda como idea para después, si el modo funciona.
- **La tabla de líderes es solo de este modo** (llegará con Cognito, cuando el juego esté terminado). La campaña no tiene puntaje.

## 3. Una partida

1. **Empiezas** con $100 y EC2 (con la opción de base de datos propia).
2. **Llega un cliente** con su encargo, generado con la semilla de la partida (§4). Se juega igual que un nivel de la campaña: tablero vacío, un día a la vez, reporte, corregir entre días, 8 días como máximo, 3 días rojos y el cliente se va.
3. **Si completas al cliente**, cobras su pago más el bono por ahorro, como en la campaña.
4. **Si el cliente se va**, la partida termina.
5. **Entre clientes** pasas por el mercado. Desde el primer cliente está todo el catálogo de la campaña a la venta, con los mismos precios. Comprar algo avanzado demasiado pronto deja sin dinero para lo que el próximo cliente sí necesita: esa es la decisión.
6. **Vuelve al paso 2** con un cliente un poco más exigente.

Una partida debería durar entre 15 y 30 minutos: cada cliente toma de 2 a 3 minutos y una buena partida llega a unos 10 clientes.

## 4. Cómo se genera un cliente

Todo sale de la semilla de la partida y del número de cliente, con `rngFor(seed, 'libre', n)`. Así, la misma semilla produce siempre los mismos clientes, y una Lambda puede volver a simular la partida para validarla.

- **Rubro y nombre:** de una lista de rubros (restaurante, tienda en línea, estudio de fotos, gimnasio, cine, clínica, notaría, archivo, colegio, etc.) y de nombres inventados. El encargo se arma con frases del rubro que insinúan sus necesidades, sin nombrar servicios, como en la campaña.
- **Tráfico:** una base por cliente que crece con el número de cliente, y una forma del día según el rubro (de noche, de día o con picos).
- **Necesidades:** si sube archivos (exige S3), cuántas lecturas hace a la base, cuánto se repite lo que lee (caché) y cuánto contenido estático tiene (CDN).
- **Sorpresas:** se eligen entre las que tienen sentido para ese cliente. Por ejemplo, «Disco lleno» solo si sube archivos, «Filtros nuevos» solo si lee mucho de la base y «La factura de S3 se disparó» solo si guarda archivos. También puede traer eventos anunciados en el pronóstico (feriado, campaña en redes, semana de inscripciones) y secuelas como la del gimnasio.
- **Presupuesto que siempre tiene solución:** el generador arma una arquitectura de referencia que resuelve el caso, la simula con el motor y fija el presupuesto como su costo por un margen. Así nunca sale un cliente imposible; solo uno difícil.
- **Pago:** crece con la dificultad del cliente.

## 5. Cómo sube la dificultad

El tráfico se mide por el **pico de visitas por hora** (en el bloque más cargado del día), no por las visitas del día, para que todos los rubros empiecen parejo: el primer cliente tiene un pico de unas 500 por hora, que una t3.small (800) atiende en un día normal. Cada cliente trae un 15 % más.

| Cliente | Margen del presupuesto | Sorpresas | Qué puede pasar |
|---|---|---|---|
| 1 a 3 | ×1,4 | 1, sin secuela | Falla del disco de la base, falla de un servidor, picos de tráfico (campaña, influencer, función extra) |
| 4 a 6 | ×1,25 | 1, con secuela | Se suman caída de zona, disco lleno, borrados y sobrescrituras |
| 7 a 10 | ×1,15 | 1, y la mitad de las veces 2 | Se suman factura de S3 y filtros nuevos (muchas lecturas) |
| 11 o más | ×1,05 | 2 | Todas |

- **El encargo muestra el riesgo del tramo** (Bajo, Medio, Alto o Extremo), para que se note que la partida se pone más difícil sin anticipar cuál es la sorpresa.
- **Desde el cliente 12, el margen baja 0,08 por cliente** hasta ×0,4. Con un margen menor que 1, ni la mejor arquitectura entra en el presupuesto, así que toda partida termina.
- **Medido con el script de balance:** un jugador que conoce de antemano cada sorpresa y compra lo justo llega a entre 15 y 18 clientes. Un jugador real, sin ver el futuro, debería llegar a unos 10.
- Los números viven en `src/content/libre.ts` (`TIERS`, `FREE_TRAFFIC`, `MARGIN_DECAY`).

## 6. Puntaje y tabla de líderes

- **Por cada cliente completado:** 100 puntos por estrella y 5 por cada $1 que le ahorraste (el mismo ahorro del bono: lo que la factura quedó bajo el presupuesto en los días verdes). Lo calcula el motor (`freePoints` en `src/engine/campaign.ts`; los pesos, en `FREE_SCORE` de `src/content/libre.ts`), así una Lambda puede validarlo. Con 10 por cada $1, en 25 de 60 clientes medidos convenía una arquitectura barata que ignora la sorpresa; con 5, en 5 de 60.
- **Se ve todo el tiempo:** en la barra de arriba, al terminar cada cliente («+450 puntos», con el desglose) y al final.
- **Fin de la partida:** una pantalla con el puntaje, los clientes completados, las estrellas, el ahorro, una tabla por cliente y tu récord (o «¡Nuevo récord!»).
- **La tabla de líderes** ordena por puntaje. Cada cliente se juega una sola vez por partida, así que no se puede repetir uno hasta que salga bien.

## 7. Semilla y validación

- **Todas las partidas son al azar:** cada partida tiene una semilla nueva y todas entran en la tabla. No hay desafío del día (decisión del equipo). La suerte pesa algo, porque a uno le pueden tocar clientes más fáciles; lo compensa que cuenta la mejor partida.
- **Validación (cuando llegue el backend):** al terminar, el navegador envía la semilla y lo que hiciste cada día (tablero y compras). Una Lambda vuelve a simular la partida con el mismo motor y solo guarda el resultado si coincide. Por eso el motor tiene que seguir siendo puro y determinista.
- **Fuera del demo:** que la semilla la entregue el servidor (para que nadie pruebe miles de semillas hasta encontrar una fácil). Para el demo, con el jurado revisando unos días, basta con la validación de arriba; si la tabla llega a tener jugadores reales, se agrega.

## 8. Cómo está hecho

- **Generador** (`src/engine/generador.ts`): puro y con semilla. Los clientes salen de un mazo barajado (rubro y nombre, sin repetirse en la partida) y producen un `LevelDef` igual al de la campaña. Para fijar el presupuesto prueba arquitecturas candidatas, de la más barata a la más cara, y se queda con la primera que deja los 8 días en verde con cualquier calendario de sorpresas.
- **Contenido** (`src/content/libre.ts`): rubros, frases del encargo que insinúan cada sorpresa, secuelas y tramos de dificultad.
- **Calendario de sorpresas** (`src/engine/schedule.ts`): qué evento cae cada día; lo comparten la partida y el generador.
- **Motor** (`src/engine/campaign.ts`): `newFreeRun`, `startFreeClient` y `levelOf(play)`, que devuelve el nivel de la campaña o el cliente generado. El estado es el mismo `CampaignState`, con `free` (clientes completados y si terminó).
- **Interfaz:** la portada tiene dos botones (Campaña y Modo libre); el reinicio de la campaña pasó al mapa, con confirmación. En el modo libre la barra de arriba tiene Cliente, Libro y Tienda; al terminar un cliente aparece «Siguiente cliente», y al perder, «Nueva partida» con tu mejor marca. La partida libre y el récord se guardan aparte de la campaña (persistencia v13).

## 9. Preguntas resueltas al implementar

1. **El catálogo inicial es solo EC2**, como en la campaña; RDS es la primera compra lógica.
2. **Las secuelas empiezan en el cliente 4**, para que los primeros clientes sirvan de calentamiento.
