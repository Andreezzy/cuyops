import { motion } from 'motion/react'
import { CARDS } from '../../content/cards.ts'
import { UPGRADES } from '../../content/practices.ts'
import { BOSSES, CONDITIONS, REQUIREMENTS } from '../../content/world.ts'
import * as engine from '../../engine/run.ts'
import { effectiveBoard, isRequirementMet } from '../../engine/simulate.ts'
import type { Board, Contract, RunState, SkipBonus } from '../../engine/types.ts'
import { useGame } from '../../store/game.ts'
import { Cuy, Sprite } from '../components/Sprite.tsx'
import { MixBar } from '../components/MixBar.tsx'
import { fmtK, fmtMoney } from '../format.ts'

const SHAPE_LABEL = { estable: 'Estable', creciente: 'Creciente', finde: 'Sube el fin de semana', picos: 'Con picos' } as const

const SLOT_LABEL = ['Contrato 1', 'Contrato 2', 'Jefe']

function bonusText(bonus: SkipBonus): string {
  if (bonus.kind === 'cash') return `+${fmtMoney(bonus.amount)}`
  if (bonus.kind === 'upgrade') return `Mejora: ${UPGRADES[bonus.upgradeId].name}`
  return `Carta: ${CARDS[bonus.cardId].name}`
}

export function GuardBoardScreen({ run }: { run: RunState }) {
  const choose = useGame((s) => s.choose)
  const delegate = useGame((s) => s.delegate)
  const bonus = engine.skipBonus(run)
  const boss = run.bosses[run.act - 1]
  // El mazo completo como si estuviera desplegado: ¿qué requisitos puede cumplir?
  const deckBoard: Board = { borde: [], computo: [], datos: [], integracion: [], seguridad: [] }
  for (const card of run.deck) deckBoard[CARDS[card.id].layer].push(card)
  const fullDeck = effectiveBoard(deckBoard)

  return (
    <div className="guard">
      <header className="guard-head">
        <Cuy
          mood={run.contractIndex === 2 ? 'casco' : 'normal'}
          size={88}
          say={
            run.contractIndex === 2
              ? '¡Llegó el jefe! Revisa sus contramedidas.'
              : 'Elige un cliente o delega el contrato.'
          }
        />
        <div>
          <h1 className="px-title">Tablero de guardia · Acto {run.act}</h1>
          <p className="muted">Cada acto: dos contratos y un jefe. Una oferta siempre la puede atender tu mazo.</p>
        </div>
      </header>

      <div className="tickets">
        {SLOT_LABEL.map((label, slot) => {
          const status = slot < run.contractIndex ? 'done' : slot === run.contractIndex ? 'current' : 'next'
          const record = status === 'done' ? run.history[run.history.length - (run.contractIndex - slot)] : null
          return (
            <section key={label} className={`ticket px-panel is-${status} ${slot === 2 ? 'is-boss' : ''}`}>
              <div className="ticket-label">{label}</div>
              {slot === 2 && boss && (
                <div className="ticket-boss">
                  <Sprite name={`jefe-${boss}`} fallback="cuy-panico" size={72} />
                  <strong>{BOSSES[boss].name}</strong>
                  <p>{BOSSES[boss].rule}</p>
                </div>
              )}
              {status === 'done' && record && (
                <p className={record.skipped ? 'muted' : record.won ? 'pos' : 'neg'}>
                  {record.skipped ? 'Delegado' : `${record.won ? 'Cumplido' : 'Fallido'} · ${fmtMoney(record.profit)}`}
                </p>
              )}
              {status === 'next' && slot !== 2 && <p className="muted">Se revela al llegar.</p>}
              {status === 'current' && (
                <div className="offers">
                  {run.offers.map((contract, i) => (
                    <Offer
                      key={contract.clientId}
                      contract={contract}
                      safe={contract.requirements.every((r) => isRequirementMet(r, fullDeck))}
                      onChoose={() => choose(i)}
                    />
                  ))}
                  {bonus && (
                    <button type="button" className="btn btn-ghost" onClick={delegate}>
                      Delegar · {bonusText(bonus)}
                    </button>
                  )}
                </div>
              )}
            </section>
          )
        })}
      </div>
    </div>
  )
}

function Offer({ contract, safe, onChoose }: { contract: Contract; safe: boolean; onChoose: () => void }) {
  const total = contract.demand.reduce((a, b) => a + b, 0)
  return (
    <motion.div className="offer" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <div className="offer-name">{contract.name}</div>
      <p className="muted small">{contract.description}</p>
      <dl className="facts">
        <dt>Tarifa</dt>
        <dd title="Lo que te pagan por cada mil solicitudes que atiendes">{fmtMoney(contract.valuePerK)} por mil solicitudes</dd>
        <dt>Demanda</dt>
        <dd>
          ~{fmtK(total / contract.demand.length)}/día · {SHAPE_LABEL[contract.shape]}
        </dd>
        <dt>Meta</dt>
        <dd className="gold">{fmtMoney(contract.target)}</dd>
      </dl>
      <MixBar mix={contract.mix} />
      {contract.condition && <ConditionBox contract={contract} />}
      <div className="chips">
        {contract.requirements.map((r) => (
          <span key={r} className="chip" title={REQUIREMENTS[r].need}>
            {REQUIREMENTS[r].name}
          </span>
        ))}
        {contract.kind === 'estatico' && <span className="chip chip-alt">Estático</span>}
        {safe ? (
          <span className="chip chip-safe" title="Tu mazo tiene las cartas que pide este cliente">
            Tu mazo puede
          </span>
        ) : (
          <span className="chip chip-risk" title="Te faltan cartas para algún requisito: cómpralas o pierdes Satisfacción">
            Te faltan cartas
          </span>
        )}
      </div>
      <button type="button" className="btn btn-primary" onClick={onChoose}>
        Aceptar contrato
      </button>
    </motion.div>
  )
}

export function ConditionBox({ contract }: { contract: Contract }) {
  if (!contract.condition) return null
  const def = CONDITIONS[contract.condition]
  let detail = ''
  if (contract.condition === 'cambio_requisitos' && contract.extraRequirement) {
    detail = ` Pedirá «${REQUIREMENTS[contract.extraRequirement].name}»: ${REQUIREMENTS[contract.extraRequirement].need.toLowerCase()}`
  }
  return (
    <div className="condition-box" title={def.concept}>
      <span className="condition-label">Condición</span>
      <strong>{def.name}</strong>
      <span>
        {def.effect}
        {detail}
      </span>
      <span className="muted small">Contra: {def.counters}</span>
    </div>
  )
}
