# Proyecto: roguelike deckbuilder de arquitecturas AWS (Hackathon AWS desde Cero, Código Facilito)

Este archivo es el brief permanente del proyecto. Léelo completo antes de hacer nada y vuelve a él cuando haya dudas de alcance o prioridades.

## 1. Contexto y reglas del hackathon (innegociables)

Somos dos hermanos (equipo de 2) compitiendo. Stack que dominamos: React y Rails, pero este proyecto no está atado a Rails. Experiencia con AWS: menos de un año; uno de nosotros está por rendir Cloud Practitioner y ya tiene AWS AI Practitioner. Todo el código se generará con IA, así que prioriza claridad y pruebas.

- **Fechas.** Inicio: 11 dic 2026, 17:00 (UTC-6). Cierre oficial de entrega: lunes 14 dic 2026, 23:59 (UTC-6), que en Lima es el martes 15 a las 00:59. Referencia de "ahora": sábado 12 dic, ~17:00 hora de Lima (UTC-5). **Meta interna:** todo terminado y video grabado el domingo 13 por la noche; el lunes hasta el mediodía (hora Lima) es solo colchón para entregar.
- **Todo debe desarrollarse durante el hackathon.** No reutilizar proyectos previos ni publicados en otros concursos. Contenido original, sin infringir derechos de terceros.
- **Vertical elegida: Videojuegos** ("un videojuego original y jugable de principio a fin"). Debe poder jugarse una partida completa con inicio, progresión y final (victoria o derrota).
- **Criterios de evaluación:** Uso de servicios de AWS 35% (se evidencia en la arquitectura y las herramientas), Impacto tecnológico 25%, Innovación 25%, Software funcional y entregables 15%. Se valoran diagramas de arquitectura.
- **Entregables obligatorios:**
  1. Repositorio público en GitHub con el código y un README.
  2. Enlace a un demo en línea funcional (página web).
  3. Video de máximo **5 minutos** (si se excede, queda descalificado). Debe mostrar objetivos, componentes principales y una demo funcional, y explicar cómo usamos los servicios de AWS. Un solo video por equipo. Se pueden mostrar fragmentos de código sin información sensible.
- **El repositorio es público:** nunca subir credenciales, claves, tokens ni cuentas. Usar roles de IAM y variables de entorno, con un `.env.example`.
- Idioma de la interfaz y del contenido: **español**.

## 2. Concepto base (punto de partida, NO una especificación cerrada)

Un roguelike deckbuilder en el que las cartas son servicios de AWS y se aprende construyendo arquitecturas, no memorizando datos. Ideas de partida que puedes reemplazar si tienes una mejor:

- **Cartas** = servicios de AWS (S3, Lambda, DynamoDB, CloudFront, SQS, IAM, RDS, etc.).
- **Rondas** = pedidos de un cliente con requisitos ("tienda online con picos de tráfico y presupuesto bajo").
- **Puntaje** = algo del estilo fichas × multiplicador, donde el multiplicador se relaciona con los pilares de Well-Architected (excelencia operativa, seguridad, confiabilidad, eficiencia de rendimiento, optimización de costos, sostenibilidad).
- **Combos** de servicios que realmente se usan juntos (por ejemplo serverless: API Gateway + Lambda + DynamoDB), y **antipatrones** que penalizan.
- **Modificadores permanentes** inspirados en buenas prácticas (Multi-AZ, Auto Scaling, menor privilegio, Savings Plans, IaC).
- **Jefes** = incidentes o restricciones que cambian las reglas (pico de tráfico, auditoría de seguridad, región caída, factura sorpresa).
- **Tienda** entre rondas y economía simple.
- **Aprendizaje como efecto del juego:** tras cada ronda se explica por qué se obtuvo ese puntaje, ligado a un concepto real de AWS.

### Tu primera tarea: diseñar el juego (sin escribir código todavía)

Queremos que **tú propongas el flujo y las reglas del juego para innovar al estilo de los roguelikes de construcción de mazos**, sin copiarlos. Lo que hace grandes a esos juegos, como guía: pocas reglas simples que se multiplican entre sí, descubrir sinergias, decisiones de riesgo contra recompensa, dificultad creciente, variabilidad entre partidas, partidas cortas (10 a 15 minutos), y números y animaciones que se sienten bien.

Entrega, en `docs/diseno-juego.md`:
1. Dos o tres alternativas breves de bucle principal y cuál recomiendas, con el porqué.
2. Para la recomendada: la fórmula de puntaje, un ejemplo numérico de una ronda, lista de cartas (≈25), modificadores (≈10), jefes (≈3), economía y tienda, condición de victoria y derrota, y duración estimada de una partida.
3. Cómo cada regla se corresponde con un concepto real de AWS o de Well-Architected, para que un arquitecto de AWS no encuentre errores técnicos. Cubre los dominios del examen Cloud Practitioner (conceptos de nube, seguridad y cumplimiento, tecnología y servicios, facturación y soporte).
4. Qué recortarías si falta tiempo (versión mínima jugable de punta a punta).

Criterios para elegir el diseño: (a) se explica en 10 segundos, (b) se aprende AWS al jugar, no solo se responde trivia, (c) es construible en unas 14 horas de trabajo, (d) luce bien en 60 a 90 segundos de video, (e) invita a rejugar. **Detente y espera mi aprobación** antes de programar. Dedica a este paso 30 a 45 minutos como máximo. Haz como mucho unas pocas preguntas iniciales (por ejemplo perfil y región de AWS) y propón valores por defecto.

