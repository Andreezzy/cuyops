import { motion } from 'motion/react'
import { useState } from 'react'
import { BALANCE } from '../../content/balance.ts'
import {
  EC2_SIZES,
  LANE_ART,
  RDS_SIZES,
  S3_CLASSES,
  SERVICES,
  TECH,
  type SizeDef,
} from '../../content/services.ts'
import { serviceOptions, techAvailability } from '../../content/catalog.ts'
import { specBlocker, type NodeSpec } from '../../engine/campaign.ts'
import type { CampaignState, Node, OptionId, ServiceId, Zone } from '../../engine/types.ts'
import { fmtInt, nodeCapText, nodeCostText, nodeName } from '../format.ts'
import { Sprite } from './Sprite.tsx'
import { focusOnMount } from '../focus.ts'

interface Props {
  campaign: CampaignState
  service: ServiceId
  /** Carta del tablero que se está editando. */
  editing?: Node
  onConfirm: (spec: NodeSpec) => void
  onRemove?: () => void
  /** El servidor está dañado: se ofrece reemplazarlo. */
  onReplace?: (() => void) | undefined
  onClose: () => void
}

function sizesFor(service: ServiceId): Record<string, SizeDef> | null {
  if (service === 'ec2') return EC2_SIZES
  if (service === 'rds') return RDS_SIZES
  if (service === 's3') return S3_CLASSES
  return null
}

function capFor(service: ServiceId, size: string): string {
  if (service === 'ec2' && size in BALANCE.ec2) {
    const s = BALANCE.ec2[size as keyof typeof BALANCE.ec2]
    return `${fmtInt(s.cap)} visitas/h · $${s.cost}/día`
  }
  if (service === 'rds' && size in BALANCE.rds) {
    const s = BALANCE.rds[size as keyof typeof BALANCE.rds]
    return `${fmtInt(s.cap)} consultas/h · $${s.cost}/día`
  }
  // Las clases de S3 cuestan lo mismo por día; se diferencian en la factura y en la lectura.
  if (service === 's3') return `$${BALANCE.cost.s3}/día`
  return ''
}

