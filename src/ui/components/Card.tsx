import { motion } from 'motion/react'
import type { CSSProperties, ReactNode } from 'react'
import { CARDS } from '../../content/cards.ts'
import {
  BASE_TYPES,
  CONFIGS,
  TYPE_CARD,
  TYPE_SUMMARY,
  TYPE_IDS,
  TYPE_ROLE,
  effectiveId,
} from '../../content/configs.ts'
import type { CardId, ConfigId } from '../../engine/types.ts'
import { LAYER_INFO, PILLAR_INFO, costLabel } from '../format.ts'
import { Sprite } from './Sprite.tsx'

interface CardProps {
  id: CardId
  /** Configuraciones de esta carta (cambian el servicio efectivo, por ejemplo EC2 + tipo c). */
  cfg?: readonly ConfigId[]
  /** Opciones desbloqueadas en la partida: la ventana de una EC2 muestra qué tipos tienes. */
  unlocked?: readonly ConfigId[]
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
  /** Botón pequeño en la esquina inferior derecha (por ejemplo, cambiar el tipo de una EC2). */
  action?: ReactNode
  layoutId?: string
}

export function Card({
  id: baseId,
  cfg = [],
  unlocked,
  compact,
  selected,
  disabled,
  dim,
  floating,
  index = 0,
  onClick,
  footer,
  corner,
  action,
  layoutId,
}: CardProps) {
  const id = effectiveId(baseId, cfg)
  const def = CARDS[id]
  const layer = LAYER_INFO[def.layer]
  // El tipo de instancia ya se ve en el nombre (EC2 c); el resto de configuraciones va en chips.
  // Si la carta lleva botones propios, los interruptores (Spot, Multi-AZ) no se repiten como chips.
  const chips = cfg.filter((c) => CONFIGS[c].group !== 'tipo' && !(action && CONFIGS[c].toggle))
  const chipList =
    chips.length > 0 ? (
      <span className="card-cfgs">
        {chips.map((c) => (
          <span key={c} className="cfg-chip" title={`${CONFIGS[c].name}: ${CONFIGS[c].effect}`}>
            {CONFIGS[c].short}
          </span>
        ))}
      </span>
    ) : null
  // La ventana de una EC2 muestra la lista de tipos (con capacidad y costo) en vez del concepto.
  const tipList = cfg.filter((c) => CONFIGS[c].group !== 'tipo')
  const currentType = cfg.find((c) => CONFIGS[c].group === 'tipo') ?? null
  const isEc2Tip = baseId === 'ec2' && unlocked !== undefined
  const typeRow = isEc2Tip ? (
    <span className="ec2-types" aria-label="Tipos de instancia">
      {[null, ...TYPE_IDS].map((t) => {
        const key = t ?? 'm'
        const card = CARDS[t ? (TYPE_CARD[t] ?? 'ec2') : 'ec2']
        const available = t === null || BASE_TYPES.includes(t) || (unlocked?.includes(t) ?? false)
        const state = t === currentType ? 'is-current' : available ? 'is-available' : 'is-locked'
        return (
          <span key={key} className={`ec2-type ${state}`}>
            <b>{t ? CONFIGS[t].short : 'm'}</b>
            <span>{TYPE_ROLE[key]}</span>
            <span className="num">{card.capacityText.replace(' fija', '')}</span>
            <span className="num">${card.fixed}</span>
          </span>
        )
      })}
      <span className="tip-hint">Lo eliges al colocar la carta. En gris: se desbloquea en la tienda.</span>
    </span>
  ) : null
  const tipCfg =
    tipList.length > 0 ? (
      <span className="tip-cfgs">
        {tipList.map((c) => (
          <span key={c}>
            ⚙ <b>{CONFIGS[c].name}.</b> {CONFIGS[c].effect}
          </span>
        ))}
      </span>
    ) : null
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
        {chipList ?? <span className="card-cost">{costLabel(id, cfg)}</span>}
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
      {chipList}
      {def.capacityText !== '—' && <span className="card-cap">{def.capacityText}</span>}
      <span className="card-cost">{costLabel(id, cfg)}</span>
      <span className="card-effect">{def.effect}</span>
      <span className="card-tip" role="tooltip">
        <strong>{def.name}</strong>
        {isEc2Tip ? TYPE_SUMMARY[currentType ?? 'm'] : def.effect}
        {typeRow}
        {tipCfg}
        {!isEc2Tip && <em>{def.concept}</em>}
      </span>
    </span>
  )

  return (
    <motion.div
      layout
      layoutId={layoutId}
      className={className}
      title={`${def.name}${cfg.length > 0 ? ` (${cfg.map((c) => CONFIGS[c].name).join(', ')})` : ''}: ${def.concept}`}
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
      {action && <div className="card-action">{action}</div>}
      {footer && <div className="card-footer">{footer}</div>}
    </motion.div>
  )
}
