import { animate, motion, useMotionValue, useTransform } from 'motion/react'
import { useEffect } from 'react'

interface Props {
  value: number
  format: (n: number) => string
  duration?: number
  className?: string
}

/** Número que cuenta hasta su valor (sin re-renderizar React en cada cuadro). */
export function AnimatedNumber({ value, format, duration = 0.8, className }: Props) {
  const mv = useMotionValue(0)
  const text = useTransform(mv, (v) => format(v))
  useEffect(() => {
    const controls = animate(mv, value, { duration, ease: 'easeOut' })
    return () => controls.stop()
  }, [mv, value, duration])
  return <motion.span className={className}>{text}</motion.span>
}
