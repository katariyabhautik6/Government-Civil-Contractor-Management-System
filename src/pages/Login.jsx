import { useMemo, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  FileSpreadsheet,
  HardHat,
  IndianRupee,
  Lock,
  ShieldCheck,
  User,
} from 'lucide-react'
import { ROLE_META, ROLES } from '../app/permissions.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useData } from '../context/DataContext.jsx'
import { cn } from '../utils/cn.js'

const ROLE_BUTTON_THEME = {
  [ROLES.ADMIN]: {
    icon: ShieldCheck,
    tagline: 'Full ERP Control',
    activeCard:
      'border-blue-500/80 bg-gradient-to-br from-slate-900 via-[#102347] to-slate-900 text-white shadow-lg shadow-blue-900/25 ring-2 ring-blue-500/25',
    iconIdle:
      'bg-blue-50 text-blue-600 ring-1 ring-blue-500/15 dark:bg-blue-500/15 dark:text-blue-400',
    iconActive: 'bg-blue-500/25 text-blue-300 ring-1 ring-blue-400/40',
    showcaseSrc: '/images/hero-buildings.jpg',
    showcaseAlt: 'Project Director inspecting civic building construction with tower crane',
    showcaseCaption: 'Executive Portfolio & Site Command',
  },
  [ROLES.TENDER_PERSON]: {
    icon: FileSpreadsheet,
    tagline: 'Bids & EMD',
    activeCard:
      'border-emerald-500/80 bg-gradient-to-br from-slate-900 via-[#0d2d2a] to-slate-900 text-white shadow-lg shadow-emerald-900/25 ring-2 ring-emerald-500/25',
    iconIdle:
      'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-500/15 dark:bg-emerald-500/15 dark:text-emerald-400',
    iconActive: 'bg-emerald-500/25 text-emerald-300 ring-1 ring-emerald-400/40',
    showcaseSrc: '/images/tender-hero-award.jpg',
    showcaseAlt: 'Tender Manager holding awarded civil contract folder with flyover skyline',
    showcaseCaption: 'Government E-Tendering & Contract Award',
  },
  [ROLES.ACCOUNTS_PERSON]: {
    icon: IndianRupee,
    tagline: 'Bills & Ledger',
    activeCard:
      'border-amber-500/80 bg-gradient-to-br from-slate-900 via-[#2d210b] to-slate-900 text-white shadow-lg shadow-amber-900/25 ring-2 ring-amber-500/25',
    iconIdle:
      'bg-amber-50 text-amber-600 ring-1 ring-amber-500/20 dark:bg-amber-500/15 dark:text-amber-400',
    iconActive: 'bg-amber-500/25 text-amber-300 ring-1 ring-amber-400/40',
    showcaseSrc: '/images/accounts-hero-closure.jpg',
    showcaseAlt: 'Civil Accounts Officer reviewing bills and project financial closure',
    showcaseCaption: 'RA Billing, Collections & Closures',
  },
  [ROLES.SITE_MANAGER]: {
    icon: HardHat,
    tagline: 'Field Progress',
    activeCard:
      'border-sky-500/80 bg-gradient-to-br from-slate-900 via-[#0c273a] to-slate-900 text-white shadow-lg shadow-sky-900/25 ring-2 ring-sky-500/25',
    iconIdle:
      'bg-sky-50 text-sky-600 ring-1 ring-sky-500/15 dark:bg-sky-500/15 dark:text-sky-400',
    iconActive: 'bg-sky-500/25 text-sky-300 ring-1 ring-sky-400/40',
    showcaseSrc: '/images/site-hero-road.jpg',
    showcaseAlt: 'Site Manager supervising highway road widening and site execution',
    showcaseCaption: 'Live Site Execution & Progress Tracking',
  },
}

const DEFAULT_SHOWCASE = {
  showcaseSrc: '/images/hero-metro.jpg',
  showcaseAlt: 'Civil engineer inspecting elevated viaduct, roads, and civic infrastructure',
  showcaseCaption: 'Roads • Drainage • Civic Infrastructure',
}

