# Arquitectura en AWS

> Estado: **aprobada** (14 dic). Desplegado el paso 1 (sitio y alarma de gasto) en la cuenta personal (perfil `personal`, región `us-east-1`): **https://d3g2bqjam8mb7f.cloudfront.net**.

## 1. Resumen

El juego corre entero en el navegador: el motor de reglas es TypeScript puro y no necesita servidor. AWS agrega lo que un juego en el navegador no puede hacer solo: **publicarlo con HTTPS, cuentas de usuario, una tabla de líderes que no se puede falsificar, la campaña guardada en la nube y un mentor con IA**. Sin conexión, o sin cuenta, se juega igual.

Todo es serverless: se paga por uso y, sin jugadores, el costo es casi cero. Es la misma lección de elasticidad que enseña el cine del juego, aplicada a nuestra propia arquitectura.

## 2. Diagrama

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
    lprog[Lambda<br/>campaña en la nube]
    lmentor[Lambda<br/>mentor]
  end

  ddb[(DynamoDB<br/>una tabla)]
  bedrock[Bedrock<br/>modelo chico]

  user -->|HTTPS| cf --> s3
  user -->|inicia sesión| cognito
  user -->|token de Cognito| apigw
  apigw --> lsave & lrank & lprog & lmentor
  lsave -->|vuelve a simular con el motor| ddb
  lrank --> ddb
  lprog --> ddb
  lmentor -->|caché| ddb
  lmentor -->|Converse| bedrock
```

Alrededor de todo: **CloudFormation** (plantilla SAM), **IAM** (un rol mínimo por Lambda), **CloudWatch** (logs y métricas) y **AWS Budgets** (alarma de gasto).

## 3. Servicios y por qué

| Servicio | Para qué | Por qué este |
|---|---|---|
| **S3** | Guarda los archivos del sitio (HTML, JS, arte) | Bucket privado: solo CloudFront lo lee (OAC). El modo «sitio web estático» de S3 no sirve: solo da HTTP, y Cognito exige HTTPS |
| **CloudFront** | Publica el sitio con HTTPS y lo cachea cerca del jugador | HTTPS gratis con su dominio `*.cloudfront.net`; capa gratuita permanente |
| **Cognito** (plan Essentials) | Crear cuenta e iniciar sesión (correo, contraseña y alias), con la pantalla de inicio de sesión de Cognito en español (managed login) | Tokens JWT que API Gateway valida sin código propio; 10.000 usuarios activos al mes gratis, también en Essentials. El plan Lite solo tiene la pantalla clásica, que no se puede traducir |
| **API Gateway (HTTP API)** | Puerta de entrada de la API | Valida el token de Cognito y limita las solicitudes por ruta; más barato que REST API |
| **Lambda** (Node.js, TypeScript) | La lógica del servidor | Reutiliza el motor del juego (`src/engine`) para validar partidas: el mismo código en el navegador y en la nube |
| **DynamoDB** (bajo demanda) | Tabla de líderes, campaña de cada usuario y caché del mentor | Una sola tabla, pago por uso, 25 GB gratis |
| **Bedrock** (API Converse) | Mentor que explica el reporte del día | Amazon Nova 2 Lite (perfil de inferencia `us.amazon.nova-2-lite-v1:0`), configurable por variable de entorno, con respaldo estático |
| **CloudFormation** (plantilla SAM) | Toda la infraestructura como código | Un `template.yaml` versionado en el repositorio; SAM compila las Lambdas en TypeScript con esbuild |
| **IAM** | Permisos | Cada Lambda solo puede lo suyo (por ejemplo, solo el mentor invoca Bedrock) |
| **CloudWatch** | Logs y métricas de las Lambdas y de la API | Viene integrado |
| **AWS Budgets** | Alarma si el gasto del mes pasa USD 5 | Protección de costos |

**No se usan:** EC2, RDS ni Aurora (cobran aunque nadie juegue), Route 53 con dominio propio (alcanza el de CloudFront), WAF (tarifa fija mensual), SageMaker (no aporta al juego) ni Amplify Hosting (esconde la arquitectura que queremos mostrar).

## 4. Flujos

### Jugar como invitado
El navegador descarga el sitio desde CloudFront y juega con el motor local. La partida se guarda en el navegador, como hoy. El mentor y la tabla piden iniciar sesión.

### Iniciar sesión
Botón «Iniciar sesión» a la derecha del todo en la barra de arriba. Lleva a la pantalla de inicio de sesión de Cognito (flujo de código con PKCE) y vuelve al juego con los tokens. Con la sesión iniciada, el botón muestra tu alias y un menú «Cerrar sesión».

### Guardar una partida del modo libre (tabla de líderes)
1. Durante la partida, el navegador registra cada acción: compras, cartas colocadas o cambiadas, días corridos y paso al siguiente cliente.
2. Al terminar, envía `POST /partidas` con la semilla y esa lista de acciones.
3. La Lambda **vuelve a jugar la partida con el mismo motor** a partir de la semilla. Si el puntaje calculado coincide con el que dice el navegador, lo guarda; si no, lo rechaza. Así nadie puede subir un puntaje inventado.
4. `GET /ranking` devuelve los mejores puntajes con su alias. Es público y de solo lectura.

### Campaña en la nube
`PUT /progreso` guarda el estado de la campaña del usuario y `GET /progreso` lo trae al iniciar sesión en otro dispositivo. Si hay progreso en el navegador y en la nube, el juego pregunta cuál conservar.

### Mentor
1. En los días amarillos o rojos, el reporte muestra «Pregúntale al mentor».
2. El navegador envía `POST /mentor` con el resultado del día: bloques, cuello de botella, sorpresa, tablero, factura y las notas del motor.
3. La Lambda arma el mensaje con reglas fijas: explicar en 3 o 4 frases y en texto plano qué pasó, sin salirse de la lección real del evento y de las notas, y **sin decir qué comprar**. **El pilar de Well-Architected no lo elige el modelo:** cada sorpresa del juego trae el suyo, y también **una fuente oficial de AWS verificada por nosotros**, que el juego muestra debajo de la respuesta. El mentor no puede citar fuentes inventadas.
4. Las respuestas se guardan en caché en DynamoDB, con la clave según el cliente, el evento y lo que pasó. Una consulta igual no vuelve a llamar a Bedrock.
5. Si Bedrock falla o se pasó el límite, el reporte sigue mostrando las notas fijas.

## 5. Datos (una tabla de DynamoDB)

| Clave de partición | Clave de orden | Contenido |
|---|---|---|
| `RANKING` | puntaje (para ordenar) + id de partida | alias, puntaje, clientes, fecha |
| `USER#<id de Cognito>` | `BEST` | tu mejor partida (para no llenar la tabla con todas) |
| `USER#<id de Cognito>` | `CAMPAIGN` | estado de la campaña (JSON) |
| `USER#<id de Cognito>` | `MENTOR#<fecha>` | consultas al mentor de ese día (límite por usuario) |
| `MENTOR#<hash>` | `-` | respuesta en caché, con vencimiento (TTL) |

