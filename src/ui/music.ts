// Música de fondo sintetizada: un loop original, lento y relajado, en estilo chiptune.
// Progresión ii–V–I–vi en Do mayor con bajo sincopado, acordes de fondo y un arpegio suave.
import { audioContext } from './sound.ts'

const BPM = 92
/** Duración de una semicorchea (16 por compás). */
const STEP = 60 / BPM / 4
const LOOKAHEAD = 0.12
const VOLUME = 0.11

interface Bar {
  root: number
  chord: number[]
}

/** Notas MIDI: Dm9, G13, Cmaj9 y Am7. */
const PROGRESSION: Bar[] = [
  { root: 38, chord: [62, 65, 69, 72, 76] },
  { root: 43, chord: [59, 62, 65, 69, 76] },
  { root: 36, chord: [60, 64, 67, 71, 74] },
  { root: 45, chord: [60, 64, 67, 69, 72] },
]

/** Qué nota del acorde toca el arpegio en cada corchea. */
const ARPEGGIO = [0, 2, 1, 3, 2, 4, 1, 3]

/** Bajo: en qué semicorcheas suena y cuántas octavas sube (swing sincopado). */
const BASS: Record<number, number> = { 0: 0, 6: 0, 8: 1, 11: 0, 14: 0 }

/** Frase melódica que aparece en la segunda mitad de cada vuelta de 8 compases: [semicorchea, nota, largo]. */
const MOTIF: [number, number, number][][] = [
  [
    [0, 76, 3],
    [4, 74, 2],
    [6, 72, 2],
    [8, 69, 6],
  ],
  [
    [2, 71, 2],
    [4, 74, 2],
    [8, 77, 3],
    [12, 76, 4],
  ],
  [
    [0, 79, 4],
    [6, 76, 2],
    [8, 74, 3],
    [12, 72, 4],
  ],
  [
    [0, 72, 2],
    [2, 74, 2],
    [4, 76, 6],
    [12, 69, 4],
  ],
]

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

let bus: GainNode | null = null
let timer: ReturnType<typeof setInterval> | null = null
let nextTime = 0
let step = 0

function voice(
  ctx: AudioContext,
  freq: number,
  at: number,
  dur: number,
  wave: OscillatorType,
  vol: number,
) {
  if (!bus) return
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = wave
  osc.frequency.setValueAtTime(freq, at)
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(vol, at + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + dur)
  osc.connect(gain).connect(bus)
  osc.start(at)
  osc.stop(at + dur + 0.05)
}

function hat(ctx: AudioContext, at: number, vol: number) {
  if (!bus) return
  const length = Math.floor(ctx.sampleRate * 0.04)
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1
  const src = ctx.createBufferSource()
  src.buffer = buffer
  const filter = ctx.createBiquadFilter()
  filter.type = 'highpass'
  filter.frequency.value = 7000
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(vol, at)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.04)
  src.connect(filter).connect(gain).connect(bus)
  src.start(at)
}

function kick(ctx: AudioContext, at: number) {
  if (!bus) return
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.frequency.setValueAtTime(110, at)
  osc.frequency.exponentialRampToValueAtTime(45, at + 0.12)
  gain.gain.setValueAtTime(0.5, at)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.18)
  osc.connect(gain).connect(bus)
  osc.start(at)
  osc.stop(at + 0.2)
}

function schedule(ctx: AudioContext, s: number, at: number) {
  const barIndex = Math.floor(s / 16)
  const bar = PROGRESSION[barIndex % PROGRESSION.length]
  if (!bar) return
  const i = s % 16
  // Swing: las semicorcheas impares llegan un poco tarde.
  const t = at + (i % 2 === 1 ? STEP * 0.18 : 0)

  if (i === 0)
    for (const m of bar.chord.slice(0, 4)) voice(ctx, hz(m), t, STEP * 15, 'triangle', 0.035)
  const octave = BASS[i]
  if (octave !== undefined) voice(ctx, hz(bar.root + 12 * octave), t, STEP * 1.7, 'triangle', 0.42)
  if (i % 2 === 0) {
    const note = bar.chord[ARPEGGIO[(i / 2) % ARPEGGIO.length] ?? 0] ?? bar.root
    voice(ctx, hz(note + 12), t, STEP * 1.1, 'square', 0.035)
  }
  if (i === 0 || i === 10) kick(ctx, t)
  if (i % 4 === 2) hat(ctx, t, 0.05)
  if (i === 7 || i === 15) hat(ctx, t, 0.025)

  // La melodía entra en la segunda mitad de cada vuelta de 8 compases.
  if (barIndex % 8 >= 4) {
    const phrase = MOTIF[barIndex % MOTIF.length] ?? []
    for (const [pos, note, len] of phrase)
      if (pos === i) voice(ctx, hz(note), t, STEP * len, 'square', 0.05)
  }
}

/** Empieza la música (si ya suena, no hace nada). Debe llamarse después de un gesto del usuario. */
export function startMusic() {
  if (timer) return
  const ctx = audioContext()
  if (!ctx) return
  // Bus de música con filtro cálido, separado del volumen de los efectos.
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 2400
  bus = ctx.createGain()
  bus.gain.setValueAtTime(0.0001, ctx.currentTime)
  bus.gain.exponentialRampToValueAtTime(VOLUME, ctx.currentTime + 1.5)
  bus.connect(filter).connect(ctx.destination)
  nextTime = ctx.currentTime + 0.1
  step = 0
  timer = setInterval(() => {
    while (nextTime < ctx.currentTime + LOOKAHEAD) {
      schedule(ctx, step, nextTime)
      nextTime += STEP
      step++
    }
  }, 25)
}

/** Detiene la música con un fundido corto. */
export function stopMusic() {
  if (timer) clearInterval(timer)
  timer = null
  const ctx = audioContext()
  const current = bus
  bus = null
  if (ctx && current) {
    current.gain.cancelScheduledValues(ctx.currentTime)
    current.gain.setValueAtTime(Math.max(current.gain.value, 0.0001), ctx.currentTime)
    current.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.4)
    setTimeout(() => current.disconnect(), 500)
  }
}
