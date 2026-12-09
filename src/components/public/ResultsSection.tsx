import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import type { RaceInfo } from '../../config/election'
import { groupByRace, hasKotakKosong, isKotakKosong, optionLabel } from '../../lib/candidates'
import { formatInt, formatPercent } from '../../lib/format'
import type { Candidate, PublicResult, PublicTurnout } from '../../lib/types'
import { EmptyBoxIcon } from '../icons'
import { OptionMark } from './CandidateDetails'
import { Confetti, Sparkles } from '../circus/Circus'
import { theme } from '../circus/theme'
import SectionHeading from './SectionHeading'

const ease = [0.16, 1, 0.3, 1] as const

// Dramatic reveal (voting closed while the page was open) vs. a quick count
// for visitors who arrive after closing. Every race counts at the same time.
const TIMING = {
  dramatic: { introMs: 2200, countMs: 7000 },
  quick: { introMs: 0, countMs: 1800 },
}

// Slow start, fast middle, slow finish: the last ballots build suspense.
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

/**
 * A random order in which to "count" the ballots, purely for the animation.
 * The database never stores the order votes were cast (that's part of ballot secrecy).
 */
function countingOrder(finalVotes: number[]) {
  const order = finalVotes.flatMap((votes, i) => Array<number>(votes).fill(i))
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return order
}

function useTallyAnimation(finalVotes: number[], countMs: number) {
  const total = finalVotes.reduce((s, v) => s + v, 0)
  // The count itself (numbers ticking, bars filling) plays even with "reduce motion"
  // on: it is the point of the reveal. Sliding/scaling is already disabled for those
  // users by <MotionConfig reducedMotion="user">.
  const skip = total === 0

  const [order] = useState(() => countingOrder(finalVotes))
  const [done, setDone] = useState(skip)
  const [counted, setCounted] = useState(skip ? total : 0)

  useEffect(() => {
    if (done) return
    let frame = 0
    let start: number | undefined
    const tick = (now: number) => {
      start ??= now
      const t = Math.min(1, (now - start) / countMs)
      setCounted(Math.round(easeInOutCubic(t) * total))
      if (t < 1) frame = requestAnimationFrame(tick)
      else setDone(true)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [done, countMs, total])

  const counts = finalVotes.map(() => 0)
  for (let i = 0; i < counted; i++) counts[order[i]]++

  return { done, counted, counts, total }
}

function Intro() {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, ease }}
      className="relative flex min-h-80 flex-col items-center justify-center gap-4 overflow-hidden rounded-3xl p-10 text-center ring-4 ring-[#e9b949]"
      style={{ backgroundImage: `url(${theme('curtain-fabric')})`, backgroundSize: 'auto 100%' }}
      role="status"
    >
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,rgb(255_244_220/0.25),transparent_65%)]" />
      <img
        src={theme('bell')}
        alt=""
        aria-hidden
        className="relative w-20 origin-top"
        style={{ animation: 'circus-ring 1.4s ease-in-out infinite' }}
      />
      <p className="gold-text relative font-display text-4xl sm:text-5xl">Pemungutan suara telah ditutup</p>
      <p className="font-sub relative flex items-center gap-2 text-xl text-[#fff4dc]">
        Suara sedang dihitung
        <span aria-hidden className="flex gap-1">
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="size-1.5 rounded-full bg-[#fff4dc]"
              animate={{ opacity: [0.2, 1, 0.2] }}
              transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
            />
          ))}
        </span>
      </p>
    </motion.div>
  )
}

/** Winner (or empty pedestal) under a spinning sunburst, with sparkles. */
function PedestalStage({ emblem }: { emblem: 'hat' | 'empty' }) {
  return (
    <div aria-hidden className="relative mx-auto flex w-56 shrink-0 flex-col items-center sm:w-64">
      <img
        src={theme('sunburst-gold')}
        alt=""
        className="absolute top-0 left-1/2 w-[130%] max-w-none -translate-x-1/2 -translate-y-[18%] opacity-70"
        style={{ animation: 'circus-spin 14s linear infinite' }}
      />
      <Sparkles
        spots={[
          { top: '-6%', left: '6%', size: 30, delay: 0, variant: 'a' },
          { top: '10%', left: '84%', size: 26, delay: 0.7, variant: 'b' },
          { top: '40%', left: '-4%', size: 22, delay: 1.3, variant: 'b' },
        ]}
      />
      {emblem === 'hat' ? (
        <img src={theme('hat')} alt="" className="relative z-10 -mb-4 w-32" style={{ animation: 'circus-bob 2.6s ease-in-out infinite' }} />
      ) : (
        <div className="h-16" />
      )}
      <img src={theme('pedestal')} alt="" className="relative w-full drop-shadow-[0_14px_18px_rgb(0_0_0/0.45)]" />
    </div>
  )
}

