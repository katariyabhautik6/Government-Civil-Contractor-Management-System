import { useEffect, useRef, useState } from 'react'

export default function AnimatedNumber({
  value = 0,
  duration = 700,
  formatter = (v) => String(Math.round(v)),
}) {
  const target = Number.isFinite(Number(value)) ? Number(value) : 0
  const [displayValue, setDisplayValue] = useState(target)
  const prevRef = useRef(0)

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches

    if (prefersReduced || duration <= 0) {
      setDisplayValue(target)
      prevRef.current = target
      return
    }

    const startValue = prevRef.current
    let startTime = null
    let frameId = null

    const step = (timestamp) => {
      if (startTime === null) startTime = timestamp
      const elapsed = timestamp - startTime
      const progress = Math.min(1, elapsed / duration)
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3)
      const current = startValue + (target - startValue) * eased
      setDisplayValue(current)

      if (progress < 1) {
        frameId = window.requestAnimationFrame(step)
      } else {
        prevRef.current = target
      }
    }

    frameId = window.requestAnimationFrame(step)
    return () => {
      if (frameId !== null) window.cancelAnimationFrame(frameId)
    }
  }, [target, duration])

  return <>{formatter(displayValue)}</>
}
