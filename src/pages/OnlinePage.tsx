import { AnimatePresence, motion } from 'motion/react'
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import BallotScreen from '../components/bilik/BallotScreen'
import ConfirmVote, { type Pick } from '../components/bilik/ConfirmVote'
import { ThanksScreen } from '../components/bilik/ResultScreens'
import { Sparkles, StageFloor, ValanceStrip } from '../components/circus/Circus'
import { theme } from '../components/circus/theme'
import Button from '../components/ui/Button'
import FullPageMessage from '../components/ui/FullPageMessage'
import { ELECTION, ONLINE } from '../config/election'
import { useAuth } from '../lib/auth'
import { groupByRace } from '../lib/candidates'
import { errorMessage } from '../lib/errors'
import { callRpc } from '../lib/rpc'
import { getSupabase, isSupabaseConfigured } from '../lib/supabase'
import type { Candidate, OnlineBallot } from '../lib/types'

const SPARKLES = [
  { top: '16%', left: '10%', size: 34, delay: 0, variant: 'a' as const },
  { top: '24%', left: '86%', size: 40, delay: 0.8, variant: 'b' as const },
  { top: '62%', left: '6%', size: 24, delay: 1.6, variant: 'b' as const },
  { top: '70%', left: '90%', size: 28, delay: 0.4, variant: 'a' as const },
]

const input =
  'mt-1.5 block w-full rounded-xl bg-white px-4 py-3 text-base ring-1 ring-line placeholder:text-muted/60 focus:ring-2 focus:ring-ink focus:outline-none'

const itbEmail = (nim: string) => `${nim}@${ONLINE.emailDomain}`

/** The circus stage every non-ballot screen of /online sits on. */
function Stage({
  title,
  subtitle,
  aside,
  children,
}: {
  title: string
  subtitle?: ReactNode
  /** Shown to the left of the card on wide screens, below it on phones. */
  aside?: ReactNode
  children: ReactNode
}) {
  const card = <div className="circus-panel w-full max-w-sm rounded-3xl p-6 text-left sm:p-8">{children}</div>
  return (
    <main className="circus-backdrop flex min-h-svh flex-col">
      <ValanceStrip />
      <Sparkles spots={SPARKLES} />
      <div className="relative flex flex-1 flex-col items-center justify-center px-4 py-10 text-center">
        <img
          src={theme('hat')}
          alt=""
          aria-hidden
          className="w-24 drop-shadow-[0_12px_18px_rgb(0_0_0/0.45)]"
          style={{ animation: 'circus-bob 4s ease-in-out infinite' }}
        />
        <p className="font-sub mt-4 text-sm tracking-[0.28em] text-[#f6d778] uppercase">{ELECTION.title}</p>
        <h1 className="gold-text mt-1 font-[Sandana] text-4xl text-balance sm:text-5xl">{title}</h1>
        {subtitle && <p className="font-sub mt-2 max-w-md text-[#fff4dc]/85">{subtitle}</p>}
        {aside ? (
          <div className="mt-8 grid w-full max-w-4xl items-start justify-items-center gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
            <div className="order-2 w-full lg:order-1">{aside}</div>
            <div className="order-1 flex w-full justify-center lg:order-2">{card}</div>
          </div>
        ) : (
          <div className="mt-8 flex w-full justify-center">{card}</div>
        )}
        <Link to="/" className="font-sub mt-8 inline-block text-[#fff4dc]/85 hover:text-white">
          ← Kembali ke halaman publik
        </Link>
      </div>
      <StageFloor />
    </main>
  )
}

function Alert({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800 ring-1 ring-red-200">
      {children}
    </p>
  )
}

const OUTLOOK_URL = 'https://outlook.office.com/mail/'

