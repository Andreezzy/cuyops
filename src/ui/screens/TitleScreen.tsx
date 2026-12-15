import { motion } from 'motion/react'
import { useState } from 'react'
import { apiEnabled } from '../../api/client.ts'
import { LEVELS } from '../../content/levels.ts'
import { randomSeed, useGame } from '../../store/game.ts'
import { useTutorial } from '../../store/tutorial.ts'
import { AccountBadge } from '../components/AccountBadge.tsx'
import { NewCampaignDialog } from '../components/NewCampaignDialog.tsx'
import { NewRunDialog } from '../components/NewRunDialog.tsx'
import { LeaderboardDialog } from '../components/OnlineDialogs.tsx'
import { PxToggle, SoundToggles } from '../components/PxToggle.tsx'
import { Cuy } from '../components/Sprite.tsx'
import { fmtInt } from '../format.ts'

/** Los pasos de un cliente, en orden: el número indica la secuencia. */
const STEPS: { title: string; text: string }[] = [
  {
    title: 'Lee el encargo',
    text: 'El cliente cuenta qué necesita, su presupuesto diario y cuánto paga.',
  },
  {
    title: 'Arma la arquitectura',
    text: 'Coloca servicios del catálogo y elige tamaño, zona y opciones.',
  },
  {
    title: 'Corre un día a la vez',
    text: 'Verde suma 20 %, amarillo 13 % y rojo resta 10 %. Llega a 100 % en 8 días; en 5, ★★★.',
  },
  {
    title: 'Corrige y crece',
    text: 'Entre días cambias lo que quieras y aprendes servicios con lo que cobras; no todo sirve.',
  },
]

/**
 * Portada. Orden de lectura: identidad → elegir modo → cómo se juega. Las utilidades (ajustes y
 * cuenta) van en una franja fina arriba; el aviso legal, al pie.
 */
export function TitleScreen() {
  const { campaign, free, freeBest, newGame, resume, startFree } = useGame()
  const { enabled: tips, reset: resetTips, setEnabled: setTips } = useTutorial()
  const [leaderboard, setLeaderboard] = useState(false)
  const [confirmNew, setConfirmNew] = useState(false)
  const [confirmCampaign, setConfirmCampaign] = useState(false)

  const done = campaign ? Object.keys(campaign.stars).length : 0
  const stars = campaign ? Object.values(campaign.stars).reduce((s, n) => s + n, 0) : 0
  const campaignStatus = !campaign
    ? `${LEVELS.length} clientes`
    : done >= LEVELS.length
      ? `Campaña completa · ${stars} ★`
      : `Cliente ${done + 1} de ${LEVELS.length} · ${stars} ★`

  const run = free?.free && !free.free.over ? free.free : null
  const freeStatus = run
    ? `Cliente ${run.completed + 1} · ${fmtInt(run.score)} puntos`
    : freeBest
      ? `Récord: ${fmtInt(freeBest.score)} puntos`
      : 'Sin partidas todavía'

  return (
    <div className="title-screen">
      <header className="title-utility">
        <div className="title-prefs" role="group" aria-label="Opciones">
          <PxToggle on={tips} label="Consejos del cuy" onToggle={() => setTips(!tips)} />
          <SoundToggles />
        </div>
        <div className="title-utility-right">
          {apiEnabled && (
            <button
              type="button"
              className="btn btn-small btn-outline"
              onClick={() => setLeaderboard(true)}
            >
              Tabla de líderes
            </button>
          )}
          <AccountBadge />
        </div>
      </header>

      <div className="title-center">
        <motion.section
          className="title-hero"
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <Cuy mood="normal" size={84} />
          <div className="title-hero-copy">
            <h1 className="px-title logo">CuyOps</h1>
            <p className="pitch">
              Trabajas en una consultora de arquitecturas en AWS. Cada cliente trae un caso real:
              arma su arquitectura, cuida su presupuesto y aguanta las sorpresas.
            </p>
          </div>
        </motion.section>

        <section className="title-modes" aria-label="Elige cómo jugar">
          <div className="mode-cards">
            {/* Cada modo es una caja con su estado y sus acciones: la principal y las secundarias. */}
            <article className="mode-card is-recommended" aria-labelledby="mode-campaign">
              <h2 className="mode-title" id="mode-campaign">
                Campaña
              </h2>
              <p className="mode-desc">Clientes en orden: cada uno te enseña algo nuevo de AWS.</p>
              <p className="mode-status">{campaignStatus}</p>
              <div className="mode-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    if (campaign) resume()
                    else {
                      resetTips()
                      newGame(randomSeed())
                    }
                  }}
                >
                  {campaign ? 'Continuar' : 'Empezar'}
                </button>
                {campaign && (
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => setConfirmCampaign(true)}
                  >
                    Nueva campaña
                  </button>
                )}
              </div>
            </article>
            <article className="mode-card" aria-labelledby="mode-free">
              <h2 className="mode-title" id="mode-free">
                Modo libre
              </h2>
              <p className="mode-desc">
                Clientes al azar, cada uno más exigente, hasta que se te vaya uno.
              </p>
              <p className="mode-status">{freeStatus}</p>
              <div className="mode-actions">
                <button type="button" className="btn btn-primary" onClick={startFree}>
                  {run ? 'Continuar' : 'Jugar'}
                </button>
                {run && (
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => setConfirmNew(true)}
                  >
                    Nueva partida
                  </button>
                )}
              </div>
            </article>
          </div>
          {!campaign && <p className="title-hint">¿Nuevo en AWS? Empieza por la campaña.</p>}
        </section>

        <section className="title-how" aria-labelledby="title-how-heading">
          <h2 id="title-how-heading" className="title-how-heading">
            Cómo se juega
          </h2>
          <ol className="how-steps">
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <span className="how-num" aria-hidden="true">
                  {i + 1}
                </span>
                <span className="how-text">
                  <strong>{s.title}</strong>
                  <span>{s.text}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {leaderboard && <LeaderboardDialog onClose={() => setLeaderboard(false)} />}
      {confirmNew && <NewRunDialog onClose={() => setConfirmNew(false)} />}
      {confirmCampaign && <NewCampaignDialog onClose={() => setConfirmCampaign(false)} />}

      <p className="disclaimer">
        No es un producto oficial de AWS · Costos y capacidades simplificados, no son los reales ·
        Arte generado con IA.
      </p>
    </div>
  )
}