type OutcomeResult =
  | { kind: 'none' }
  | { kind: 'winner'; winner: Candidate; pct: number }
  | { kind: 'tie'; tied: Candidate[] }
  | { kind: 'kotak_kosong'; calon: Candidate; pct: number }

/**
 * Who won. With kotak kosong on the ballot, the single candidate must get MORE
 * than 50% of the votes; otherwise kotak kosong wins. Without it, most votes win.
 */
function decideOutcome(candidates: Candidate[], votes: number[]): OutcomeResult {
  const total = votes.reduce((s, v) => s + v, 0)
  if (total === 0) return { kind: 'none' }
  const pctOf = (i: number) => (votes[i] / total) * 100

  if (hasKotakKosong(candidates)) {
    const i = candidates.findIndex((c) => !isKotakKosong(c))
    if (i === -1) return { kind: 'none' }
    return votes[i] * 2 > total
      ? { kind: 'winner', winner: candidates[i], pct: pctOf(i) }
      : { kind: 'kotak_kosong', calon: candidates[i], pct: pctOf(i) }
  }

  const max = Math.max(...votes)
  const leaders = candidates.filter((_, i) => votes[i] === max)
  if (leaders.length > 1) return { kind: 'tie', tied: leaders }
  const i = votes.indexOf(max)
  return { kind: 'winner', winner: candidates[i], pct: pctOf(i) }
}

function Outcome({ outcome, threshold, race }: { outcome: OutcomeResult; threshold: boolean; race: RaceInfo }) {
  if (outcome.kind === 'none') {
    return <p className="circus-card rounded-3xl p-8 text-lg text-muted">Tidak ada suara yang tercatat.</p>
  }

  const reveal = {
    initial: { opacity: 0, y: 16, scale: 0.96 },
    animate: { opacity: 1, y: 0, scale: 1 },
    transition: { duration: 0.6, ease },
  }

  if (outcome.kind === 'tie') {
    return (
      <motion.div {...reveal} className="circus-marquee circus-light px-6 py-6 text-center sm:px-10">
        <p className="font-sub text-sm tracking-widest text-muted uppercase">Hasil akhir · {race.title}</p>
        <p className="mt-2 font-display text-5xl text-[#b8125f] sm:text-6xl">Hasil Imbang</p>
        <p className="mt-3 text-lg text-muted">
          {outcome.tied.map(optionLabel).join(' dan ')} memperoleh suara terbanyak yang sama.
        </p>
      </motion.div>
    )
  }

  if (outcome.kind === 'kotak_kosong') {
    return (
      <motion.div
        {...reveal}
        className="relative flex flex-col items-center gap-6 overflow-hidden rounded-3xl p-8 text-center text-[#fff4dc] ring-4 ring-[#e9b949] sm:flex-row sm:p-10 sm:text-left"
        style={{ backgroundImage: `url(${theme('bg-sunburst')})`, backgroundSize: 'cover', backgroundPosition: 'center' }}
      >
        <PedestalStage emblem="empty" />
        <div className="relative">
          <p className="font-sub text-sm tracking-widest text-[#f6d778] uppercase">Hasil akhir · {race.title}</p>
          <p className="gold-text mt-2 flex items-center justify-center gap-3 font-display text-5xl sm:justify-start sm:text-6xl">
            <EmptyBoxIcon className="size-[0.8em] shrink-0" />
            Kotak Kosong Menang
          </p>
          <p className="mt-3 max-w-xl text-lg text-[#fff4dc]/90">
            {outcome.calon.ketua_nama} memperoleh {formatPercent(outcome.pct)}% suara, tidak lebih dari 50%. Calon
            tunggal dinyatakan tidak terpilih.
          </p>
        </div>
      </motion.div>
    )
  }

  const { winner, pct } = outcome
  return (
    <motion.div
      {...reveal}
      className="relative flex flex-col items-center gap-6 overflow-hidden rounded-3xl p-8 text-center text-white ring-4 ring-[#e9b949] sm:flex-row sm:p-10 sm:text-left"
      style={{
        backgroundColor: winner.accent_color,
        backgroundImage: `radial-gradient(ellipse at 30% 30%, rgb(255 244 220 / 0.25), transparent 60%), url(${theme('curtain-fabric')})`,
        backgroundSize: 'auto, auto 100%',
        backgroundBlendMode: 'normal, soft-light',
      }}
    >
      <Confetti count={120} />
      <PedestalStage emblem="hat" />
      <div className="relative">
        <p className="font-sub flex items-center justify-center gap-2 text-sm tracking-widest text-[#f6d778] uppercase sm:justify-start">
          <img
            src={theme('bell')}
            alt=""
            aria-hidden
            className="w-7 origin-top"
            style={{ animation: 'circus-ring 1.6s ease-in-out 3' }}
          />
          {winner.wakil_nama ? 'Pasangan calon terpilih' : `${race.title} terpilih`}
        </p>
        <div className="mt-3 flex flex-wrap items-end justify-center gap-x-6 gap-y-2 sm:justify-start">
          <OptionMark candidate={winner} className="gold-text text-8xl leading-[0.85]" />
          <p className="font-display text-2xl leading-tight sm:text-4xl">
            {winner.ketua_nama}
            {winner.wakil_nama && (
              <>
                <br />
                <span className="text-white/85">&amp; {winner.wakil_nama}</span>
              </>
            )}
          </p>
        </div>
        {threshold && (
          <p className="mt-4 text-white/90">Memperoleh {formatPercent(pct)}% suara, melampaui batas 50%.</p>
        )}
      </div>
    </motion.div>
  )
}

