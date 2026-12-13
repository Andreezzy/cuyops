# Versiones y dependencias

- No agregar una dependencia sin verificar su versión actual (`npm view <paquete> version`) y sus peerDependencies.
- Antes de escribir código que use una librería, consultar su documentación actual (Context7). No fiarse de la memoria del modelo: los nombres de paquetes e imports cambian (ej. `motion/react`, no `framer-motion`).
- Versiones fijadas con `package-lock.json`. Nada de paquetes abandonados.
- Cada dependencia nueva se justifica en una línea en `docs/decisiones.md`.
