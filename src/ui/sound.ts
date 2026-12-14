// Efectos de sonido sintetizados con WebAudio (estilo chiptune). Sin archivos ni dependencias.
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Sfx =
  | 'click'
  | 'place'
  | 'unplace'
  | 'deploy'
  | 'coin'
  | 'loss'
  | 'collapse'
  | 'alarm'
  | 'shield'
  | 'win'
  | 'lose'
  | 'buy'
  | 'hire'
  | 'victory'
  | 'defeat'
  | 'tip'

interface SoundStore {
  /** Efectos de sonido silenciados. */
  muted: boolean
  toggleMuted: () => void
  /** Música de fondo activada. */
  musicOn: boolean
  toggleMusic: () => void
}

export const useSound = create<SoundStore>()(
  persist(
    (set) => ({
      muted: false,
      toggleMuted: () => set((s) => ({ muted: !s.muted })),
      musicOn: true,
      toggleMusic: () => set((s) => ({ musicOn: !s.musicOn })),
    }),
    { name: 'cuyops-sonido', version: 2, migrate: (p) => ({ musicOn: true, ...(p as object) }) },
  ),
)

let ctx: AudioContext | null = null
let master: GainNode | null = null

/** El contexto de audio compartido (efectos y música); se crea tras un gesto del usuario. */
export function audioContext(): AudioContext | null {
  return audio()?.ctx ?? null
}

/** El contexto se crea con el primer sonido (siempre después de un gesto del usuario). */
function audio(): { ctx: AudioContext; out: GainNode } | null {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return null
  if (!ctx) {
    ctx = new AudioContext()
    master = ctx.createGain()
    master.gain.value = 0.18
    master.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return master ? { ctx, out: master } : null
}

type Wave = OscillatorType

/** Una nota con envolvente corta; `to` hace un glissando hasta esa frecuencia. */
function tone(
  freq: number,
  at: number,
  dur: number,
  wave: Wave = 'square',
  vol = 0.5,
  to?: number,
) {
  const a = audio()
  if (!a) return
  const t = a.ctx.currentTime + at
  const osc = a.ctx.createOscillator()
  const gain = a.ctx.createGain()
  osc.type = wave
  osc.frequency.setValueAtTime(freq, t)
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur)
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  osc.connect(gain).connect(a.out)
  osc.start(t)
  osc.stop(t + dur + 0.02)
}

/** Ruido filtrado (golpes, ráfagas). */
function noise(at: number, dur: number, vol = 0.4, cutoff = 1200) {
  const a = audio()
  if (!a) return
  const t = a.ctx.currentTime + at
  const length = Math.max(1, Math.floor(a.ctx.sampleRate * dur))
  const buffer = a.ctx.createBuffer(1, length, a.ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1
  const src = a.ctx.createBufferSource()
  src.buffer = buffer
  const filter = a.ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = cutoff
  const gain = a.ctx.createGain()
  gain.gain.setValueAtTime(vol, t)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  src.connect(filter).connect(gain).connect(a.out)
  src.start(t)
}

const arp = (notes: number[], step: number, dur: number, wave: Wave = 'square', vol = 0.4) =>
  notes.forEach((f, i) => tone(f, i * step, dur, wave, vol))

const SOUNDS: Record<Sfx, () => void> = {
  click: () => tone(880, 0, 0.04, 'square', 0.15),
  place: () => {
    tone(330, 0, 0.06, 'square', 0.3, 660)
    tone(990, 0.05, 0.05, 'triangle', 0.25)
  },
  unplace: () => tone(520, 0, 0.08, 'square', 0.25, 260),
  deploy: () => {
    noise(0, 0.25, 0.25, 2500)
    arp([262, 330, 392, 523], 0.06, 0.1, 'square', 0.3)
  },
  coin: () => {
    tone(988, 0, 0.08, 'square', 0.3)
    tone(1319, 0.07, 0.18, 'square', 0.3)
  },
  loss: () => tone(220, 0, 0.25, 'sawtooth', 0.25, 110),
  collapse: () => {
    noise(0, 0.5, 0.5, 600)
    tone(180, 0, 0.5, 'sawtooth', 0.35, 60)
  },
  alarm: () => {
    for (let i = 0; i < 3; i++) {
      tone(880, i * 0.18, 0.09, 'square', 0.3)
      tone(660, i * 0.18 + 0.09, 0.09, 'square', 0.3)
    }
  },
  shield: () => {
    tone(523, 0, 0.12, 'triangle', 0.4)
    tone(784, 0.08, 0.12, 'triangle', 0.4)
    tone(1047, 0.16, 0.3, 'triangle', 0.35)
    noise(0, 0.08, 0.15, 4000)
  },
  win: () => arp([523, 659, 784, 1047, 784, 1047], 0.09, 0.14, 'square', 0.35),
  lose: () => arp([392, 349, 311, 262], 0.16, 0.2, 'triangle', 0.4),
  buy: () => {
    tone(1568, 0, 0.05, 'square', 0.25)
    tone(2093, 0.05, 0.12, 'square', 0.25)
    noise(0.02, 0.06, 0.15, 6000)
  },
  hire: () => arp([392, 523, 659, 784], 0.07, 0.12, 'triangle', 0.4),
  victory: () => {
    arp([523, 523, 523, 659, 784], 0.12, 0.16, 'square', 0.35)
    tone(1047, 0.65, 0.6, 'square', 0.35)
  },
  defeat: () => {
    arp([392, 370, 349, 330], 0.22, 0.24, 'sawtooth', 0.25)
    tone(262, 0.9, 0.8, 'triangle', 0.35)
  },
  tip: () => {
    tone(1175, 0, 0.08, 'triangle', 0.25)
    tone(1568, 0.08, 0.14, 'triangle', 0.2)
  },
}

/** Reproduce un efecto si el sonido está activado. Nunca lanza errores (el sonido es opcional). */
export function play(sfx: Sfx) {
  if (useSound.getState().muted) return
  try {
    SOUNDS[sfx]()
  } catch {
    // Sin audio disponible: el juego sigue igual.
  }
}
