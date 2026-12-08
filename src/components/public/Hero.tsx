import { motion } from 'motion/react'
import { ELECTION } from '../../config/election'
import { hasKotakKosong, isKotakKosong } from '../../lib/candidates'
import { formatInt } from '../../lib/format'
import type { Candidate, ElectionStatus } from '../../lib/types'
import { MagicHat, Sparkles } from '../circus/Circus'
import { theme } from '../circus/theme'
import StatusBadge from '../StatusBadge'

const SPARKLES = [
  { top: '6%', left: '8%', size: 34, delay: 0, variant: 'a' as const },
  { top: '18%', left: '86%', size: 44, delay: 0.8, variant: 'b' as const },
  { top: '46%', left: '4%', size: 26, delay: 1.6, variant: 'b' as const },
  { top: '58%', left: '92%', size: 30, delay: 0.4, variant: 'a' as const },
  { top: '74%', left: '18%', size: 38, delay: 1.2, variant: 'a' as const },
  { top: '8%', left: '60%', size: 22, delay: 2, variant: 'b' as const },
]

export default function Hero({
  status,
  candidates,
  totalDpt,
}: {
  /** null while loading. */
  status: ElectionStatus | null
  candidates: Candidate[]
  totalDpt: number | null
}) {
  const facts = [
    hasKotakKosong(candidates)
      ? { value: candidates.filter((c) => !isKotakKosong(c)).length, label: 'Calon Tunggal' }
      : { value: candidates.length, label: candidates.some((c) => c.wakil_nama) ? 'Pasangan Calon' : 'Calon' },
    { value: totalDpt, label: 'Pemilih Terdaftar' },
    { value: ELECTION.boothCount, label: 'Bilik Suara' },
  ]

  return (
    <section aria-labelledby="hero-title" className="relative pt-16 pb-12 text-center sm:pt-24 sm:pb-16">
      {/* Spotlight sweeping across the stage. */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-10 left-1/2 h-[520px] w-[620px] -translate-x-1/2 opacity-50 mix-blend-screen"
        style={{
          background: 'radial-gradient(ellipse at 50% 0%, rgb(255 244 220 / 0.55), transparent 65%)',
          animation: 'circus-spotlight 9s ease-in-out infinite',
        }}
      />
      <Sparkles spots={SPARKLES} />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="relative"
      >
        <p className="font-sub text-sm tracking-[0.28em] text-[#f6d778] uppercase sm:text-base">{ELECTION.school}</p>
        <p className="font-sub mt-2 text-base tracking-[0.2em] uppercase opacity-90 sm:text-lg">{ELECTION.theme}</p>

        {/* Title on a marquee of bulbs. */}
        <div className="circus-marquee mx-auto mt-6 max-w-3xl px-4 py-5 sm:px-10 sm:py-8">
          <h1
            id="hero-title"
            className="font-display text-5xl leading-none text-balance text-[#b8125f] drop-shadow-[0_2px_0_rgb(154_106_18/0.6)] sm:text-7xl lg:text-8xl"
          >
            {ELECTION.title}
          </h1>
        </div>

        {/* Motto on the pink ribbon. */}
        <div
          className="relative -mt-3 inline-flex max-w-full items-center justify-center bg-[length:100%_100%] bg-no-repeat px-16 pt-4 pb-8 sm:px-24 sm:pt-5 sm:pb-9"
          style={{ backgroundImage: `url(${theme('ribbon')})` }}
        >
          <p className="font-display text-base leading-tight text-[#fff4dc] drop-shadow-[0_2px_2px_rgb(0_0_0/0.35)] sm:text-2xl">
            {ELECTION.motto}
          </p>
        </div>

        <p className="mx-auto mt-4 max-w-2xl text-lg text-pretty text-muted sm:text-xl">{ELECTION.tagline}</p>

        <div className="mt-6 flex h-12 justify-center">
          {status ? (
            <div className="circus-card inline-flex items-center rounded-full p-1.5">
              <StatusBadge status={status} />
            </div>
          ) : (
            <span className="inline-block h-11 w-56 animate-pulse rounded-full bg-white/20" aria-label="Memuat status" />
          )}
        </div>
      </motion.div>

      {/* Hat in the middle, balls on either side. */}
      <div className="relative mt-8 flex items-end justify-center gap-6 sm:gap-16">
        <img
          src={theme('bola-tumpuk')}
          alt=""
          aria-hidden
          className="w-16 sm:w-24"
          style={{ animation: 'circus-bob 4s ease-in-out infinite' }}
        />
        <MagicHat />
        <img
          src={theme('bola1')}
          alt=""
          aria-hidden
          className="w-14 sm:w-20"
          style={{ animation: 'circus-bob 3.4s ease-in-out 0.6s infinite' }}
        />
      </div>

      {/* Facts as three tickets. */}
      <dl className="relative mx-auto mt-8 grid max-w-3xl grid-cols-3 gap-2 sm:gap-4">
        {facts.map((fact, i) => (
          <div
            key={fact.label}
            className="circus-card rounded-2xl px-2 py-4 sm:px-4"
            style={{ transform: `rotate(${(i - 1) * 2}deg)` }}
          >
            <dt className="font-sub text-[11px] tracking-wider text-muted uppercase sm:text-sm">{fact.label}</dt>
            <dd className="font-display mt-1 text-3xl text-[#b8125f] tabular-nums sm:text-5xl">
              {fact.value === null ? '—' : formatInt(fact.value)}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
