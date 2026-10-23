import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff, AlertCircle, ShoppingBag } from 'lucide-react'
import { useLogin } from '@/hooks/useAuth'
import { Button } from '@/components/ui/Button'
import { getApiError } from '@/lib/api'

const schema = z.object({
  identifier: z.string().min(1, 'Email or phone is required'),
  password:   z.string().min(1, 'Password is required'),
})
type FormData = z.infer<typeof schema>

// Real-world high quality photos — Ethiopian commerce & city life
const PHOTOS = [
  {
    url: 'https://images.unsplash.com/photo-1588880331179-bc9b93a8cb5e?w=800&h=1000&fit=crop&q=85',
    caption: 'Connect with sellers across Ethiopia',
  },
  {
    url: 'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?w=800&h=1000&fit=crop&q=85',
    caption: 'Discover amazing deals every day',
  },
  {
    url: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=800&h=1000&fit=crop&q=85',
    caption: 'Buy and sell with confidence',
  },
]

export function LoginPage() {
  const navigate  = useNavigate()
  const location  = useLocation()
  const login     = useLogin()
  const [showPw,   setShowPw]   = useState(false)
  const [apiError, setApiError] = useState('')
  const from = (location.state as { from?: string } | null)?.from ?? '/'

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  async function onSubmit(data: FormData) {
    setApiError('')
    login.mutate(data, {
      onSuccess: () => navigate(from, { replace: true }),
      onError:   (err) => setApiError(getApiError(err).message),
    })
  }

  return (
    <div className="min-h-screen flex bg-white">

      {/* ── LEFT: Photo panel ──────────────────────────────────── */}
      <div className="hidden lg:flex flex-col w-1/2 xl:w-[55%] relative overflow-hidden">
        {/* Main large photo */}
        <img
          src="https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=1200&h=900&fit=crop&q=85"
          alt="People using marketplace"
          className="absolute inset-0 w-full h-full object-cover"
        />

        {/* Dark gradient overlay — stronger at top for logo, lighter at bottom for photo visibility */}
        <div className="absolute inset-0 bg-gradient-to-br from-brand-900/90 via-brand-800/60 to-brand-900/40" />

        {/* Content over image */}
        <div className="relative flex flex-col h-full p-12">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 mb-auto">
            <div className="w-10 h-10 rounded-2xl bg-accent-500 flex items-center justify-center shadow-lg">
              <ShoppingBag size={20} className="text-white" />
            </div>
            <div>
              <span className="font-extrabold text-2xl text-white tracking-tight">
                Ethio<span className="text-accent-400">Market</span>
              </span>
              <p className="text-gray-400 text-xs -mt-0.5">Ethiopia's #1 Marketplace</p>
            </div>
          </Link>

          {/* Hero text */}
          <div className="mt-auto">
            <h2 className="text-4xl xl:text-5xl font-extrabold text-white leading-[1.1] tracking-tight mb-4">
              Buy & Sell<br />
              <span className="text-accent-400">Anything</span><br />
              in Ethiopia
            </h2>
            <p className="text-gray-300 text-base leading-relaxed max-w-sm mb-2">
              Join thousands of buyers and sellers across all Ethiopian cities.
            </p>
            <p className="text-gray-500 text-sm font-amharic">
              በኢትዮጵያ ሽያጭ እና ግዢ
            </p>
          </div>

          {/* Bottom photo strip — 3 small real photos */}
          <div className="flex gap-2.5 mt-8">
            {[
              'https://images.unsplash.com/photo-1556742044-3c52d6e88c62?w=200&h=130&fit=crop&q=80',
              'https://images.unsplash.com/photo-1573164713988-8665fc963095?w=200&h=130&fit=crop&q=80',
              'https://images.unsplash.com/photo-1600880292203-757bb62b4baf?w=200&h=130&fit=crop&q=80',
            ].map((src, i) => (
              <div key={i} className="flex-1 h-20 rounded-xl overflow-hidden">
                <img src={src} alt="" className="w-full h-full object-cover opacity-80 hover:opacity-100 transition-opacity" />
              </div>
            ))}
          </div>

          {/* Stats row */}
          <div className="flex gap-8 mt-6 pt-6 border-t border-white/10">
            {[
              { value: '10,000+', label: 'Listings' },
              { value: '50+',     label: 'Cities' },
              { value: '5,000+',  label: 'Sellers' },
              { value: 'Free',    label: 'Always' },
            ].map(({ value, label }) => (
              <div key={label}>
                <p className="text-white font-extrabold text-lg leading-tight">{value}</p>
                <p className="text-gray-500 text-xs">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── RIGHT: Login form ───────────────────────────────────── */}
      <div className="flex-1 flex flex-col items-center justify-center p-8 bg-gray-50">

        {/* Mobile logo */}
        <Link to="/" className="flex items-center gap-2 mb-8 lg:hidden">
          <div className="w-9 h-9 bg-accent-500 rounded-xl flex items-center justify-center shadow">
            <ShoppingBag size={18} className="text-white" />
          </div>
          <span className="font-extrabold text-xl text-gray-900">
            Ethio<span className="text-accent-500">Market</span>
          </span>
        </Link>

        <div className="w-full max-w-sm">
          {/* Heading */}
          <div className="mb-8">
            <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Welcome back</h1>
            <p className="text-gray-400 text-sm mt-1.5">Sign in to your EthioMarket account</p>
          </div>

          {/* Error */}
          {apiError && (
            <div className="flex items-center gap-2.5 bg-red-50 border border-red-200 rounded-2xl px-4 py-3 mb-5 text-sm text-red-700">
              <AlertCircle size={15} className="shrink-0" />
              {apiError}
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-5" noValidate>
            {/* Email/Phone */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Email or Phone Number
              </label>
              <input
                type="text"
                autoComplete="username"
                placeholder="email@example.com or +251911..."
                className={`w-full h-12 rounded-2xl border px-4 text-sm text-gray-900 placeholder:text-gray-400 bg-white shadow-sm transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-accent-400/30 focus:border-accent-500 hover:border-gray-300 ${errors.identifier ? 'border-red-400' : 'border-gray-200'}`}
                {...register('identifier')}
              />
              {errors.identifier && (
                <p className="text-xs text-red-600 mt-1.5">{errors.identifier.message}</p>
              )}
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-semibold text-gray-700">Password</label>
                <Link to="/auth/forgot-password" className="text-xs text-accent-600 hover:text-accent-700 font-semibold">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Your password"
                  className={`w-full h-12 rounded-2xl border px-4 pr-12 text-sm text-gray-900 placeholder:text-gray-400 bg-white shadow-sm transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-accent-400/30 focus:border-accent-500 hover:border-gray-300 ${errors.password ? 'border-red-400' : 'border-gray-200'}`}
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(v => !v)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-red-600 mt-1.5">{errors.password.message}</p>
              )}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={login.isPending}
              className="w-full h-12 rounded-2xl bg-accent-500 hover:bg-accent-600 active:bg-accent-700 text-white font-bold text-sm transition-all duration-150 shadow-sm hover:shadow-md disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {login.isPending ? (
                <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              ) : null}
              {login.isPending ? 'Signing in…' : 'Sign In'}
            </button>
          </form>

          {/* Divider */}
          <div className="flex items-center gap-3 my-6">
            <div className="flex-1 h-px bg-gray-200" />
            <span className="text-xs text-gray-400 font-medium">or</span>
            <div className="flex-1 h-px bg-gray-200" />
          </div>

          {/* Register link */}
          <div className="text-center">
            <p className="text-sm text-gray-500">
              Don't have an account?{' '}
              <Link to="/auth/register" className="text-accent-600 hover:text-accent-700 font-bold">
                Create one free →
              </Link>
            </p>
          </div>
        </div>

        {/* Footer */}
        <p className="text-xs text-gray-400 mt-12">
          © 2026 EthioMarket · Made in Ethiopia 🇪🇹
        </p>
      </div>
    </div>
  )
}
