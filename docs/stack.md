# Propuesta de stack, reglas y skills (fase 1, solo web)

> **Estado:** aprobado el 12 dic 2026 con TypeScript 7 y **sin pruebas automatizadas por ahora** (MVP). Vitest, fast-check, Testing Library, Playwright y husky quedan para más adelante.
> **Alcance de esta etapa:** el juego completo en el navegador, jugable offline. Despliegue, autenticación, ranking y Bedrock quedan para después.
> **Versiones:** consultadas con `npm view` el **12 dic 2026**, no de memoria. Antes de instalar se vuelven a verificar y se fijan en `package-lock.json`.

## 1. Stack propuesto

| Pieza | Paquete | Versión actual | Por qué |
|---|---|---|---|
| Runtime | Node.js | 22.23 (instalado) | Vite 8 exige Node ^20.19 o ≥22.12, así que cumple. |
| UI | `react`, `react-dom` | 19.3.1 | Es el stack que dominan. La interfaz es DOM/CSS y no necesita motor de juegos. |
| Lenguaje | `typescript` | **7.0.2** (compilador nativo) | Es la versión que trae hoy la plantilla oficial de Vite. Se usará `strict: true` explícito. Ver riesgo R1. |
| Build y servidor de desarrollo | `vite` + `@vitejs/plugin-react` | 8.4.2 + 6.3.1 | Vite 8 usa Rolldown/Oxc y el plugin de React 6 exige Vite 8. Partimos de la plantilla oficial `create-vite` (`react-ts`). |
| Estado | `zustand` | 5.1.0 | Store mínimo y tipado (`create<State>()(...)`). Solo envuelve al motor; no contiene reglas. |
| Animaciones | `motion` (antes Framer Motion) | 15.0.2 | El paquete actual es `motion` y se importa desde `motion/react`. `framer-motion` es el nombre antiguo y no se usará. |
| Sonido | WebAudio nativo (sin dependencia) | — | Bastan unos pocos efectos (moneda, alarma, colapso). Si hace falta más, se evalúa `howler` 2.2.4. |
| Pruebas del motor | `vitest` | 5.1.2 | Compatible con Vite 8 (peer `^6.4 ‖ ^7 ‖ ^8`) y reutiliza la configuración de Vite. |
| Pruebas por propiedades | `fast-check` | 4.11.0 | Para invariantes de la simulación ("nunca se atiende más que la demanda", "mismo seed, mismo resultado"). |
| Pruebas de componentes | `@testing-library/react` + `jsdom` | 16.3.3 + 31.2.0 | Solo para unos pocos flujos clave de la interfaz. |
| Prueba de punta a punta | `@playwright/test` | 1.66.0 | **Opcional (P2):** una partida completa en modo demo para no llegar a la grabación con sorpresas. |
| Lint | `oxlint` | 1.94 | Viene en la plantilla oficial de Vite y es compatible con TypeScript 7. typescript-eslint podría no serlo todavía. |
| Formato | `prettier` | 3.10.2 | Estándar y sin fricción. La alternativa todo-en-uno es Biome 2.6. |
| Hooks de commit | `husky` + `lint-staged` | 9.1.7 + 17.7.0 | Ejecutan typecheck, lint y pruebas antes de cada commit (skill `setup-pre-commit`). |

**Para más adelante (no se instala ahora):** `zod` 4.6.7 (validar el JSON de Bedrock y las API), `aws-cdk-lib` 2.279.0 (infraestructura) y `@aws-sdk/*`. Sus versiones se vuelven a verificar cuando llegue esa fase.

### Riesgos de versión
- **R1, TypeScript 7 (compilador nativo en Go):** es muy rápido y es lo que trae la plantilla oficial, pero es reciente y alguna herramienta podría no soportarlo todavía.
  - *Mitigación:* si algo falla en la primera hora, bajamos a TypeScript 6.x sin tocar el código.
  - **Decisión a aprobar:** ¿TypeScript 7 o la ruta conservadora con 6.x?
