import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { CurtainIntro, SparkleTrail, Sparkles, SpotlightBeams, StageFloor, Valance } from '../components/circus/Circus'
import { theme } from '../components/circus/theme'
import CandidatePanels from '../components/public/CandidatePanels'
import Hero from '../components/public/Hero'
import ResultsSection from '../components/public/ResultsSection'
import Timeline from '../components/public/Timeline'
import TurnoutSection from '../components/public/TurnoutSection'
import { usePublicData } from '../components/public/usePublicData'
import Button, { Spinner } from '../components/ui/Button'
import { CANDIDATES, ELECTION } from '../config/election'
import { candidatesHeading } from '../lib/candidates'
import { isSupabaseConfigured } from '../lib/supabase'
import type { PublicData } from '../lib/types'
import MockControls from '../mocks/MockControls'
import { useMockPublicData } from '../mocks/useMockPublicData'

// Twinkling stars scattered down the whole page, mostly along the sides and in
// the gaps between sections. Deterministic, so they don't jump between renders.
const PAGE_SPARKLES = Array.from({ length: 34 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1
  const side = i % 3 // 0 = left edge, 1 = right edge, 2 = anywhere
  const left = side === 0 ? 1 + r(1) * 11 : side === 1 ? 86 + r(1) * 11 : 14 + r(1) * 72
  return {
    top: `${12 + (i / 34) * 84 + r(2) * 2}%`,
    left: `${left}%`,
    size: 14 + Math.round(r(3) * (side === 2 ? 18 : 30)),
    delay: Math.round(r(4) * 30) / 10,
    variant: (r(5) > 0.5 ? 'a' : 'b') as 'a' | 'b',
  }
})

const scrollToResults = () =>
  document.getElementById('hasil')?.scrollIntoView({ behavior: 'smooth', block: 'start' })

function PublicView({ data, extra }: { data: PublicData; extra?: ReactNode }) {
  const { candidates, turnout, results, error, live, refresh } = data
  const status = turnout?.status ?? null
  const showResults = status === 'ditutup' && results.length > 0 && candidates

  useEffect(() => {
    document.title = ELECTION.name
  }, [])

  // Voting closing while the page is open gets the full build-up; visitors who
  // arrive later get a quick count (and can replay the full one).
  const [reveal, setReveal] = useState({ key: 0, dramatic: false })
  const [lastStatus, setLastStatus] = useState(status)
  if (status !== lastStatus) {
    setLastStatus(status)
    if (lastStatus === 'dibuka' && status === 'ditutup') setReveal((r) => ({ key: r.key + 1, dramatic: true }))
  }
  const replay = () => {
    setReveal((r) => ({ key: r.key + 1, dramatic: true }))
    scrollToResults()
  }

  // ...and bring the results into view when that happens.
  const previousStatus = useRef(status)
  useEffect(() => {
    if (previousStatus.current === 'dibuka' && status === 'ditutup') scrollToResults()
    previousStatus.current = status
  }, [status])

  const nav = [
    { href: '#linimasa', label: 'Linimasa' },
    showResults ? { href: '#hasil', label: 'Hasil' } : { href: '#partisipasi', label: 'Partisipasi' },
    { href: '#paslon', label: candidatesHeading(candidates ?? CANDIDATES) },
  ]

  return (
    <div className="circus relative min-h-svh overflow-x-clip">
      <CurtainIntro />
      <SparkleTrail />
      <SpotlightBeams />
      <Valance />
      <Sparkles spots={PAGE_SPARKLES} />

      {/* Side drapes framing the stage (desktop). */}
      <img
        src={theme('drape-left')}
        alt=""
        aria-hidden
        className="pointer-events-none absolute top-0 left-0 z-10 hidden h-[900px] lg:block"
      />
      <img
        src={theme('drape-right')}
        alt=""
        aria-hidden
        className="pointer-events-none absolute top-0 right-0 z-10 hidden h-[900px] lg:block"
      />

      {/* Over the curtain's top band, below the valance; the hero marquee carries the name. */}
      <header className="absolute inset-x-0 top-[clamp(26px,5vw,76px)] z-30 flex justify-center px-4">
        <nav aria-label="Bagian halaman" className="hidden sm:block">
          <ul className="font-sub flex gap-6 rounded-full bg-[#0f1872]/70 px-6 py-2 text-base text-muted ring-1 ring-[#e9b949]/50 backdrop-blur-sm">
            {nav.map((item) => (
              <li key={item.href}>
                <a href={item.href} className="hover:text-ink">
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      {/* Above the curtain (z-20), so no content is ever hidden behind it. */}
      <main className="relative z-30 mx-auto max-w-6xl px-4 sm:px-6">
        <Hero status={status} candidates={candidates ?? CANDIDATES} totalDpt={turnout?.total_dpt ?? null} />

        {turnout && candidates ? (
          <>
            <Timeline status={turnout.status} />
            {showResults ? (
              <ResultsSection
                key={reveal.key}
                candidates={candidates}
                results={results}
                turnout={turnout}
                dramatic={reveal.dramatic}
                onReplay={replay}
              />
            ) : (
              <TurnoutSection turnout={turnout} live={live} />
            )}
            <CandidatePanels candidates={candidates} />
          </>
        ) : (
          <div className="flex flex-col items-center gap-4 py-24 text-center text-muted" role="status">
            {error ? (
              <>
                <p className="text-lg">Gagal memuat data pemilu. {error}</p>
                <Button variant="secondary" onClick={refresh}>
                  Coba lagi
                </Button>
              </>
            ) : (
              <>
                <Spinner className="size-8" />
                <p>Memuat data pemilu…</p>
              </>
            )}
          </div>
        )}
      </main>

      <div className="mt-8">
        <StageFloor />
      </div>
      <footer className="bg-[#2a0f2e]">
        <div className="font-sub mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-8 text-sm text-muted sm:px-6">
          <p>
            {ELECTION.name} · {ELECTION.motto}
          </p>
          <Link to="/login" className="font-medium hover:text-ink">
            Masuk staf
          </Link>
        </div>
      </footer>

      {extra}
    </div>
  )
}

function LivePublicPage() {
  return <PublicView data={usePublicData()} />
}

function MockPublicPage() {
  const { data, tie, controls } = useMockPublicData()
  return (
    <PublicView
      data={data}
      extra={<MockControls status={data.turnout!.status} tie={tie} controls={controls} />}
    />
  )
}

// Mock data when Supabase isn't configured, or in dev with ?mock in the URL.
const useMock =
  !isSupabaseConfigured || (import.meta.env.DEV && new URLSearchParams(window.location.search).has('mock'))

export default function PublicPage() {
  return useMock ? <MockPublicPage /> : <LivePublicPage />
}
