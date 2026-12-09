import { useEffect, useRef } from 'react'
import type { RaceInfo } from '../../config/election'
import { isKotakKosong, optionLabel, optionNames } from '../../lib/candidates'
import type { Candidate } from '../../lib/types'
import { Spinner } from '../ui/Button'
import { theme } from '../circus/theme'

export interface Pick {
  race: RaceInfo
  candidate: Candidate
}

// Shows every choice (one per race) once more before they are recorded together.
export default function ConfirmVote({
  picks,
  submitting,
  onBack,
  onConfirm,
}: {
  picks: Pick[]
  submitting: boolean
  onBack: () => void
  onConfirm: () => void
}) {
  const single = picks.length === 1
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby="konfirmasi-judul"
      onCancel={(e) => {
        e.preventDefault()
        if (!submitting) onBack()
      }}
      className="circus-panel m-auto w-[min(40rem,calc(100vw-2rem))] overflow-hidden rounded-3xl p-0 text-ink backdrop:bg-[#0f1872]/75"
    >
      <div className="flex h-3">
        {picks.map(({ race, candidate }) => (
          <div key={race.id} className="flex-1" style={{ backgroundColor: candidate.accent_color }} />
        ))}
      </div>
      <div className="p-8 sm:p-10">
        <h2 id="konfirmasi-judul" className="font-sub flex items-center gap-2 text-lg tracking-widest text-[#b8125f] uppercase">
          <img src={theme('sparkle-b')} alt="" aria-hidden className="w-5" />
          Konfirmasi pilihan
        </h2>
        {single ? (
          <p className="mt-4 font-display text-3xl leading-snug font-bold sm:text-4xl">
            Anda memilih <span style={{ color: picks[0].candidate.accent_color }}>{optionLabel(picks[0].candidate)}</span>
            {isKotakKosong(picks[0].candidate) ? '.' : `: ${optionNames(picks[0].candidate)}.`}
          </p>
        ) : (
          <dl className="mt-4 grid gap-4">
            {picks.map(({ race, candidate }) => (
              <div key={race.id} className="rounded-2xl bg-white/70 p-4 ring-1 ring-[#ead9b8]">
                <dt className="text-base font-semibold tracking-widest text-muted uppercase">{race.title}</dt>
                <dd className="mt-1 font-display text-2xl leading-snug font-bold sm:text-3xl">
                  <span style={{ color: candidate.accent_color }}>{optionLabel(candidate)}</span>
                  {isKotakKosong(candidate) ? '' : `: ${optionNames(candidate)}`}
                </dd>
              </div>
            ))}
          </dl>
        )}
        <p className="mt-4 text-xl text-muted">
          {single ? 'Pilihan tidak dapat diubah.' : 'Kedua pilihan dicatat bersamaan dan tidak dapat diubah.'}
        </p>

        <div className="mt-10 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            disabled={submitting}
            onClick={onBack}
            className="min-h-16 rounded-2xl bg-white text-xl font-semibold ring-2 ring-[#ead9b8] hover:bg-[#fff8e8] disabled:opacity-50"
          >
            Kembali
          </button>
          <button
            type="button"
            disabled={submitting}
            aria-busy={submitting || undefined}
            onClick={onConfirm}
            className="inline-flex min-h-16 items-center justify-center gap-3 rounded-2xl bg-[#b8125f] text-xl font-semibold text-[#fff4dc] shadow-md ring-2 ring-[#e9b949] hover:bg-[#9c0f50] disabled:cursor-wait disabled:opacity-80"
          >
            {submitting ? (
              <>
                <Spinner className="size-6" /> Mencatat…
              </>
            ) : (
              'Ya, Saya Yakin'
            )}
          </button>
        </div>
      </div>
    </dialog>
  )
}
