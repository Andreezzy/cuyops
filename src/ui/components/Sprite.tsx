import { motion } from 'motion/react'
import { useState } from 'react'

export type CuyMood = 'normal' | 'feliz' | 'panico' | 'dormido' | 'casco'

interface SpriteProps {
  name: string
  /** Imagen alternativa si `name` no existe. */
  fallback?: string
  size: number
  alt?: string
  className?: string
}

/** Imagen pixel art de `public/assets/<name>.webp`, con alternativa si falta el archivo. */
export function Sprite({ name, fallback, size, alt = '', className = '' }: SpriteProps) {
  // Imágenes que fallaron al cargar: primero se prueba `name`, luego `fallback`.
  const [failed, setFailed] = useState<string[]>([])
  const current = [name, fallback].find((n): n is string => !!n && !failed.includes(n))
  if (!current)
    return <span className={`sprite-missing ${className}`} style={{ width: size, height: size }} />
  return (
    <img
      key={current}
      className={`sprite ${className}`}
      src={`/assets/${current}.webp`}
      width={size}
      height={size}
      alt={alt}
      draggable={false}
      onError={() => setFailed((prev) => [...prev, current])}
    />
  )
}

interface CuyProps {
  mood: CuyMood
  size?: number
  say?: string
  className?: string
}

/** El Cuy de Guardia, con un globo de diálogo opcional. */
export function Cuy({ mood, size = 96, say, className = '' }: CuyProps) {
  return (
    <div className={`cuy ${className}`}>
      {say && (
        <motion.div
          key={say}
          className="speech"
          initial={{ opacity: 0, scale: 0.8, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
        >
          {say}
        </motion.div>
      )}
      <motion.div
        key={mood}
        className="cuy-body"
        initial={{ scale: 0.85, y: 8 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 500, damping: 18 }}
      >
        <Sprite name={`cuy-${mood}`} size={size} alt="Cuy de Guardia" className="bob" />
      </motion.div>
    </div>
  )
}