/** One race: its verdict (or the running count) and a bar per option. */
function RaceTally({
  race,
  candidates,
  finalVotes,
  countMs,
  showTitle,
}: {
  race: RaceInfo
  candidates: Candidate[]
  finalVotes: number[]
  countMs: number
  /** Name the race above it (when there is more than one). */
  showTitle: boolean
}) {
  const { done, counted, counts, total } = useTallyAnimation(finalVotes, countMs)
  const threshold = hasKotakKosong(candidates)
  const outcome = decideOutcome(candidates, finalVotes)
  // Row tagged when the count finishes: the elected candidate, or kotak kosong.
  const winnerId =
    outcome.kind === 'winner'
      ? outcome.winner.id
      : outcome.kind === 'kotak_kosong'
        ? candidates.find(isKotakKosong)?.id
        : undefined
  const max = Math.max(0, ...counts)
  const leaders = max > 0 ? counts.flatMap((v, i) => (v === max ? [i] : [])) : []

  return (
    <div className="grid gap-6">
      {showTitle && (
        <h3 className="font-sub flex items-center justify-center gap-3 text-center text-xl tracking-[0.2em] text-[#f6d778] uppercase sm:text-2xl">
          <img src={theme('sparkle-b')} alt="" aria-hidden className="w-6" />
          {race.title}
          <img src={theme('sparkle-b')} alt="" aria-hidden className="w-6" />
        </h3>
      )}
      {done ? (
        <Outcome outcome={outcome} threshold={threshold} race={race} />
      ) : (
        <div className="circus-card rounded-3xl p-6 sm:p-8" role="status" aria-live="off">
          <p className="flex items-baseline justify-between gap-4">
            <span className="font-display text-2xl font-bold">Menghitung suara…</span>
            <span className="font-display text-xl font-bold tabular-nums">
              {formatInt(counted)} <span className="text-muted">/ {formatInt(total)}</span>
            </span>
          </p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-paper ring-1 ring-line">
            <div className="circus-stripes h-full rounded-full" style={{ width: `${total ? (counted / total) * 100 : 0}%` }} />
          </div>
        </div>
      )}

      <ol className="circus-marquee circus-light grid gap-5 px-4 py-4 sm:px-8 sm:py-6">
        {candidates.map((c, i) => {
          const votes = counts[i]
          // Share of the ballots counted so far; the bar grows toward its final share.
          const pct = counted > 0 ? (votes / counted) * 100 : 0
          const barWidth = total > 0 ? (votes / total) * 100 : 0
          const leading = !done && leaders.length === 1 && leaders[0] === i
          const isWinner = done && winnerId === c.id
          return (
            <li key={c.id}>
              <div className="mb-2 flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
                <div className="flex items-center gap-3">
                  <span
                    className="flex size-11 shrink-0 items-center justify-center rounded-xl text-lg text-white"
                    style={{ backgroundColor: c.accent_color }}
                  >
                    <OptionMark candidate={c} />
                  </span>
                  <span className="leading-tight">
                    <span className="block font-semibold">{c.ketua_nama}</span>
                    {c.wakil_nama && <span className="block text-sm text-muted">&amp; {c.wakil_nama}</span>}
                  </span>
                  {leading && (
                    <span className="rounded-full bg-paper px-2.5 py-0.5 text-xs font-semibold text-ink ring-1 ring-line">
                      Unggul
                    </span>
                  )}
                  {isWinner && (
                    <motion.span
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="rounded-full bg-[#e9b949] px-2.5 py-0.5 text-xs font-semibold text-[#2a1238]"
                    >
                      {isKotakKosong(c) ? 'Menang' : 'Terpilih'}
                    </motion.span>
                  )}
                </div>
                <p className="flex items-baseline gap-3 tabular-nums">
                  <span className="text-muted">{formatInt(votes)} suara</span>
                  <span className="font-display text-2xl font-bold sm:text-3xl">{formatPercent(pct)}%</span>
                </p>
              </div>
              <div
                className="relative h-5 overflow-hidden rounded-full bg-paper ring-1 ring-line"
                role="img"
                aria-label={`${optionLabel(c)}: ${formatInt(votes)} suara`}
              >
                <div className="h-full rounded-full" style={{ width: `${barWidth}%`, backgroundColor: c.accent_color }} />
                {/* The 50% mark: the calon tunggal must pass it to be elected. */}
                {threshold && (
                  <span aria-hidden className="absolute inset-y-0 left-1/2 border-l-2 border-dashed border-ink/50" />
                )}
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

export default function ResultsSection({
  candidates,
  results,
  turnout,
  dramatic,
  onReplay,
}: {
  candidates: Candidate[]
  results: PublicResult[]
  turnout: PublicTurnout
  /** Full build-up (intro + slow count). Otherwise a quick count. */
  dramatic: boolean
  onReplay: () => void
}) {
  const votesById = new Map(results.map((r) => [r.candidate_id, r.vote_count]))
  const races = groupByRace(candidates)
  const anyVotes = results.some((r) => r.vote_count > 0)
  const timing = dramatic ? TIMING.dramatic : TIMING.quick

  // intro (bell) -> counting (every race at once) -> done (replay button shows).
  const [phase, setPhase] = useState<'intro' | 'counting' | 'done'>(
    !anyVotes ? 'done' : timing.introMs > 0 ? 'intro' : 'counting',
  )
  useEffect(() => {
    if (phase === 'done') return
    const timer = setTimeout(
      () => setPhase(phase === 'intro' ? 'counting' : 'done'),
      phase === 'intro' ? timing.introMs : timing.countMs,
    )
    return () => clearTimeout(timer)
  }, [phase, timing.introMs, timing.countMs])

  const turnoutPct = turnout.total_dpt > 0 ? (turnout.voted_count / turnout.total_dpt) * 100 : 0

  return (
    <section aria-labelledby="hasil" className="scroll-mt-8 py-16 sm:py-20">
      <SectionHeading
        id="hasil"
        eyebrow="Pemungutan suara ditutup"
        title="Hasil Penghitungan"
        aside={
          phase === 'done' &&
          anyVotes && (
            <button
              type="button"
              onClick={onReplay}
              className="font-sub rounded-full bg-[#e9b949] px-4 py-2 text-sm text-[#2a1238] shadow-md hover:bg-[#f6d778]"
            >
              ↻ Putar ulang penghitungan
            </button>
          )
        }
      />

      {/* The intro gives way immediately; the tallies fade in on their own. */}
      {phase === 'intro' ? (
        <Intro />
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease }}
          className="grid gap-12"
        >
          {races.map(({ race, candidates: options }) => (
            <RaceTally
              key={race.id}
              race={race}
              candidates={options}
              finalVotes={options.map((c) => votesById.get(c.id) ?? 0)}
              countMs={timing.countMs}
              showTitle={races.length > 1}
            />
          ))}

          <dl className="grid gap-4 sm:grid-cols-2">
            <div className="circus-card rounded-2xl p-6">
              <dt className="text-sm text-muted">{races.length > 1 ? 'Surat suara masuk' : 'Total suara'}</dt>
              <dd className="font-display text-4xl font-bold tabular-nums">{formatInt(turnout.voted_count)}</dd>
            </div>
            <div className="circus-card rounded-2xl p-6">
              <dt className="text-sm text-muted">Partisipasi akhir</dt>
              <dd className="font-display text-4xl font-bold tabular-nums">
                {formatPercent(turnoutPct)}%
                <span className="ml-2 font-sans text-base font-normal text-muted">
                  {formatInt(turnout.voted_count)} dari {formatInt(turnout.total_dpt)} pemilih
                </span>
              </dd>
            </div>
          </dl>
        </motion.div>
      )}
    </section>
  )
}
