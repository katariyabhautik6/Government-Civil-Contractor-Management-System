import { useEffect, useMemo, useState } from 'react'
import {
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  HardHat,
} from 'lucide-react'
import { cn } from '../../utils/cn.js'

const ROTATE_INTERVAL_MS = 8000

const HERO_SLIDES = [
  {
    id: 'buildings',
    src: '/images/hero-buildings.jpg',
    label: 'Buildings & Civic Towers',
    alt: 'Civil engineer inspecting government building project with tower crane',
  },
  {
    id: 'highway',
    src: '/images/hero-highway.jpg',
    label: 'Highways & Flyovers',
    alt: 'Civil engineers reviewing highway flyover and road construction plans',
  },
  {
    id: 'metro',
    src: '/images/hero-metro.jpg',
    label: 'Metro Viaducts & Bridges',
    alt: 'Civil engineer inspecting elevated metro rail viaduct construction',
  },
  {
    id: 'smart-road',
    src: '/images/hero-smart-road.jpg',
    label: 'Smart Arterial Roads',
    alt: 'Smart urban road corridor with solar street lighting and medians',
  },
  {
    id: 'water',
    src: '/images/hero-water.jpg',
    label: 'Water & Pipeline Works',
    alt: 'Municipal water reservoir and heavy civil pipeline inspection',
  },
  {
    id: 'survey',
    src: '/images/hero-survey.jpg',
    label: 'Site Survey & Grading',
    alt: 'Civil surveyor operating total station beside graded road embankment',
  },
  {
    id: 'campus',
    src: '/images/hero-campus.jpg',
    label: 'Institutional Complexes',
    alt: 'Multi-story government building campus under construction',
  },
  {
    id: 'civic',
    src: '/images/hero-civic.svg',
    label: 'Drainage & Box Culverts',
    alt: 'Stormwater drainage infrastructure and civil engineering inspection',
  },
]

