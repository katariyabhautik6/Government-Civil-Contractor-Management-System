import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../../context/ThemeContext.jsx'
import { cn } from '../../utils/cn.js'

export default function ThemeToggle({ showLabel = true, className = '' }) {
  const { isDark, toggleTheme } = useTheme()

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 min-h-10 text-xs sm:text-sm font-medium text-slate-700 shadow-2xs transition-colors hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 cursor-pointer shrink-0',
        className
      )}
    >
      {isDark ? (
        <Sun className="h-4 w-4 text-amber-400 shrink-0" />
      ) : (
        <Moon className="h-4 w-4 text-blue-600 shrink-0" />
      )}
      {showLabel && (
        <span className="whitespace-nowrap">
          {isDark ? 'Light' : 'Dark'}
        </span>
      )}
    </button>
  )
}
