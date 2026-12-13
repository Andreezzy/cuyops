import type { TrafficMix } from '../../engine/types.ts'

const pct = (x: number) => `${Math.round(x * 100)} %`
/** Ancho CSS (sin espacio: «70 %» no es un valor válido). */
const width = (x: number) => `${x * 100}%`

/** Barra con la mezcla de tráfico del cliente: lecturas, escrituras y bots. */
export function MixBar({ mix }: { mix: TrafficMix }) {
  return (
    <div className="mix" title="Mezcla de tráfico del cliente">
      <div className="mix-bar">
        <span className="mix-read" style={{ width: width(mix.reads) }} />
        <span className="mix-write" style={{ width: width(mix.writes) }} />
        <span className="mix-bot" style={{ width: width(mix.bots) }} />
      </div>
      <div className="mix-legend small">
        <span>
          <i className="pkt pkt-read" /> Lecturas {pct(mix.reads)}
        </span>
        <span>
          <i className="pkt pkt-write" /> Escrituras {pct(mix.writes)}
        </span>
        {mix.bots > 0 && (
          <span>
            <i className="pkt pkt-bot" /> Bots {pct(mix.bots)}
          </span>
        )}
      </div>
    </div>
  )
}
