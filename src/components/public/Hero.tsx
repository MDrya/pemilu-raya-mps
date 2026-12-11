import { motion } from 'motion/react'
import { Link } from 'react-router'
import { useState, type CSSProperties } from 'react'
import { ELECTION } from '../../config/election'
import { hasKotakKosong, isKotakKosong } from '../../lib/candidates'
import { formatInt } from '../../lib/format'
import type { Candidate, ElectionStatus } from '../../lib/types'
import { MagicHat, Sparkles } from '../circus/Circus'
import { curtainWillPlay, theme } from '../circus/theme'
import StatusBadge from '../StatusBadge'

const SPARKLES = [
  { top: '6%', left: '8%', size: 34, delay: 0, variant: 'a' as const },
  { top: '18%', left: '86%', size: 44, delay: 0.8, variant: 'b' as const },
  { top: '46%', left: '4%', size: 26, delay: 1.6, variant: 'b' as const },
  { top: '58%', left: '92%', size: 30, delay: 0.4, variant: 'a' as const },
  { top: '74%', left: '18%', size: 38, delay: 1.2, variant: 'a' as const },
  { top: '8%', left: '60%', size: 22, delay: 2, variant: 'b' as const },
]

// The title split into words of letters, each letter numbered for its drop delay.
const TITLE_WORDS = ELECTION.title.split(' ').reduce<{ ch: string; i: number }[][]>((words, word) => {
  const start = words.flat().length
  return [...words, [...word].map((ch, j) => ({ ch, i: start + j }))]
}, [])

export default function Hero({
  status,
  candidates,
  totalDpt,
  onlineOpen = false,
}: {
  /** null while loading. */
  status: ElectionStatus | null
  candidates: Candidate[]
  totalDpt: number | null
  /** Online voting is open right now (voting open and the online switch on). */
  onlineOpen?: boolean
}) {
  // The show starts after the curtain opens (if it plays on this load).
  const [intro] = useState(() => (curtainWillPlay() ? 2.1 : 0.3))

  const facts = [
    hasKotakKosong(candidates)
      ? { value: candidates.filter((c) => !isKotakKosong(c)).length, label: 'Calon Tunggal' }
      : { value: candidates.length, label: candidates.some((c) => c.wakil_nama) ? 'Pasangan Calon' : 'Calon' },
    { value: totalDpt, label: 'Pemilih Terdaftar' },
    { value: ELECTION.boothCount, label: 'Bilik Suara' },
  ]

  return (
    <section aria-labelledby="hero-title" className="circus-hero relative pb-12 text-center sm:pb-16">
      <Sparkles spots={SPARKLES} />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="relative"
      >
        <p className="font-sub text-sm tracking-[0.28em] text-[#f6d778] uppercase sm:text-base">{ELECTION.school}</p>
        <p className="font-sub mt-2 text-base tracking-[0.2em] uppercase opacity-90 sm:text-lg">{ELECTION.theme}</p>

        {/* Title on a marquee of chasing bulbs; the letters tumble in, then a glint slides across. */}
        <div className="circus-marquee mx-auto mt-6 max-w-3xl px-4 py-5 sm:px-10 sm:py-8">
          <h1
            id="hero-title"
            aria-label={ELECTION.title}
            className="font-display text-5xl leading-none text-balance text-[#b8125f] drop-shadow-[0_2px_0_rgb(154_106_18/0.6)] sm:text-7xl lg:text-8xl"
          >
            {TITLE_WORDS.map((word, w) => (
              <span key={w}>
                {w > 0 && ' '}
                <span aria-hidden className="inline-block whitespace-nowrap">
                  {word.map(({ ch, i }) => (
                    <span
                      key={i}
                      className="circus-drop inline-block"
                      style={{ animationDelay: `${intro + i * 0.07}s`, '--r': `${(i % 2 ? 1 : -1) * (10 + ((i * 7) % 16))}deg` } as CSSProperties}
                    >
                      {ch}
                    </span>
                  ))}
                </span>
              </span>
            ))}
          </h1>
          <span aria-hidden className="circus-glint" style={{ animationDelay: `${intro + 1.6}s` }} />
        </div>

        {/* Motto on the pink ribbon. */}
        <div className="relative -mt-3">
          <p className="circus-ribbon font-display text-base text-[#fff4dc] drop-shadow-[0_1px_1px_rgb(0_0_0/0.35)] sm:text-[1.35rem]">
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
        {/* Always there until voting closes; /online explains when online voting isn't open yet. */}
        {status && status !== 'ditutup' && (
          <div className="mt-5 flex flex-col items-center gap-2">
            <Link
              to="/online"
              className="font-sub inline-flex min-h-13 items-center gap-2 rounded-full bg-[#b8125f] px-7 text-lg text-[#fff4dc] shadow-[0_10px_24px_-10px_rgb(0_0_0/0.6)] ring-2 ring-[#e9b949] transition hover:-translate-y-0.5 hover:bg-[#9c0f50]"
            >
              Pilih Online dengan Akun ITB <span aria-hidden>→</span>
            </Link>
            <p className="text-sm text-[#fff4dc]/80">
              {onlineOpen
                ? 'Masuk dengan NIM@mahasiswa.itb.ac.id. Satu akun, satu suara.'
                : 'Pemilihan online dibuka oleh panitia saat pemungutan suara berlangsung.'}
            </p>
          </div>
        )}
      </motion.div>

      {/* Hat in the middle, balls on either side. */}
      <div className="relative mt-16 flex items-end justify-center gap-6 sm:gap-16">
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
            className="circus-card circus-flip rounded-2xl px-2 py-4 sm:px-4"
            style={{ '--tilt': `${(i - 1) * 2}deg`, animationDelay: `${intro + 1.1 + i * 0.18}s` } as CSSProperties}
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
