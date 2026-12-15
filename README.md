# CuyOps

Un juego de navegador para aprender a diseñar arquitecturas en AWS. Trabajas en una consultora y cada cliente llega con un problema concreto: una web que recibe casi todo su tráfico de noche, fotos que llenan el disco del servidor, una base de datos que no aguanta las consultas. Armas su arquitectura con cartas de servicios de AWS y la ves funcionar día a día, con su factura y sus imprevistos.

Lo hicimos para el Hackathon AWS desde Cero de Código Facilito, en la categoría de videojuegos.

**Jugar:** https://d3g2bqjam8mb7f.cloudfront.net

![Portada del juego](docs/img/portada.webp)

## Cómo se juega

1. El cliente cuenta lo que necesita con sus palabras, sin nombrar servicios, y dice cuánto puede gastar por día.
2. Colocas cartas en el tablero (EC2, RDS, S3, ALB...) y eliges su tamaño, su zona de disponibilidad y sus opciones.
3. Corres un día a la vez. El reporte muestra cuánto tráfico llegó en cada parte del día, cuánto se atendió, qué tan cargados estuvieron los servidores y la base, y la factura contra el presupuesto.
4. Entre un día y otro cambias lo que quieras. Entre el día 2 y el 4 llega una sorpresa: se cae un servidor, se cae una zona, se llena un disco, alguien borra un documento. Si tu arquitectura ya la resistía, no pasa nada.

Un día verde suma 20 % de avance, uno amarillo 13 % y uno rojo resta 10 %. Hay que llegar a 100 % en 8 días; con 3 días rojos el cliente se va.

Hay dos modos:

- **Campaña.** Nueve clientes en orden. Cada uno trae al mercado el servicio que enseña y, casi siempre, uno o dos señuelos: servicios reales que no resuelven ese caso. Saber cuál es cuál es parte del juego.
- **Modo libre.** Clientes generados al azar, cada uno más exigente, hasta que se te va uno. Cada cliente suma 100 puntos por estrella y 5 por cada dólar que le ahorraste. Las mejores partidas van a una tabla de líderes.

![Tablero con un balanceador, dos servidores en zonas distintas y una base de datos](docs/img/tablero.webp)

## Qué se aprende

Los servicios que aparecen son EC2 (t3.small, m5.large, m5.xlarge y Auto Scaling), RDS (db.t3.small, db.m5.large, Multi-AZ y réplica de lectura), S3 (Standard, One Zone-IA, Glacier Flexible Retrieval, control de versiones y ciclo de vida), ALB, CloudFront, ElastiCache, AWS Backup, KMS y Savings Plans.

Más que los nombres, el juego obliga a entender por qué se usa cada cosa: escalar hacia arriba contra escalar hacia los lados, qué pasa cuando cae una zona de disponibilidad, por qué una copia de seguridad no mantiene la web en pie, cuándo conviene una caché o una réplica, cómo se reparte la responsabilidad entre AWS y el cliente. Cada carta tiene una ficha con cómo la cobra AWS, de qué se encarga AWS y de qué te encargas tú, y un dato real verificado en la documentación oficial.

Los costos y las capacidades del juego son relativos y simplificados: sirven para comparar, no son los precios de AWS.

![Reporte de un día en el que falló un servidor y la arquitectura lo resistió](docs/img/reporte.webp)

## Arquitectura en AWS

El juego corre entero en el navegador: el motor de reglas es TypeScript puro y no necesita servidor. Sin conexión, o sin cuenta, se juega igual. AWS agrega lo que el navegador no puede hacer solo: publicarlo con HTTPS, cuentas de usuario, una tabla de líderes que no se puede falsificar y el avance guardado en la nube.

```mermaid
flowchart LR
  user([Navegador<br/>React + motor del juego])
  cf[CloudFront] --> s3[(S3 privado)]
  cognito[Cognito]
  apigw[API Gateway<br/>HTTP API]
  ddb[(DynamoDB)]

  user -->|HTTPS| cf
  user -->|inicia sesión| cognito
  user -->|token de Cognito| apigw
  apigw --> save[Lambda<br/>guardar partida] --> ddb
  apigw --> rank[Lambda<br/>tabla de líderes] --> ddb
  apigw --> prog[Lambda<br/>avance en la nube] --> ddb
```