- **R2, conocimiento desactualizado de la IA:** regla explícita (ver 3.1). Antes de usar la API de una librería se consulta su documentación actual (Context7) y nunca se adivinan nombres de paquetes ni imports. Ejemplo concreto: `motion/react` en vez de `framer-motion`.

### 1.1 Cognito más adelante: no necesita servidor propio
- **El inicio de sesión ocurre en el navegador.** Una SPA de React usa el *Managed Login* de Cognito (OAuth2/OIDC con PKCE, sin secreto de cliente) y recibe los tokens JWT directamente. No hace falta Rails, Express ni ningún servidor para autenticar.
  - Librería cliente propuesta: `react-oidc-context` 3.3.1 + `oidc-client-ts` 3.5.0, que es OIDC estándar y liviano.
  - Alternativa: `aws-amplify` 6.22.2 usando solo `aws-amplify/auth` contra un User Pool ya existente, que permite un formulario propio dentro del juego. Usar sus librerías **no** obliga a usar el backend de Amplify.
- **Para validar los tokens tampoco hay que escribir código.** El authorizer JWT nativo de API Gateway (HTTP API) valida el token de Cognito antes de llegar a la Lambda.
- **El backend que sí necesitamos es el que ya estaba en el plan,** y lo necesitamos por el ranking y por Bedrock, no por Cognito:
  - **Ranking:** API Gateway + Lambda + DynamoDB. La Lambda vuelve a ejecutar el motor para validar el puntaje.
  - **Mentor y clientes generados:** Lambda + Bedrock. Nunca se llama a Bedrock desde el navegador.
  - Todo es serverless y se define con CDK. No hay servidores que administrar.
- **Diseño propuesto:** se juega sin cuenta. Iniciar sesión con Cognito solo hace falta para publicar en el ranking diario, lo que también limita el abuso del endpoint.
- **Impacto en esta etapa:** ninguno. El juego queda 100 % offline y la autenticación se agrega después sin tocar el motor.

## 2. Estructura del proyecto

```
src/
  engine/            ← TypeScript puro: sin React, sin DOM, sin Date.now/Math.random
    rng.ts           semilla determinista
    types.ts
    simulate.ts      simulación de un día
    satisfaction.ts  pilares, combos, requisitos
    run.ts           máquina de estados de la partida (acciones puras: estado → estado)
    shop.ts
    *.test.ts
  content/           ← datos: cartas, buenas prácticas, clientes, jefes, textos de la revisión
  store/             ← Zustand: llama al motor y guarda el estado
  ui/                ← componentes React + motion
    screens/         Inicio, Contrato, Revisión, Tienda, Fin
    components/      Carta, Tablero, Pronóstico, GráficoDías, Contadores
  audio/
docs/  assets/
```

**Regla de oro:** el motor no importa nada de `ui/` ni de `store/`. El mismo motor correrá luego en una Lambda para validar el ranking.

## 3. Reglas del proyecto (`.claude/rules/`)
Claude Code carga los archivos de `.claude/rules/*.md` como instrucciones del proyecto, igual que `CLAUDE.md`, y se pueden acotar a rutas con `paths:` en el frontmatter. Propongo 5 archivos cortos que se versionan en el repo para que los dos hermanos trabajen con las mismas reglas.

### 3.1 `versiones-y-dependencias.md` (todo el repo)
- No agregar una dependencia sin verificar su versión actual con `npm view <paquete> version` y sus peerDependencies.
- Antes de escribir código que use una librería, consultar su documentación actual (Context7). No fiarse de la memoria del modelo.
- Fijar versiones con el lockfile. Nada de paquetes abandonados ni alternativas "antiguas" (por ejemplo, `framer-motion` en lugar de `motion`).
- Cada dependencia nueva se justifica en una línea en `docs/decisiones.md`.

