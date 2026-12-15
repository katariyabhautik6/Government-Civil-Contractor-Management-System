import { useEffect, useRef, useState } from 'react'
import { cn } from '../../utils/cn.js'

const HIDDEN_STATE_MAP = {
  up: 'opacity-0 translate-y-5 scale-[0.985]',
  down: 'opacity-0 -translate-y-4 scale-[0.985]',
  left: 'opacity-0 translate-x-5 scale-[0.985]',
  right: 'opacity-0 -translate-x-5 scale-[0.985]',
  scale: 'opacity-0 scale-95',
}

export default function RevealOnScroll({
  children,
  delay = 0,
  direction = 'up',
  className = '',
}) {
  const ref = useRef(null)
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return true
    return window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches || false
  })

  useEffect(() => {
    if (visible) return
    const node = ref.current
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true)
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true)
            observer.disconnect()
            break
          }
        }
      },
      { threshold: 0.05, rootMargin: '0px 0px -12px 0px' }
    )

    observer.observe(node)

    const fallbackTimer = window.setTimeout(() => setVisible(true), 520)

    return () => {
      observer.disconnect()
      window.clearTimeout(fallbackTimer)
    }
  }, [visible])

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={cn(
        'transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform',
        visible
          ? 'opacity-100 translate-x-0 translate-y-0 scale-100'
          : HIDDEN_STATE_MAP[direction] || HIDDEN_STATE_MAP.up,
        className
      )}
    >
      {children}
    </div>
  )
}
