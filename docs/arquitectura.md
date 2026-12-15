# Arquitectura en AWS

> Estado: **desplegada** en la cuenta personal (perfil `personal`, región `us-east-1`). Sitio: **https://d3g2bqjam8mb7f.cloudfront.net**.

## 1. Resumen

El juego corre entero en el navegador: el motor de reglas es TypeScript puro y no necesita servidor. AWS agrega lo que un juego en el navegador no puede hacer solo: **publicarlo con HTTPS, cuentas de usuario, una tabla de líderes que no se puede falsificar y el avance guardado en la nube**. Sin conexión, o sin cuenta, se juega igual.

Todo es serverless: se paga por uso y, sin jugadores, el costo es casi cero. Es la misma lección de elasticidad que enseña el cine del juego, aplicada a nuestra propia arquitectura.

## 2. Diagrama

![Diagrama de arquitectura de CuyOps en AWS](img/arquitectura.png)

El diagrama se genera con código (`docs/diagramas/arquitectura.py`, librería `diagrams` con los íconos oficiales de AWS). La misma estructura en Mermaid:

```mermaid
flowchart LR
  user([Jugador en el navegador<br/>React + motor del juego])

  subgraph Sitio
    cf[CloudFront<br/>HTTPS y caché]
    s3[(S3 privado<br/>archivos del sitio)]
  end

  cognito[Cognito<br/>cuentas e inicio de sesión]

  subgraph API
    apigw[API Gateway<br/>HTTP API + límites]
    lsave[Lambda<br/>guardar partida]
    lrank[Lambda<br/>tabla de líderes]
    lprog[Lambda<br/>avance en la nube]
  end

  ddb[(DynamoDB<br/>una tabla)]

  user -->|HTTPS| cf --> s3
  user -->|inicia sesión| cognito
  user -->|token de Cognito| apigw
  apigw --> lsave & lrank & lprog
  lsave -->|vuelve a jugar la partida con el motor| ddb
  lrank --> ddb
  lprog --> ddb
```

Alrededor de todo: **CloudFormation** (plantilla SAM con stacks anidados), **IAM** (un rol mínimo por Lambda), **CloudWatch** (logs con 14 días de retención) y **AWS Budgets** (alarma de gasto).

## 3. Servicios y por qué

| Servicio | Para qué | Por qué este |
|---|---|---|
| **S3** | Guarda los archivos del sitio (HTML, JS, arte) | Bucket privado: solo CloudFront lo lee (Origin Access Control) y rechaza cualquier pedido sin TLS. El modo «sitio web estático» de S3 no sirve: solo da HTTP, y Cognito exige HTTPS |
| **CloudFront** | Publica el sitio con HTTPS y lo cachea cerca del jugador | HTTPS gratis con su dominio `*.cloudfront.net`; capa gratuita permanente |
| **Cognito** (plan Essentials) | Crear cuenta e iniciar sesión (correo, contraseña y alias), con la pantalla de inicio de sesión de Cognito en español | Tokens JWT que API Gateway valida sin código propio; 10.000 usuarios activos al mes gratis. El plan Lite solo tiene la pantalla clásica, que no se puede traducir |
| **API Gateway** (HTTP API) | Puerta de entrada de la API | Valida el token de Cognito, limita las solicitudes y solo acepta pedidos del sitio (CORS); más barato que REST API |
| **Lambda** (Node.js 22, arm64) | Guardar partidas, leer la tabla de líderes y guardar o traer el avance | Reutiliza el motor del juego (`src/engine`) para validar partidas: el mismo código en el navegador y en la nube |
| **DynamoDB** (bajo demanda) | Tabla de líderes, mejor partida de cada jugador y su avance | Una sola tabla, pago por uso, 25 GB gratis; recuperación a un punto en el tiempo |
| **CloudFormation** (SAM) | Toda la infraestructura como código | Plantillas versionadas en el repositorio, un stack anidado por tema |
| **IAM** | Permisos | Cada Lambda solo puede lo suyo (por ejemplo, la tabla de líderes solo puede consultar) |
| **CloudWatch** | Logs y métricas de las Lambdas y de la API | Viene integrado; los logs vencen a los 14 días |
| **AWS Budgets** | Alarma si el gasto del mes pasa USD 5 | Protección de costos |

**No se usan:** EC2, RDS ni Aurora (cobran aunque nadie juegue), Route 53 con dominio propio (alcanza el de CloudFront), WAF (tarifa fija mensual) ni Amplify Hosting (esconde la arquitectura que queremos mostrar).

## 4. Flujos

### Jugar como invitado
El navegador descarga el sitio desde CloudFront y juega con el motor local. El avance se guarda en el navegador. La tabla de líderes se puede ver sin cuenta.

### Iniciar sesión
«Iniciar sesión» lleva a la pantalla de Cognito (flujo de código con PKCE, sin dependencias: `src/auth/cognito.ts`) y vuelve al juego con los tokens. Con la sesión iniciada, la portada muestra el alias y «Cerrar sesión».

