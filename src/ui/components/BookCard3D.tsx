import { motion } from 'motion/react'
import { useState } from 'react'
import { AWS_FACTS } from '../../content/awsFacts.ts'
import { DOMAIN_INFO } from '../../content/events.ts'
import type { ServiceDiscovery } from '../../content/catalog.ts'
import { LANES, SERVICES, TECH } from '../../content/services.ts'
import type { Node, ServiceId } from '../../engine/types.ts'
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

const LANE_LABEL = Object.fromEntries(LANES.map((l) => [l.id, l.name])) as Record<string, string>

function defaultNodeForService(service: ServiceId): Node {
  switch (service) {
    case 'ec2':
      return { uid: 'book-ec2', service: 'ec2', size: 'small', zone: 'a', opts: [] }
    case 'rds':
      return { uid: 'book-rds', service: 'rds', size: 'small', opts: [] }
    case 's3':
      return { uid: 'book-s3', service: 's3', size: 'standard', opts: [] }
    default:
      return { uid: `book-${service}`, service, opts: [] }
  }
}

export interface ServiceBookCardProps {
  service: ServiceId
  status: ServiceDiscovery
  /** Nodo personalizado (usado en el anverso 3D en vivo). */
  node?: Node
  marketUpgradesCount?: number
  isNew?: boolean
  onClick?: () => void
  in3d?: boolean
}

/** Carta coleccionable de un servicio AWS para las ranuras del Libro y el anverso del Visualizador 3D. */
export function ServiceBookCard({
  service,
  status,
  node,
  marketUpgradesCount = 0,
  isNew = false,
  onClick,
  in3d = false,
}: ServiceBookCardProps) {
  const def = SERVICES[service]

  if (status === 'oculta') {
    return (
      <div
        className={`book-card lane-${def.lane} is-hidden`}
        aria-label={`Servicio de ${LANE_LABEL[def.lane]} aún por descubrir`}
      >
        <div className="book-card-head">
          <span className="book-card-lane">{LANE_LABEL[def.lane]}</span>
          <span className="book-card-state state-hidden">Oculto</span>
        </div>
        <div className="book-card-mystery" aria-hidden="true">
          <span>?</span>
        </div>
        <div className="book-card-body">
          <strong className="book-card-title">Por descubrir</strong>
          <span className="book-card-sub">Atiende más clientes para revelarlo</span>
        </div>
      </div>
    )
  }

  const effective = node ?? defaultNodeForService(service)
  const lane = nodeLane(effective)
  const price = TECH[def.tech].price
  const chips = nodeChips(effective)

  const content = (
    <>
      <div className="book-card-head">
        <span className="book-card-lane">{LANE_LABEL[lane]}</span>
        {status === 'aprendida' ? (
          <span className="book-card-state state-owned">Aprendida</span>
        ) : (
          <span className="book-card-state state-shop">
            {isNew ? 'Nuevo · ' : ''}
            {fmtMoney(price)}
          </span>
        )}
      </div>

      <div className="book-card-art">
        <Sprite
          name={nodeArt(effective)}
          fallback={nodeFallback(effective)}
          size={in3d ? 86 : 64}
          alt={nodeName(effective)}
        />
      </div>

      <div className="book-card-body">
        <strong className="book-card-title">{nodeName(effective)}</strong>
        <span className="book-card-cap">{nodeCapText(effective)}</span>
        <span className="book-card-cost num">{nodeCostText(effective)}</span>
      </div>

      <div className="book-card-foot">
        {in3d ? (
          chips.length > 0 ? (
            <div className="book-card-chips">
              {chips.map((c) => (
                <span key={c} className="mini-chip">
                  {c}
                </span>
              ))}
            </div>
          ) : (
            <span className="book-card-hint">Configuración base</span>
          )
        ) : marketUpgradesCount > 0 ? (
          <span className="book-card-upgrade-badge">
            +{marketUpgradesCount} mejora{marketUpgradesCount > 1 ? 's' : ''} en tienda
          </span>
        ) : status === 'tienda' ? (
          <span className="book-card-hint">Pulsa para probar en 3D</span>
        ) : (
          <span className="book-card-hint">Inspeccionar en 3D</span>
        )}
      </div>
    </>
  )

  const cls = `book-card lane-${lane} ${status === 'tienda' ? 'is-tentative' : 'is-owned'} ${in3d ? 'is-3d-face' : ''}`

  if (!onClick) {
    return <div className={cls}>{content}</div>
  }

  return (
    <motion.button
      type="button"
      className={cls}
      onClick={onClick}
      whileHover={{ y: -5, scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: 'spring', stiffness: 420, damping: 24 }}
      title={`${def.name}: pulsa para abrir el visualizador 3D`}
    >
      {content}
    </motion.button>
  )
}

interface BookCard3DProps {
  node: Node
  status: 'aprendida' | 'tienda'
}

/**
 * Carta del Visualizador: se voltea al tocarla. El anverso muestra la configuración en el juego
 * (capacidad y costo); el reverso, la ficha de AWS (cómo cobra, dominio del examen y un dato real).
 */
export function BookCard3D({ node, status }: BookCard3DProps) {
  const [flipped, setFlipped] = useState(false)
  const lane = nodeLane(node)
  const facts = AWS_FACTS[node.service]
  const flip = () => setFlipped((f) => !f)

  return (
    <div className="showcase-3d-wrap">
      <button
        type="button"
        className="showcase-flip-target"
        onClick={flip}
        aria-pressed={flipped}
        aria-label={
          flipped ? 'Ver el anverso de la carta' : 'Voltear la carta para ver la ficha de AWS'
        }
      >
        <div className="showcase-perspective showcase-sway">
          <motion.div
            className="showcase-rotator"
            animate={{ rotateY: flipped ? 180 : 0 }}
            transition={{ type: 'spring', stiffness: 160, damping: 18 }}
          >
            <div className="showcase-face showcase-front">
              <ServiceBookCard service={node.service} status={status} node={node} in3d />
            </div>
            <div className={`showcase-face showcase-back lane-${lane}`}>
              <div className="card-back-frame card-back-facts">
                <div className="card-back-band" />
                <div className="card-back-core">
                  <span className="card-back-eyebrow">FICHA DE AWS</span>
                  <span className="card-back-badge">{DOMAIN_INFO[facts.domain]}</span>
                  <dl className="card-back-list">
                    <dt>Cómo cobra</dt>
                    <dd>{facts.billing}</dd>
                    <dt>Dato</dt>
                    <dd>{facts.fact}</dd>
                  </dl>
                </div>
                <div className="card-back-band" />
              </div>
            </div>
          </motion.div>
        </div>
      </button>
      <div className="showcase-pedestal" aria-hidden="true" />
      <button type="button" className="btn btn-small" onClick={flip}>
        {flipped ? '↺ Ver la carta' : '↻ Voltear: ficha de AWS'}
      </button>
    </div>
  )
}
