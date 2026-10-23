import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff, AlertCircle, ShoppingBag, Check } from 'lucide-react'
import { useRegister, useVerifyEmail } from '@/hooks/useAuth'
import { getApiError } from '@/lib/api'

const schema = z.object({
  firstName: z.string().min(1, 'Required').max(50),
  lastName:  z.string().min(1, 'Required').max(50),
  email:     z.string().email('Invalid email').optional().or(z.literal('')),
  phone:     z.string().regex(/^\+251[79]\d{8}$/, 'Format: +251911...').optional().or(z.literal('')),
  password:  z.string().min(8, 'Min 8 characters').regex(/[a-zA-Z]/).regex(/[0-9]/),
  confirm:   z.string(),
}).refine(d => d.email || d.phone, { message: 'Email or phone required', path: ['email'] })
 .refine(d => d.password === d.confirm,   { message: 'Passwords do not match', path: ['confirm'] })

type FormData = z.infer<typeof schema>

const PERKS = [
  'Post unlimited free ads',
  'Reach buyers in 50+ Ethiopian cities',
  'Real-time messaging with buyers',
  'Analytics on your listings',
]

export function RegisterPage() {
  const navigate    = useNavigate()
  const registerMut = useRegister()
  const verifyMut   = useVerifyEmail()

  const [step,      _setStep]  = useState<'form' | 'verify'>('form')
  const [userId,    setUserId] = useState('')
  const [email,     setEmail]  = useState('')
  const [showPw,    setShowPw] = useState(false)
  const [usePhone,  setPhone]  = useState(false)
  const [apiError,  setApiErr] = useState('')
  const [code,      setCode]   = useState('')

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema) })

  async function onSubmit(data: FormData) {
    setApiErr('')
    registerMut.mutate({
      firstName: data.firstName, lastName: data.lastName,
      email: data.email || undefined, phone: data.phone || undefined,
      password: data.password,
    }, {
      onSuccess: ({ userId: uid }) => {
        setUserId(uid); setEmail(data.email ?? '')
        navigate('/')   // dev: auto-activated
      },
      onError: err => setApiErr(getApiError(err).message),
    })
  }

  async function onVerify() {
    if (code.length !== 6) { setApiErr('Enter the 6-digit code'); return }
    setApiErr('')
    verifyMut.mutate({ userId, code }, {
      onSuccess: () => navigate('/'),
      onError:   err => setApiErr(getApiError(err).message),
    })
  }

  // ── Field component for consistent styling ──────────────────
  const Field = ({ name, label, type = 'text', placeholder, error, children }: {
    name: string; label: string; type?: string; placeholder?: string
    error?: string; children?: React.ReactNode
  }) => (
    <div>
      <label className="block text-sm font-semibold text-gray-700 mb-1.5">{label}</label>
      <div className="relative">
        <input
          type={type}
          placeholder={placeholder}
          className={`w-full h-11 rounded-xl border px-3.5 text-sm text-gray-900 placeholder:text-gray-400 bg-white shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-accent-400/30 focus:border-accent-500 hover:border-gray-300 ${error ? 'border-red-400' : 'border-gray-200'} ${children ? 'pr-11' : ''}`}
          {...register(name as keyof FormData)}
        />
        {children && (
          <div className="absolute right-3.5 top-1/2 -translate-y-1/2">{children}</div>
        )}
      </div>
      {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
    </div>
  )

  return (
    <div className="min-h-screen flex bg-white">

      {/* ── LEFT: Image with overlaid perks ─────────────────── */}
      <div className="hidden lg:flex flex-col w-2/5 xl:w-1/2 relative overflow-hidden">
        {/* Real photo — person working/selling */}
        <img
          src="https://images.unsplash.com/photo-1600880292203-757bb62b4baf?w=1200&h=1400&fit=crop&q=85"
          alt="Professional seller"
          className="absolute inset-0 w-full h-full object-cover"
        />
        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-brand-900/85 via-brand-900/60 to-brand-900/85" />

        <div className="relative flex flex-col h-full p-12 justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-accent-500 flex items-center justify-center shadow-lg">
              <ShoppingBag size={20} className="text-white" />
            </div>
            <span className="font-extrabold text-2xl text-white tracking-tight">
              Ethio<span className="text-accent-400">Market</span>
            </span>
          </Link>

          {/* Middle — headline */}
          <div>
            <p className="text-accent-400 text-xs font-bold uppercase tracking-widest mb-3">
              Start Selling Today
            </p>
            <h2 className="text-4xl font-extrabold text-white leading-tight tracking-tight mb-4">
              Your store.<br />Your prices.<br />Your buyers.
            </h2>
            <p className="text-gray-300 text-sm leading-relaxed mb-2">
              Create your free account and start reaching millions of buyers across Ethiopia in minutes.
            </p>
            <p className="text-gray-500 text-sm font-amharic">
              አሁን ይጀምሩ — በደቂቃዎች ውስጥ
            </p>
          </div>

          {/* Perks */}
          <div className="space-y-3">
            {PERKS.map(p => (
              <div key={p} className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full bg-accent-500/20 border border-accent-500/40 flex items-center justify-center shrink-0">
                  <Check size={12} className="text-accent-400" />
                </div>
                <p className="text-gray-300 text-sm">{p}</p>
              </div>
            ))}
          </div>

          {/* Bottom photos */}
          <div className="flex gap-2 mt-2">
            {[
              'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=200&h=120&fit=crop&q=75',
              'https://images.unsplash.com/photo-1573164713988-8665fc963095?w=200&h=120&fit=crop&q=75',
              'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?w=200&h=120&fit=crop&q=75',
            ].map((src, i) => (
              <div key={i} className="flex-1 h-16 rounded-xl overflow-hidden">
                <img src={src} alt="" className="w-full h-full object-cover opacity-70" />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── RIGHT: Form ──────────────────────────────────────── */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-10 bg-gray-50 overflow-y-auto">

        {/* Mobile logo */}
        <Link to="/" className="flex items-center gap-2 mb-6 lg:hidden">
          <div className="w-9 h-9 bg-accent-500 rounded-xl flex items-center justify-center shadow">
            <ShoppingBag size={18} className="text-white" />
          </div>
          <span className="font-extrabold text-xl text-gray-900">
            Ethio<span className="text-accent-500">Market</span>
          </span>
        </Link>

        <div className="w-full max-w-md">
          {/* Header */}
          <div className="mb-7">
            <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">
              {step === 'form' ? 'Create your account' : 'Verify your email'}
            </h1>
            <p className="text-gray-400 text-sm mt-1.5">
              {step === 'form' ? 'Join EthioMarket for free — no credit card needed' : `We sent a 6-digit code to ${email}`}
            </p>
          </div>

          {/* Error */}
          {apiError && (
            <div className="flex items-center gap-2.5 bg-red-50 border border-red-200 rounded-2xl px-4 py-3 mb-5 text-sm text-red-700">
              <AlertCircle size={15} className="shrink-0" />
              {apiError}
            </div>
          )}

          {step === 'form' ? (
            <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-4" noValidate>

              <div className="grid grid-cols-2 gap-3">
                <Field name="firstName" label="First Name" placeholder="Abebe"   error={errors.firstName?.message} />
                <Field name="lastName"  label="Last Name"  placeholder="Bekele"  error={errors.lastName?.message} />
              </div>

              {/* Email/Phone toggle */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-sm font-semibold text-gray-700">
                    {usePhone ? 'Phone Number' : 'Email Address'}
                    <span className="text-red-500 ml-1">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setPhone(v => !v)}
                    className="text-xs text-accent-600 hover:text-accent-700 font-semibold"
                  >
                    {usePhone ? '← Use email' : 'Use phone →'}
                  </button>
                </div>
                {usePhone ? (
                  <input
                    type="tel"
                    placeholder="+251911234567"
                    className={`w-full h-11 rounded-xl border px-3.5 text-sm text-gray-900 placeholder:text-gray-400 bg-white shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-accent-400/30 focus:border-accent-500 ${errors.phone ? 'border-red-400' : 'border-gray-200'}`}
                    {...register('phone')}
                  />
                ) : (
                  <input
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    className={`w-full h-11 rounded-xl border px-3.5 text-sm text-gray-900 placeholder:text-gray-400 bg-white shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-accent-400/30 focus:border-accent-500 ${errors.email ? 'border-red-400' : 'border-gray-200'}`}
                    {...register('email')}
                  />
                )}
                {(errors.email || errors.phone) && (
                  <p className="text-xs text-red-600 mt-1">{errors.email?.message ?? errors.phone?.message}</p>
                )}
              </div>

              {/* Password */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showPw ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Min 8 chars with letters and numbers"
                    className={`w-full h-11 rounded-xl border px-3.5 pr-11 text-sm text-gray-900 placeholder:text-gray-400 bg-white shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-accent-400/30 focus:border-accent-500 ${errors.password ? 'border-red-400' : 'border-gray-200'}`}
                    {...register('password')}
                  />
                  <button type="button" onClick={() => setShowPw(v => !v)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                    {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {errors.password && <p className="text-xs text-red-600 mt-1">{errors.password.message}</p>}
              </div>

              {/* Confirm */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Confirm Password <span className="text-red-500">*</span>
                </label>
                <input
                  type={showPw ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Repeat your password"
                  className={`w-full h-11 rounded-xl border px-3.5 text-sm text-gray-900 placeholder:text-gray-400 bg-white shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-accent-400/30 focus:border-accent-500 ${errors.confirm ? 'border-red-400' : 'border-gray-200'}`}
                  {...register('confirm')}
                />
                {errors.confirm && <p className="text-xs text-red-600 mt-1">{errors.confirm.message}</p>}
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={registerMut.isPending}
                className="w-full h-12 rounded-2xl bg-accent-500 hover:bg-accent-600 active:bg-accent-700 text-white font-bold text-sm transition-all shadow-sm hover:shadow-md disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-2"
              >
                {registerMut.isPending ? (
                  <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                ) : null}
                {registerMut.isPending ? 'Creating account…' : 'Create Free Account'}
              </button>

              <p className="text-xs text-gray-400 text-center pt-1">
                By registering you agree to our{' '}
                <Link to="#" className="text-accent-600 hover:underline">Terms of Service</Link>
              </p>
            </form>
          ) : (
            <div className="space-y-5">
              <p className="text-sm text-gray-600 bg-amber-50 border border-amber-200 rounded-2xl p-4">
                📧 Enter the 6-digit verification code sent to <strong>{email}</strong>
              </p>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="123456"
                value={code}
                onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="w-full h-16 rounded-2xl border border-gray-200 text-center text-3xl font-bold text-gray-900 tracking-[0.4em] bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-accent-400/30 focus:border-accent-500"
              />
              <button
                onClick={() => void onVerify()}
                disabled={verifyMut.isPending || code.length < 6}
                className="w-full h-12 rounded-2xl bg-accent-500 hover:bg-accent-600 text-white font-bold text-sm transition-all shadow-sm disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {verifyMut.isPending ? 'Verifying…' : 'Verify & Continue'}
              </button>
            </div>
          )}

          {/* Sign in link */}
          <div className="mt-6 pt-6 border-t border-gray-200 text-center">
            <p className="text-sm text-gray-500">
              Already have an account?{' '}
              <Link to="/auth/login" className="text-accent-600 hover:text-accent-700 font-bold">
                Sign in →
              </Link>
            </p>
          </div>
        </div>

        <p className="text-xs text-gray-400 mt-8">© 2026 EthioMarket · Ethiopia 🇪🇹</p>
      </div>
    </div>
  )
}
