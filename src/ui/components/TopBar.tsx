import { serviceBookStatus } from '../../content/catalog.ts'
import { levelById } from '../../content/levels.ts'
import { SERVICES } from '../../content/services.ts'
import type { CampaignState, ServiceId } from '../../engine/types.ts'
import { useGame } from '../../store/game.ts'
import { useSound } from '../sound.ts'
import { fmtMoney } from '../format.ts'
import { Sprite } from './Sprite.tsx'

const ALL_SERVICES = Object.keys(SERVICES) as ServiceId[]

export function TopBar({ campaign }: { campaign: CampaignState }) {
  const { leave, toTitle, onMap, mapView, setMapView, endOpen } = useGame()
  const { muted, toggleMuted, musicOn, toggleMusic } = useSound()
  const play = campaign.play
  const inLevel = !!play && !onMap && !endOpen
  const inMapContext = (!play || onMap) && !endOpen
  const discoveredCount = ALL_SERVICES.filter(
    (s) => serviceBookStatus(campaign, s).status !== 'oculta',
  ).length
  const shopCount = campaign.market.filter((t) => !campaign.owned.includes(t)).length

  return (
    <header className="topbar">
      <span className="brand">
        <Sprite name="cuy-casco" size={28} /> CuyOps
      </span>
      <span className="stat">
        <span className="stat-label">Caja</span>
        <span className="num gold">{fmtMoney(campaign.money)}</span>
      </span>
      {inLevel && (
        <span className="stat">
          <span className="stat-label">Cliente {play.levelId}</span>
          <span>{levelById(play.levelId).client}</span>
        </span>
      )}
      {inMapContext && (
        <nav className="topbar-nav" aria-label="Secciones de la consultora">
          <button
            type="button"
            className={`btn btn-mini btn-nav ${mapView === 'mapa' ? 'is-active' : ''}`}
            onClick={() => setMapView('mapa')}
            aria-current={mapView === 'mapa' ? 'page' : undefined}
          >
            Mapa
          </button>
          <button
            type="button"
            className={`btn btn-mini btn-nav ${mapView === 'libro' ? 'is-active' : ''}`}
            onClick={() => setMapView('libro')}
            aria-current={mapView === 'libro' ? 'page' : undefined}
          >
            Libro{' '}
            <span className="nav-badge num">
              {discoveredCount}/{ALL_SERVICES.length}
            </span>
          </button>
          <button
            type="button"
            className={`btn btn-mini btn-nav ${mapView === 'tienda' ? 'is-active' : ''}`}
            onClick={() => setMapView('tienda')}
            aria-current={mapView === 'tienda' ? 'page' : undefined}
          >
            Tienda
            {shopCount > 0 && <span className="nav-badge is-gold num">{shopCount}</span>}
          </button>
        </nav>
      )}
      <div className="topbar-actions">
        <button
          type="button"
          className={`btn btn-mini btn-toggle ${!muted ? 'is-on' : ''}`}
          onClick={toggleMuted}
          aria-pressed={!muted}
          title={muted ? 'Activar efectos' : 'Silenciar efectos'}
        >
          ♪ {muted ? 'No' : 'Sí'}
        </button>
        <button
          type="button"
          className={`btn btn-mini btn-toggle ${musicOn ? 'is-on' : ''}`}
          onClick={toggleMusic}
          aria-pressed={musicOn}
          title={musicOn ? 'Apagar la música' : 'Encender la música'}
        >
          ♫ {musicOn ? 'Sí' : 'No'}
        </button>
        {inLevel && (
          <button type="button" className="btn btn-mini" onClick={leave}>
            Mapa
          </button>
        )}
        <button type="button" className="btn btn-mini btn-ghost" onClick={toTitle}>
          Portada
        </button>
      </div>
    </header>
  )
}
