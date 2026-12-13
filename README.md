# Arquitecto de Guardia (nombre provisional)

Roguelike deckbuilder en el que las cartas son servicios de AWS: armas la arquitectura que pide un cliente y una simulación día a día calcula demanda, capacidad, costos y ganancias.

> Proyecto del Hackathon AWS desde Cero (Código Facilito). No está afiliado a Amazon Web Services. Los costos del juego son relativos y simplificados. El arte (el Cuy de Guardia, las cartas y los jefes) fue generado con IA (Google Gemini) y procesado con `scripts/procesar_assets.py`.

## Cómo correrlo

Requiere Node.js 20.19+ o 22.12+.

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + build de producción
npm run lint
```

## Documentación

- [Diseño del juego](docs/diseno-juego.md)
- [Stack, reglas y skills](docs/stack.md)
- [Registro de decisiones](docs/decisiones.md)

## Estructura

- `src/engine/`: motor de reglas puro y determinista (simulación, contratos, partida, tienda).
- `src/content/`: datos y balance (cartas, buenas prácticas, clientes, jefes, textos).
- `src/store/`: store de Zustand que envuelve al motor.
- `src/ui/`: componentes y pantallas de React.
