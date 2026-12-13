import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { isDebt } from '../../content/cards.ts'
import { TIPS, type TipId } from '../../content/tutorial.ts'
import { BALANCE } from '../../content/world.ts'
import { canEscalate, incidentRevealed, TOTAL_DAYS } from '../../engine/run.ts'
import { allCards } from '../../engine/simulate.ts'
import type { DayResult, RunState } from '../../engine/types.ts'
import { useTutorial } from '../../store/tutorial.ts'
import { Sprite } from './Sprite.tsx'
import { play } from '../sound.ts'

/** ¿El concepto del consejo está en pantalla ahora? */
function applies(id: TipId, run: RunState, simDays: DayResult[] | null): boolean {
  const inContract = run.phase === 'contrato' && !simDays
  const { round } = run
  const placed = allCards(round.board).length
  switch (id) {
    case 'tablero':
      return run.phase === 'seleccion' && run.offers.length > 1
    case 'contrato':
      return inContract && round.deployIndex === 0 && placed === 0
    case 'vista_previa':
      return inContract && round.deployIndex === 0 && placed >= 1
    case 'desplegar':
      return inContract && round.deployIndex === 0 && round.placedNow.length >= 3
    case 'simulacion':
      return !!simDays
    case 'evento':
      return !!simDays
    case 'aviso':
      return (
        inContract &&
        Array.from({ length: TOTAL_DAYS }, (_, d) => d).some((d) => !round.days[d] && incidentRevealed(run, d))
      )
    case 'tipo_ec2':
      // Sale cuando el panel de colocación está abierto (su `target` debe existir en pantalla).
      return run.phase === 'contrato' && !simDays
    case 'segundo_despliegue':
      return inContract && round.deployIndex === 1
    case 'escalar':
      return inContract && canEscalate(run)
    case 'revision':
      return run.phase === 'revision'
    case 'tienda':
      return run.phase === 'tienda'
    case 'equipo':
      return run.team.length > 0 && (run.phase === 'tienda' || inContract)
    case 'deuda':
      return inContract && round.hand.some((c) => isDebt(c.id)) && round.deployIndex < BALANCE.deploys
    case 'jefe':
      return inContract && !!run.contract.boss
  }
}

/**
 * El cuy explica cada concepto la primera vez que aparece. Se revisa cada medio segundo porque
 * algunas partes (por ejemplo, el aviso de un evento en la simulación) aparecen con animación.
 */
export function TutorialCoach({ run, simDays }: { run: RunState | null; simDays: DayResult[] | null }) {
  const { enabled, seen, markSeen, setEnabled } = useTutorial()
  const [, setTick] = useState(0)
  useEffect(() => {
    if (!enabled || !run) return
    const t = setInterval(() => setTick((n) => n + 1), 500)
    return () => clearInterval(t)
  }, [enabled, run])

  const tip =
    enabled && run
      ? TIPS.find(
          (t) =>
            !seen.includes(t.id) &&
            applies(t.id, run, simDays) &&
            (!t.target || document.querySelector(t.target) !== null),
        )
      : undefined

  const tipId = tip?.id
  useEffect(() => {
    if (tipId) play('tip')
  }, [tipId])

  // Resalta la parte de la pantalla de la que habla el consejo.
  useEffect(() => {
    if (!tip?.target) return
    const el = document.querySelector(tip.target)
    el?.classList.add('tut-target')
    return () => el?.classList.remove('tut-target')
  }, [tip?.id, tip?.target])

  const done = seen.length
  return (
    <AnimatePresence>
      {tip && (
        <motion.aside
          key={tip.id}
          className={`tut-coach at-${tip.at}`}
          role="dialog"
          aria-label={`Consejo: ${tip.title}`}
          initial={{ opacity: 0, y: 16, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ type: 'spring', stiffness: 420, damping: 26 }}
        >
          <div className="tut-head">
            <Sprite name="cuy-normal" size={44} />
            <div>
              <span className="tut-step num">
                Consejo {done + 1} de {TIPS.length}
              </span>
              <strong>{tip.title}</strong>
            </div>
          </div>
          <p>{tip.text}</p>
          <div className="tut-actions">
            <button type="button" className="btn btn-primary btn-small" onClick={() => markSeen(tip.id)} autoFocus>
              Entendido
            </button>
            <button type="button" className="btn btn-ghost btn-small" onClick={() => setEnabled(false)}>
              Saltar consejos
            </button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}
