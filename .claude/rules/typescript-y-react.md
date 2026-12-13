---
paths:
  - "src/**"
---

# TypeScript y React

- `strict: true`, sin `any` ni `as` innecesarios. Uniones discriminadas para fases y acciones.
- Los componentes solo presentan: leen del store y despachan acciones. La lógica del juego va en el motor.
- Accesibilidad básica: botones reales, foco visible, contraste suficiente.
- Animaciones con `motion` (`motion/react`), respetando `prefers-reduced-motion`.