export default function Login() {
  const { isAuthenticated, login } = useAuth()
  const { users } = useData()
  const navigate = useNavigate()
  const location = useLocation()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState('')
  const [selectedRoleUserId, setSelectedRoleUserId] = useState('')

  const activeUsers = useMemo(
    () => (users || []).filter((u) => u.active !== false),
    [users]
  )

  const rolePills = useMemo(() => {
    const orderedRoles = [
      ROLES.ADMIN,
      ROLES.TENDER_PERSON,
      ROLES.ACCOUNTS_PERSON,
      ROLES.SITE_MANAGER,
    ]
    return orderedRoles
      .map((roleId) => {
        const matched = activeUsers.find((u) => u.role === roleId)
        if (!matched) return null
        return {
          user: matched,
          pillLabel: ROLE_META[roleId]?.shortLabel || roleId,
          theme: ROLE_BUTTON_THEME[roleId] || ROLE_BUTTON_THEME[ROLES.ADMIN],
        }
      })
      .filter(Boolean)
  }, [activeUsers])

  const activeShowcase = useMemo(() => {
    const selected = rolePills.find((item) => item.user.id === selectedRoleUserId)
    return selected ? selected.theme : DEFAULT_SHOWCASE
  }, [rolePills, selectedRoleUserId])

  if (isAuthenticated) {
    const target =
      location.state?.from && location.state.from !== '/login'
        ? location.state.from
        : '/'
    return <Navigate to={target} replace />
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')
    const result = login(username, password, remember)
    if (!result.ok) {
      setError(result.error)
      return
    }
    const target =
      location.state?.from && location.state.from !== '/login'
        ? location.state.from
        : '/'
    navigate(target, { replace: true })
  }

  const handleSelectRoleAccount = (staffUser) => {
    setUsername(staffUser.username)
    setPassword(staffUser.password)
    setSelectedRoleUserId(staffUser.id)
    setError('')
  }

  return (
    <div className="relative min-h-dvh overflow-x-hidden bg-slate-100 text-slate-900 dark:bg-slate-950 dark:text-slate-100 flex flex-col justify-between px-3.5 py-5 sm:px-6 sm:py-8">
      {/* Layered Blueprint Canvas & Ambient Lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-blueprint-grid opacity-80"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-blue-500/15 blur-3xl dark:bg-blue-600/20"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 right-1/4 h-96 w-96 rounded-full bg-amber-400/15 blur-3xl dark:bg-amber-500/10"
      />

      {/* Top Minimal Brand Strip */}
      <header className="relative z-10 mx-auto flex w-full max-w-4xl items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-slate-900 via-blue-700 to-indigo-700 text-white shadow-md shadow-blue-700/25 ring-1 ring-white/20">
            <HardHat className="h-5 w-5" />
          </div>
          <div>
            <p className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
              ContractorPro
            </p>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Civil Contractor ERP
            </p>
          </div>
        </div>

        <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white/85 px-3 py-1 text-[11px] font-semibold text-slate-600 shadow-2xs backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-300">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Mumbai &amp; Gujarat Divisions
        </span>
      </header>

      {/* Elevated Architectural Split Card */}
      <main className="relative z-10 mx-auto my-auto w-full max-w-4xl py-5">
        <div className="rounded-3xl border border-slate-200/90 bg-white/95 backdrop-blur-md shadow-2xl shadow-slate-300/50 dark:border-slate-800 dark:bg-slate-900/95 dark:shadow-black/60 grid md:grid-cols-12">
          {/* Left Classy Dark Architectural Showcase Box */}
          <div className="hidden md:flex md:col-span-5 flex-col items-center justify-center bg-gradient-to-br from-[#081226] via-[#0e2144] to-[#060d1c] text-white p-7 relative overflow-hidden md:rounded-l-3xl dark:border-r dark:border-slate-800">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-blueprint-grid opacity-30"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 -left-12 h-44 w-44 rounded-full bg-blue-500/20 blur-2xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-14 -right-14 h-48 w-48 rounded-full bg-amber-400/15 blur-2xl"
            />

            {/* Architectural Corner-Framed Infrastructure Artwork */}
            <div className="relative w-full max-w-[270px] p-2.5">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-0 h-5 w-5 rounded-tl-lg border-t-2 border-l-2 border-amber-400/90"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 right-0 h-5 w-5 rounded-tr-lg border-t-2 border-r-2 border-blue-400/90"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 left-0 h-5 w-5 rounded-bl-lg border-b-2 border-l-2 border-blue-400/90"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 right-0 h-5 w-5 rounded-br-lg border-b-2 border-r-2 border-amber-400/90"
              />

              <div className="relative aspect-[4/4.3] w-full overflow-hidden rounded-2xl border border-white/15 bg-slate-900 shadow-2xl">
                <img
                  key={activeShowcase.showcaseSrc}
                  src={activeShowcase.showcaseSrc}
                  alt={activeShowcase.showcaseAlt}
                  className="h-full w-full object-cover object-[82%_center] transition-all duration-500"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent"
                />
                <div className="absolute inset-x-3 bottom-3 flex items-center gap-2 rounded-xl border border-white/15 bg-slate-950/65 px-2.5 py-1.5 backdrop-blur-md">
                  <span className="h-2 w-2 rounded-full bg-amber-400 shrink-0" />
                  <p className="text-[11px] font-medium text-slate-100 truncate">
                    {activeShowcase.showcaseCaption}
                  </p>
                </div>
              </div>
            </div>

            {/* Clean Brand Signature */}
            <div className="relative mt-5 flex flex-col items-center text-center">
              <div className="mb-2.5 h-1 w-14 rounded-full bg-gradient-to-r from-blue-400 via-sky-300 to-amber-400" />
              <h2 className="text-xl font-bold tracking-tight text-white">
                ContractorPro
              </h2>
              <p className="mt-1 text-xs font-medium tracking-wide text-slate-300">
                Civil Infrastructure Management
              </p>
            </div>
          </div>

          {/* Right Form Workspace */}
          <div className="md:col-span-7 p-5 sm:p-8 lg:p-9">
            {/* Mobile Compact Classy Showcase */}
            <div className="mb-5 relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-r from-[#081226] via-[#0e2144] to-[#081226] p-3 text-white md:hidden shadow-md">
              <div className="flex items-center gap-3">
                <div className="h-14 w-16 shrink-0 overflow-hidden rounded-xl border border-white/20 bg-slate-900 shadow-sm">
                  <img
                    src={activeShowcase.showcaseSrc}
                    alt={activeShowcase.showcaseAlt}
                    className="h-full w-full object-cover object-[82%_center]"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold tracking-tight truncate">
                    ContractorPro
                  </p>
                  <p className="text-[11px] text-slate-300 truncate">
                    {activeShowcase.showcaseCaption}
                  </p>
                </div>
              </div>
            </div>

            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Sign in
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                Select your role workspace to auto-fill credentials.
              </p>
            </div>

            {/* Unique Elevated Role Selector Tiles with Role Icons */}
            <div
              role="radiogroup"
              aria-label="Select user role"
              className="mt-4 grid grid-cols-2 gap-2.5"
            >
              {rolePills.map(({ user, pillLabel, theme }) => {
                const isSelected = selectedRoleUserId === user.id
                const RoleIcon = theme.icon
                return (
                  <button
                    key={user.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    title={`${ROLE_META[user.role]?.label || user.role} — ${user.name} (${user.office})`}
                    onClick={() => handleSelectRoleAccount(user)}
                    className={cn(
                      'group relative flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-left transition-all duration-200 cursor-pointer hover:-translate-y-0.5 active:scale-[0.985]',
                      isSelected
                        ? theme.activeCard
                        : 'border-slate-200/90 bg-slate-50/70 text-slate-800 hover:border-slate-300 hover:bg-white hover:shadow-sm dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-100 dark:hover:border-slate-700'
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105',
                        isSelected ? theme.iconActive : theme.iconIdle
                      )}
                    >
                      <RoleIcon className="h-4 w-4" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold tracking-tight truncate">
                        {pillLabel}
                      </p>
                      <p
                        className={cn(
                          'text-[10px] truncate',
                          isSelected
                            ? 'text-slate-300'
                            : 'text-slate-500 dark:text-slate-400'
                        )}
                      >
                        {theme.tagline}
                      </p>
                    </div>

                    {isSelected && (
                      <span className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xs">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </button>
                )
              })}
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-500/10 dark:text-red-300"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Username Field */}
              <div className="group">
                <label
                  htmlFor="login-username"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 group-focus-within:text-blue-600 dark:text-slate-400 dark:group-focus-within:text-blue-400 transition-colors"
                >
                  Username
                </label>
                <div className="relative mt-1.5">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-blue-600 dark:group-focus-within:text-blue-400 transition-colors" />
                  <input
                    id="login-username"
                    type="text"
                    autoComplete="username"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value)
                      setSelectedRoleUserId('')
                    }}
                    placeholder="Enter username"
                    className="w-full min-h-11 rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-950"
                  />
                </div>
              </div>

              {/* Password Field */}
              <div className="group">
                <label
                  htmlFor="login-password"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 group-focus-within:text-blue-600 dark:text-slate-400 dark:group-focus-within:text-blue-400 transition-colors"
                >
                  Password
                </label>
                <div className="relative mt-1.5">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-blue-600 dark:group-focus-within:text-blue-400 transition-colors" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value)
                      setSelectedRoleUserId('')
                    }}
                    placeholder="Enter password"
                    className="w-full min-h-11 rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-11 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-950"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer transition-colors"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none pt-0.5">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>Keep me signed in on this browser</span>
              </label>

              <button
                type="submit"
                className="group w-full min-h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-slate-900 via-blue-700 to-indigo-700 px-4 text-sm font-semibold text-white shadow-lg shadow-blue-700/25 transition-all hover:from-slate-950 hover:via-blue-800 hover:to-indigo-800 hover:shadow-xl hover:shadow-blue-700/30 focus:outline-none focus:ring-4 focus:ring-blue-500/30 cursor-pointer"
              >
                <span>Sign In to Dashboard</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </button>
            </form>
          </div>
        </div>
      </main>

      <footer className="relative z-10 mx-auto w-full max-w-4xl text-center text-[11px] font-medium text-slate-500 dark:text-slate-500">
        ContractorPro • Civil Contracting &amp; Infrastructure Management
      </footer>
    </div>
  )
}