## 6. Protección de costos y seguridad

- **Límites de API Gateway por ruta:** pocas solicitudes por segundo en `/mentor` y `/partidas`.
- **Mentor:** solo con sesión iniciada, hasta 20 consultas por usuario al día, `max_tokens` acotado y caché. Ningún endpoint público llama a Bedrock.
- **Alarma de AWS Budgets** a los USD 5 del mes.
- **Sin secretos en el repositorio:** los identificadores de Cognito y la URL de la API llegan al frontend por variables de entorno de Vite, con un `.env.example`. El modelo de Bedrock va en una variable de entorno de la Lambda.
- **IAM de mínimo privilegio** y bucket de S3 sin acceso público.

## 7. Costos estimados por mes

Supuesto del demo: unas 100 personas, 500 partidas y 300 consultas al mentor.

| Servicio | Capa gratuita | Costo estimado |
|---|---|---|
| S3 | Sitio de unos 5 MB | < USD 0,01 |
| CloudFront | Siempre gratis: 1 TB y 10 millones de solicitudes al mes | USD 0 |
| Cognito (Lite o Essentials) | 10.000 usuarios activos al mes, sin vencimiento | USD 0 |
| API Gateway (HTTP API) | USD 1 por millón de solicitudes | ~USD 0,001 |
| Lambda | Siempre gratis: 1 millón de solicitudes y 400.000 GB-segundo | USD 0 |
| DynamoDB (bajo demanda) | 25 GB de almacenamiento gratis | centavos |
| Bedrock (Nova 2 Lite) | Sin capa gratuita: ~USD 0,0005 por consulta (unos 350 tokens de entrada y 150 de salida) | ~USD 0,15 |
| CloudWatch Logs y Budgets | Uso mínimo | ~USD 0 |
| **Total** | | **menos de USD 1–2 al mes** |

Los precios son de diciembre de 2026 en us-east-1 y se verifican de nuevo antes de desplegar.

## 8. Infraestructura como código y despliegue

CloudFormation con SAM, organizado en **stacks anidados** (el equivalente de los módulos de Terraform). Nombres de recursos, parámetros, salidas y carpetas en inglés.