### Tabla de líderes (modo libre)
1. Durante la partida, el navegador registra cada acción: compras, cartas colocadas o cambiadas, días corridos, paso al siguiente cliente y si el jugador deja la partida.
2. Al terminar, envía `POST /runs` con la semilla y esa lista de acciones.
3. La Lambda **vuelve a jugar la partida con el mismo motor** (`replayFreeRun`). Si el puntaje calculado coincide con el que dice el navegador, lo guarda; si no, lo rechaza. Un puntaje inventado no entra.
4. Cada jugador aparece una vez, con su mejor partida. `GET /leaderboard` devuelve los 20 mejores y es público.

### Avance en la nube
`PUT /progress` guarda en un solo ítem la campaña, la partida libre en curso y el récord; `GET /progress` lo trae al iniciar sesión en otro dispositivo. Cada cambio se sube con unos segundos de espera. Si lo del navegador y lo de la nube son distintos, el juego muestra las dos versiones y pregunta cuál conservar. Si la nube no responde, no sube nada, para no pisar un avance mayor.

## 5. Datos (una tabla de DynamoDB)

| Clave de partición | Clave de orden | Contenido |
|---|---|---|
| `RANKING` | puntaje invertido + fecha + jugador | alias, puntaje, clientes, fecha |
| `USER#<id de Cognito>` | `BEST` | mejor partida del jugador (para no repetirlo en la tabla) |
| `USER#<id de Cognito>` | `SAVE` | campaña, partida libre en curso y récord (JSON) |

## 6. Protección de costos y seguridad

- **Límites de API Gateway:** 10 solicitudes por segundo, con ráfagas de 20.
- **Alarma de AWS Budgets** a los USD 5 del mes (gasto real al 80 % y pronóstico al 100 %).
- **Sin secretos en el repositorio:** los identificadores de Cognito y la URL de la API son públicos y llegan al juego por variables de entorno de Vite, con un `.env.example`. El correo de la alarma se pasa al desplegar.
- **IAM de mínimo privilegio** por función, bucket sin acceso público y lo que guarda datos (Cognito y DynamoDB) con `DeletionPolicy: Retain`.

## 7. Costos estimados por mes

Supuesto del demo: unas 100 personas y 500 partidas.

| Servicio | Capa gratuita | Costo estimado |
|---|---|---|
| S3 | Sitio de unos 5 MB | < USD 0,01 |
| CloudFront | Siempre gratis: 1 TB y 10 millones de solicitudes al mes | USD 0 |
| Cognito (Essentials) | 10.000 usuarios activos al mes, sin vencimiento | USD 0 |
| API Gateway (HTTP API) | USD 1 por millón de solicitudes | ~USD 0,001 |
| Lambda | Siempre gratis: 1 millón de solicitudes y 400.000 GB-segundo | USD 0 |
| DynamoDB (bajo demanda) | 25 GB de almacenamiento gratis | centavos |
| CloudWatch Logs y Budgets | Uso mínimo | ~USD 0 |
| **Total** | | **menos de USD 1 al mes** |

Precios de diciembre de 2026 en `us-east-1`.

## 8. Infraestructura como código y despliegue

CloudFormation con SAM, organizado en **stacks anidados** (el equivalente de los módulos de Terraform). Nombres de recursos, parámetros, salidas y carpetas en inglés.

```
infra/
├── template.yaml          raíz: conecta los stacks hijos y expone sus salidas
├── samconfig.toml         stack, región, perfil, capacidades y etiquetas
├── stacks/
│   ├── site.yaml          S3 privado + CloudFront (OAC, solo HTTPS)
│   ├── auth.yaml          Cognito (user pool, dominio, app client con PKCE)
│   ├── data.yaml          DynamoDB
│   ├── api.yaml           HTTP API + Lambdas + permisos + logs
│   └── budget.yaml        alarma de AWS Budgets
└── functions/             código de cada Lambda en TypeScript, que importa el motor del juego
    ├── save-run/
    ├── leaderboard/
    └── progress/
```

**Buenas prácticas aplicadas:** un tema por stack; sin nombres fijos (CloudFormation genera nombres únicos); `DeletionPolicy: Retain` en lo que guarda datos; etiqueta `project=cuyops` en todo; bucket privado que rechaza pedidos sin TLS; IAM mínimo por función; `sam validate --lint` antes de cada despliegue.

**Despliegue** (perfil `personal`, `us-east-1`):
1. `CUYOPS_BUDGET_EMAIL=<correo> scripts/desplegar-infra.sh`: empaqueta las Lambdas con esbuild (el motor del juego incluido; el SDK de AWS lo trae el runtime), valida las plantillas y corre `sam deploy --template-file template.yaml`.
2. `scripts/publicar-sitio.sh`: compila el juego con las salidas del stack, lo sube al bucket con la caché configurada e invalida CloudFront. Usa su propia variable `CUYOPS_PROFILE` (por defecto `personal`) y no `AWS_PROFILE`, para no publicar con el perfil que tenga activo la terminal.
3. Para borrar todo: vaciar el bucket del sitio y correr `sam delete` (la tabla y el user pool quedan, por `Retain`).
