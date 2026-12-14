# Pendientes

Lista viva de lo que falta, para retomar entre sesiones. Al terminar algo, se borra de aquí y se anota en `docs/decisiones.md`.

## Próximo: pulido

- Arreglos y detalles visuales.
- Revisión de textos en toda la interfaz (español neutro, sin redundancias, sin dar la respuesta).

## Contenido

- **Modo libre:** propuesta en `docs/modo-libre.md`, para revisar con Noe (preguntas abiertas en §9). Después, el código.

- **Capítulos 3 a 5:** plan en `docs/capitulos-3-a-5.md`.
- **Retratos de clientes:** hoy son emojis provisionales; generar retratos en pixel art con Gemini.
- **Prompts del arte del PR #2** (Cuy Bibliotecario, Cuy Mercader y 7 cartas) en `assets/ASSETS.md`: los tiene Noe.
- **Verificar `src/content/awsFacts.ts`** contra la documentación de AWS: motores de RDS, límite de 5 TB por objeto en S3, descuento de hasta 72 % de Savings Plans, Shield Standard incluido en CloudFront y que las claves de KMS no salen sin cifrar.

## Cuenta (Cognito)

- Botón a la derecha del todo en la barra de arriba: «Iniciar sesión» si juegas como invitado; tu alias con un menú «Cerrar sesión» si iniciaste sesión. Se juega igual sin cuenta.
- Falta definir qué gana el jugador al iniciar sesión (progreso en la nube, ranking).

## Balance y pruebas

- **Niveles que se ganan sin reaccionar nunca** (rompen la regla 2 de `docs/capitulos-3-a-5.md`): nivel 6 con un solo servidor saca ★★ (la zona cae una sola vez) y nivel 7 sin versionado saca ★ o ★★. Evaluar una secuela como la del gimnasio.

- Relanzar los dos testers (novato y experto) sobre la versión actual.
- Vigilar el posible bloqueo por dinero en el nivel 3 (S3 cuesta $70 y es obligatorio). Si aparece, que repetir un nivel pague algo más que el bono.
- Cine (nivel 5): si el estreno cae el viernes, la base se satura aunque Auto Scaling escale y la mejor jugada da ★★. Decidir si se suaviza.

## Repositorio

- La rama `feat/libro-cartas-y-tienda-v2` de Noe ya está mergeada; se puede borrar en GitHub.
- La rama local `feat/manual-cartas-y-portada` (PR #1, ya mergeado) se puede borrar.
