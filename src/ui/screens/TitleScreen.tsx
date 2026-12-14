import { motion } from 'motion/react'
import { LEVELS } from '../../content/levels.ts'
import { useGame } from '../../store/game.ts'
import { useTutorial } from '../../store/tutorial.ts'
import { useSound } from '../sound.ts'
import { Cuy } from '../components/Sprite.tsx'

const randomSeed = () => Math.random().toString(36).slice(2, 8).toUpperCase()

export function TitleScreen() {
  const { campaign, newGame, resume } = useGame()
  const { enabled: tips, reset: resetTips, setEnabled: setTips } = useTutorial()
  const { muted, toggleMuted, musicOn, toggleMusic } = useSound()
  const doneLevels = campaign ? Object.keys(campaign.stars).length : 0

  return (
    <div className="title-screen">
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
                arma su arquitectura, cuida su presupuesto y aguanta las sorpresas. Cada caso te
                enseña un servicio nuevo.
              </p>
            </div>
          </motion.div>

          <div className="title-launch">
            <div className="title-actions">
              {campaign && (
                <button
                  type="button"
                  className="btn btn-primary btn-big btn-launch-main"
                  onClick={resume}
                >
                  Continuar ({doneLevels} de {LEVELS.length} clientes)
                </button>
              )}
              <button
                type="button"
                className={`btn btn-big ${campaign ? '' : 'btn-primary btn-launch-main'}`}
                onClick={() => {
                  resetTips()
                  newGame(randomSeed())
                }}
              >
                {campaign ? 'Empezar de cero' : 'Empezar'}
              </button>
            </div>

            <div className="title-prefs" role="group" aria-label="Opciones">
              <div className="title-toggles">
                <button
                  type="button"
                  role="switch"
                  aria-checked={tips}
                  className={`px-toggle ${tips ? 'is-on' : ''}`}
                  onClick={() => setTips(!tips)}
                  title="Mostrar u ocultar los consejos del cuy"
                >
                  <span className="px-toggle-box" aria-hidden="true">
                    {tips ? '✓' : ''}
                  </span>
                  <span>Consejos del cuy</span>
                </button>
                <button
                  type="button"
                  role="switch"
                  aria-checked={!muted}
                  className={`px-toggle ${!muted ? 'is-on' : ''}`}
                  onClick={toggleMuted}
                >
                  <span className="px-toggle-box" aria-hidden="true">
                    {!muted ? '♪' : '×'}
                  </span>
                  <span>Sonido</span>
                </button>
                <button
                  type="button"
                  role="switch"
                  aria-checked={musicOn}
                  className={`px-toggle ${musicOn ? 'is-on' : ''}`}
                  onClick={toggleMusic}
                >
                  <span className="px-toggle-box" aria-hidden="true">
                    {musicOn ? '♫' : '×'}
                  </span>
                  <span>Música</span>
                </button>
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
              cambias lo que quieras. Cada cliente trae una sorpresa entre el día 2 y el 4 (desde el
              capítulo 2, a veces también una de repaso).
            </li>
            <li>
              <strong>Crece.</strong> Con lo que cobras aprendes servicios en el mercado. Ojo: no
              todo lo nuevo sirve para cada caso.
            </li>
          </ol>
        </aside>
      </div>

      <p className="disclaimer">
        Proyecto educativo para el Hackathon AWS desde Cero · No afiliado a Amazon Web Services ·
        Costos y capacidades relativos y simplificados · Arte generado con IA.
      </p>
    </div>
  )
}