## 3. Arquitectura técnica sugerida (flexible; justifica cualquier cambio)

- **Frontend:** React + TypeScript + Vite, estado con Zustand, animaciones con Framer Motion, sonido con WebAudio o Howler. Interfaz en DOM/CSS; no usar motor de juegos salvo que lo justifiques.
- **Motor de reglas:** módulo TypeScript puro y determinista (con semilla aleatoria), con pruebas en Vitest. **El puntaje NO lo calcula un LLM.** Idealmente el mismo módulo lo usa el cliente y una Lambda para validar puntajes del ranking.
- **Principio clave:** el juego debe ser **completamente jugable sin backend** (modo offline con contenido estático). Los servicios de AWS añaden ranking, cuentas, mentor y contenido generado, pero el demo nunca debe depender de ellos para funcionar.
- **Backend serverless en AWS (usar solo lo que tenga una razón real de estar):**
  - Amplify Hosting o S3 + CloudFront para el sitio.
  - Cognito para cuentas, con juego como invitado sin registro.
  - API Gateway (HTTP API) + Lambda (TypeScript).
  - DynamoDB para partidas, progreso y ranking.
  - Amazon Bedrock (API Converse) para (a) generar escenarios y jefes nuevos validados con un esquema JSON y con un banco pregenerado de respaldo, y (b) un mentor que explique el resultado de cada ronda en español, con explicaciones estáticas de respaldo. No fijar IDs de modelo en el código: configurarlos por variable de entorno.
  - Infraestructura como código con CDK (TypeScript) o SAM; elige una y justifica.
  - AWS Budgets como alerta de gasto, si encaja.
- **No forzar servicios** (no usar Step Functions, SageMaker, EC2 ni Knowledge Bases si no aportan al juego).
- **Protección de costos:** throttling en API Gateway, límites por usuario, modelo económico y `max_tokens` acotado en Bedrock. Ningún endpoint público sin límites que llame a Bedrock.
- **Primer paso técnico (spike):** comprobar que podemos invocar un modelo de Bedrock en nuestra cuenta y región, y qué cuotas tenemos. Pregúntanos el perfil de AWS y la región. **Nunca ejecutes un despliegue sin confirmar cuenta y región.**
- Desplegar un esqueleto temprano y mantener cada fase en estado desplegable.

## 4. Assets (los generamos nosotros con Gemini, "Nano Banana")

Tú no generas las imágenes. Crea `assets/ASSETS.md` con una guía de estilo (paleta, estilo visual, formato, fondo transparente) y la lista priorizada de assets necesarios, cada uno con **un prompt listo para pegar en Gemini**, nombre de archivo y ruta esperada. Reglas:
- Hacer el juego funcional con **placeholders** (CSS, SVG o emojis) y que luego los assets reales se sustituyan solo por nombre de archivo.
- Pedir lo mínimo de mayor impacto: logo, fondo de mesa, marcos o reversos de carta por categoría, ilustraciones de jefes, un personaje mentor, iconos por categoría. Evitar generar 25 iconos individuales si un icono por categoría más el nombre del servicio basta.
- **No usar logos oficiales de AWS ni imitar arte de otros juegos** (ni su nombre). Iconos propios o abstractos. Revisar la guía de uso de marca de AWS antes de cualquier excepción.
- Optimizar a WebP y a tamaños razonables.
- Añadir en el README un crédito de que los assets fueron generados con IA y una nota de que el proyecto no está afiliado oficialmente a AWS.

## 5. Plan por fases (cada fase termina en algo jugable y desplegable)

0. **Diseño del juego** y aprobación (sección 2).
1. Repo, esqueleto del frontend y primer despliegue.
2. Núcleo jugable offline con placeholders: motor de reglas con pruebas, mano, puntaje, rondas, tienda, jefes, fin de partida.
3. "Jugo": animaciones, sonido, números que suben, integración de assets.
4. Backend: Cognito o invitado, ranking, DynamoDB, mentor y escenarios con Bedrock, con respaldos.
5. Balance con partidas de prueba, README, diagrama de arquitectura, guion del video.
6. Colchón: arreglar errores, probar el enlace público en un navegador limpio, revisar que no haya secretos en el repo.

## 6. Entregables del repositorio

- `README.md` en español: qué es, cómo se juega, capturas, diagrama de arquitectura, qué servicios de AWS se usan y por qué, cómo correrlo y cómo desplegarlo, créditos.
- `docs/arquitectura.md` con el diagrama (Mermaid o imagen) y las decisiones.
- `docs/guion-video.md`: guion de máximo 5 minutos con tiempos (gancho, jugada de ejemplo, arquitectura de AWS y cómo usamos cada servicio, cierre). Modo demo con una partida corta preparada para grabar sin sorpresas.

## 7. Cómo trabajar

- TypeScript estricto, pruebas para el motor de reglas, commits pequeños y frecuentes, decisiones importantes anotadas en `docs/`.
- Pide confirmación antes de acciones destructivas o que gasten dinero en AWS.
- Si el tiempo aprieta, recorta funciones, no la calidad del núcleo ni los entregables obligatorios.

## 8. Qué NO hacer

- Trivia con una piel de juego: la mecánica debe enseñar construyendo.
- Dejar que un LLM decida el puntaje.
- Depender del backend para poder jugar.
- Crecer el alcance (por ejemplo exportar la arquitectura final a CDK) antes de tener la partida completa funcionando. Solo como extra al final.
