import { serviceBookStatus } from '../../content/catalog.ts'
import { SERVICES } from '../../content/services.ts'
import { levelOf } from '../../engine/campaign.ts'
import type { CampaignState, ServiceId } from '../../engine/types.ts'
import { useGame } from '../../store/game.ts'
import { fmtInt, fmtMoney } from '../format.ts'
import { useState } from 'react'
import { AccountBadge } from './AccountBadge.tsx'
import { NewRunDialog } from './NewRunDialog.tsx'
import { SoundToggles } from './PxToggle.tsx'
import { Sprite } from './Sprite.tsx'

const ALL_SERVICES = Object.keys(SERVICES) as ServiceId[]

export function TopBar({ campaign }: { campaign: CampaignState }) {
  const { leave, toTitle, onMap, mapView, setMapView, endOpen, mode } = useGame()
  const free = mode === 'libre'
  const [confirmNew, setConfirmNew] = useState(false)
  const play = campaign.play
  // El modo libre no tiene mapa: la navegación va siempre a la vista y «Cliente» vuelve al nivel.
  const inLevel = free ? !!play && mapView === 'mapa' : !!play && !onMap && !endOpen
  const inMapContext = free || ((!play || onMap) && !endOpen)
  const discoveredCount = ALL_SERVICES.filter(
    (s) => serviceBookStatus(campaign, s).status !== 'oculta',
  ).length
  const shopCount = campaign.market.filter((t) => !campaign.owned.includes(t)).length

  return (
    <header className="topbar">
      <button
        type="button"
        className="brand brand-home"
        onClick={toTitle}
        title="Ir a la portada"
        aria-label="CuyOps: ir a la portada"
      >
        <Sprite name="cuy-casco" size={28} /> CuyOps
      </button>
      <span className="stat">
        <span className="stat-label">Caja</span>
        <span className="num gold">{fmtMoney(campaign.money)}</span>
      </span>
      {campaign.free && (
        <span className="stat">
          <span className="stat-label">Puntaje</span>
          <span className="num">{fmtInt(campaign.free.score)}</span>
        </span>
      )}
      {play && (inLevel || free) && (
        <span className="stat">
          <span className="stat-label">
            {free ? 'Modo libre · cliente' : 'Cliente'} {play.levelId}
          </span>
          <span>{levelOf(play).client}</span>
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
            {free ? 'Cliente' : 'Mapa'}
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
        {free && play && (
          <button type="button" className="btn btn-mini" onClick={() => setConfirmNew(true)}>
            Nueva partida
          </button>
        )}
        <SoundToggles />
        {inLevel && !free && (
          <button type="button" className="btn btn-mini" onClick={leave}>
            Mapa
          </button>
        )}
        <AccountBadge compact />
      </div>
      {confirmNew && <NewRunDialog onClose={() => setConfirmNew(false)} />}
    </header>
  )
}
