---
paths:
  - "src/engine/**"
---

# Motor de reglas

- Funciones puras y deterministas: prohibido `Math.random`, `Date.now`, DOM, React o E/S. Toda la aleatoriedad sale de `src/engine/rng.ts` con semilla.
- Estado inmutable: cada acción recibe un estado y devuelve uno nuevo.
- El motor no importa nada de `src/ui/` ni de `src/store/` (lo reutilizará una Lambda para validar el ranking).
- Los números de balance viven en `src/content/`, no incrustados en la lógica.
- Por ahora (MVP) no se escriben pruebas automatizadas. El ejemplo numérico de `docs/diseno-juego-v1.md` (con 100 % lecturas y sin eventos: serverless = $611,6; EC2 = $171,1; ver §8.12) se verifica a mano antes de cada commit que toque la simulación.