/** Configurar una carta antes de colocarla: clase, zona y opciones, con su capacidad y costo. */
export function PlacePanel({
  campaign,
  service,
  editing,
  onConfirm,
  onRemove,
  onReplace,
  onClose,
}: Props) {
  const def = SERVICES[service]
  const sizes = sizesFor(service)
  const firstSize = sizes ? Object.keys(sizes)[0] : undefined
  const [size, setSize] = useState<string | undefined>(editing?.size ?? firstSize)
  const [zone, setZone] = useState<Zone>(editing?.zone ?? 'a')
  const [opts, setOpts] = useState<OptionId[]>(editing?.opts ?? [])
  const owns = (t: keyof typeof TECH) => campaign.owned.includes(t)
  const options = serviceOptions(service)
  /** Etiqueta y aviso de lo que todavía no se puede usar. */
  const lockInfo = (t: keyof typeof TECH) =>
    techAvailability(campaign, t) === 'mercado'
      ? { tag: 'Sin aprender', hint: `Aprende ${TECH[t].name} en el mercado` }
      : { tag: 'Aún no llega', hint: 'Llega con un cliente más adelante' }
  const spec: NodeSpec = { service, size: size as Node['size'], zone, opts }
  const preview: Node = {
    uid: 'preview',
    service,
    opts,
    ...(size ? { size: size as Node['size'] } : {}),
    zone,
  }
  const blocker = specBlocker(campaign, spec, editing?.uid)
  const toggle = (o: OptionId) =>
    setOpts((prev) => (prev.includes(o) ? prev.filter((x) => x !== o) : [...prev, o]))
  const showZone = service === 'ec2' && !opts.includes('asg')

  return (
    <div className="overlay" role="presentation" onClick={onClose}>
      <motion.div
        className="px-panel place-panel"
        role="dialog"
        aria-modal="true"
        aria-label={`Configurar ${def.name}`}
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, y: 20, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 420, damping: 28 }}
      >
        <div className="place-head">
          <Sprite name={def.art} fallback={LANE_ART[def.lane]} size={56} />
          <div>
            <h2>{def.name}</h2>
            <p className="small">{def.desc}</p>
          </div>
        </div>

        {sizes && (
          <section>
            <h3>{service === 's3' ? 'Clase de almacenamiento' : 'Tamaño'}</h3>
            <div className="choice-list">
              {Object.entries(sizes).map(([id, s]) => {
                const has = owns(s.tech)
                const lock = has ? null : lockInfo(s.tech)
                return (
                  <button
                    key={id}
                    type="button"
                    className={`choice ${size === id ? 'is-on' : ''}`}
                    onClick={() => setSize(id)}
                    disabled={!has}
                    aria-pressed={size === id}
                    title={lock ? lock.hint : s.desc}
                  >
                    <span className="choice-name">
                      <b>{s.label}</b>
                      {lock && <span className="choice-tag">{lock.tag}</span>}
                    </span>
                    <span>{s.desc}</span>
                    <span className="num">{capFor(service, id)}</span>
                  </button>
                )
              })}
            </div>
          </section>
        )}

        {showZone && (
          <section>
            <h3>Zona de disponibilidad</h3>
            <div className="zone-pick" role="radiogroup" aria-label="Zona">
              {(['a', 'b'] as Zone[]).map((z) => (
                <button
                  key={z}
                  type="button"
                  role="radio"
                  aria-checked={zone === z}
                  className={`choice choice-zone ${zone === z ? 'is-on' : ''}`}
                  onClick={() => setZone(z)}
                >
                  <b>Zona {z.toUpperCase()}</b>
                </button>
              ))}
            </div>
          </section>
        )}

        {options.length > 0 && (
          <section>
            <h3>Opciones</h3>
            <div className="choice-list">
              {options.map((o) => {
                const has = owns(o.tech)
                const lock = has ? null : lockInfo(o.tech)
                return (
                  <button
                    key={o.id}
                    type="button"
                    role="switch"
                    aria-checked={opts.includes(o.id)}
                    className={`choice ${opts.includes(o.id) ? 'is-on' : ''}`}
                    onClick={() => toggle(o.id)}
                    disabled={!has}
                    title={lock?.hint}
                  >
                    <span className="choice-name">
                      <b>
                        {opts.includes(o.id) ? '☑' : '☐'} {o.name}
                      </b>
                      {lock && <span className="choice-tag">{lock.tag}</span>}
                    </span>
                    <span>{o.desc}</span>
                  </button>
                )
              })}
            </div>
          </section>
        )}

        <div className="place-summary">
          <strong>{nodeName(preview)}</strong>
          <span>{nodeCapText(preview)}</span>
          <span className="num gold">{nodeCostText(preview)}</span>
        </div>
        {blocker && <p className="blocker small">{blocker}</p>}

        {onReplace && (
          <div className="report-replace">
            <span>
              Este servidor está dañado: su disco falló y no había copias. Reemplázalo por uno nuevo
              (la base vuelve, pero vacía).
            </span>
            <button type="button" className="btn btn-danger" onClick={onReplace}>
              Reemplazar servidor
            </button>
          </div>
        )}

        <div className="place-actions">
          <button
            type="button"
            className="btn btn-primary"
            disabled={!!blocker}
            onClick={() => onConfirm(spec)}
            ref={focusOnMount}
          >
            {editing ? 'Guardar' : 'Colocar en el tablero'}
          </button>
          {onRemove && (
            <button type="button" className="btn btn-danger" onClick={onRemove}>
              Quitar
            </button>
          )}
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancelar
          </button>
        </div>
      </motion.div>
    </div>
  )
}
