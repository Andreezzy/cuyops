import { useSound } from '../sound.ts'

/** Interruptor con nombre: un cuadrito con ✓ cuando está encendido. */
export function PxToggle({
  on,
  label,
  onToggle,
}: {
  on: boolean
  label: string
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      className={`px-toggle ${on ? 'is-on' : ''}`}
      onClick={onToggle}
    >
      <span className="px-toggle-box" aria-hidden="true">
        {on ? '✓' : ''}
      </span>
      <span>{label}</span>
    </button>
  )
}

/** Música y efectos, iguales en la portada y en la barra de arriba. */
export function SoundToggles() {
  const { muted, toggleMuted, musicOn, toggleMusic } = useSound()
  return (
    <>
      <PxToggle on={musicOn} label="Música" onToggle={toggleMusic} />
      <PxToggle on={!muted} label="Efectos" onToggle={toggleMuted} />
    </>
  )
}
