# Pendientes

Lista viva de lo que falta, para retomar entre sesiones. Al terminar algo, se borra de aquí y se anota en `docs/decisiones.md`.

## 1. Cerrar el juego

- **Testers** (novato y experto) sobre la versión actual: campaña completa, con las secuelas de los niveles 4, 6 y 7, y varias partidas del modo libre. Vigilar el posible bloqueo por dinero en el nivel 3 (S3 cuesta $70 y es obligatorio); si aparece, que repetir un nivel pague algo más que el bono.
- **Arreglar lo que reporten** y revisar los textos de toda la interfaz (español neutro, sin redundancias, sin dar la respuesta). «Cómo se juega», en la portada, solo explica la campaña.
- **Cine (nivel 5):** si el estreno cae el viernes, la base se satura aunque Auto Scaling escale y la mejor jugada da ★★. Decidir si se suaviza.
- **Pantallas chicas:** probar en una laptop de 1366×768 y en un navegador limpio.
- **Arte (Noe):** retratos de clientes (hoy son emojis provisionales) y los prompts del PR #2 (Cuy Bibliotecario, Cuy Mercader y 7 cartas) en `assets/ASSETS.md`.
- **Capítulos 3 a 5:** plan en `docs/capitulos-3-a-5.md`. Propuesta: fuera del demo; la campaña de 9 clientes y el modo libre ya forman un juego completo.

## 2. Arquitectura y despliegue en AWS

Antes del código, propuesta en `docs/arquitectura.md` para aprobar. Nunca desplegar sin confirmar cuenta y región.

- **Sitio:** S3 + CloudFront (o Amplify Hosting).
- **Cuenta (Cognito):** se juega igual como invitado. Botón a la derecha del todo en la barra de arriba: «Iniciar sesión», o tu alias con «Cerrar sesión». Falta decidir si también guarda la campaña en la nube.
- **Tabla de líderes del modo libre:** API Gateway (HTTP API) + Lambda en TypeScript que vuelve a simular la partida con el mismo motor antes de guardarla, y DynamoDB. Ver `docs/modo-libre.md` §6 y §7.
- **Infraestructura como código** (CDK en TypeScript), alarma de AWS Budgets y límites de solicitudes en API Gateway.
- **Bedrock (a decidir):** el brief del proyecto lo sugiere para un mentor o para generar clientes, siempre con respaldo estático. Evaluar si aporta al juego.

## 3. Entregables

- **README** al día: hoy describe la v1 (roguelike de cartas).
- **`docs/arquitectura.md`** con el diagrama.
- **`docs/guion-video.md`** (máximo 5 minutos) y una partida preparada para grabar sin sorpresas.
- **Video.**
- **Revisión final:** sin secretos en el repositorio, `.env.example`, y el enlace público probado en un navegador limpio.
