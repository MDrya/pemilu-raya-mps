import { motion } from 'motion/react'
import { formatInt, formatPercent } from '../../lib/format'
import type { PublicTurnout } from '../../lib/types'
import AnimatedNumber from '../AnimatedNumber'
import SectionHeading from './SectionHeading'

const NOTE = {
  belum_dibuka: 'Pemungutan suara belum dibuka. Angka partisipasi akan bergerak langsung begitu bilik dibuka.',
  dibuka: 'Hasil penghitungan akan diumumkan setelah pemungutan suara ditutup.',
  ditutup: 'Pemungutan suara telah ditutup. Ini adalah angka partisipasi akhir.',
}

function LiveIndicator({ live }: { live: boolean }) {
  if (!live) {
    return (
      <span className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1 text-sm font-semibold text-amber-800 ring-1 ring-amber-200">
        <span className="size-2 rounded-full bg-amber-500" />
        Menyambungkan ulang…
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-800 ring-1 ring-emerald-200">
      <span className="relative flex size-2">
        <span className="absolute inset-0 animate-ping rounded-full bg-emerald-500 opacity-60" />
        <span className="relative size-2 rounded-full bg-emerald-600" />
      </span>
      Langsung
    </span>
  )
}

export default function TurnoutSection({ turnout, live }: { turnout: PublicTurnout; live: boolean }) {
  const { total_dpt, voted_count, status } = turnout
  const percentage = total_dpt > 0 ? (voted_count / total_dpt) * 100 : 0

  return (
    <section aria-labelledby="partisipasi" className="scroll-mt-8 py-16 sm:py-20">
      <SectionHeading
        id="partisipasi"
        eyebrow={status === 'ditutup' ? 'Partisipasi akhir' : 'Partisipasi pemilih'}
        title="Suara yang Telah Masuk"
        aside={status === 'dibuka' && <LiveIndicator live={live} />}
      />

      {/* Centered sign: label, the count, the striped bar with its percentage, the note. */}
      <div className="circus-marquee circus-light mx-auto max-w-3xl px-6 py-8 text-center sm:px-14 sm:py-12">
        <p className="font-sub text-xs tracking-[0.3em] text-muted uppercase sm:text-sm">Suara masuk</p>
        <p aria-live="polite" className="mt-2 flex flex-wrap items-baseline justify-center gap-x-3 gap-y-1">
          <AnimatedNumber
            value={voted_count}
            format={formatInt}
            className="font-display text-7xl leading-none text-[#b8125f] tabular-nums sm:text-8xl"
          />
          <span className="font-display text-2xl text-muted sm:text-3xl">/ {formatInt(total_dpt)}</span>
        </p>
        <p className="mt-2 text-base text-muted sm:text-lg">pemilih telah menggunakan hak suaranya</p>

        <div className="mt-7 flex items-center gap-3 sm:gap-4">
          <div
            role="progressbar"
            aria-label="Persentase partisipasi pemilih"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(percentage)}
            className="h-6 flex-1 overflow-hidden rounded-full bg-[#fff8e8] ring-2 ring-[#e9b949]"
          >
            <motion.div
              className="circus-stripes h-full rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${percentage}%` }}
              transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>
          <p className="font-display min-w-[4.5ch] text-right text-3xl text-[#2337b3] tabular-nums sm:text-4xl">
            <AnimatedNumber value={percentage} format={formatPercent} />%
          </p>
        </div>

        <p className="mt-6 text-sm text-muted sm:text-base">{NOTE[status]}</p>
      </div>
    </section>
  )
}
