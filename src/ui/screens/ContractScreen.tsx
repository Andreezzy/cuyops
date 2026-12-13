import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { CARDS } from '../../content/cards.ts'
import { BASE_CLASS, CONFIGS, classRows, displayName, effectiveId } from '../../content/configs.ts'
import { INCIDENTS } from '../../content/incidents.ts'
import { BALANCE, BOSSES, COMBOS, CONDITIONS, REQUIREMENTS } from '../../content/world.ts'
import * as engine from '../../engine/run.ts'
import { cardCounter, effectiveBoard, isRequirementMet } from '../../engine/simulate.ts'
import { LAYERS, PILLARS, type ConfigId, type DayResult, type RunState } from '../../engine/types.ts'
import { useGame } from '../../store/game.ts'
import { Card } from '../components/Card.tsx'
import { DayChart } from '../components/DayChart.tsx'
import { SimOverlay } from '../components/SimOverlay.tsx'
import { Cuy, Sprite, type CuyMood } from '../components/Sprite.tsx'
import { ConditionBox } from './GuardBoardScreen.tsx'
import { MixBar } from '../components/MixBar.tsx'
import { isDebt } from '../../content/cards.ts'
import { LAYER_INFO, PILLAR_INFO, costLabel, fmtK, fmtMoney, fmtMult } from '../format.ts'

/** Carta que se está configurando antes de colocarla (desde la mano) o antes de desplegar (en el tablero). */
type Configuring = { uid: string; mode: 'colocar' | 'editar' } | null

export function ContractScreen({ run }: { run: RunState }) {
  const simDays = useGame((s) => s.simDays)
  const [configuring, setConfiguring] = useState<Configuring>(null)
  return (
    <div className="contract-screen">
      <ContractPanel run={run} />
      <BoardView run={run} onConfigure={(uid) => setConfiguring({ uid, mode: 'editar' })} />
      <SidePanel run={run} />
      <HandView run={run} onConfigure={(uid) => setConfiguring({ uid, mode: 'colocar' })} />
      <AnimatePresence>
        {configuring && <PlacePanel run={run} target={configuring} onClose={() => setConfiguring(null)} />}
      </AnimatePresence>
      <AnimatePresence>{simDays && <SimOverlay days={simDays} run={run} />}</AnimatePresence>
    </div>
  )
}

/**
 * Configurar una carta en pasos antes de colocarla: 1) tipo de instancia (EC2), 2) opciones
 * desbloqueadas (Spot, Multi-AZ) y un resumen con la capacidad y el costo que tendrá.
 */