```
infra/
├── template.yaml          raíz: conecta los stacks hijos y expone sus salidas
├── samconfig.toml         stack, región, perfil, capacidades y etiquetas
├── stacks/
│   ├── site.yaml          S3 privado + CloudFront (OAC, solo HTTPS)
│   ├── budget.yaml        alarma de AWS Budgets
│   ├── auth.yaml          Cognito (paso 2)
│   ├── data.yaml          DynamoDB (paso 3)
│   └── api.yaml           HTTP API + Lambdas + permisos (pasos 3 y 4)
└── functions/             código de cada Lambda en TypeScript, que importa el motor del juego
    ├── save-run/
    ├── leaderboard/
    ├── progress/
    └── mentor/
```

**Buenas prácticas aplicadas:**
- Cada stack hijo tiene un solo tema; la raíz solo pasa salidas de uno como parámetros de otro.
- Sin nombres fijos: CloudFormation genera nombres únicos, así se puede desplegar un segundo entorno sin choques.
- Lo que guarda datos (Cognito y DynamoDB) lleva `DeletionPolicy: Retain`, para que un cambio o un borrado del stack no se lleve los usuarios ni la tabla de líderes.
- Etiqueta `project=cuyops` en el stack, que se propaga a los recursos: el gasto se ve por proyecto.
- Bucket sin acceso público, que además rechaza cualquier pedido sin TLS.
- IAM de mínimo privilegio por función (solo el mentor puede invocar Bedrock).
- `sam validate --lint` y `sam build` antes de cada despliegue.

**Despliegue** (perfil `personal`, `us-east-1`):
1. `CUYOPS_BUDGET_EMAIL=<correo> scripts/desplegar-infra.sh`: empaqueta las Lambdas con esbuild (el motor del juego incluido; el SDK de AWS lo trae el runtime), valida las plantillas y corre `sam deploy --template-file template.yaml`. No usa `sam build`, porque el código ya está empaquetado.
2. `scripts/publicar-sitio.sh`: compila el juego, lo sube al bucket con la caché configurada e invalida CloudFront. Usa su propia variable `CUYOPS_PROFILE` (por defecto `personal`) y no `AWS_PROFILE`, para no publicar con el perfil que tenga activo la terminal.
3. Para borrar todo: vaciar el bucket del sitio y correr `sam delete`.

## 9. Orden de trabajo

0. ~~**Prueba de Bedrock**~~ (hecha el 14 dic, ver §10).
1. ~~**Sitio:** S3 + CloudFront con el juego actual~~ (desplegado el 14 dic; stack `cuyops` con los hijos `Site` y `Budget`).
2. ~~**Cognito** y el botón de iniciar sesión~~ (desplegado el 14 dic: stack hijo `Auth`, plan Essentials porque la pantalla de inicio de sesión en español requiere managed login; flujo de código con PKCE sin dependencias en `src/auth/cognito.ts`).
3. ~~**API, Lambdas y DynamoDB**~~ (desplegado el 14 dic: stacks hijos `Data` y `Api`; tres Lambdas en TypeScript empaquetadas con esbuild por `scripts/empaquetar-funciones.mjs`; el juego registra las acciones del modo libre y `replayFreeRun` del motor las vuelve a jugar en la Lambda; despliegue con `scripts/desplegar-infra.sh`).
4. **Mentor** con Bedrock.
5. **Budgets** y repaso de límites.
6. **Diagrama final, README y guion del video.**

## 10. Prueba de Bedrock (14 dic)

Misma consulta de ejemplo (el gimnasio con un solo servidor que se cae de noche), en `us-east-1` con el perfil `personal`:

| Modelo | Resultado | Latencia | Costo por consulta |
|---|---|---|---|
| Amazon Nova Micro | Se equivocó de pilar (dijo Rendimiento; es Confiabilidad), habló del jugador en tercera persona y no usó la lección | 0,6 s | ~USD 0,00002 |
| **Amazon Nova 2 Lite** | Pilar correcto (se lo dimos), te habla de tú, usa los datos del día y no dice qué comprar. Agregó un título y negritas: se pide texto plano y el juego lo muestra como texto | 1,5 s | ~USD 0,0005 |
| Claude Haiku 5.5 | No disponible para la cuenta (`AccessDeniedException`) | — | — |

**Elegido: Nova 2 Lite**, con el pilar y la fuente verificada de cada sorpresa en el mensaje. Se descartó una Knowledge Base de Bedrock: con OpenSearch Serverless clásico cuesta unos USD 350 al mes aunque nadie juegue, y con S3 Vectors es barata pero suma piezas y mantenimiento para un juego con pocos temas y siempre los mismos.
