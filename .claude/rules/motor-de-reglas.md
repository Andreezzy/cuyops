---
paths:
  - "src/engine/**"
---

# Motor de reglas

- Funciones puras y deterministas: prohibido `Math.random`, `Date.now`, DOM, React o E/S. Toda la aleatoriedad sale de `src/engine/rng.ts` con semilla.
- Estado inmutable: cada acción recibe un estado y devuelve uno nuevo.
- El motor no importa nada de `src/ui/` ni de `src/store/` (lo reutilizará una Lambda para validar el ranking).
- Los números de balance viven en `src/content/`, no incrustados en la lógica.
- Por ahora (MVP) no se escriben pruebas automatizadas. El ejemplo numérico de `docs/diseno-juego.md` (con 100 % lecturas: serverless = $853,1; EC2 = $266,1; ver §7.1) se verifica a mano antes de cada commit que toque la simulación.
