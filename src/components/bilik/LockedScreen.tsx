import { useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '../../lib/auth'
import type { ElectionStatus } from '../../lib/types'
import { Sparkles } from '../circus/Circus'
import { theme } from '../circus/theme'

const SPARKLES = [
  { top: '14%', left: '12%', size: 34, delay: 0, variant: 'a' as const },
  { top: '22%', left: '84%', size: 42, delay: 0.8, variant: 'b' as const },
  { top: '70%', left: '8%', size: 26, delay: 1.6, variant: 'b' as const },
  { top: '78%', left: '90%', size: 30, delay: 0.4, variant: 'a' as const },
  { top: '46%', left: '93%', size: 20, delay: 2, variant: 'a' as const },
  { top: '50%', left: '4%', size: 22, delay: 1.2, variant: 'b' as const },
]

const HOLD_MS = 2000

const NOTE: Record<ElectionStatus, string> = {
  belum_dibuka: 'Pemungutan suara belum dibuka.',
  dibuka: 'Silakan menunggu verifikasi panitia.',
  ditutup: 'Pemungutan suara telah ditutup. Terima kasih.',
}

// Staff-only menu, opened by holding the booth label for 2 seconds.
function StaffMenu({ onClose }: { onClose: () => void }) {
  const { signOut } = useAuth()
  const navigate = useNavigate()
  const item =
    'min-h-14 w-full rounded-2xl bg-white px-6 text-lg font-semibold ring-1 ring-line hover:bg-paper'

  return (
    <div role="dialog" aria-modal="true" aria-label="Menu panitia" className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-6">
      <div className="grid w-full max-w-sm gap-3 rounded-3xl bg-paper p-6 shadow-2xl">
        <p className="text-center text-sm font-semibold tracking-widest text-muted uppercase">Menu panitia</p>
        <button
          type="button"
          className={item}
          onClick={() => {
            if (document.fullscreenElement) document.exitFullscreen()
            else document.documentElement.requestFullscreen().catch(() => {})
            onClose()
          }}
        >
          Layar penuh
        </button>
        <button type="button" className={item} onClick={() => navigate('/bilik')}>
          Ganti nomor bilik
        </button>
        <button type="button" className={item} onClick={signOut}>
          Keluar
        </button>
        <button type="button" autoFocus className={`${item} bg-ink text-paper hover:bg-ink/85`} onClick={onClose}>
          Tutup
        </button>
      </div>
    </div>
  )
}

export default function LockedScreen({
  label,
  electionStatus,
  live,
}: {
  label: string
  electionStatus: ElectionStatus | null
  live: boolean
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const holdTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const startHold = () => {
    holdTimer.current = setTimeout(() => setMenuOpen(true), HOLD_MS)
  }
  const cancelHold = () => clearTimeout(holdTimer.current)

  return (
    <div className="relative flex min-h-svh flex-col items-center justify-center gap-8 px-8 text-center">
      <Sparkles spots={SPARKLES} />
      {/* Spotlight on the sign. */}
      <div
        aria-hidden
        className="pointer-events-none absolute top-0 left-1/2 h-[70vh] w-[min(720px,100vw)] -translate-x-1/2 opacity-50 mix-blend-screen"
        style={{
          background: 'radial-gradient(ellipse at 50% 0%, rgb(255 244 220 / 0.5), transparent 65%)',
          animation: 'circus-spotlight 9s ease-in-out infinite',
        }}
      />
      <img
        src={theme('hat')}
        alt=""
        aria-hidden
        className="relative w-32 drop-shadow-[0_12px_18px_rgb(0_0_0/0.45)] sm:w-40"
        style={{ animation: 'circus-bob 4s ease-in-out infinite' }}
      />
      {/* The booth name on a marquee of bulbs. Hold it 2 s for the staff menu. */}
      <div className="circus-marquee relative px-10 py-6 sm:px-14 sm:py-8">
        <h1
          onPointerDown={startHold}
          onPointerUp={cancelHold}
          onPointerLeave={cancelHold}
          onContextMenu={(e) => e.preventDefault()}
          className="font-[Sandana] text-7xl leading-none text-[#b8125f] drop-shadow-[0_2px_0_rgb(154_106_18/0.6)] sm:text-8xl"
        >
          {label}
        </h1>
      </div>
      <p className="font-sub relative max-w-xl text-2xl text-[#fff4dc] sm:text-3xl">
        {NOTE[electionStatus ?? 'dibuka']}
      </p>
      {!live && <p className="fixed bottom-6 text-sm text-[#fff4dc]/80">Menyambungkan ulang…</p>}
      {menuOpen && <StaffMenu onClose={() => setMenuOpen(false)} />}
    </div>
  )
}
