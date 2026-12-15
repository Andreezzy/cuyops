import { motion } from 'motion/react'
import { techFallbackArt, techStats } from '../../content/catalog.ts'
import { LANE_ART, SERVICES, TECH } from '../../content/services.ts'
import type { Node, ServiceId, TechId } from '../../engine/types.ts'
import {
  fmtMoney,
  nodeArt,
  nodeCapText,
  nodeChips,
  nodeCostText,
  nodeFallback,
  nodeLane,
  nodeName,
} from '../format.ts'
import { Sprite } from './Sprite.tsx'

/** Carta colocada en el tablero. */
export function NodeCard({
  node,
  onClick,
  down,
}: {
  node: Node
  onClick?: () => void
  down?: boolean
}) {
  const lane = nodeLane(node)
  return (
    <motion.button
      type="button"
      layout
      className={`node-card lane-${lane} ${down ? 'is-down' : ''}`}
      onClick={onClick}
      initial={{ opacity: 0, scale: 0.85, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.85 }}
      whileHover={{ y: -3 }}
      transition={{ type: 'spring', stiffness: 460, damping: 26 }}
      title={`${nodeName(node)}: ${SERVICES[node.service].desc} (clic para cambiarla o quitarla)`}
    >
      <Sprite name={nodeArt(node)} fallback={nodeFallback(node)} size={40} />
      <span className="node-text">
        <strong>{nodeName(node)}</strong>
        <span className="node-cap">{nodeCapText(node)}</span>
        <span className="node-cost num">{nodeCostText(node)}</span>
        {(down || nodeChips(node).length > 0) && (
          <span className="node-chips">
            {down && <span className="mini-chip chip-down">Dañada: tócala</span>}
            {nodeChips(node).map((c) => (
              <span key={c} className="mini-chip">
                {c}
              </span>
            ))}
          </span>
        )}
      </span>
    </motion.button>
  )
}

/** Servicio del catálogo propio: al hacer clic se configura y se coloca. */
export function ServiceButton({
  service,
  onClick,
  disabledReason,
}: {
  service: ServiceId
  onClick: () => void
  disabledReason?: string | null
}) {
  const def = SERVICES[service]
  return (
    <button
      type="button"
      className={`service-btn lane-${def.lane}`}
      onClick={onClick}
      disabled={!!disabledReason}
      title={disabledReason ?? def.desc}
    >
      <Sprite name={def.art} fallback={LANE_ART[def.lane]} size={32} />
      <span>
        <strong>{def.name}</strong>
        <span className="small muted">{def.desc}</span>
      </span>
    </button>
  )
}

/**
 * Algo que se aprende en el mercado. Compacto: una fila con el nombre y el precio que se abre al
 * tocarla para mostrar qué es, sus datos y el botón de aprender. Sin `onToggle`, va siempre abierto.
 */
export function TechItem({
  tech,
  isNew,
  blocker,
  onBuy,
  label,
  parentNoted = false,
  expanded = true,
  onToggle,
}: {
  tech: TechId
  isNew: boolean
  blocker: string | null
  onBuy: () => void
  /** Nombre corto (dentro de un grupo del mercado). */
  label?: string
  /** El grupo ya avisa que falta el servicio: el botón muestra el precio, apagado. */
  parentNoted?: boolean
  expanded?: boolean
  onToggle?: () => void
}) {
  const def = TECH[tech]
  const stats = techStats(tech)
  const needsParent = (blocker?.startsWith('Requiere ') ?? false) && !parentNoted
  const name = label ?? def.name
  const detailsId = `tech-${tech}`
  const head = (
    <>
      <Sprite name={def.art} fallback={techFallbackArt(tech)} size={26} />
      <span className="tech-name">
        {name} {isNew && <span className="new-tag">Nuevo</span>}
      </span>
      <span className="tech-price num">{fmtMoney(def.price)}</span>
    </>
  )
  return (
    <div className={`tech-item ${expanded ? 'is-open' : ''}`}>
      {onToggle ? (
        <button
          type="button"
          className="tech-head"
          aria-expanded={expanded}
          aria-controls={detailsId}
          onClick={onToggle}
        >
          <span className="tech-chevron" aria-hidden="true" />
          {head}
        </button>
      ) : (
        <div className="tech-head">{head}</div>
      )}
      {expanded && (
        <div className="tech-details" id={detailsId}>
          <span className="small">{def.desc}</span>
          <span className="tech-stat num">{stats.summary}</span>
          <button
            type="button"
            className="btn btn-mini btn-buy-tech"
            onClick={onBuy}
            disabled={blocker !== null}
            title={blocker ?? `Aprender ${def.name} por ${fmtMoney(def.price)}`}
          >
            {needsParent ? (
              blocker
            ) : (
              <>
                Aprender <span className="num">{fmtMoney(def.price)}</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  )
}
