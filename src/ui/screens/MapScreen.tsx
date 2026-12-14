import { motion } from 'motion/react'
import { useState } from 'react'
import { CHAPTERS, LEVELS } from '../../content/levels.ts'
import { levelAvailable } from '../../engine/campaign.ts'
import type { CampaignState } from '../../engine/types.ts'
import { randomSeed, useGame } from '../../store/game.ts'
import { useTutorial } from '../../store/tutorial.ts'
import { Sprite } from '../components/Sprite.tsx'
import { fmtMoney } from '../format.ts'

/** Mapa de la campaña: capítulos y clientes, con las estrellas conseguidas. */
export function MapScreen({ campaign }: { campaign: CampaignState }) {
  const startLevel = useGame((s) => s.startLevel)
  const openEnd = useGame((s) => s.openEnd)
  const inProgress = campaign.play?.status === 'jugando' ? campaign.play.levelId : null
  const done = LEVELS.every((l) => campaign.stars[l.id] !== undefined)
  const totalStars = Object.values(campaign.stars).reduce((s, n) => s + n, 0)
  return (
    <div className="map-screen">
      <header className="map-head">
        <Sprite name="cuy-normal" size={72} className="bob" />
        <div>
          <h1 className="px-title big">Clientes de CuyOps</h1>
          <p className="muted">
            Somos una consultora de arquitecturas en AWS. Cada cliente trae un caso: arma su
            arquitectura, cuida su presupuesto y prepárate para las sorpresas.
          </p>
          <div className="map-totals">
            <span>
              <span className="stat-label">Caja</span>
              <span className="num gold big-num">{fmtMoney(campaign.money)}</span>
            </span>
            <span>
              <span className="stat-label">Estrellas</span>
              <span className="num big-num">
                {totalStars} / {LEVELS.length * 3}
              </span>
            </span>
            <ResetCampaign />
          </div>
        </div>
      </header>

      {done && (
        <section className="px-panel campaign-done">
          <strong>¡Atendiste a todos los clientes de esta temporada!</strong>
          <button type="button" className="btn btn-primary" onClick={openEnd}>
            Ver el resumen de la campaña
          </button>
        </section>
      )}

      {CHAPTERS.map((ch) => (
        <section key={ch.id} className="chapter">
          <h2 className="chapter-name">
            Capítulo {ch.id}: {ch.name}
          </h2>
          <div className="level-grid">
            {LEVELS.filter((l) => l.chapter === ch.id).map((l, i) => {
              const open = levelAvailable(campaign, l.id)
              const stars = campaign.stars[l.id]
              const current = open && stars === undefined
              const playing = inProgress === l.id
              return (
                <motion.button
                  key={l.id}
                  type="button"
                  className={`level-tile px-panel ${open ? 'is-open' : 'is-locked'} ${current ? 'is-current' : ''}`}
                  disabled={!open}
                  onClick={() => startLevel(l.id)}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  whileHover={open ? { y: -4 } : undefined}
                >
                  <span className="level-num num">{l.id}</span>
                  <span className="level-emoji" aria-hidden="true">
                    {open ? l.emoji : <span className="level-locked">?</span>}
                  </span>
                  <strong>{open ? l.client : 'Cliente por llegar'}</strong>
                  <span className="small muted">{open ? l.kind : 'Completa el anterior'}</span>
                  <span className="level-stars" aria-label={`${stars ?? 0} estrellas`}>
                    {[1, 2, 3].map((s) => (
                      <span
                        key={s}
                        className={stars !== undefined && s <= stars ? 'star on' : 'star'}
                      >
                        ★
                      </span>
                    ))}
                  </span>
                  {(playing || current) && (
                    <span className="tag-current">{playing ? 'En curso' : 'Siguiente'}</span>
                  )}
                </motion.button>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}

/** Empezar la campaña de cero, con una confirmación a la vista (sin diálogos del navegador). */
function ResetCampaign() {
  const newGame = useGame((s) => s.newGame)
  const resetTips = useTutorial((s) => s.reset)
  const [confirming, setConfirming] = useState(false)
  return (
    <div className="map-reset">
      {confirming ? (
        <>
          <span className="small">
            Se borra tu avance de la campaña: clientes, estrellas, dinero y servicios aprendidos.
          </span>
          <button
            type="button"
            className="btn btn-mini btn-danger"
            onClick={() => {
              resetTips()
              newGame(randomSeed())
            }}
          >
            Sí, empezar de cero
          </button>
          <button
            type="button"
            className="btn btn-mini btn-ghost"
            onClick={() => setConfirming(false)}
          >
            Cancelar
          </button>
        </>
      ) : (
        <button
          type="button"
          className="btn btn-mini btn-ghost"
          onClick={() => setConfirming(true)}
        >
          Empezar la campaña de cero
        </button>
      )}
    </div>
  )
}
