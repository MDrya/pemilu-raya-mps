import { motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { CheckIcon } from '../icons'
import { Confetti } from '../circus/Circus'
import { theme } from '../circus/theme'

// Short, so the booth is ready for the next voter quickly (35-minute voting window).
export const THANKS_SECONDS = 3

/** Without onDone (online voting) there is no countdown: the page just stays. */
export function ThanksScreen({ onDone }: { onDone?: () => void }) {
  const [left, setLeft] = useState(THANKS_SECONDS)
  // Held in a ref so parent re-renders (e.g. Realtime refreshes) don't restart the countdown.
  const onDoneRef = useRef(onDone)
  useEffect(() => {
    onDoneRef.current = onDone
  })

  const counting = onDone !== undefined
  useEffect(() => {
    if (!counting) return
    const tick = setInterval(() => setLeft((s) => s - 1), 1000)
    const done = setTimeout(() => onDoneRef.current?.(), THANKS_SECONDS * 1000)
    return () => {
      clearInterval(tick)
      clearTimeout(done)
    }
  }, [counting])

  return (
    <div
      role="status"
      className="relative flex min-h-svh flex-col items-center justify-center gap-8 overflow-hidden px-8 text-center text-[#fff4dc]"
      style={{
        backgroundImage: `radial-gradient(ellipse at 50% 40%, rgb(255 244 220 / 0.25), transparent 65%), url(${theme('curtain-fabric')})`,
        backgroundSize: 'auto, auto 100%',
      }}
    >
      <Confetti count={70} />
      <span aria-hidden className="relative flex items-center justify-center">
        <img
          src={theme('sunburst-gold')}
          alt=""
          width={700}
          height={712}
          className="absolute aspect-[700/712] h-auto w-72 max-w-none opacity-70"
          style={{ animation: 'circus-spin 14s linear infinite' }}
        />
        <motion.span
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 18 }}
          className="relative flex size-32 items-center justify-center rounded-full bg-[#e9b949] text-[#2a1238] ring-4 ring-[#fff4dc]"
        >
          <CheckIcon width={72} height={72} strokeWidth={2.5} />
        </motion.span>
      </span>
      <div className="relative">
        <h1 className="gold-text font-[Sandana] text-5xl sm:text-7xl">Suara Anda telah tercatat.</h1>
        <p className="font-sub mt-4 text-2xl text-[#fff4dc]/90 sm:text-3xl">Terima kasih telah memilih.</p>
      </div>
      <p className="relative text-lg text-[#fff4dc]/75 tabular-nums">
        {counting ? `Layar terkunci dalam ${Math.max(left, 0)} detik…` : 'Anda sudah keluar. Halaman ini boleh ditutup.'}
      </p>
    </div>
  )
}

export function ErrorScreen({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  return (
    <div role="alert" className="flex min-h-svh flex-col items-center justify-center gap-6 bg-red-50 px-8 text-center">
      <span aria-hidden className="flex size-24 items-center justify-center rounded-full bg-red-700 font-display text-6xl font-extrabold text-white">
        !
      </span>
      <h1 className="font-display text-4xl font-extrabold text-red-900 sm:text-5xl">Terjadi kendala</h1>
      <p className="max-w-2xl text-2xl text-red-900">{message}</p>
      <p className="max-w-2xl text-2xl font-semibold text-red-900">Silakan panggil panitia.</p>
      <button
        type="button"
        onClick={onDismiss}
        className="mt-6 min-h-14 rounded-2xl bg-white px-8 text-lg font-semibold text-red-900 ring-1 ring-red-300 hover:bg-red-100"
      >
        Muat ulang status bilik
      </button>
    </div>
  )
}
