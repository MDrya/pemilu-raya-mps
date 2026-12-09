import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { Sparkles, StageFloor, ValanceStrip } from '../components/circus/Circus'
import { theme } from '../components/circus/theme'
import Button from '../components/ui/Button'
import FullPageMessage from '../components/ui/FullPageMessage'
import { ELECTION } from '../config/election'
import { AREA_BY_ROLE, useAuth } from '../lib/auth'
import { isSupabaseConfigured } from '../lib/supabase'
import type { StaffRole } from '../lib/types'

/** Only follow ?next= when it points inside the role's own area. */
function destination(role: StaffRole, next: string | null) {
  const area = AREA_BY_ROLE[role]
  if (next && (next === area || next.startsWith(`${area}/`))) return next
  return area
}

const SPARKLES = [
  { top: '16%', left: '10%', size: 34, delay: 0, variant: 'a' as const },
  { top: '24%', left: '86%', size: 40, delay: 0.8, variant: 'b' as const },
  { top: '62%', left: '6%', size: 24, delay: 1.6, variant: 'b' as const },
  { top: '70%', left: '90%', size: 28, delay: 0.4, variant: 'a' as const },
  { top: '44%', left: '94%', size: 18, delay: 2, variant: 'a' as const },
  { top: '40%', left: '3%', size: 20, delay: 1.2, variant: 'b' as const },
]

const input =
  'mt-1.5 block w-full rounded-xl bg-white px-4 py-3 text-base ring-1 ring-line placeholder:text-muted/60 focus:ring-2 focus:ring-ink focus:outline-none'

export default function LoginPage() {
  const { auth, signIn, signOut } = useAuth()
  const [params] = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    document.title = `Masuk — ${ELECTION.name}`
  }, [])

  if (!isSupabaseConfigured) {
    return <FullPageMessage title="Supabase belum dikonfigurasi">Isi .env.local terlebih dahulu.</FullPageMessage>
  }
  if (auth.status === 'loading') return <FullPageMessage title="Memuat…" loading />

  if (auth.status === 'signed_in') {
    if (auth.role) return <Navigate to={destination(auth.role, params.get('next'))} replace />
    return (
      <FullPageMessage title={auth.roleError ? 'Gagal memeriksa akses' : 'Akun tidak memiliki akses'}>
        <p>
          {auth.roleError ?? (
            <>
              <strong className="text-ink">{auth.user.email}</strong> tidak terdaftar sebagai panitia atau bilik.
            </>
          )}
        </p>
        <Button variant="secondary" className="mt-4" onClick={signOut}>
          Keluar
        </Button>
      </FullPageMessage>
    )
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      await signIn(email.trim(), password)
      // Redirect happens once the role has loaded.
    } catch (e) {
      setError((e as Error).message)
      setSubmitting(false)
    }
  }

  return (
    <main className="circus-backdrop flex min-h-svh flex-col">
      <ValanceStrip />
      <Sparkles spots={SPARKLES} />
      <div className="relative flex flex-1 flex-col items-center justify-center px-4 py-10">
        <img
          src={theme('hat')}
          alt=""
          aria-hidden
          className="w-28 drop-shadow-[0_12px_18px_rgb(0_0_0/0.45)]"
          style={{ animation: 'circus-bob 4s ease-in-out infinite' }}
        />
        <p className="font-sub mt-4 text-sm tracking-[0.28em] text-[#f6d778] uppercase">{ELECTION.title}</p>
        <h1 className="gold-text mt-1 font-[Sandana] text-5xl">Masuk Staf</h1>
        <p className="font-sub mt-2 text-[#fff4dc]/85">Untuk panitia dan perangkat bilik suara.</p>

        <div className="circus-panel mt-8 w-full max-w-sm rounded-3xl p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="grid gap-4" noValidate>
            <label className="block text-sm font-medium">
              Email
              <input
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={input}
              />
            </label>
            <label className="block text-sm font-medium">
              Kata sandi
              <input
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={input}
              />
            </label>
            {error && (
              <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800 ring-1 ring-red-200">
                {error}
              </p>
            )}
            <Button
              type="submit"
              variant="circus"
              loading={submitting}
              disabled={!email || !password}
              className="mt-2 min-h-12 text-base"
            >
              Masuk
            </Button>
          </form>
        </div>

        <Link to="/" className="font-sub mt-8 inline-block text-[#fff4dc]/85 hover:text-white">
          ← Kembali ke halaman publik
        </Link>
      </div>
      <StageFloor />
    </main>
  )
}
