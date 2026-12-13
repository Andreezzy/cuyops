import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { CARDS } from '../../content/cards.ts'
import type { CardId } from '../../engine/types.ts'
import { LAYER_INFO, PILLAR_INFO, costLabel } from '../format.ts'

interface CardProps {
  id: CardId
  compact?: boolean
  selected?: boolean
  disabled?: boolean
  dim?: boolean
  onClick?: () => void
  footer?: ReactNode
  layoutId?: string
}

export function Card({ id, compact, selected, disabled, dim, onClick, footer, layoutId }: CardProps) {
  const def = CARDS[id]
  const layer = LAYER_INFO[def.layer]
  const pillar = def.pillar ? PILLAR_INFO[def.pillar] : null
  const className = [
    'card',
    `layer-${def.layer}`,
    compact ? 'card-compact' : '',
    selected ? 'is-selected' : '',
    dim ? 'is-dim' : '',
  ].join(' ')

  const body = (
    <>
      <div className="card-head">
        <span className="card-layer">
          {layer.icon} {layer.name}
        </span>
        {pillar && (
          <span className="card-pillar" title={pillar.name}>
            {pillar.icon}
          </span>
        )}
      </div>
      <div className="card-name">{def.name}</div>
      {!compact && (
        <>
          {def.capacityText !== '—' && <div className="card-cap">{def.capacityText}</div>}
          <div className="card-cost">{costLabel(id)}</div>
          <div className="card-effect">{def.effect}</div>
        </>
      )}
      {compact && <div className="card-cost">{costLabel(id)}</div>}
    </>
  )

  return (
    <motion.div
      layout
      layoutId={layoutId}
      className={className}
      title={`${def.name}: ${def.concept}`}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
    >
      {onClick ? (
        <button type="button" className="card-button" onClick={onClick} disabled={disabled}>
          {body}
        </button>
      ) : (
        <div className="card-button">{body}</div>
      )}
      {footer && <div className="card-footer">{footer}</div>}
    </motion.div>
  )
}
