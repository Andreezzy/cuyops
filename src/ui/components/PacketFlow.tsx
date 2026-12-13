import { motion } from 'motion/react'
import { useMemo } from 'react'
import type { DayResult } from '../../engine/types.ts'
import { fmtK } from '../format.ts'

type Kind = 'read' | 'write' | 'bot'
type Outcome = 'ok' | 'lost' | 'queued' | 'blocked' | 'charged'

interface Packet {
  kind: Kind
  /** Etapa donde termina: 0 Entrada, 1 Cómputo, 2 Datos. */
  stop: 0 | 1 | 2
  outcome: Outcome
}

const DOTS = 36
const STOP_X = [16, 50, 84] // % del ancho donde está cada etapa

/** Reparte DOTS paquetes en proporción a lo que le pasó a cada tipo de tráfico ese día. */
function buildPackets(day: DayResult): Packet[] {
  const total = day.reads + day.writes + day.bots
  if (total <= 0) return []
  const groups: [number, Packet][] = []
  const lostRate = (day.reads + day.writes) > 0 ? day.lost / Math.max(1, day.reads + day.writes) : 0
  // Lecturas
  const readsOrigin = Math.max(0, day.reads - day.edgeReads)
  const readsLost = Math.min(readsOrigin, day.reads * lostRate)
  const readsCache = Math.min(day.cacheReads, Math.max(0, readsOrigin - readsLost))
  groups.push([day.edgeReads, { kind: 'read', stop: 0, outcome: 'ok' }])
  groups.push([readsCache, { kind: 'read', stop: 2, outcome: 'ok' }])
  groups.push([Math.max(0, day.servedReads - readsCache), { kind: 'read', stop: 2, outcome: 'ok' }])
  groups.push([readsLost, { kind: 'read', stop: day.collapsed ? 1 : 2, outcome: 'lost' }])
  // Escrituras
  groups.push([day.servedWrites, { kind: 'write', stop: 2, outcome: 'ok' }])
  groups.push([day.queuedOut, { kind: 'write', stop: 2, outcome: 'queued' }])
  groups.push([Math.max(0, day.lost - readsLost), { kind: 'write', stop: day.collapsed ? 1 : 2, outcome: 'lost' }])
  // Bots
  groups.push([day.botsBlocked, { kind: 'bot', stop: 0, outcome: 'blocked' }])
  groups.push([day.botsProcessed, { kind: 'bot', stop: 1, outcome: 'charged' }])

  const packets: Packet[] = []
  for (const [amount, packet] of groups) {
    const count = Math.round((amount / total) * DOTS)
    for (let i = 0; i < count; i++) packets.push(packet)
  }
  // Mezcla determinista para que no salgan agrupados.
  return packets.map((p, i) => ({ p, k: (i * 7919) % 97 })).sort((a, b) => a.k - b.k).map((x) => x.p)
}

export function PacketFlow({ day }: { day: DayResult }) {
  const packets = useMemo(() => buildPackets(day), [day])
  return (
    <div className="flow" aria-label="Recorrido del tráfico">
      <div className="flow-stages">
        <div className="flow-stage">
          <strong>Entrada</strong>
          {day.botsBlocked > 0.5 && <span className="small">WAF bloqueó {fmtK(day.botsBlocked)} bots</span>}
          {day.edgeReads > 0.5 && <span className="small">CDN: {fmtK(day.edgeReads)} lecturas</span>}
        </div>
        <div className="flow-stage">
          <strong>Cómputo</strong>
          {day.botsProcessed > 0.5 && <span className="small neg">{fmtK(day.botsProcessed)} bots cobrados</span>}
          {day.collapsed && <span className="small neg">COLAPSO</span>}
        </div>
        <div className="flow-stage">
          <strong>Datos</strong>
          {day.cacheReads > 0.5 && <span className="small">Caché: {fmtK(day.cacheReads)}</span>}
          {day.queuedOut > 0.5 && <span className="small">Cola: {fmtK(day.queuedOut)} escrituras</span>}
        </div>
      </div>
      <div className="flow-track">
        {packets.map((pkt, i) => (
          <motion.span
            key={`${day.day}-${i}`}
            className={`pkt pkt-${pkt.kind} out-${pkt.outcome}`}
            style={{ top: `${12 + ((i * 53 + 17) % 76)}%` }}
            initial={{ left: '-4%', opacity: 0 }}
            animate={{ left: `${(STOP_X[pkt.stop] ?? 50) + ((i * 29) % 15) - 7}%`, opacity: 1 }}
            transition={{ duration: 0.9, delay: (i % 12) * 0.06 + Math.floor(i / 12) * 0.25, ease: 'easeOut' }}
          />
        ))}
      </div>
      <div className="flow-legend small">
        <span>
          <i className="pkt pkt-read" /> Lecturas {fmtK(day.reads)}
        </span>
        <span>
          <i className="pkt pkt-write" /> Escrituras {fmtK(day.writes)}
        </span>
        <span>
          <i className="pkt pkt-bot" /> Bots {fmtK(day.bots)}
        </span>
        <span>
          <i className="pkt out-lost" /> Perdidas
        </span>
      </div>
    </div>
  )
}