export default function AdminHeroBanner({
  userName = 'Admin',
  officeScope = 'Mumbai & Gujarat',
  totalSitesCount = 0,
  statLabel = 'Work Orders',
  slides = HERO_SLIDES,
  subtitle,
  ariaLabel = 'Portfolio Showcase & Welcome Banner',
}) {
  const activeSlides = slides?.length ? slides : HERO_SLIDES
  const [slideIndex, setSlideIndex] = useState(0)

  useEffect(() => {
    setSlideIndex(0)
  }, [activeSlides.length])

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % activeSlides.length)
    }, ROTATE_INTERVAL_MS)

    return () => window.clearInterval(timer)
  }, [activeSlides.length])

  const firstName = useMemo(() => {
    const clean = String(userName || 'Admin').trim()
    return clean.split(/\s+/)[0] || 'Admin'
  }, [userName])

  const formattedDate = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('en-IN', {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }).format(new Date())
    } catch {
      return new Date().toISOString().slice(0, 10)
    }
  }, [])

  const currentSlide = activeSlides[slideIndex] || activeSlides[0]

  const goPrev = () =>
    setSlideIndex((prev) => (prev - 1 + activeSlides.length) % activeSlides.length)
  const goNext = () =>
    setSlideIndex((prev) => (prev + 1) % activeSlides.length)

  return (
    <section
      aria-label={ariaLabel}
      className="relative overflow-hidden rounded-3xl border border-slate-200/90 bg-gradient-to-r from-[#f5f9ff] via-[#eef5fd] to-[#e4effc] shadow-sm dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950"
    >
      {/* Mobile Top Full-Width Visual Strip */}
      <div
        aria-hidden="true"
        className="relative h-40 w-full overflow-hidden bg-[#e6f0fc] md:hidden"
      >
        {activeSlides.map((slide, idx) => {
          const isActive = idx === slideIndex
          return (
            <img
              key={slide.id}
              src={slide.src}
              alt={slide.alt}
              className={cn(
                'absolute inset-0 h-full w-full object-cover object-right transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]',
                isActive
                  ? 'opacity-100 scale-100'
                  : 'opacity-0 scale-105 pointer-events-none'
              )}
            />
          )
        })}
        <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#f5f9ff] to-transparent dark:from-slate-900" />
      </div>

      {/* Desktop/Tablet Right-Side 16:9 Fit-to-Box Carousel */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden md:flex justify-end absolute inset-y-0 right-0 left-0 overflow-hidden"
      >
        <div
          className="relative h-full aspect-video max-w-[68%] shrink-0"
          style={{
            WebkitMaskImage:
              'linear-gradient(to right, transparent 0%, black 22%, black 100%)',
            maskImage:
              'linear-gradient(to right, transparent 0%, black 22%, black 100%)',
          }}
        >
          {activeSlides.map((slide, idx) => {
            const isActive = idx === slideIndex
            return (
              <img
                key={slide.id}
                src={slide.src}
                alt={slide.alt}
                className={cn(
                  'absolute inset-0 h-full w-full object-cover object-center transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]',
                  isActive
                    ? 'opacity-100 translate-x-0 scale-100'
                    : 'opacity-0 translate-x-6 scale-[0.98]'
                )}
              />
            )
          })}
        </div>
      </div>

      {/* Foreground Content */}
      <div className="relative z-10 flex flex-col justify-between p-4 sm:p-7 lg:p-8 md:min-h-[240px]">
        <div className="max-w-lg space-y-3">
          <div>
            <h2 className="text-xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Good morning, {firstName}! <span aria-hidden="true">👋</span>
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              {subtitle || (
                <>
                  Here&apos;s what&apos;s happening across your{' '}
                  <span className="font-semibold text-slate-800 dark:text-slate-100">
                    {officeScope}
                  </span>{' '}
                  projects today.
                </>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white/95 px-2.5 sm:px-3 py-1.5 font-medium text-slate-700 shadow-2xs dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-200">
              <Calendar className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>{formattedDate}</span>
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white/95 px-2.5 sm:px-3 py-1.5 font-medium text-slate-700 shadow-2xs dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-200">
              <Building2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{totalSitesCount} {statLabel}</span>
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200/90 bg-blue-50/95 px-2.5 sm:px-3 py-1.5 font-semibold text-blue-700 shadow-2xs dark:border-blue-800/70 dark:bg-blue-500/15 dark:text-blue-300">
              <HardHat className="h-3.5 w-3.5 shrink-0" />
              <span>{currentSlide.label}</span>
            </span>
          </div>
        </div>

        {/* Slide Navigation Controls */}
        <div className="mt-4 flex flex-wrap items-center justify-between sm:justify-start gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous site scene"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200/90 bg-white/95 text-slate-600 hover:bg-white hover:text-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>

            <div className="flex items-center gap-1 px-1">
              {activeSlides.map((slide, idx) => {
                const active = idx === slideIndex
                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => setSlideIndex(idx)}
                    aria-label={`Show ${slide.label}`}
                    className={cn(
                      'h-1.5 sm:h-2 rounded-full transition-all duration-300 cursor-pointer',
                      active
                        ? 'w-5 sm:w-6 bg-blue-600 dark:bg-blue-400'
                        : 'w-1.5 sm:w-2 bg-slate-300/90 hover:bg-slate-400 dark:bg-slate-600'
                    )}
                  />
                )
              })}
            </div>

            <button
              type="button"
              onClick={goNext}
              aria-label="Next site scene"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200/90 bg-white/95 text-slate-600 hover:bg-white hover:text-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
            {slideIndex + 1} / {activeSlides.length}
          </span>
        </div>
      </div>

      {/* Subtle 8-Second Slide Timer Progress Line */}
      <div
        aria-hidden="true"
        className="relative z-10 h-0.5 w-full bg-slate-200/60 dark:bg-slate-800"
      >
        <div
          key={slideIndex}
          className="h-full bg-gradient-to-r from-blue-600 to-sky-400 animate-[heroTimer_8s_linear_forwards]"
        />
      </div>
    </section>
  )
}