### 3.2 `motor-de-reglas.md` (`paths: src/engine/**`)
- Funciones puras y deterministas: prohibidos `Math.random`, `Date.now`, el DOM, React y la E/S. Toda la aleatoriedad sale de `rng.ts` con semilla.
- Estado inmutable: cada acción recibe un estado y devuelve uno nuevo.
- TDD: primero la prueba roja y luego el código. Cada regla del documento de diseño tiene al menos una prueba.
- El ejemplo numérico de `docs/diseno-juego.md` (camino serverless = $847,5; camino EC2 = $260,5) es una prueba de regresión obligatoria.
- Los números de balance viven en `content/`, nunca incrustados en la lógica.

### 3.3 `typescript-y-react.md` (`paths: src/**`)
- `strict: true`, sin `any` ni `as` innecesarios. Uniones discriminadas para fases y acciones.
- Los componentes solo presentan: leen del store y despachan acciones. La lógica del juego va en el motor.
- Accesibilidad básica: botones reales, foco visible y textos con contraste suficiente.
- Las animaciones con `motion` se respetan con `prefers-reduced-motion`.

### 3.4 `contenido-y-aws.md` (`paths: src/content/**, docs/**`)
- Todo texto de la interfaz va en español neutro.
- Cada afirmación sobre AWS debe ser técnicamente correcta. Si hay duda, se verifica en la documentación oficial y se simplifica antes que inventar.
- Nunca se citan precios reales: los costos son relativos y así se indica en la interfaz.
- No se usan logos oficiales de AWS ni nombres o arte de otros juegos.

### 3.5 `flujo-de-trabajo.md` (todo el repo)
- Antes de cada fase: primero una propuesta en `docs/`, luego aprobación y después código.
- Commits pequeños en español con formato `tipo: descripción` (por ejemplo `feat: simulación de colapso`).
- `npm run typecheck && npm run lint && npm test` en verde antes de cada commit.
- Sin secretos en el repo y con un `.env.example` desde el principio.

## 4. Skills que usaremos
Ya están instaladas en Claude Code. No hace falta crear skills nuevas por ahora.

| Skill | Cuándo |
|---|---|
| `tdd` | Para construir el motor: ciclo de prueba en rojo, verde y refactor. |
| `setup-pre-commit` | Una vez, al crear el repo: husky, lint-staged, typecheck y pruebas. |
| `impeccable` | Para diseñar y pulir la interfaz: jerarquía, color, tipografía y movimiento. |
| `ux-heuristics` | Revisión de usabilidad cuando la partida sea jugable: ¿se entiende en 10 segundos? |
| `review` / `code-review` | Al cerrar cada fase, revisar el diff contra estas reglas y contra el diseño. |
| `simplify` | Limpieza después de cada bloque grande. |
| `diagnose` | Ante errores difíciles de balance o de estado. |
| `run` | Para levantar la app y verificar en el navegador lo que se cambió. |

**Skill propia, opcional para la fase 5:** `balance-sim`. Correría N partidas con bots en Vitest y reportaría la tasa de victoria por acto para ajustar metas. Solo si hace falta.

## 5. Orden de implementación (tras la aprobación)
1. Plantilla oficial de Vite y dependencias verificadas, reglas en `.claude/rules/`, pre-commit y primer commit.
2. Motor con TDD: rng → simulación de un día (con las pruebas del ejemplo) → satisfacción → contrato → partida → tienda.
3. Interfaz con placeholders: Inicio → Contrato (tablero, mano, pronóstico) → simulación animada → Revisión → Tienda → Fin.
4. Modo demo con semilla fija y una ronda de balance con partidas de prueba.

## 6. Nombre
"Bawslatro" mezcla el nombre de un juego existente con la marca AWS. Tanto `CLAUDE.md` como las bases del hackathon (no infringir derechos de terceros) lo desaconsejan, y podría restar puntos o incluso descalificar.
- **Propuesta:** usar un nombre neutro de trabajo en el código (`aws-deckbuilder`) y decidir el nombre final antes de grabar el video.
- **Ideas:** *Arquitecto de Guardia*, *Escala o Cae*, *Nube en Llamas*, *Stack de Guardia*.
