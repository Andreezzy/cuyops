import { motion } from 'motion/react'
import { useState } from 'react'

export type CuyMood = 'normal' | 'feliz' | 'panico' | 'dormido' | 'casco'

interface SpriteProps {
  name: string
  size: number
  alt?: string
  className?: string
}

/** Imagen pixel art de `public/assets/<name>.webp`. Si falta el archivo, no muestra nada. */
export function Sprite({ name, size, alt = '', className = '' }: SpriteProps) {
  const [failed, setFailed] = useState(false)
  if (failed) return <span className={`sprite-missing ${className}`} style={{ width: size, height: size }} />
  return (
    <img
      className={`sprite ${className}`}
      src={`/assets/${name}.webp`}
      width={size}
      height={size}
      alt={alt}
      draggable={false}
      onError={() => setFailed(true)}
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
