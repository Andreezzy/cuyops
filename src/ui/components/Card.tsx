import { motion } from 'motion/react'
import type { CSSProperties, ReactNode } from 'react'
import { CARDS } from '../../content/cards.ts'
import type { CardId } from '../../engine/types.ts'
import { LAYER_INFO, PILLAR_INFO, costLabel } from '../format.ts'
import { Sprite } from './Sprite.tsx'

interface CardProps {
  id: CardId
  compact?: boolean
  selected?: boolean
  disabled?: boolean
  dim?: boolean
  floating?: boolean
  index?: number
  onClick?: () => void
  footer?: ReactNode
  /** Botón pequeño en la esquina superior derecha (por ejemplo, la × del tablero). */
  corner?: ReactNode
  layoutId?: string
}

export function Card({
  id,
  compact,
  selected,
  disabled,
  dim,
  floating,
  index = 0,
  onClick,
  footer,
  corner,
  layoutId,
}: CardProps) {
  const def = CARDS[id]
  const layer = LAYER_INFO[def.layer]
  const className = [
    'card',
    `layer-${def.layer}`,
    compact ? 'card-compact' : '',
    selected ? 'is-selected' : '',
    dim ? 'is-dim' : '',
    floating ? 'is-floating' : '',
    def.debt ? 'is-debt' : '',
  ].join(' ')
  // Pequeña inclinación distinta por carta para que la mano no se vea rígida.
  const tilt = ((index * 37) % 7) - 3

  const body = compact ? (
    <span className="card-inner">
      <span className="card-art">
        <Sprite name={def.art ?? layer.art} fallback={layer.art} size={36} />
      </span>
      <span className="card-text">
        <span className="card-name">{def.name}</span>
        <span className="card-cost">{costLabel(id)}</span>
      </span>
    </span>
  ) : (
    <span className="card-inner" style={{ '--i': index } as CSSProperties}>
      <span className="card-top">
        <span className="card-layer">{def.debt ? 'Deuda' : layer.short}</span>
        {def.pillar && (
          <span className={`pillar-tag p-${def.pillar}`} title={PILLAR_INFO[def.pillar].name}>
            {PILLAR_INFO[def.pillar].short}
          </span>
        )}
      </span>
      <span className="card-art">
        <Sprite name={def.art ?? layer.art} fallback={layer.art} size={56} />
      </span>
      <span className="card-name">{def.name}</span>
      {def.capacityText !== '—' && <span className="card-cap">{def.capacityText}</span>}
      <span className="card-cost">{costLabel(id)}</span>
      <span className="card-effect">{def.effect}</span>
      <span className="card-tip" role="tooltip">
        <strong>{def.name}</strong>
        {def.effect}
        <em>{def.concept}</em>
      </span>
    </span>
  )

  return (
    <motion.div
      layout
      layoutId={layoutId}
      className={className}
      title={`${def.name}: ${def.concept}`}
      initial={{ opacity: 0, y: 24, rotate: tilt }}
      animate={{ opacity: 1, y: selected ? -14 : 0, rotate: selected ? 0 : tilt * 0.4 }}
      whileHover={onClick && !disabled ? { y: -10, rotate: -tilt, scale: 1.04 } : undefined}
      transition={{ type: 'spring', stiffness: 420, damping: 24 }}
    >
      {onClick ? (
        <button type="button" className="card-button" onClick={onClick} disabled={disabled}>
          {body}
        </button>
      ) : (
        <div className="card-button">{body}</div>
      )}
      {corner && <div className="card-corner">{corner}</div>}
      {footer && <div className="card-footer">{footer}</div>}
    </motion.div>
  )
}
