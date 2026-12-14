import { motion, useAnimationFrame, useMotionValue, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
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

type SpinMode = 'auto' | 'front' | 'back'

interface BookCard3DProps {
  node: Node
  status: 'aprendida' | 'tienda'
  /** Incrementa cada vez que cambia una opción en la Mesa para fijar el anverso al frente. */
  focusSignal: number
}

/** Escenario 3D del Libro: carta girando 360° con anverso en vivo y reverso andino de CuyOps. */
export function BookCard3D({ node, status, focusSignal }: BookCard3DProps) {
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
      const targetBack = Math.round((current - 180) / 360) * 360 + 180
      current = reduced ? targetBack : current + (targetBack - current) * Math.min(1, dt * 8.5)
      rotateX.set(rotateX.get() * Math.max(0, 1 - dt * 8))
    } else if (reduced || spinMode === 'front' || hovered || focusingConfig) {
      const targetFront = Math.round(current / 360) * 360
      current = reduced ? targetFront : current + (targetFront - current) * Math.min(1, dt * 8.5)
      rotateX.set(rotateX.get() * Math.max(0, 1 - dt * 8))
    } else {
      current += dt * 26
      rotateX.set(Math.sin(time / 1100) * 5)
    }

    angleRef.current = current
    rotateY.set(current)
  })

  const lane = nodeLane(node)

  return (
    <div className="showcase-3d-wrap">
      <div
        className="showcase-turntable"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <div className="showcase-perspective">
          <motion.div className="showcase-rotator" style={{ rotateY, rotateX }}>
            <div className="showcase-face showcase-front">
              <ServiceBookCard service={node.service} status={status} node={node} in3d />
            </div>
            <div className={`showcase-face showcase-back lane-${lane}`} aria-hidden="true">
              <div className="card-back-frame">
                <div className="card-back-band" />
                <div className="card-back-core">
                  <span className="card-back-eyebrow">CUYOPS · MANUAL</span>
                  <div className="card-back-medallion">
                    <Sprite name="cuy-bibliotecario" fallback="cuy-normal" size={84} />
                  </div>
                  <span className="card-back-badge">{LANE_LABEL[lane]}</span>
                  <span className="card-back-sub">ARQUITECTURA EN LA NUBE</span>
                </div>
                <div className="card-back-band" />
              </div>
            </div>
          </motion.div>
        </div>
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
          ? 'Pasa el cursor sobre la carta o prueba una opción para alinearla al frente.'
          : 'Giro automático pausado.'}
      </p>
    </div>
  )
}
