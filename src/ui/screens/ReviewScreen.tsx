import { motion } from 'motion/react'
import { CARDS } from '../../content/cards.ts'
import { DOMAINS, INCIDENTS } from '../../content/incidents.ts'
import { COMBOS, NOTES } from '../../content/world.ts'
import type { ComboId, NoteCode, RunState } from '../../engine/types.ts'
import { useGame } from '../../store/game.ts'
import { AnimatedNumber } from '../components/AnimatedNumber.tsx'
import { Cuy } from '../components/Sprite.tsx'
import { fmtK, fmtMoney, fmtMult } from '../format.ts'

export function ReviewScreen({ run }: { run: RunState }) {
  const next = useGame((s) => s.continueReview)
  const review = run.review
  if (!review) return null
  const { days } = run.round
  const notes = [...new Set(days.flatMap((d) => d.notes))] as NoteCode[]
  const combos = [...new Set(days.flatMap((d) => d.combos))] as ComboId[]
  const incidents = days.filter((d) => d.incidentId && d.incidentOutcome)
  const final = run.act === 3 && run.contractIndex === 2

  let action = 'Ir a la tienda'
  if (review.bankrupt) action = 'Ver resultado final'
  if (review.won && final) action = 'Ver resultado final'
  else if (!review.won && !review.forgiven) action = 'Ver resultado final'

  return (
    <motion.div className="review" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
      <header className={`review-head ${review.won ? 'won' : 'lost'}`}>
        <Cuy mood={review.won ? 'feliz' : 'panico'} size={96} />
        <div>
          <h1 className="px-title">{review.won ? 'Contrato cumplido' : 'Contrato fallido'}</h1>
          <p>
            {run.contract.name} · ganancia{' '}
            <AnimatedNumber value={review.profit} format={fmtMoney} /> de una meta de{' '}
            {fmtMoney(review.target)}
          </p>
          {review.bankrupt && (
            <p className="neg">La caja quedó en negativo: la empresa quiebra.</p>
          )}
          {!review.won && review.forgiven && (
            <p className="muted">Usas tu presupuesto de errores: sigues en juego, pero sin recompensa.</p>
          )}
        </div>
      </header>

      <div className="review-body">
        <section className="px-panel">
          <h2>Revisión de arquitectura</h2>
          <table className="days-table">
            <thead>
              <tr>
                <th>Día</th>
                <th>Demanda</th>
                <th>Atendidas</th>
                <th>Perdidas</th>
                <th>Costo</th>
                <th>Satisf.</th>
                <th>Ganancia</th>
              </tr>
            </thead>
            <tbody>
              {days.map((d) => (
                <tr key={d.day} className={d.collapsed ? 'row-bad' : ''}>
                  <td>{d.day + 1}</td>
                  <td>{fmtK(d.demand)}</td>
                  <td>{fmtK(d.served)}</td>
                  <td className={d.lost > 0.5 ? 'neg' : ''}>{fmtK(d.lost)}</td>
                  <td>{fmtMoney(d.cost)}</td>
                  <td>{fmtMult(d.satisfaction)}</td>
                  <td className={d.profit < 0 ? 'neg' : 'pos'}>{fmtMoney(d.profit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {review.conditionPenalty > 0 && (
            <p className="neg">
              Filtración de datos: −{fmtMoney(review.conditionPenalty)} por no proteger los datos (KMS + IAM o Macie).
            </p>
          )}
          {review.auditPenalty > 0 && (
            <p className="neg">
              Auditoría: −{fmtMoney(review.auditPenalty)} por controles faltantes (IAM con MFA, KMS con rotación,
              CloudTrail, RDS cifrada).
            </p>
          )}
          {review.debtAdded.length > 0 && (
            <div className="debt-box">
              <strong>Deuda técnica que entra a tu mazo:</strong>
              <ul>
                {review.debtAdded.map((id, i) => (
                  <li key={i}>
                    <strong>{CARDS[id].name}.</strong> {CARDS[id].concept}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {incidents.length > 0 && (
            <>
              <h3>Eventos sorpresa</h3>
              <ul className="incident-list">
                {incidents.map((d) => {
                  const def = INCIDENTS[d.incidentId ?? 'mundial']
                  return (
                    <li key={d.day} className={`is-${d.incidentOutcome}`}>
                      <div className="incident-head">
                        <strong>
                          Día {d.day + 1} · {def.name}
                        </strong>
                        {def.ficcion && <span className="tag-ficcion">Ficción</span>}
                        <span className="incident-domain">{DOMAINS[def.domain]}</span>
                      </div>
                      <span>
                        {d.incidentOutcome === 'defendido'
                          ? 'Lo defendiste.'
                          : d.incidentOutcome === 'golpe'
                            ? `Te golpeó. Defensa: ${def.defense}.`
                            : 'No te afectó.'}{' '}
                        {def.lesson}
                      </span>
                    </li>
                  )
                })}
              </ul>
            </>
          )}
          <h3>Qué pasó y por qué</h3>
          <ul className="lessons">
            {notes.map((code) => (
              <li key={code}>
                <strong>{NOTES[code].title}.</strong> {NOTES[code].text}
              </li>
            ))}
            {combos.map((c) => (
              <li key={c}>
                <strong>Patrón {COMBOS[c].name}</strong> ({COMBOS[c].cards}). {COMBOS[c].concept}
              </li>
            ))}
          </ul>
        </section>

        <aside className="px-panel">
          <h2>Caja de la empresa</h2>
          <ul className="rewards">
            <li>
              <span>Caja antes</span>
              <strong className="num">{fmtMoney(review.cashBefore)}</strong>
            </li>
            <li>
              <span>Ganancia del contrato</span>
              <strong className={`num ${review.profit < 0 ? 'neg' : 'pos'}`}>{fmtMoney(review.profit)}</strong>
            </li>
          </ul>

          <ul className="rewards">
            {review.rewards.map((r) => (
              <li key={r.label}>
                <span>{r.label}</span>
                <strong className={`num ${r.amount < 0 ? 'neg' : 'gold'}`}>
                  {r.amount < 0 ? fmtMoney(r.amount) : `+${fmtMoney(r.amount)}`}
                </strong>
              </li>
            ))}
          </ul>
          <p>
            Caja ahora: <strong className={`num ${review.cashAfter < 0 ? 'neg' : 'gold'}`}>{fmtMoney(review.cashAfter)}</strong>
          </p>
          <button type="button" className="btn btn-primary" onClick={next} autoFocus>
            {action}
          </button>
        </aside>
      </div>
    </motion.div>
  )
}
