import { useEffect } from 'react'
import { Sparkles, StageFloor, ValanceStrip } from '../components/circus/Circus'
import { theme } from '../components/circus/theme'
import BoothMonitor from '../components/panitia/BoothMonitor'
import DemoTools from '../components/panitia/DemoTools'
import ElectionControl from '../components/panitia/ElectionControl'
import StatsPanel from '../components/panitia/StatsPanel'
import { usePanitiaData } from '../components/panitia/usePanitiaData'
import VoterDesk from '../components/panitia/VoterDesk'
import Button from '../components/ui/Button'
import FullPageMessage from '../components/ui/FullPageMessage'
import { ToastProvider } from '../components/ui/Toaster'
import { ELECTION } from '../config/election'
import { useAuth } from '../lib/auth'

// Gold sparkles down both edges of the control room, clear of the panels.
const PAGE_SPARKLES = Array.from({ length: 12 }, (_, i) => ({
  top: `${14 + i * 7}%`,
  left: i % 2 ? `${95 + (i % 3)}%` : `${1 + (i % 3)}%`,
  size: 16 + ((i * 7) % 14),
  delay: (i * 0.45) % 3,
  variant: (i % 3 ? 'a' : 'b') as 'a' | 'b',
}))

function Dashboard() {
  const { auth, signOut } = useAuth()
  const { election, booths, turnout, integrity, onlineCount, error, live, version, refresh } = usePanitiaData()

  useEffect(() => {
    document.title = `Panitia — ${ELECTION.name}`
  }, [])

  if (!election || !turnout) {
    return error ? (
      <FullPageMessage title="Gagal memuat data">
        <p>{error}</p>
        <Button className="mt-4" onClick={refresh}>
          Coba lagi
        </Button>
      </FullPageMessage>
    ) : (
      <FullPageMessage title="Memuat ruang kendali…" loading />
    )
  }

  return (
    <div className="circus-backdrop flex min-h-svh flex-col">
      <Sparkles spots={PAGE_SPARKLES} />

      {/* The ringmaster's box: curtain fabric, valance on top, gold trim below. */}
      <header
        className="relative border-b-4 border-[#e9b949] shadow-[0_10px_30px_rgb(0_0_0/0.4)]"
        style={{
          backgroundImage: `linear-gradient(rgb(42 15 46 / 0.55), rgb(42 15 46 / 0.75)), url(${theme('curtain-fabric')})`,
          backgroundSize: 'auto, auto 100%',
        }}
      >
        <ValanceStrip />
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 pt-3 pb-5 sm:px-6">
          <div className="flex items-center gap-4">
            <img
              src={theme('hat')}
              alt=""
              aria-hidden
              className="w-14 drop-shadow-[0_6px_8px_rgb(0_0_0/0.45)] sm:w-16"
              style={{ animation: 'circus-sway 3.5s ease-in-out infinite' }}
            />
            <div>
              <p className="font-sub text-sm tracking-[0.25em] text-[#f6d778] uppercase">{ELECTION.title}</p>
              <h1 className="gold-text font-[Sandana] text-3xl leading-tight sm:text-4xl">Ruang Kendali Panitia</h1>
            </div>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full bg-black/30 px-3 py-1 font-medium ${live ? 'text-emerald-300' : 'text-amber-300'}`}
              title={live ? 'Pembaruan langsung aktif' : 'Menyambungkan ulang…'}
            >
              <span aria-hidden className={`size-2 rounded-full ${live ? 'bg-emerald-400' : 'bg-amber-400'}`} />
              {live ? 'Langsung' : 'Menyambung…'}
            </span>
            <span className="hidden text-[#fff4dc]/85 sm:inline">
              {auth.status === 'signed_in' && auth.user.email}
            </span>
            <Button variant="secondary" onClick={signOut}>
              Keluar
            </Button>
          </div>
        </div>
      </header>

      {error && (
        <p role="alert" className="bg-red-50 px-4 py-2 text-center text-sm text-red-800">
          {error} Data mungkin tidak terbaru.
        </p>
      )}

      <main className="relative mx-auto grid w-full max-w-7xl flex-1 gap-6 px-4 py-8 sm:px-6">
        <ElectionControl
          election={election}
          anyBoothOpen={booths.some((b) => b.status === 'terbuka')}
          onChanged={refresh}
        />
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <VoterDesk booths={booths} electionStatus={election.status} version={version} onChanged={refresh} />
          <div className="grid gap-6">
            <BoothMonitor booths={booths} onChanged={refresh} />
            <StatsPanel turnout={turnout} integrity={integrity} onlineCount={onlineCount} />
            {/* Hidden on the real voting day (election.demo_tools = false). */}
            {election.demo_tools && (
              <DemoTools
                electionStatus={election.status}
                remainingVoters={
                  turnout.total_dpt - turnout.voted_count - booths.filter((b) => b.status === 'terbuka').length
                }
                onChanged={refresh}
              />
            )}
          </div>
        </div>
      </main>

      <StageFloor />
    </div>
  )
}

export default function PanitiaPage() {
  return (
    <ToastProvider>
      <Dashboard />
    </ToastProvider>
  )
}
