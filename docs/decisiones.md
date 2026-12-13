# Registro de decisiones

## 2026-12-12 · Fase 1 (MVP web offline)

- **Stack aprobado:** React 19.3, Vite 8.4 + @vitejs/plugin-react 6.3, TypeScript 7.0 (`strict`), Zustand 5.1, motion 15 (`motion/react`). Versiones verificadas con `npm view` ese día.
- **Sin pruebas automatizadas por ahora** (decisión del equipo: es un MVP). La simulación se verifica a mano con el ejemplo de `docs/diseno-juego.md`: serverless = $847,5 y EC2 = $260,5 (ambos coinciden).
- **Dependencias y por qué:**
  - `zustand`: store mínimo; solo envuelve al motor. Persiste la partida en `localStorage` para no perderla al recargar.
  - `motion`: animaciones (cartas, contadores, simulación de días).
  - `oxlint` y `prettier`: lint y formato; oxlint viene en la plantilla oficial y soporta TypeScript 7.
- **Primer contrato siempre cumplible:** el cliente del contrato 1 se elige entre los que el mazo inicial puede satisfacer.
- **Metas calibradas con un bot miope** (planifica solo el día siguiente y compra al azar): llega en general al acto 2–3. Un humano que planifica debería ganar más seguido. Pendiente: balance con partidas reales.
- **Solo web por ahora:** despliegue, Cognito, ranking (API Gateway + Lambda + DynamoDB) y Bedrock quedan para la fase de backend.