function PlacePanel({ run, target, onClose }: { run: RunState; target: NonNullable<Configuring>; onClose: () => void }) {
  const placeWith = useGame((s) => s.placeWith)
  const configure = useGame((s) => s.configure)
  const card =
    run.round.hand.find((c) => c.uid === target.uid) ??
    LAYERS.flatMap((layer) => run.round.board[layer]).find((c) => c.uid === target.uid)
  const [choice, setChoice] = useState<engine.PlacementChoice>(() =>
    card ? engine.currentChoice(card) : { type: null, toggles: [] },
  )
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  if (!card) return null
  const options = engine.placementOptions(run, card)
  const rows = classRows(card.id)
  const preview = engine.withChoice(run, card, choice)
  const previewId = effectiveId(preview.id, preview.cfg)
  const previewDef = CARDS[previewId]
  const placing = target.mode === 'colocar'
  const confirm = () => {
    if (placing) placeWith(card.uid, choice)
    else configure(card.uid, choice)
    onClose()
  }
  const toggleOption = (t: ConfigId) =>
    setChoice((cur) => ({
      ...cur,
      toggles: cur.toggles.includes(t) ? cur.toggles.filter((x) => x !== t) : [...cur.toggles, t],
    }))
  let step = 0
  return (
    <motion.div
      className="place-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <motion.div
        className="px-panel place-panel"
        role="dialog"
        aria-modal="true"
        aria-label={`${placing ? 'Colocar' : 'Configurar'} ${displayName(card.cfg, CARDS[effectiveId(card.id, card.cfg)].name)}`}
        initial={{ scale: 0.94, y: 12 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.96, opacity: 0 }}
      >
        <div className="panel-title">{placing ? 'Colocar en el tablero' : 'Configurar antes de desplegar'}</div>

        {options.types && rows && (
          <fieldset className="place-step">
            <legend>
              {++step}. {BASE_CLASS[card.id]?.title ?? 'Clase'}
            </legend>
            <div
              className="place-types"
              role="radiogroup"
              style={{ '--label-w': `${Math.max(...rows.map((r) => r.label.length))}ch` } as CSSProperties}
            >
              {options.types.map(({ id, available }) => {
                const row = rows.find((r) => r.id === id)
                if (!row) return null
                const selected = choice.type === id
                return (
                  <button
                    key={id ?? 'base'}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={!available}
                    className={`place-type ${selected ? 'is-selected' : ''}`}
                    onClick={() => setChoice((cur) => ({ ...cur, type: id }))}
                    title={available ? row.summary : 'Se desbloquea en la tienda'}
                  >
                    <b>{row.label}</b>
                    <span>{row.role}</span>
                    <span className="num">{row.capacity}</span>
                    <span className="num">{row.cost}</span>
                  </button>
                )
              })}
            </div>
            <p className="small muted">
              {rows.find((r) => r.id === choice.type)?.summary} En gris: se desbloquea en la tienda.
            </p>
          </fieldset>
        )}

        {options.toggles.length > 0 && (
          <fieldset className="place-step">
            <legend>{++step}. Opciones</legend>
            {options.toggles.map((t) => {
              const on = choice.toggles.includes(t)
              return (
                <label key={t} className={`place-toggle ${on ? 'is-on' : ''}`}>
                  <input type="checkbox" checked={on} onChange={() => toggleOption(t)} />
                  <strong>{CONFIGS[t].name}</strong>
                  <span className="small">
                    {t === 'spot' ? '−70 % de costo, pero AWS puede recuperarla.' : '+$6/día: sobrevive a la caída de una zona.'}
                  </span>
                </label>
              )
            })}
          </fieldset>
        )}

        <div className="place-summary">
          <span>
            Quedará como <strong>{displayName(preview.cfg, previewDef.name)}</strong>
            {(preview.cfg ?? []).some((c) => CONFIGS[c].toggle) &&
              ` + ${(preview.cfg ?? []).filter((c) => CONFIGS[c].toggle).map((c) => CONFIGS[c].name).join(' + ')}`}
          </span>
          <span className="num gold">
            {previewDef.capacityText !== '—' ? `${previewDef.capacityText} · ` : ''}
            {costLabel(previewId, preview.cfg)}
          </span>
        </div>

        <div className="place-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancelar (Esc)
          </button>
          <button type="button" className="btn btn-primary" onClick={confirm} autoFocus>
            {placing ? 'Colocar en el tablero' : 'Guardar'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}

function ContractPanel({ run }: { run: RunState }) {
  const { contract, round } = run
  const board = effectiveBoard(round.board)
  const profit = round.days.reduce((sum, d) => sum + d.profit, 0)
  const progress = Math.max(0, Math.min(1, profit / contract.target))
  return (
    <section className="px-panel contract-panel" aria-label="Contrato">
      <div className="panel-title">Contrato</div>
      <h2>{contract.name}</h2>
      <p className="muted small">{contract.description}</p>
      {contract.boss && (
        <div className="boss-box">
          <Sprite name={`jefe-${contract.boss}`} fallback="cuy-panico" size={56} />
          <div>
            <strong>{BOSSES[contract.boss].name}</strong>
            <p>{BOSSES[contract.boss].rule}</p>
          </div>
        </div>
      )}
      <MixBar mix={contract.mix} />
      <ConditionBox contract={contract} />
      <SecurityHubBox run={run} />
      <dl className="facts">
        <dt>Tarifa</dt>
        <dd>
          <span className="num gold">{fmtMoney(contract.valuePerK)}</span> por cada mil solicitudes atendidas
        </dd>
        <dt>Tipo</dt>
        <dd>{contract.kind === 'estatico' ? 'Sitio estático' : 'App dinámica'}</dd>
      </dl>
      <h3>Lo que pide el cliente</h3>
      {contract.requirements.length === 0 && <p className="muted">Ninguno.</p>}
      <ul className="reqs">
        {contract.requirements.map((req) => {
          const met = isRequirementMet(req, board)
          return (
            <li key={req} className={met ? 'met' : 'unmet'}>
              <span className="req-mark">{met ? '✓' : '✗'}</span> <strong>{REQUIREMENTS[req].name}:</strong>{' '}
              <span className="muted">{REQUIREMENTS[req].need}</span>
            </li>
          )
        })}
        {contract.condition === 'cambio_requisitos' && contract.extraRequirement && (
          <li className={isRequirementMet(contract.extraRequirement, board) ? 'met' : 'unmet'}>
            <span className="req-mark">
              {isRequirementMet(contract.extraRequirement, board) ? '✓' : '✗'}
            </span>{' '}
            <strong>{REQUIREMENTS[contract.extraRequirement].name}:</strong>{' '}
            <span className="muted">
              {REQUIREMENTS[contract.extraRequirement].need} Desde el día {contract.conditionDay + 1}.
            </span>
          </li>
        )}
      </ul>
      <h3>Meta de ganancia</h3>
      <div className="goal">
        <div className="goal-numbers num">
          <strong className={profit < 0 ? 'neg' : 'pos'}>{fmtMoney(profit)}</strong>
          <span className="muted"> / {fmtMoney(contract.target)}</span>
        </div>
        <div className="goal-bar">
          <motion.div className="goal-fill" animate={{ width: `${progress * 100}%` }} />
        </div>
      </div>
      <p className="muted small">
        Despliegue {Math.min(round.deployIndex + 1, BALANCE.deploys)} de {BALANCE.deploys} · cada uno
        simula {BALANCE.daysPerDeploy} días.
      </p>
    </section>
  )
}

/** Security Hub en el tablero: a qué eventos sorpresa es vulnerable la arquitectura desplegada. */
function SecurityHubBox({ run }: { run: RunState }) {
  if (!cardCounter(run.round.board)('securityhub')) return null
  const list = engine.vulnerabilities(run)
  return (
    <div className="securityhub-box">
      <span className="condition-label">Security Hub</span>
      {list.length === 0 ? (
        <span className="pos small">Sin vulnerabilidades conocidas para este acto.</span>
      ) : (
        <>
          <span className="small">Vulnerable a:</span>
          <ul>
            {list.map((id) => (
              <li key={id} className="small" title={`Defensa: ${INCIDENTS[id].defense}`}>
                {INCIDENTS[id].name} <span className="muted">· {INCIDENTS[id].defense}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

function BoardView({ run, onConfigure }: { run: RunState; onConfigure: (uid: string) => void }) {
  const { round } = run
  const unplace = useGame((s) => s.unplace)
  const retire = useGame((s) => s.retire)
  const slots = engine.slotsOf(run)
  return (
    <section className="board" aria-label="Arquitectura">
      {LAYERS.map((layer) => {
        const cards = round.board[layer]
        const required = run.contract.requiredLayers.includes(layer)
        return (
          <div key={layer} className={`board-row layer-${layer}`}>
            <div className="board-label">
              <Sprite name={LAYER_INFO[layer].art} size={40} />
              <span>{LAYER_INFO[layer].name}</span>
              {required && cards.length === 0 && <span className="tag-required">Obligatoria</span>}
            </div>
            <div className="board-slots">
              {Array.from({ length: slots[layer] }, (_, i) => {
                const card = cards[i]
                if (!card) return <div key={`empty-${i}`} className="slot-empty" />
                const isNew = round.placedNow.includes(card.uid)
                const canRetire = engine.canRetire(run, card)
                const configurable = engine.canConfigure(run, card.uid)
                return (
                  <Card
                    key={card.uid}
                    layoutId={card.uid}
                    id={card.id}
                    cfg={card.cfg}
                    compact
                    index={i}
                    onClick={configurable ? () => onConfigure(card.uid) : undefined}
                    corner={
                      isNew ? (
                        <button
                          type="button"
                          className="btn-x"
                          onClick={() => unplace(card.uid)}
                          title="Devolver a la mano"
                          aria-label={`Devolver ${card.id} a la mano`}
                        >
                          ×
                        </button>
                      ) : canRetire ? (
                        <button
                          type="button"
                          className="btn-x is-retire"
                          onClick={() => retire(card.uid)}
                          title="Retirar del tablero (va al descarte)"
                          aria-label={`Retirar ${card.id} del tablero`}
                        >
                          ×
                        </button>
                      ) : null
                    }
                  />
                )
              })}
            </div>
          </div>
        )
      })}
    </section>
  )
}

/** Lo que el cuy dice gratis: solo errores fatales de regla. */
function reaction(run: RunState, preview: DayResult | null): { mood: CuyMood; say?: string } {
  if (!preview) return { mood: 'normal' }
  const missing = run.contract.requiredLayers.filter((l) => run.round.board[l].length === 0)
  if (missing.length > 0) {
    return { mood: 'panico', say: `Falta la capa ${LAYER_INFO[missing[0] ?? 'borde'].name}: sin ella no hay servicio.` }
  }
  if (preview.notes.includes('sin_bd')) return { mood: 'panico', say: 'S3 no es una base de datos: hace falta RDS o DynamoDB.' }
  if (preview.collapsed || preview.profit < 0) return { mood: 'panico' }
  if (preview.notes.includes('ocioso')) return { mood: 'dormido' }
  return { mood: 'feliz' }
}

/** Consejo de estrategia: solo si se paga «Llamar a soporte». */
function advice(run: RunState, preview: DayResult | null): { mood: CuyMood; say: string } {
  if (!preview) return { mood: 'normal', say: 'Contrato terminado.' }
  const fatal = reaction(run, preview)
  if (fatal.say) return { mood: fatal.mood, say: fatal.say }
  if (preview.collapsed) {
    return { mood: 'panico', say: '¡Con esta demanda tu cómputo colapsa! API Gateway o una cola SQS lo evitan.' }
  }
  if (preview.unmet[0]) {
    const req = REQUIREMENTS[preview.unmet[0]]
    return { mood: 'normal', say: `El cliente pide «${req.name}»: ${req.how}.` }
  }
  // Las contramedidas de jefes y condiciones solo se revelan pagando soporte.
  const { boss, condition } = run.contract
  if (boss) return { mood: 'casco', say: `Contra «${BOSSES[boss].name}» sirven: ${BOSSES[boss].counters}.` }
  if (condition && condition !== 'cambio_requisitos') {
    return { mood: 'normal', say: `Para «${CONDITIONS[condition].name}» sirven: ${CONDITIONS[condition].counters}.` }
  }
  if (preview.lost > 0.5) return { mood: 'panico', say: 'No alcanza la capacidad para el próximo día.' }
  if (preview.notes.includes('ocioso')) return { mood: 'dormido', say: 'Mucha capacidad ociosa… estás pagando de más.' }
  if (preview.profit < 0) return { mood: 'normal', say: 'Así perderías dinero. Revisa los costos fijos.' }
  return { mood: 'feliz', say: '¡Se ve bien! Despliega cuando quieras.' }
}

function SidePanel({ run }: { run: RunState }) {
  const deploy = useGame((s) => s.deploy)
  const preview = useMemo(() => engine.previewDay(run), [run])
  const { round } = run
  const showCost = cardCounter(round.board)('budgets') > 0
  const nextDay = round.deployIndex * BALANCE.daysPerDeploy + 1
  const callSupport = useGame((s) => s.callSupport)
  const escalate = useGame((s) => s.escalate)
  const supported = round.supportAt === round.deployIndex
  const tip = supported ? advice(run, preview) : reaction(run, preview)
  const supportCost = engine.supportPrice(run)
  const nextIndex = round.deployIndex * BALANCE.daysPerDeploy
  const nextIncident = run.contract.incidents[nextIndex]
  const warned = nextIncident && engine.incidentRevealed(run, nextIndex) ? INCIDENTS[nextIncident] : null
  return (
    <section className="px-panel side-panel" aria-label="Pronóstico y vista previa">
      <div className="panel-title">Pronóstico</div>
      <DayChart run={run} />
      {preview && warned && (
        <div className="incident-warning" role="status">
          <strong>
            ⚠ {warned.detector === 'guardduty' ? 'GuardDuty' : 'CloudWatch'} avisa para el día {nextDay}: {warned.name}
          </strong>
          <span className="small">Defensa: {warned.defense}</span>
        </div>
      )}
      {preview && (
        <div className="preview">
          <h3>Vista previa del día {nextDay}</h3>
          <div className="preview-grid num">
            <span>Demanda</span>
            <strong>{fmtK(preview.demand + preview.junk)}</strong>
            <span>Capacidad</span>
            <strong className={preview.capacity < preview.originDemand ? 'neg' : ''}>
              {preview.collapsed ? 'COLAPSA' : fmtK(preview.capacity + preview.edgeServed)}
            </strong>
            <span>Satisfacción</span>
            <strong className="gold">{fmtMult(preview.satisfaction)}</strong>
            <span>Costo/día</span>
            <strong>{showCost ? fmtMoney(preview.cost) : <span className="muted">con Budgets</span>}</strong>
          </div>
          <div className="pillars" aria-label="Pilares cubiertos">
            {PILLARS.map((p) => (
              <span
                key={p}
                className={`pillar-tag p-${p} ${preview.pillars.includes(p) ? 'on' : 'off'}`}
                title={PILLAR_INFO[p].name}
              >
                {PILLAR_INFO[p].short}
              </span>
            ))}
          </div>
          {preview.combos.length > 0 && (
            <div className="chips">
              {preview.combos.map((c) => (
                <span key={c} className="chip chip-combo" title={COMBOS[c].concept}>
                  {COMBOS[c].name}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
      <Cuy mood={tip.mood} size={56} say={tip.say} className="advisor" />
      {!supported && round.deployIndex < BALANCE.deploys && (
        <button
          type="button"
          className="btn btn-ghost btn-small btn-support"
          onClick={callSupport}
          disabled={!engine.canCallSupport(run)}
          title="Un consejo de estrategia para este despliegue (planes de soporte de AWS)"
        >
          Llamar a soporte · {supportCost === 0 ? 'gratis' : fmtMoney(supportCost)}
        </button>
      )}
      {round.escalated && (
        <div className="sla-badge">SLA escalado · días 3–6: pago ×1,5, multas ×3</div>
      )}
      {engine.canEscalate(run) && (
        <button
          type="button"
          className="btn btn-danger btn-small btn-sla"
          onClick={escalate}
          title="El cliente paga ×1,5 los días 3 a 6, pero cada solicitud perdida cuesta el triple"
        >
          Escalar SLA · pago ×1,5 / multas ×3
        </button>
      )}
      <button
        type="button"
        className="btn btn-primary btn-deploy"
        onClick={deploy}
        disabled={round.deployIndex >= BALANCE.deploys}
      >
        {round.deployIndex >= BALANCE.deploys ? 'Contrato terminado' : `Desplegar · días ${nextDay}-${nextDay + 1}`}
      </button>
    </section>
  )
}

function HandView({ run, onConfigure }: { run: RunState; onConfigure: (uid: string) => void }) {
  const { round } = run
  const place = useGame((s) => s.place)
  const refactor = useGame((s) => s.refactor)
  const redesign = useGame((s) => s.redesign)
  const [selecting, setSelecting] = useState(false)
  const [selected, setSelected] = useState<string[]>([])

  const toggle = (uid: string) =>
    setSelected((cur) =>
      cur.includes(uid) ? cur.filter((x) => x !== uid) : cur.length < BALANCE.redesignMax ? [...cur, uid] : cur,
    )
  const confirm = () => {
    redesign(selected)
    setSelected([])
    setSelecting(false)
  }

  return (
    <section className="hand" aria-label="Mano">
      <div className="hand-side">
        <span className="hand-title">Mano</span>
        <span className="small muted">
          Coloca hasta {BALANCE.maxPerDeploy} por despliegue
        </span>
        <strong className="num gold hand-count">
          {round.placedNow.length + round.refactorsNow}/{BALANCE.maxPerDeploy}
        </strong>
        <span className="small muted">
          Mazo: <span className="num">{round.drawPile.length}</span>
        </span>
        {selecting ? (
          <>
            <button type="button" className="btn btn-small" onClick={confirm} disabled={selected.length === 0}>
              Descartar {selected.length}
            </button>
            <button type="button" className="btn btn-ghost btn-small" onClick={() => setSelecting(false)}>
              Cancelar
            </button>
          </>
        ) : (
          <button
            type="button"
            className="btn btn-small"
            onClick={() => {
              setSelected([])
              setSelecting(true)
            }}
            disabled={round.redesignsLeft <= 0}
            title="Descarta hasta 3 cartas y roba otras tantas"
          >
            Rediseñar ({round.redesignsLeft})
          </button>
        )}
      </div>
      <div className="hand-cards">
        {round.hand.map((card, i) => {
          if (isDebt(card.id)) {
            const canPay = engine.canRefactor(run, card.uid)
            return (
              <Card
                key={card.uid}
                layoutId={card.uid}
                id={card.id}
                index={i}
                floating
                selected={selecting && selected.includes(card.uid)}
                onClick={() => (selecting ? toggle(card.uid) : refactor(card.uid))}
                disabled={!selecting && !canPay}
                footer={
                  !selecting ? (
                    <span className="small debt-pay">
                      Refactorizar · {fmtMoney(engine.refactorPrice(run))} + 1 cupo
                    </span>
                  ) : undefined
                }
              />
            )
          }
          const can = engine.canPlace(run, card.uid)
          const layer = CARDS[card.id].layer
          const full = round.board[layer].length >= engine.slotsOf(run)[layer]
          return (
            <Card
              key={card.uid}
              layoutId={card.uid}
              id={card.id}
              cfg={card.cfg}
              unlocked={run.unlocked}
              index={i}
              floating
              selected={selecting && selected.includes(card.uid)}
              dim={!selecting && !can}
              onClick={() => {
                if (selecting) toggle(card.uid)
                else if (engine.needsChoice(run, card)) onConfigure(card.uid)
                else place(card.uid)
              }}
              disabled={!selecting && !can}
              footer={!selecting && full ? <span className="muted small">Capa llena</span> : undefined}
            />
          )
        })}
        {round.hand.length === 0 && <p className="muted">No quedan cartas en la mano.</p>}
      </div>
    </section>
  )
}
