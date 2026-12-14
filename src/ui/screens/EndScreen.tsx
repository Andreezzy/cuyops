import { motion } from 'motion/react'
import { DOMAIN_INFO, EVENTS } from '../../content/events.ts'
import { LEVELS } from '../../content/levels.ts'
import type { CampaignState, ExamDomain } from '../../engine/types.ts'
import { useGame } from '../../store/game.ts'
import { Sprite } from '../components/Sprite.tsx'
import { fmtMoney } from '../format.ts'

/** Fin de la campaña: estrellas, caja y lo practicado por dominio del examen Cloud Practitioner. */
export function EndScreen({ campaign }: { campaign: CampaignState }) {
  const closeEnd = useGame((s) => s.closeEnd)
  const stars = Object.values(campaign.stars).reduce((s, n) => s + n, 0)
  const domains = Object.keys(DOMAIN_INFO) as ExamDomain[]
  return (
    <div className="end-screen">
      <Sprite name="cuy-feliz" size={112} className="bob" />
      <h1 className="px-title big">¡Campaña completa!</h1>
      <p>Atendiste a los {LEVELS.length} clientes de esta temporada de CuyOps.</p>
      <div className="end-totals">
        <span>
          <span className="stat-label">Estrellas</span>
          <span className="num big-num gold">
            {stars} / {LEVELS.length * 3}
          </span>
        </span>
        <span>
          <span className="stat-label">Caja final</span>
          <span className="num big-num gold">{fmtMoney(campaign.money)}</span>
        </span>
        <span>
          <span className="stat-label">Servicios aprendidos</span>
          <span className="num big-num">{campaign.owned.length}</span>
        </span>
      </div>
      <section className="px-panel end-domains">
        <div className="panel-title">Lo que practicaste</div>
        <p className="small">
          Las sorpresas que viviste, agrupadas por los dominios del examen AWS Cloud Practitioner
          (CLF-C02):
        </p>
        <ul className="domain-list">
          {domains.map((d, i) => {
            const events = campaign.log.filter((e) => EVENTS[e.id].domain === d)
            const ok = events.filter((e) => e.outcome === 'defendido').length
            const names = [...new Set(events.map((e) => EVENTS[e.id].name))]
            return (
              <motion.li
                key={d}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + i * 0.12 }}
              >
                <strong>{DOMAIN_INFO[d]}</strong>
                <span className="num">
                  {events.length === 0
                    ? 'Sin sorpresas de este tipo'
                    : `${ok} de ${events.length} ${events.length === 1 ? 'sorpresa resistida' : 'sorpresas resistidas'}`}
                </span>
                {names.length > 0 && <span className="small muted">{names.join(' · ')}</span>}
              </motion.li>
            )
          })}
        </ul>
      </section>
      <p className="small muted">
        Repite niveles para conseguir las 3 estrellas: la sorpresa puede cambiar en cada intento.
      </p>
      <button type="button" className="btn btn-primary btn-big" onClick={closeEnd}>
        Volver al mapa
      </button>
    </div>
  )
}
