import { motion } from 'motion/react'
import { LEVELS } from '../../content/levels.ts'
import { randomSeed, useGame } from '../../store/game.ts'
import { useTutorial } from '../../store/tutorial.ts'
import { authEnabled } from '../../auth/cognito.ts'
import { useSession } from '../../store/session.ts'
import { AccountBadge } from '../components/AccountBadge.tsx'
import { PxToggle, SoundToggles } from '../components/PxToggle.tsx'
import { Cuy } from '../components/Sprite.tsx'
import { fmtInt } from '../format.ts'

export function TitleScreen() {
  const { campaign, free, freeBest, newGame, resume, startFree } = useGame()
  const { enabled: tips, reset: resetTips, setEnabled: setTips } = useTutorial()
  const doneLevels = campaign ? Object.keys(campaign.stars).length : 0
  const run = free?.free && !free.free.over ? free.free : null
  const profile = useSession((s) => s.profile)
  const guest = authEnabled && !profile

  return (
    <div className="title-screen">
      <AccountBadge />
      <div className="title-grid">
        <div className="title-play-col">
          <motion.div
            className="title-hero"
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 200, damping: 18 }}
          >
            <Cuy mood="normal" size={112} />
            <div className="title-hero-copy">
              <h1 className="px-title logo">CuyOps</h1>
              <p className="pitch">
                Trabajas en una consultora de arquitecturas en AWS. Cada cliente trae un caso real:
                arma su arquitectura, cuida su presupuesto y aguanta las sorpresas.
              </p>
            </div>
          </motion.div>

          <div className="title-launch">
            <div className="title-actions">
              <button
                type="button"
                className="btn btn-primary btn-big btn-mode"
                onClick={() => {
                  if (campaign) resume()
                  else {
                    resetTips()
                    newGame(randomSeed())
                  }
                }}
              >
                <span className="mode-name">{campaign ? 'Continuar campaña' : 'Campaña'}</span>
                <span className="mode-sub">
                  {campaign
                    ? `${doneLevels} de ${LEVELS.length} clientes`
                    : 'Aprende AWS cliente por cliente'}
                </span>
              </button>
              <button type="button" className="btn btn-big btn-mode" onClick={startFree}>
                <span className="mode-name">{run ? 'Continuar modo libre' : 'Modo libre'}</span>
                <span className="mode-sub">
                  {run
                    ? `Cliente ${run.completed + 1}`
                    : 'Clientes al azar hasta que se te vaya uno'}
                  {freeBest ? ` · Récord: ${fmtInt(freeBest.score)} puntos` : ''}
                </span>
              </button>
            </div>
            {(!campaign || guest) && (
              <p className="small muted title-hint">
                {!campaign && '¿Nuevo en AWS? Empieza por la campaña. '}
                {guest && 'Como invitado, tu avance queda solo en este navegador.'}
              </p>
            )}

            <div className="title-prefs" role="group" aria-label="Opciones">
              <div className="title-toggles">
                <PxToggle on={tips} label="Consejos del cuy" onToggle={() => setTips(!tips)} />
                <SoundToggles />
              </div>
            </div>
          </div>
        </div>

        <aside className="px-panel how" aria-label="Cómo se juega">
          <div className="panel-title">Cómo se juega</div>
          <ol className="how-steps">
            <li>
              <strong>Lee el encargo.</strong> El cliente cuenta lo que necesita, su presupuesto
              diario y cuánto paga.
            </li>
            <li>
              <strong>Arma la arquitectura.</strong> Coloca servicios de tu catálogo y elige su
              tamaño, zona y opciones.
            </li>
            <li>
              <strong>Corre un día a la vez.</strong> Verde suma 20 %, amarillo 13 % y rojo resta 10
              %. Llega a 100 % en 8 días; en 5, ganas ★★★.
            </li>
            <li>
              <strong>Corrige y aprende.</strong> El pronóstico avisa lo que viene; entre días
              cambias lo que quieras. Cada cliente trae al menos una sorpresa entre el día 2 y el 4,
              y algunas vuelven.
            </li>
            <li>
              <strong>Crece.</strong> Con lo que cobras aprendes servicios en el mercado. Ojo: no
              todo lo nuevo sirve para cada caso.
            </li>
          </ol>
        </aside>
      </div>

      <p className="disclaimer">
        No es un producto oficial de AWS · Costos y capacidades simplificados, no son los reales ·
        Arte generado con IA.
      </p>
    </div>
  )
}
