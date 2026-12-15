// Acciones del modo libre: aplicarlas con el motor y registrarlas. Con la semilla y la lista de
// acciones, replayFreeRun vuelve a jugar la partida entera; así una Lambda comprueba el puntaje
// sin confiar en lo que diga el navegador. Puro y determinista, como el resto del motor.
import {
  buy,
  newFreeRun,
  placeNode,
  removeNode,
  replaceNode,
  runDay,
  startFreeClient,
  updateNode,
} from './campaign.ts'
import type { CampaignState, FreeAction } from './types.ts'

/** Aplica una acción con el motor. Si el motor no la acepta, el estado no cambia. */
function apply(state: CampaignState, action: FreeAction): CampaignState {
  switch (action.t) {
    case 'buy':
      return buy(state, action.tech)
    case 'place':
      return placeNode(state, action.spec)
    case 'update':
      return updateNode(state, action.uid, action.spec)
    case 'remove':
      return removeNode(state, action.uid)
    case 'replace':
      return replaceNode(state, action.uid)
    case 'day':
      return runDay(state)
    case 'next':
      return startFreeClient(state)
    case 'quit':
      return state.free && !state.free.over
        ? { ...state, free: { ...state.free, over: true } }
        : state
  }
}

/** Aplica la acción y, si cambió algo, la agrega al registro de la partida. */
export function applyFreeAction(state: CampaignState, action: FreeAction): CampaignState {
  const next = apply(state, action)
  if (next === state || !next.free) return state
  return { ...next, free: { ...next.free, actions: [...next.free.actions, action] } }
}

/** Vuelve a jugar una partida del modo libre desde cero. */
export function replayFreeRun(seed: string, actions: readonly FreeAction[]): CampaignState {
  return actions.reduce(applyFreeAction, newFreeRun(seed))
}

const TECHS = new Set([
  'ec2',
  'ec2_large',
  'ec2_xlarge',
  'rds',
  'rds_large',
  's3',
  's3_glacier',
  's3_onezone',
  'alb',
  'asg',
  'cloudfront',
  'elasticache',
  'savings',
  'multi_az',
  'backup',
  'replica',
  'versionado',
  'ciclo_vida',
  'kms',
])
const SERVICES = new Set([
  'ec2',
  'rds',
  's3',
  'alb',
  'cloudfront',
  'elasticache',
  'backup',
  'kms',
  'savings',
])
const OPTIONS = new Set(['bd', 'asg', 'multi_az', 'replica', 'versionado', 'ciclo_vida'])
const SIZES = new Set(['small', 'large', 'xlarge', 'standard', 'onezone', 'glacier'])

function isSpec(x: unknown): boolean {
  if (typeof x !== 'object' || x === null) return false
  const s = x as Record<string, unknown>
  return (
    SERVICES.has(s.service as string) &&
    (s.size === undefined || SIZES.has(s.size as string)) &&
    (s.zone === undefined || s.zone === 'a' || s.zone === 'b') &&
    Array.isArray(s.opts) &&
    s.opts.every((o) => OPTIONS.has(o as string))
  )
}

const isUid = (x: unknown) => typeof x === 'string' && /^n\d{1,6}$/.test(x)

/**
 * Lista de acciones recibida desde afuera (la Lambda): la devuelve tipada si cada acción tiene la
 * forma correcta, o null. No decide si la acción es válida en el juego: eso lo hace el motor.
 */
export function parseFreeActions(input: unknown, max = 5000): FreeAction[] | null {
  if (!Array.isArray(input) || input.length > max) return null
  for (const a of input) {
    if (typeof a !== 'object' || a === null) return null
    const x = a as Record<string, unknown>
    const ok =
      (x.t === 'buy' && TECHS.has(x.tech as string)) ||
      (x.t === 'place' && isSpec(x.spec)) ||
      (x.t === 'update' && isUid(x.uid) && isSpec(x.spec)) ||
      ((x.t === 'remove' || x.t === 'replace') && isUid(x.uid)) ||
      x.t === 'day' ||
      x.t === 'next' ||
      x.t === 'quit'
    if (!ok) return null
  }
  return input as FreeAction[]
}
