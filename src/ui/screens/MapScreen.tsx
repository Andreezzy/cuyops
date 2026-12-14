import { motion } from 'motion/react'
import { DOMAIN_INFO, EVENTS } from '../../content/events.ts'
import { CHAPTERS, LEVELS } from '../../content/levels.ts'
import { levelAvailable } from '../../engine/campaign.ts'
import type { CampaignState, ExamDomain } from '../../engine/types.ts'
import { useGame } from '../../store/game.ts'
import { Sprite } from '../components/Sprite.tsx'
import { fmtMoney } from '../format.ts'

/** Mapa de la campaña: capítulos y clientes, con las estrellas conseguidas. */
export function MapScreen({ campaign }: { campaign: CampaignState }) {
  const startLevel = useGame((s) => s.startLevel)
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
          </div>
        </div>
      </header>

      {done && <CampaignSummary campaign={campaign} />}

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
                  {current && <span className="tag-current">Siguiente</span>}
                </motion.button>
              )
            })}
          </div>
        </section>
      ))}
      <p className="disclaimer">
        Proyecto educativo · No afiliado a Amazon Web Services · Costos y capacidades relativos y
        simplificados.
      </p>
    </div>
  )
}

function CampaignSummary({ campaign }: { campaign: CampaignState }) {
  const domains = Object.keys(DOMAIN_INFO) as ExamDomain[]
  const byDomain = (d: ExamDomain) => campaign.log.filter((e) => EVENTS[e.id].domain === d)
  return (
    <section className="px-panel campaign-summary">
      <div className="panel-title">¡Campaña completa!</div>
      <p>
        Atendiste a todos los clientes. Esto es lo que practicaste, según los dominios del examen
        AWS Cloud Practitioner (CLF-C02):
      </p>
      <ul className="domain-list">
        {domains.map((d) => {
          const events = byDomain(d)
          const ok = events.filter((e) => e.outcome === 'defendido').length
          return (
            <li key={d}>
              <strong>{DOMAIN_INFO[d]}</strong>
              <span className="num">
                {ok} de {events.length} sorpresas resistidas
              </span>
            </li>
          )
        })}
      </ul>
      <p className="small muted">
        Repite niveles para conseguir las 3 estrellas: la sorpresa cambia en cada intento.
      </p>
    </section>
  )
}
