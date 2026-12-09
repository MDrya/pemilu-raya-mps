import { motion } from 'motion/react'
import { activeStage, ELECTION, TIMELINE } from '../../config/election'
import type { ElectionStatus } from '../../lib/types'
import { DESKTOP_QUERY, useMediaQuery } from '../../lib/useMediaQuery'
import { theme } from '../circus/theme'
import { CheckIcon } from '../icons'
import SectionHeading from './SectionHeading'

type StageState = 'done' | 'active' | 'upcoming'

// The four card-suit chairs from the schedule post, cycled across the stages.
const CHAIRS = ['kursi-club', 'kursi-diamond', 'kursi-hearts', 'kursi-spade']

function StageChair({ index, state, size }: { index: number; state: StageState; size: 'lg' | 'sm' }) {
  const box = size === 'lg' ? 'h-32 w-24' : 'h-16 w-12'
  return (
    <span className={`relative flex shrink-0 items-end justify-center ${box}`}>
      {state === 'active' && (
        <img
          src={theme('sunburst-gold')}
          alt=""
          aria-hidden
          className="absolute top-1/2 left-1/2 max-w-none -translate-x-1/2 -translate-y-1/2"
          style={{ width: size === 'lg' ? 170 : 84, animation: 'circus-spin 18s linear infinite' }}
        />
      )}
      <img
        src={theme(CHAIRS[index % CHAIRS.length])}
        alt=""
        aria-hidden
        className={`relative h-full object-contain transition-all duration-500 ${
          state === 'upcoming' ? 'opacity-40 grayscale' : 'drop-shadow-[0_8px_10px_rgb(0_0_0/0.45)]'
        }`}
        style={state === 'active' ? { animation: 'circus-bob 2.8s ease-in-out infinite' } : undefined}
      />
      {state === 'done' && (
        <span
          className={`absolute bottom-0 flex items-center justify-center rounded-full bg-[#e9b949] text-[#2a1238] ${
            size === 'lg' ? '-right-1 size-6 ring-2 ring-[#fff4dc]' : '-right-0.5 size-4 ring-[1.5px] ring-[#fff4dc]'
          }`}
        >
          <CheckIcon width={size === 'lg' ? 14 : 10} height={size === 'lg' ? 14 : 10} strokeWidth={3} />
        </span>
      )}
    </span>
  )
}

function StageText({ title, date, state }: { title: string; date: string; state: StageState }) {
  return (
    <>
      <p
        className={`font-sub text-lg leading-tight text-balance transition-colors duration-500 ${
          state === 'upcoming' ? 'text-muted' : 'text-ink'
        }`}
      >
        {title}
      </p>
      <p className="mt-0.5 text-sm text-muted">{date}</p>
      {state === 'active' && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="font-sub mt-2 inline-block rounded-full bg-[#e9b949] px-3 py-0.5 text-xs tracking-wider text-[#2a1238] uppercase"
        >
          Tahap saat ini
        </motion.p>
      )}
    </>
  )
}

export default function Timeline({ status }: { status: ElectionStatus }) {
  const isDesktop = useMediaQuery(DESKTOP_QUERY)
  const active = activeStage(status)
  const stateOf = (i: number): StageState => (i < active ? 'done' : i === active ? 'active' : 'upcoming')
  const last = TIMELINE.length - 1

  return (
    <section aria-labelledby="linimasa" className="scroll-mt-8 py-16 sm:py-20">
      <SectionHeading id="linimasa" eyebrow={ELECTION.period} title="Linimasa Pemilu" />

      {isDesktop ? (
        <ol className="relative grid" style={{ gridTemplateColumns: `repeat(${TIMELINE.length}, 1fr)` }}>
          {/* Gold rope between the chairs, filled up to the active stage. */}
          <div
            aria-hidden
            className="absolute top-[118px] h-1 rounded-full bg-white/20"
            style={{ left: `calc(100% / ${TIMELINE.length * 2})`, right: `calc(100% / ${TIMELINE.length * 2})` }}
          >
            <motion.div
              className="h-full rounded-full bg-[#e9b949]"
              initial={false}
              animate={{ width: `${(active / last) * 100}%` }}
              transition={{ type: 'spring', stiffness: 260, damping: 30 }}
            />
          </div>
          {TIMELINE.map((stage, i) => (
            <li
              key={stage.title}
              aria-current={i === active ? 'step' : undefined}
              className="relative flex flex-col items-center px-2 text-center"
            >
              <StageChair index={i} state={stateOf(i)} size="lg" />
              <div className="mt-5">
                <StageText {...stage} state={stateOf(i)} />
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <ol className="relative">
          {TIMELINE.map((stage, i) => (
            <li
              key={stage.title}
              aria-current={i === active ? 'step' : undefined}
              className="relative flex items-center gap-5 pb-6 last:pb-0"
            >
              {i < last && (
                <span
                  aria-hidden
                  className={`absolute top-16 bottom-0 left-[22px] w-1 rounded-full transition-colors duration-500 ${
                    i < active ? 'bg-[#e9b949]' : 'bg-white/20'
                  }`}
                />
              )}
              <StageChair index={i} state={stateOf(i)} size="sm" />
              <div>
                <StageText {...stage} state={stateOf(i)} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
