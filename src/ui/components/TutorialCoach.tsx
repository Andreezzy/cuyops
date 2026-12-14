import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { TIPS, type TipId } from '../../content/tutorial.ts'
import type { CampaignState } from '../../engine/types.ts'
import { useGame } from '../../store/game.ts'
import { useTutorial } from '../../store/tutorial.ts'
import { play as playSfx } from '../sound.ts'
import { Sprite } from './Sprite.tsx'

/** ¿El concepto del consejo está en pantalla ahora? */
function applies(
  id: TipId,
  campaign: CampaignState,
  briefOpen: boolean,
  reportOpen: boolean,
): boolean {
  const play = campaign.play
  const building = !!play && play.status === 'jugando' && !briefOpen && !reportOpen
  const services = new Set(play?.board.map((n) => n.service))
  switch (id) {
    case 'mapa':
      return !play
    case 'encargo':
      return briefOpen
    case 'catalogo':
      return building && play.board.length === 0
    case 'pronostico':
      return building && play.board.length >= 1
    case 'correr':
      return (
        building &&
        play.board.some((n) => n.service === 'ec2' && !n.opts.includes('bd')) &&
        (services.has('rds') || play.board.some((n) => n.opts.includes('bd')))
      )
    case 'reporte':
      return reportOpen
    case 'mercado':
      return building && play.levelId >= 2
    case 'sorpresa':
      return reportOpen
  }
}

/**
 * El cuy explica cada concepto la primera vez que aparece. Se revisa cada medio segundo porque
 * algunas partes aparecen con animación.
 */
export function TutorialCoach({ campaign }: { campaign: CampaignState }) {
  const { enabled, seen, markSeen, setEnabled } = useTutorial()
  const briefOpen = useGame((s) => s.briefOpen)
  const reportOpen = useGame((s) => s.report !== null)
  const onMap = useGame((s) => s.onMap)
  const mapView = useGame((s) => s.mapView)
  const free = useGame((s) => s.mode === 'libre')
  // Libro o Tienda a la vista (en el modo libre se abren sin salir del cliente).
  const inSubView = (free || !campaign.play || onMap) && mapView !== 'mapa'
  const [, setTick] = useState(0)
  useEffect(() => {
    if (!enabled) return
    const t = setInterval(() => setTick((n) => n + 1), 500)
    return () => clearInterval(t)
  }, [enabled])

  const tip =
    enabled && !inSubView
      ? TIPS.find(
          (t) =>
            !seen.includes(t.id) &&
            applies(t.id, campaign, briefOpen, reportOpen) &&
            (!t.target || document.querySelector(t.target) !== null),
        )
      : undefined

  const tipId = tip?.id
  useEffect(() => {
    if (tipId) playSfx('tip')
  }, [tipId])

  // Resalta la parte de la pantalla de la que habla el consejo.
  useEffect(() => {
    if (!tip?.target) return
    const el = document.querySelector(tip.target)
    el?.classList.add('tut-target')
    return () => el?.classList.remove('tut-target')
  }, [tip?.id, tip?.target])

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
                Consejo {seen.length + 1} de {TIPS.length}
              </span>
              <strong>{tip.title}</strong>
            </div>
          </div>
          <p>{tip.text}</p>
          <div className="tut-actions">
            <button
              type="button"
              className="btn btn-primary btn-small"
              onClick={() => markSeen(tip.id)}
            >
              Entendido
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-small"
              onClick={() => setEnabled(false)}
            >
              Saltar consejos
            </button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}
