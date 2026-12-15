// Empaqueta cada Lambda de infra/functions/<nombre>/index.ts en infra/.build/<nombre>/index.mjs,
// con el motor del juego incluido. El SDK de AWS queda afuera: ya viene en el runtime de Lambda.
import { build } from 'esbuild'
import { readdirSync, rmSync } from 'node:fs'

const FUNCTIONS = readdirSync('infra/functions', { withFileTypes: true })
  .filter((d) => d.isDirectory() && d.name !== 'shared')
  .map((d) => d.name)

rmSync('infra/.build', { recursive: true, force: true })
for (const name of FUNCTIONS) {
  await build({
    entryPoints: [`infra/functions/${name}/index.ts`],
    outfile: `infra/.build/${name}/index.mjs`,
    bundle: true,
    platform: 'node',
    target: 'node22',
    format: 'esm',
    minify: true,
    external: ['@aws-sdk/*'],
    logLevel: 'warning',
  })
  console.log(`empaquetada: ${name}`)
}
