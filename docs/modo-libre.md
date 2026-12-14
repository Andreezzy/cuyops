# Modo libre (propuesta)

> Estado: **propuesta para revisar con el equipo**. No hay código todavía. Las preguntas abiertas están al final (§9).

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

| Clientes completados | Tráfico | Margen del presupuesto | Sorpresas por cliente | Qué puede pasar |
|---|---|---|---|---|
| 0 a 2 | Bajo | Amplio (×1,4) | 1 | Fallas de disco y de servidor, picos de tráfico |
| 3 a 5 | Medio | Medio (×1,25) | 1 | Se suman caída de zona, disco lleno, borrados y sobrescrituras |
| 6 a 9 | Alto | Justo (×1,15) | 1 o 2 | Se suman factura de S3 y filtros nuevos (muchas lecturas) |
| 10 o más | Sigue subiendo | Muy justo (×1,05) | 2 | Todas, con secuelas más seguidas |

Los números son una primera versión: se ajustan con el script de balance hasta que una partida buena llegue a unos 10 clientes y una muy buena pase de 15.

## 6. Qué mide la tabla de líderes

- **Principal:** cuántos clientes completaste antes de que se te fuera uno.
- **Desempate:** estrellas totales y, después, dinero ganado en total.

Se entiende de un vistazo («llegaste al cliente 12») y premia jugar bien: cada cliente se juega una sola vez por partida, así que no se puede repetir uno hasta que salga bien.

## 7. Semilla y validación

- **Todas las partidas son al azar:** cada partida tiene una semilla nueva y todas entran en la tabla. No hay desafío del día (decisión del equipo). La suerte pesa algo, porque a uno le pueden tocar clientes más fáciles; lo compensa que cuenta la mejor partida.
- **Validación (cuando llegue el backend):** al terminar, el navegador envía la semilla y lo que hiciste cada día (tablero y compras). Una Lambda vuelve a simular la partida con el mismo motor y solo guarda el resultado si coincide. Por eso el motor tiene que seguir siendo puro y determinista.
- **Semilla entregada por el servidor:** para entrar en la tabla, la semilla la da el backend al empezar la partida y sirve una sola vez. Si la eligiera el navegador, alguien podría probar miles de semillas sin jugar hasta encontrar una muy fácil. Sin conexión se juega igual, con una semilla local, pero esa partida no entra en la tabla.

## 8. Qué se reutiliza y qué hay que construir

- **Se reutiliza:** el motor de simulación (`simulateDay`), la pantalla del nivel, el reporte del día, el panel de colocar, el mercado, el Libro y el script de balance.
- **Hay que construir:**
  - El generador de clientes (`src/engine/generador.ts`), puro y con semilla. Produce un `LevelDef` igual al de la campaña.
  - Hoy el motor busca el nivel con `levelById(play.levelId)`. En el modo libre el nivel se genera a partir de la semilla y el número de cliente, así que el motor necesita una forma de pedir «el nivel de esta partida» sin importar el modo.
  - El estado de una partida libre (semilla, cliente actual, dinero, servicios, historial), guardado aparte de la campaña.
  - La portada con los dos modos, la pantalla de cliente nuevo (encargo y mercado) y la pantalla de fin de partida (hasta dónde llegaste y tu mejor marca local).

## 9. Preguntas abiertas

1. **¿El catálogo inicial incluye RDS?** Propuesta: no; empezar con EC2 como en la campaña y que RDS sea la primera compra lógica.
2. **¿Hace falta la secuela de las sorpresas desde el primer cliente**, o solo a partir de cierta dificultad?