| Servicio | Para qué lo usamos |
|---|---|
| S3 + CloudFront | Publicar el sitio con HTTPS. El bucket es privado y solo CloudFront puede leerlo (Origin Access Control). |
| Cognito | Crear cuenta e iniciar sesión con correo, contraseña y un alias para la tabla. Usamos la pantalla de inicio de sesión de Cognito en español y el flujo de código con PKCE desde el navegador. |
| API Gateway (HTTP API) | La entrada de la API. Valida el token de Cognito y limita la cantidad de solicitudes. |
| Lambda | Tres funciones en TypeScript: guardar una partida, leer la tabla de líderes y guardar o traer el avance. Cada una tiene solo los permisos que usa. |
| DynamoDB | Una tabla bajo demanda para la tabla de líderes, la mejor partida de cada jugador y su avance. |
| CloudWatch | Logs de las funciones, con 14 días de retención. |
| AWS Budgets | Una alarma por correo si el gasto del mes pasa los 5 dólares. |
| CloudFormation | Toda la infraestructura como código, con SAM y stacks anidados. |

La parte que más nos gusta es cómo se valida la tabla de líderes. En el modo libre el juego registra cada acción del jugador: qué compró, qué colocó, cuándo corrió cada día. Al terminar la partida, la Lambda la vuelve a jugar entera con el mismo motor del navegador, a partir de la misma semilla, y solo la guarda si el puntaje que calcula coincide con el que envió el navegador. Un puntaje inventado se rechaza.

Todo es serverless: se paga por uso y, sin jugadores, el costo es casi cero. Con el tráfico del demo calculamos menos de 2 dólares al mes. Es la misma lección de elasticidad que enseña uno de los clientes del juego, aplicada a nuestra propia infraestructura.

Lo siguiente es un mentor con Amazon Bedrock que explique el reporte de los días que salen mal. El detalle de la arquitectura, con los costos y lo que todavía falta, está en [docs/arquitectura.md](docs/arquitectura.md).

## Cómo está hecho

- **Interfaz:** React 19, TypeScript y Vite, con Zustand para el estado y Motion para las animaciones. No usamos un motor de videojuegos: todo es DOM y CSS.
- **Motor de reglas** (`src/engine/`): funciones puras y deterministas. La aleatoriedad sale de una semilla, así que la misma partida da siempre el mismo resultado. Por eso el servidor puede repetirla.
- **Contenido** (`src/content/`): clientes, servicios, sorpresas, textos y números de balance, separados del código.
- **Infraestructura** (`infra/`): una plantilla raíz de CloudFormation y un stack anidado por tema: `site`, `auth`, `data`, `api` y `budget`. Las funciones viven en `infra/functions/` e importan el motor desde `src/engine/`.

## Correrlo en tu máquina

Necesitas Node.js 20.19 o superior.

```bash
npm install
npm run dev          # http://localhost:5173
```

Así se juega como invitado y sin conexión a AWS. Para probar el inicio de sesión y la tabla de líderes contra un despliegue tuyo, copia `.env.example` como `.env.local` y completa los valores con las salidas del stack.

Otros comandos: `npm run build` (compila), `npm run typecheck`, `npm run lint`.

## Desplegarlo

Necesitas la AWS CLI y la SAM CLI, y un perfil con permisos en la cuenta. El perfil, la región y el nombre del stack están en `infra/samconfig.toml`.

```bash
# Infraestructura: empaqueta las funciones, valida las plantillas y despliega.
CUYOPS_BUDGET_EMAIL=tu-correo@ejemplo.com scripts/desplegar-infra.sh

# Sitio: compila el juego con la configuración del stack, lo sube a S3 e invalida CloudFront.
scripts/publicar-sitio.sh
```

El correo de la alarma de gasto se pasa al desplegar y no queda en el repositorio. No hay secretos en el código: los identificadores de Cognito y la URL de la API son públicos y llegan al juego por variables de entorno.

## Estructura

```
src/engine/      motor de reglas (simulación, campaña, modo libre, repetición de partidas)
src/content/     clientes, servicios, sorpresas, textos y balance
src/store/       estado del juego, sesión y sincronización con la nube
src/ui/          pantallas y componentes
src/api/         cliente de la API
src/auth/        inicio de sesión con Cognito
infra/           plantillas de CloudFormation (SAM) y funciones Lambda
scripts/         despliegue, publicación y procesamiento del arte
docs/            diseño, arquitectura y decisiones
```

## Documentación

- [Diseño del juego](docs/diseno-juego.md)
- [Modo libre](docs/modo-libre.md)
- [Arquitectura en AWS](docs/arquitectura.md)
- [Registro de decisiones](docs/decisiones.md)

## Equipo

Andres ([Andreezzy](https://github.com/Andreezzy)) y Noe ([newneo4](https://github.com/newneo4)).

## Créditos y avisos

- CuyOps no es un producto oficial de AWS ni está afiliado a Amazon Web Services. Los nombres de los servicios se usan para enseñar.
- El arte (el cuy y las cartas) fue generado con IA (Google Gemini) y procesado con `scripts/procesar_assets.py`.
- Las fuentes Tiny5 y VT323 se distribuyen con la SIL Open Font License, a través de Fontsource.
- El código se escribió con asistencia de IA (Claude Code).
