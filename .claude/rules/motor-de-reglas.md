---
paths:
  - "src/engine/**"
---

# Motor de reglas

- Funciones puras y deterministas: prohibido `Math.random`, `Date.now`, DOM, React o E/S. Toda la aleatoriedad sale de `src/engine/rng.ts` con semilla.
- Estado inmutable: cada acción recibe un estado y devuelve uno nuevo.
- El motor no importa nada de `src/ui/` ni de `src/store/` (lo reutilizará una Lambda para validar el ranking).
- Los números de balance viven en `src/content/`, no incrustados en la lógica.
- Por ahora (MVP) no se escriben pruebas automatizadas. Antes de cada commit que toque la simulación se verifica a mano el ejemplo de `docs/diseno-juego.md` §8 (nivel 4): ALB + 2 EC2 m5.large + RDS cuesta $13 y resiste la falla de un servidor; una sola EC2 (de cualquier tamaño) se cae esa noche.
