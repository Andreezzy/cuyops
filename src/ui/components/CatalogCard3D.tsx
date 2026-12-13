import { LayoutGroup, motion, useAnimationFrame, useMotionValue, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { CARDS } from '../../content/cards.ts'
import { effectiveId } from '../../content/configs.ts'
import { TEAM } from '../../content/team.ts'
import { priceForAct } from '../../content/world.ts'
import type { CardId, ConfigId, TeamId } from '../../engine/types.ts'
import { LAYER_INFO, fmtMoney } from '../format.ts'
import { Card } from './Card.tsx'
import { Sprite } from './Sprite.tsx'

const TEAM_RARITY_LABEL = {
  comun: 'Común',
  poco_comun: 'Poco común',
  rara: 'Rara',
} as const

export interface TeamCardProps {
  id: TeamId
  index?: number
  floating?: boolean
  onClick?: () => void
  footer?: ReactNode
  layoutId?: string
}

/** Representación en formato de carta coleccionable para los integrantes de El Equipo. */
export function TeamCard({ id, index = 0, floating, onClick, footer, layoutId }: TeamCardProps) {
  const def = TEAM[id]
  const basePrice = priceForAct(1, def.price)
  const tilt = ((index * 37) % 7) - 3
  const className = [
    'card',
    'card-team',
    `team-rarity-${def.rarity}`,
    floating ? 'is-floating' : '',
  ]
    .filter(Boolean)
    .join(' ')

  const body = (
    <span className="card-inner" style={{ '--i': index } as CSSProperties}>
      <span className="card-top">
        <span className="card-layer">Equipo</span>
        <span className="team-rarity-pill">{TEAM_RARITY_LABEL[def.rarity]}</span>
      </span>
      <span className="card-art">
        <Sprite name={def.art} fallback="cuy-normal" size={64} />
      </span>
      <span className="card-name">{def.name}</span>
      <span className="card-cost">Desde {fmtMoney(basePrice)} (acto 1)</span>
      <span className="card-effect">{def.effect}</span>
    </span>
  )

  return (
    <motion.div
      layout
      layoutId={layoutId}
      className={className}
      title={`${def.name}: ${def.effect}`}
      initial={{ opacity: 0, y: 20, rotate: tilt }}
      animate={{ opacity: 1, y: 0, rotate: tilt * 0.4 }}
      whileHover={onClick ? { y: -10, rotate: -tilt, scale: 1.04 } : undefined}
      transition={{ type: 'spring', stiffness: 420, damping: 24 }}
    >
      {onClick ? (
        <button type="button" className="card-button" onClick={onClick}>
          {body}
        </button>
      ) : (
        <div className="card-button">{body}</div>
      )}
      {footer && <div className="card-footer">{footer}</div>}
    </motion.div>
  )
}

export type ShowcaseTarget =
  | { kind: 'service'; cardId: CardId; cfg: readonly ConfigId[] }
  | { kind: 'debt'; cardId: CardId }
  | { kind: 'team'; teamId: TeamId }

interface CatalogCard3DProps {
  target: ShowcaseTarget
  layoutId: string
  /** Incrementa cada vez que el usuario activa/desactiva algo en la Mesa para fijar la carta al frente. */
  focusSignal: number
}

type SpinMode = 'auto' | 'front' | 'back'

/**
 * Escenario 3D de la carta en pantalla completa:
 * - Gira 360° suavemente mostrando anverso en vivo y reverso pixel-art andino con el Cuy.
 * - Al pasar el mouse o modificar configuraciones en la mesa, interpola por el camino más corto hacia el frente.
 */
export function CatalogCard3D({ target, layoutId, focusSignal }: CatalogCard3DProps) {
  const reduced = useReducedMotion()
  const [hovered, setHovered] = useState(false)
  const [spinMode, setSpinMode] = useState<SpinMode>('auto')
  const rotateY = useMotionValue(0)
  const rotateX = useMotionValue(0)
  const angleRef = useRef(0)
  const focusUntilRef = useRef(0)

  useEffect(() => {
    if (focusSignal > 0) {
      focusUntilRef.current = performance.now() + 2800
    }
  }, [focusSignal])

  useAnimationFrame((time, delta) => {
    const dt = Math.min(delta, 64) / 1000
    let current = angleRef.current
    const focusingConfig = focusSignal > 0 && time < focusUntilRef.current

    if (spinMode === 'back') {
      // Con movimiento reducido, la carta se da vuelta sin animación.
      const targetBack = Math.round((current - 180) / 360) * 360 + 180
      current = reduced ? targetBack : current + (targetBack - current) * Math.min(1, dt * 8.5)
      rotateX.set(rotateX.get() * Math.max(0, 1 - dt * 8))
    } else if (reduced || spinMode === 'front' || hovered || focusingConfig) {
      const targetFront = Math.round(current / 360) * 360
      current = reduced ? targetFront : current + (targetFront - current) * Math.min(1, dt * 8.5)
      rotateX.set(rotateX.get() * Math.max(0, 1 - dt * 8))
    } else {
      current += dt * 34
      rotateX.set(Math.sin((time / 1000) * 1.5) * 4)
    }

    angleRef.current = current
    rotateY.set(current)
  })

  // Metadatos visuales para el pedestal y el reverso andino.
  let accent = 'var(--amber)'
  let backSprite = 'cuy-normal'
  let backBadge = 'GUARDIA'
  let frontNode: ReactNode

  if (target.kind === 'service') {
    const effId = effectiveId(target.cardId, target.cfg)
    const def = CARDS[effId]
    const layer = LAYER_INFO[def.layer]
    accent = `var(--l-${def.layer})`
    backSprite = layer.art
    backBadge = `CAPA · ${layer.name.toUpperCase()}`
    frontNode = <Card id={target.cardId} cfg={target.cfg} />
  } else if (target.kind === 'debt') {
    accent = 'var(--red)'
    backSprite = 'cuy-panico'
    backBadge = 'DEUDA TÉCNICA'
    frontNode = <Card id={target.cardId} />
  } else {
    const def = TEAM[target.teamId]
    accent =
      def.rarity === 'rara'
        ? 'var(--l-borde)'
        : def.rarity === 'poco_comun'
          ? 'var(--green)'
          : 'var(--l-integracion)'
    backSprite = 'cuy-feliz'
    backBadge = 'EL EQUIPO · COMODÍN'
    frontNode = <TeamCard id={target.teamId} />
  }

  return (
    <div className="showcase-stage" style={{ '--stage-accent': accent } as CSSProperties}>
      <div
        className="showcase-perspective"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <motion.div
          layoutId={layoutId}
          className="showcase-leap-shell"
          transition={{ type: 'spring', stiffness: 320, damping: 28 }}
        >
          <motion.div className="turntable-3d" style={{ rotateY, rotateX }}>
            <div className="showcase-face showcase-face-front">
              <LayoutGroup inherit={false}>{frontNode}</LayoutGroup>
            </div>
            <div className="showcase-face showcase-face-back" aria-hidden="true">
              <div className="card-back-3d">
                <div className="card-back-band" />
                <div className="card-back-core">
                  <span className="card-back-brand">CUYOPS</span>
                  <div className="card-back-medallion">
                    <Sprite name={backSprite} fallback="cuy-normal" size={84} />
                  </div>
                  <span className="card-back-badge">{backBadge}</span>
                  <span className="card-back-sub">TERMINAL DE GUARDIA</span>
                </div>
                <div className="card-back-band" />
              </div>
            </div>
          </motion.div>
        </motion.div>
        <div className="showcase-pedestal" aria-hidden="true" />
      </div>

      <div className="showcase-spin-controls" role="group" aria-label="Control de giro 3D">
        <button
          type="button"
          className={`btn btn-mini ${spinMode === 'auto' ? 'btn-primary' : ''}`}
          onClick={() => setSpinMode('auto')}
        >
          ↻ Giro 360°
        </button>
        <button
          type="button"
          className={`btn btn-mini ${spinMode === 'front' ? 'btn-primary' : ''}`}
          onClick={() => setSpinMode('front')}
        >
          Fijar frente
        </button>
        <button
          type="button"
          className={`btn btn-mini ${spinMode === 'back' ? 'btn-primary' : ''}`}
          onClick={() => setSpinMode('back')}
        >
          Ver reverso
        </button>
      </div>
      <p className="muted small showcase-hint">
        {spinMode === 'auto'
          ? 'Pasa el cursor sobre la carta o prueba una configuración para alinearla al frente.'
          : 'Giro automático pausado.'}
      </p>
    </div>
  )
}
