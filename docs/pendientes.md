# Pendientes

Lista viva de lo que falta, para retomar entre sesiones. Al terminar algo, se borra de aquí y se anota en `docs/decisiones.md`.

## 1. Cerrar el juego

- **Revisar los textos de toda la interfaz** (español neutro, sin redundancias, sin dar la respuesta). «Cómo se juega», en la portada, solo explica la campaña.
- **Pantallas chicas:** probar en una laptop de 1366×768 y en un navegador limpio.
- **Arte (Noe):** retratos de clientes (hoy son emojis provisionales) y los prompts del PR #2 (Cuy Bibliotecario, Cuy Mercader y 7 cartas) en `assets/ASSETS.md`.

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
