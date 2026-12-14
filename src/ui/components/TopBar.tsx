import { levelById } from '../../content/levels.ts'
import type { CampaignState } from '../../engine/types.ts'
import { useGame } from '../../store/game.ts'
import { useSound } from '../sound.ts'
import { fmtMoney } from '../format.ts'
import { Sprite } from './Sprite.tsx'

export function TopBar({ campaign }: { campaign: CampaignState }) {
  const { leave, toTitle } = useGame()
  const { muted, toggleMuted, musicOn, toggleMusic } = useSound()
  const play = campaign.play
  return (
    <header className="topbar">
      <span className="brand">
        <Sprite name="cuy-casco" size={28} /> CuyOps
      </span>
      <span className="stat">
        <span className="stat-label">Caja</span>
        <span className="num gold">{fmtMoney(campaign.money)}</span>
      </span>
      {play && (
        <span className="stat">
          <span className="stat-label">Cliente {play.levelId}</span>
          <span>{levelById(play.levelId).client}</span>
        </span>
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
        {play && (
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
