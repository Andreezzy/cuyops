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

/** Algo que se aprende en el mercado. */
export function TechItem({
  tech,
  isNew,
  blocker,
  onBuy,
  label,
  parentNoted = false,
}: {
  tech: TechId
  isNew: boolean
  blocker: string | null
  onBuy: () => void
  /** Nombre corto (dentro de un grupo del mercado). */
  label?: string
  /** El grupo ya avisa que falta el servicio: el botón muestra el precio, apagado. */
  parentNoted?: boolean
}) {
  const def = TECH[tech]
  const stats = techStats(tech)
  const needsParent = (blocker?.startsWith('Requiere ') ?? false) && !parentNoted
  return (
    <div className="tech-item">
      <Sprite name={def.art} fallback={techFallbackArt(tech)} size={32} />
      <div className="tech-text">
        <strong>
          {label ?? def.name} {isNew && <span className="new-tag">Nuevo</span>}
        </strong>
        <span className="small">{def.desc}</span>
        <span className="tech-stat num">{stats.summary}</span>
      </div>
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
  )
}
