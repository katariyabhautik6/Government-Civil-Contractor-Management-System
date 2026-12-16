import React, { useEffect, useId, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from '../../utils/cn.js'

function flattenOptions(children, out = []) {
  React.Children.forEach(children, (child) => {
    if (!child || typeof child !== 'object') return
    if (child.type === React.Fragment) {
      flattenOptions(child.props?.children, out)
      return
    }
    if (child.type === 'option') {
      const label =
        typeof child.props.children === 'string' ||
        typeof child.props.children === 'number'
          ? String(child.props.children)
          : React.Children.toArray(child.props.children)
              .map((c) => (typeof c === 'string' || typeof c === 'number' ? String(c) : ''))
              .join('')
      out.push({
        value: child.props.value !== undefined ? String(child.props.value) : label,
        label: label || String(child.props.value ?? ''),
        disabled: Boolean(child.props.disabled),
      })
    }
  })
  return out
}

export default function SelectBox({
  value,
  onChange,
  children,
  className = '',
  disabled = false,
  id,
  name,
  'aria-label': ariaLabel,
  placeholder = 'Select...',
}) {
  const [open, setOpen] = useState(false)
  const [coords, setCoords] = useState(null)
  const triggerRef = useRef(null)
  const menuRef = useRef(null)
  const fallbackId = useId()
  const buttonId = id || fallbackId

  const options = useMemo(() => flattenOptions(children), [children])
  const stringValue = value !== undefined && value !== null ? String(value) : ''
  const selectedOption =
    options.find((opt) => opt.value === stringValue) || options[0] || null

  const updatePosition = () => {
    if (!triggerRef.current) return
    const rect = triggerRef.current.getBoundingClientRect()
    const viewportW = window.innerWidth
    const viewportH = window.innerHeight
    const estimatedH = Math.min(268, options.length * 38 + 16)
    const openUp =
      rect.bottom + estimatedH > viewportH - 14 && rect.top > estimatedH + 14
    const width = Math.min(Math.max(rect.width, 180), viewportW - 24)
    const left = Math.min(
      Math.max(12, rect.left),
      Math.max(12, viewportW - width - 12)
    )

    setCoords({
      left,
      width,
      top: openUp ? undefined : rect.bottom + 6,
      bottom: openUp ? viewportH - rect.top + 6 : undefined,
    })
  }

  useEffect(() => {
    if (!open) return
    updatePosition()

    const handleOutside = (e) => {
      if (
        triggerRef.current?.contains(e.target) ||
        menuRef.current?.contains(e.target)
      ) {
        return
      }
      setOpen(false)
    }

    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }

    const handleScrollOrResize = (e) => {
      if (e?.target && menuRef.current?.contains(e.target)) return
      updatePosition()
    }

    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEsc)
    window.addEventListener('resize', handleScrollOrResize)
    window.addEventListener('scroll', handleScrollOrResize, true)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEsc)
      window.removeEventListener('resize', handleScrollOrResize)
      window.removeEventListener('scroll', handleScrollOrResize, true)
    }
  }, [open, options.length])

  const handleSelect = (opt) => {
    if (opt.disabled) return
    setOpen(false)
    if (onChange) {
      onChange({
        target: { value: opt.value, name },
        currentTarget: { value: opt.value, name },
      })
    }
    triggerRef.current?.focus()
  }

  // Strip appearance/chevron/background-image styling hints that belong to native <select>
  const cleanedClassName = className
    ? className.replace(/\bappearance-none\b/g, '').trim()
    : ''
  const isFullWidth = /\bw-full\b/.test(cleanedClassName)

  return (
    <div
      className={cn(
        'custom-select-wrap relative min-w-0',
        isFullWidth ? 'w-full' : 'w-auto'
      )}
    >
      <button
        ref={triggerRef}
        id={buttonId}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => {
          if (disabled) return
          if (!open) updatePosition()
          setOpen((prev) => !prev)
        }}
        className={cn(
          'flex items-center justify-between gap-2 text-left cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-all',
          isFullWidth ? 'w-full' : 'w-full',
          cleanedClassName ||
            'min-h-10 rounded-xl border border-slate-200 bg-slate-50/90 px-3 text-xs font-medium text-slate-800 hover:bg-white hover:border-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-3 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600',
          open &&
            'border-blue-500 bg-white ring-3 ring-blue-500/15 dark:border-blue-400 dark:bg-slate-900'
        )}
      >
        <span className="truncate font-medium">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={cn(
            'h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200',
            open && 'rotate-180 text-blue-600 dark:text-blue-400'
          )}
        />
      </button>

      {open &&
        coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            aria-label={ariaLabel || 'Options'}
            style={{
              position: 'fixed',
              left: coords.left,
              width: coords.width,
              top: coords.top,
              bottom: coords.bottom,
            }}
            className="animate-dropdown-in z-[100] max-h-64 overflow-y-auto rounded-2xl border border-slate-200/95 bg-white/98 p-1.5 shadow-2xl shadow-slate-900/15 backdrop-blur-md dark:border-slate-700 dark:bg-slate-900/98 dark:shadow-black/60"
          >
            {options.length === 0 ? (
              <p className="px-3 py-2 text-xs text-slate-500 dark:text-slate-400">
                No options available
              </p>
            ) : (
              <div className="space-y-0.5">
                {options.map((opt) => {
                  const selected = opt.value === stringValue
                  return (
                    <button
                      key={`${opt.value}-${opt.label}`}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      disabled={opt.disabled}
                      onClick={() => handleSelect(opt)}
                      className={cn(
                        'flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed',
                        selected
                          ? 'bg-blue-600 text-white font-semibold shadow-xs'
                          : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                      )}
                    >
                      <span className="truncate">{opt.label}</span>
                      {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
                    </button>
                  )
                })}
              </div>
            )}
          </div>,
          document.body
        )}
    </div>
  )
}