function OutlookButton({ className = '' }: { className?: string }) {
  return (
    <a
      href={OUTLOOK_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#0f6cbd] px-4 text-sm font-semibold text-white ring-2 ring-[#e9b949] hover:bg-[#115ea3] ${className}`}
    >
      Buka Outlook ITB <span aria-hidden>↗</span>
    </a>
  )
}

const OUTLOOK_APP = {
  open: 'ms-outlook://',
  ios: 'https://apps.apple.com/app/microsoft-outlook/id951937596',
  android: 'https://play.google.com/store/apps/details?id=com.microsoft.office.outlook',
}

/** Fallback when Outlook on the web shows an error: the Outlook phone app. */
function OutlookAppHint({ tone = 'light' }: { tone?: 'light' | 'dark' }) {
  const link = tone === 'dark' ? 'text-[#f6d778] underline underline-offset-2' : 'text-[#0f6cbd] underline underline-offset-2'
  return (
    <span className={`block text-xs leading-relaxed ${tone === 'dark' ? 'text-[#fff4dc]/80' : 'text-muted'}`}>
      Outlook web error? Pakai <strong>aplikasi Outlook</strong> di HP:{' '}
      <a href={OUTLOOK_APP.open} className={link}>
        buka aplikasi
      </a>
      {' · '}
      <a href={OUTLOOK_APP.ios} target="_blank" rel="noopener noreferrer" className={link}>
        App Store
      </a>
      {' · '}
      <a href={OUTLOOK_APP.android} target="_blank" rel="noopener noreferrer" className={link}>
        Google Play
      </a>
      . Masuk dengan akun NIM@{ONLINE.emailDomain}.
    </span>
  )
}

/** Step-by-step help next to the sign-in card; the current step is highlighted. */
function Guide({ codeSent }: { codeSent: boolean }) {
  const steps: { title: string; body: ReactNode; active: boolean }[] = [
    {
      title: 'Tulis NIM, tekan Kirim kode',
      body: <>NIM 8 digit Anda, mis. 17325022. Kode dikirim ke email ITB Anda.</>,
      active: !codeSent,
    },
    {
      title: 'Buka Outlook ITB',
      body: (
        <>
          <OutlookButton className="mt-2" />
          <span className="mt-2 block">
            Masuk dengan <strong>NIM@{ONLINE.emailDomain}</strong> dan kata sandi akun Microsoft ITB Anda.
          </span>
          <span className="mt-1.5 block">
            <OutlookAppHint tone="dark" />
          </span>
        </>
      ),
      active: codeSent,
    },
    {
      title: 'Cari email kodenya',
      body: (
        <>
          Subjek <strong>"Kode masuk PEMIRA IMDI 2027"</strong>. Tidak ada di Inbox? Cek tab <strong>Other</strong>{' '}
          dan folder <strong>Junk Email</strong>.
        </>
      ),
      active: codeSent,
    },
    {
      title: 'Kembali ke halaman ini, ketik kodenya',
      body: <>Tekan Masuk. Kode hanya berlaku sebentar; jika kedaluwarsa, tekan "Ganti NIM / kirim ulang".</>,
      active: codeSent,
    },
    {
      title: 'Pilih, lalu konfirmasi',
      body: <>Pilih Ketua Himpunan, lalu Senator, dan tekan "Ya, Saya Yakin". Anda otomatis keluar setelahnya.</>,
      active: false,
    },
  ]
  return (
    <section
      aria-labelledby="cara-memilih"
      id="panduan"
      className="mx-auto w-full max-w-sm scroll-mt-6 rounded-3xl bg-[#0b1260]/75 p-6 text-left text-[#fff4dc] ring-2 ring-[#e9b949]/70 backdrop-blur-sm sm:p-7 lg:max-w-none"
    >
      <h2 id="cara-memilih" className="gold-text font-[Sandana] text-3xl">
        Cara memilih online
      </h2>
      <ol className="mt-5 grid gap-4">
        {steps.map((step, i) => (
          <li key={step.title} className={`flex gap-3 transition-opacity ${step.active ? '' : 'opacity-75'}`}>
            <span
              aria-hidden
              className={`flex size-8 shrink-0 items-center justify-center rounded-full font-display text-base font-bold ${
                step.active ? 'bg-[#e9b949] text-[#2a1238] ring-2 ring-[#fff4dc]' : 'bg-white/10 text-[#f6d778] ring-1 ring-[#e9b949]/60'
              }`}
            >
              {i + 1}
            </span>
            <div className="min-w-0 pt-1 text-sm leading-relaxed">
              <p className={`font-semibold ${step.active ? 'text-[#f6d778]' : 'text-[#fff4dc]'}`}>{step.title}</p>
              <div className="text-[#fff4dc]/85">{step.body}</div>
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-5 rounded-xl bg-white/10 px-4 py-3 text-xs leading-relaxed text-[#fff4dc]/85">
        Satu NIM hanya satu suara, di bilik atau online. Pilihan Anda rahasia: sistem tidak mencatat siapa memilih apa.
        Kendala? Hubungi panitia.
      </p>
    </section>
  )
}

function SignIn() {
  const [nim, setNim] = useState('')
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [pending, setPending] = useState<'microsoft' | 'send' | 'verify' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const validNim = /^\d{8}$/.test(nim)

  async function microsoft() {
    setPending('microsoft')
    setError(null)
    const { error } = await getSupabase().auth.signInWithOAuth({
      provider: 'azure',
      options: {
        scopes: 'email',
        redirectTo: `${window.location.origin}/online`,
        // Straight to ITB's sign-in page, and always ask which account (shared phones).
        queryParams: { domain_hint: ONLINE.emailDomain, prompt: 'select_account' },
      },
    })
    if (error) {
      setError(errorMessage(error))
      setPending(null)
    }
  }

  async function sendCode(event: FormEvent) {
    event.preventDefault()
    if (!validNim) return
    setPending('send')
    setError(null)
    const email = itbEmail(nim)
    const { error } = await getSupabase().auth.signInWithOtp({ email, options: { shouldCreateUser: true } })
    setPending(null)
    if (error) setError(errorMessage(error))
    else setSentTo(email)
  }

  async function verify(event: FormEvent) {
    event.preventDefault()
    if (!sentTo) return
    setPending('verify')
    setError(null)
    const { error } = await getSupabase().auth.verifyOtp({ email: sentTo, token: code.trim(), type: 'email' })
    setPending(null)
    if (error) setError(errorMessage(error))
    // On success the session changes and the page moves on by itself.
  }

  return (
    <Stage
      aside={<Guide codeSent={sentTo !== null} />}
      title="Pemilihan Online"
      subtitle={`Masuk dengan akun ITB Anda (NIM@${ONLINE.emailDomain}). Satu akun, satu suara.`}
    >
      <div className="grid gap-5">
        {ONLINE.microsoft && (
          <Button
            variant="circus"
            className="min-h-12 text-base"
            loading={pending === 'microsoft'}
            disabled={pending !== null}
            onClick={microsoft}
          >
            Masuk dengan Microsoft ITB
          </Button>
        )}

        {ONLINE.microsoft && ONLINE.emailCode && (
          <p className="font-sub flex items-center gap-3 text-xs tracking-widest text-muted uppercase">
            <span className="h-px flex-1 bg-line" /> atau kode lewat email <span className="h-px flex-1 bg-line" />
          </p>
        )}

        {ONLINE.emailCode && !sentTo && (
          <form onSubmit={sendCode} className="grid gap-3" noValidate>
            <label className="block text-sm font-medium">
              NIM
              <input
                inputMode="numeric"
                autoComplete="username"
                maxLength={8}
                placeholder="mis. 17325022"
                value={nim}
                onChange={(e) => setNim(e.target.value.replace(/\D/g, ''))}
                className={input}
              />
            </label>
            <p className="text-xs text-muted">
              Kode dikirim ke <strong className="text-ink">{validNim ? itbEmail(nim) : `NIM@${ONLINE.emailDomain}`}</strong>{' '}
              (Outlook ITB). Cek juga folder Junk.
            </p>
            <Button
              type="submit"
              variant={ONLINE.microsoft ? 'secondary' : 'circus'}
              className="min-h-12"
              loading={pending === 'send'}
              disabled={!validNim || pending !== null}
            >
              Kirim kode
            </Button>
          </form>
        )}

        {ONLINE.emailCode && sentTo && (
          <form onSubmit={verify} className="grid gap-3" noValidate>
            <p className="text-sm">
              Kode dikirim ke <strong>{sentTo}</strong>. Buka email ITB Anda dan masukkan kodenya.
            </p>
            <OutlookButton />
            <OutlookAppHint />
            <label className="block text-sm font-medium">
              Kode
              <input
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={10}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                className={`${input} text-center font-display text-2xl tracking-[0.4em]`}
              />
            </label>
            <Button
              type="submit"
              variant="circus"
              className="min-h-12"
              loading={pending === 'verify'}
              disabled={code.length < 6 || pending !== null}
            >
              Masuk
            </Button>
            <button
              type="button"
              className="text-sm text-muted underline underline-offset-4 hover:text-ink"
              onClick={() => {
                setSentTo(null)
                setCode('')
                setError(null)
              }}
            >
              Ganti NIM / kirim ulang
            </button>
          </form>
        )}

        {error && <Alert>{error}</Alert>}
        <a href="#panduan" className="text-center text-sm text-[#b8125f] underline underline-offset-4 lg:hidden">
          Bingung? Lihat panduan langkah demi langkah ↓
        </a>
      </div>
    </Stage>
  )
}

function Ballot({
  candidates,
  onVoted,
  onFailed,
}: {
  candidates: Candidate[]
  onVoted: () => void
  /** Re-reads the voter's state, so the page can explain (already voted, online closed…). */
  onFailed: () => void
}) {
  const [picks, setPicks] = useState<Pick[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inFlight = useRef(false)
  const races = groupByRace(candidates)
  const step = Math.min(picks.length, Math.max(races.length - 1, 0))
  const complete = races.length > 0 && picks.length >= races.length

  async function castVote() {
    if (!complete || inFlight.current) return
    inFlight.current = true
    setSubmitting(true)
    try {
      await callRpc('cast_online_vote', { p_candidate_ids: picks.map((p) => p.candidate.id) })
      onVoted()
    } catch (e) {
      setError((e as Error).message)
      setPicks([])
      onFailed()
    } finally {
      setSubmitting(false)
      inFlight.current = false
    }
  }

  if (races.length === 0) return <FullPageMessage title="Belum ada calon" />

  return (
    <div className="circus-backdrop min-h-svh select-none">
      <ValanceStrip className="absolute inset-x-0 top-0 z-10" />
      {error && (
        <div className="fixed inset-x-4 top-20 z-30 mx-auto max-w-lg">
          <Alert>{error}</Alert>
        </div>
      )}
      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <BallotScreen
            label="Pemilihan Online"
            race={races[step].race}
            step={step}
            steps={races.length}
            candidates={races[step].candidates}
            disabled={submitting || complete}
            onChoose={(candidate) => setPicks([...picks, { race: races[picks.length].race, candidate }])}
            onBack={step > 0 ? () => setPicks((p) => p.slice(0, -1)) : undefined}
            backLabel={step > 0 ? `Kembali ke pilihan ${races[step - 1].race.title}` : undefined}
          />
        </motion.div>
      </AnimatePresence>
      {complete && (
        <ConfirmVote
          picks={picks}
          submitting={submitting}
          onBack={() => setPicks((p) => p.slice(0, -1))}
          onConfirm={castVote}
        />
      )}
    </div>
  )
}

export default function OnlinePage() {
  const { auth, signOut } = useAuth()
  const [ballot, setBallot] = useState<OnlineBallot | null>(null)
  const [candidates, setCandidates] = useState<Candidate[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [voted, setVoted] = useState(false)
  const userId = auth.status === 'signed_in' ? auth.user.id : null

  useEffect(() => {
    document.title = `Pemilihan Online — ${ELECTION.name}`
  }, [])

  const load = useCallback(async () => {
    const supabase = getSupabase()
    const [b, c] = await Promise.all([
      supabase.rpc('my_online_ballot').single(),
      supabase
        .from('candidates')
        .select('id, race, kind, nomor_urut, ketua_nama, wakil_nama, visi, misi, accent_color, photo_url')
        .order('nomor_urut'),
    ])
    const failed = b.error ?? c.error
    if (failed) {
      setLoadError(errorMessage(failed))
      return
    }
    setLoadError(null)
    setBallot(b.data as OnlineBallot)
    setCandidates(c.data as Candidate[])
  }, [])

  useEffect(() => {
    if (!userId) return
    // Fetch on sign-in; the state is set when the request returns.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load()
  }, [userId, load])

  if (voted) return <ThanksScreen />

  if (!isSupabaseConfigured) {
    return <FullPageMessage title="Supabase belum dikonfigurasi">Isi .env.local terlebih dahulu.</FullPageMessage>
  }
  if (auth.status === 'loading') return <FullPageMessage title="Memuat…" loading />
  if (auth.status === 'signed_out') return <SignIn />

  const signOutButton = (
    <Button variant="secondary" className="mt-5 w-full" onClick={signOut}>
      Keluar
    </Button>
  )

  if (loadError) {
    return (
      <Stage title="Gagal memuat">
        <Alert>{loadError}</Alert>
        <Button variant="circus" className="mt-4 w-full" onClick={load}>
          Coba lagi
        </Button>
        {signOutButton}
      </Stage>
    )
  }
  if (!ballot || !candidates) return <FullPageMessage title="Memeriksa data pemilih…" loading />

  const who = ballot.nama ? (
    <>
      <strong className="text-ink">{ballot.nama}</strong> ({ballot.nim})
    </>
  ) : (
    <strong className="text-ink">{auth.status === 'signed_in' ? auth.user.email : ''}</strong>
  )

  let message: ReactNode = null
  if (ballot.state === 'bukan_itb') {
    message = (
      <p>
        {who} bukan akun mahasiswa ITB. Masuk dengan alamat <strong>NIM@{ONLINE.emailDomain}</strong>.
      </p>
    )
  } else if (ballot.state === 'bukan_dpt') {
    message = <p>NIM {ballot.nim} tidak terdaftar di DPT {ELECTION.name}. Hubungi panitia jika ini keliru.</p>
  } else if (ballot.state === 'sudah') {
    message = <p>{who} sudah menggunakan hak suara. Terima kasih telah memilih!</p>
  } else if (ballot.state === 'di_bilik') {
    message = <p>{who} sedang tercatat di bilik suara. Selesaikan di bilik atau hubungi panitia.</p>
  } else if (ballot.election_status === 'belum_dibuka') {
    message = <p>Halo {who}. Pemungutan suara belum dibuka. Silakan kembali nanti.</p>
  } else if (ballot.election_status === 'ditutup') {
    message = <p>Pemungutan suara sudah ditutup. Hasilnya ada di halaman publik.</p>
  } else if (!ballot.online_open) {
    message = <p>Halo {who}. Pemungutan suara online sedang ditutup. Silakan memilih di bilik atau coba lagi nanti.</p>
  }

  if (message) {
    return (
      <Stage title="Pemilihan Online">
        <div className="text-[15px] leading-relaxed">{message}</div>
        {ballot.state === 'belum' && (
          <Button variant="circus" className="mt-5 w-full" onClick={load}>
            Periksa lagi
          </Button>
        )}
        {signOutButton}
      </Stage>
    )
  }

  return (
    <Ballot
      candidates={candidates}
      onFailed={load}
      onVoted={() => {
        setVoted(true)
        // Sign out right away so a shared phone is ready for the next person.
        void signOut()
      }}
    />
  )
}
