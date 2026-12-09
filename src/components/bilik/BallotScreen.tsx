import { motion } from 'motion/react'
import type { RaceInfo } from '../../config/election'
import { hasKotakKosong, isKotakKosong, optionLabel, optionNames } from '../../lib/candidates'
import type { CSSProperties } from 'react'
import type { Candidate } from '../../lib/types'
import { OptionMark } from '../public/CandidateDetails'
import { Sparkles } from '../circus/Circus'
import { theme } from '../circus/theme'

const SPARKLES = [
  { top: '4%', left: '62%', size: 26, delay: 0, variant: 'a' as const },
  { top: '9%', left: '90%', size: 20, delay: 1.1, variant: 'b' as const },
  { top: '92%', left: '78%', size: 24, delay: 0.6, variant: 'b' as const },
  { top: '90%', left: '40%', size: 18, delay: 1.8, variant: 'a' as const },
]

// One race of the ballot: one large card per option, no visi misi and no counts.
// Kotak kosong is shown with the same weight as the candidate. With several
// races the booth shows them one after another ("Langkah 1 dari 2").
export default function BallotScreen({
  label,
  race,
  step,
  steps,
  candidates,
  disabled,
  onChoose,
  onBack,
  backLabel,
}: {
  label: string
  race: RaceInfo
  /** 0-based position of this race on the ballot. */
  step: number
  steps: number
  candidates: Candidate[]
  disabled: boolean
  onChoose: (candidate: Candidate) => void
  /** Back to the previous race (not shown on the first one). */
  onBack?: () => void
  backLabel?: string
}) {
  return (
    <div className="relative flex min-h-svh flex-col px-6 pt-[calc(clamp(22px,4.5vw,64px)+1.25rem)] pb-8 sm:px-10">
      <Sparkles spots={SPARKLES} />
      <header className="relative mb-6 flex items-start justify-between gap-4">
        <div>
          {steps > 1 && (
            <p className="font-sub mb-3 inline-block rounded-full bg-[#e9b949] px-4 py-1 text-lg tracking-widest text-[#2a1238] uppercase shadow-md">
              Langkah {step + 1} dari {steps} · {race.title}
            </p>
          )}
          <h1 className="font-[Sandana] text-4xl leading-tight text-[#fff4dc] drop-shadow-[0_2px_0_rgb(0_0_0/0.35)] sm:text-5xl">
            {hasKotakKosong(candidates)
              ? `Pilih ${race.title}: calon atau kotak kosong.`
              : candidates.some((c) => c.wakil_nama)
                ? 'Silakan pilih pasangan calon.'
                : `Silakan pilih ${race.title}.`}
          </h1>
        </div>
        <p className="font-sub shrink-0 text-xl tracking-wider text-[#f6d778]">{label}</p>
      </header>

      {candidates.length === 0 && (
        <p className="m-auto text-2xl text-[#fff4dc]/85">Belum ada calon. Silakan panggil panitia.</p>
      )}
      <ul
        className="relative grid flex-1 grid-cols-1 gap-4 sm:gap-6 md:grid-cols-(--cols)"
        style={{ '--cols': `repeat(${Math.max(candidates.length, 1)}, minmax(0, 1fr))` } as CSSProperties}
      >
        {candidates.map((c, i) => {
          const kotakKosong = isKotakKosong(c)
          return (
            <motion.li
              key={c.id}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="flex"
            >
              <button
                type="button"
                disabled={disabled}
                onClick={() => onChoose(c)}
                aria-label={kotakKosong ? 'Pilih Kotak Kosong' : `Pilih ${optionLabel(c)}: ${optionNames(c)}`}
                className="relative flex min-h-56 w-full flex-col justify-between overflow-hidden rounded-3xl p-8 text-left text-white shadow-[0_18px_40px_-16px_rgb(0_0_0/0.6)] ring-4 ring-[#e9b949] transition-transform select-none focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-[#fff4dc] active:scale-[0.98] disabled:opacity-60"
                style={{
                  backgroundColor: c.accent_color,
                  backgroundImage: 'radial-gradient(ellipse at 25% 15%, rgb(255 244 220 / 0.22), transparent 60%)',
                }}
              >
                {/* The hat for a candidate, the empty pedestal for kotak kosong. */}
                <span aria-hidden className="pointer-events-none absolute top-6 right-6 w-32 sm:w-44">
                  <img
                    src={theme('sunburst-gold')}
                    alt=""
                    className="absolute top-1/2 left-1/2 w-[150%] max-w-none -translate-x-1/2 -translate-y-1/2 opacity-40"
                    style={{ animation: 'circus-spin 40s linear infinite' }}
                  />
                  <img
                    src={theme(kotakKosong ? 'pedestal' : 'hat')}
                    alt=""
                    className="relative drop-shadow-[0_10px_14px_rgb(0_0_0/0.4)]"
                    style={{ animation: 'circus-bob 4s ease-in-out infinite' }}
                  />
                </span>
                <span className="relative">
                  <span className="block text-base font-semibold tracking-widest text-white/75 uppercase">
                    {kotakKosong ? 'Pilihan' : c.wakil_nama ? 'Paslon' : 'Calon'}
                  </span>
                  <OptionMark candidate={c} className="block text-8xl leading-none sm:text-9xl" />
                </span>
                <span className="relative mt-8 grid gap-3">
                  {kotakKosong ? (
                    <span className="block font-display text-3xl leading-tight font-bold sm:text-4xl">Kotak Kosong</span>
                  ) : (
                    <>
                      <span>
                        <span className="block text-sm font-semibold tracking-widest text-white/75 uppercase">
                          {c.wakil_nama ? 'Ketua' : race.calonTitle}
                        </span>
                        <span className="block font-display text-2xl leading-tight font-bold sm:text-3xl">{c.ketua_nama}</span>
                      </span>
                      {c.wakil_nama && (
                        <span>
                          <span className="block text-sm font-semibold tracking-widest text-white/75 uppercase">Wakil</span>
                          <span className="block font-display text-2xl leading-tight font-bold sm:text-3xl">{c.wakil_nama}</span>
                        </span>
                      )}
                    </>
                  )}
                </span>
              </button>
            </motion.li>
          )
        })}
      </ul>

      {onBack && (
        <button
          type="button"
          disabled={disabled}
          onClick={onBack}
          className="font-sub relative mt-6 min-h-14 self-start rounded-full bg-[#fff4dc] px-7 text-lg text-[#2a1238] ring-2 ring-[#e9b949] hover:bg-white disabled:opacity-50"
        >
          ← {backLabel ?? 'Kembali'}
        </button>
      )}
    </div>
  )
}
