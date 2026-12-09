import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { CURTAIN_KEY, theme } from './theme'

// Decorative pieces for the "Greatest Ringmaster" theme. Images live in public/theme.


/** Red curtains that slide open over the page (with a shower of confetti), once per browser session. Click to skip. */
export function CurtainIntro() {
  const [phase, setPhase] = useState<'closed' | 'opening' | 'gone'>(() => {
    try {
      return sessionStorage.getItem(CURTAIN_KEY) ? 'gone' : 'closed'
    } catch {
      return 'gone'
    }
  })

  useEffect(() => {
    if (phase !== 'closed') return
    const open = setTimeout(() => setPhase('opening'), 900)
    return () => clearTimeout(open)
  }, [phase])

  // Confetti once the curtain starts opening (only when it actually played).
  const [played] = useState(phase === 'closed')
  const confetti = played && phase !== 'closed'

  useEffect(() => {
    if (phase !== 'opening') return
    try {
      sessionStorage.setItem(CURTAIN_KEY, '1')
    } catch {
      // Private mode: the curtain simply plays again next time.
    }
    const done = setTimeout(() => setPhase('gone'), 1700)
    return () => clearTimeout(done)
  }, [phase])

  const panel: CSSProperties = {
    backgroundImage: `url(${theme('curtain-fabric')})`,
    backgroundSize: 'auto 100%',
    animationDuration: '1.6s',
    animationTimingFunction: 'cubic-bezier(0.7, 0, 0.3, 1)',
    animationFillMode: 'forwards',
  }

  return (
    <>
      {confetti && <Confetti />}
      {phase !== 'gone' && (
        <div
          aria-hidden
          onClick={() => setPhase('opening')}
          className="fixed inset-0 z-[60] flex cursor-pointer overflow-hidden"
        >
          <div
            className="h-full w-1/2 shadow-[inset_-30px_0_40px_rgb(0_0_0/0.45)]"
            style={{ ...panel, animationName: phase === 'opening' ? 'circus-curtain-left' : 'none' }}
          />
          <div
            className="h-full w-1/2 shadow-[inset_30px_0_40px_rgb(0_0_0/0.45)]"
            style={{ ...panel, backgroundPosition: 'right', animationName: phase === 'opening' ? 'circus-curtain-right' : 'none' }}
          />
          <div
            className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 text-center transition-opacity duration-500"
            style={{ opacity: phase === 'opening' ? 0 : 1 }}
          >
            <p className="font-sub text-lg tracking-[0.3em] text-[#f6d778] uppercase">Pemira IMDI-ITB 2027</p>
            <p className="gold-text px-6 font-[Sandana] text-5xl sm:text-7xl">The Greatest Ringmaster</p>
            <p className="font-sub mt-4 text-sm text-[#fff4dc]/80">Ketuk untuk membuka tirai</p>
          </div>
        </div>
      )}
    </>
  )
}

const CONFETTI_COLORS = ['#b8125f', '#e9b949', '#fff4dc', '#2337b3', '#f6b8d2', '#f6d778', '#e23b7a']

/** A one-off shower of confetti and stars over the whole screen. */
export function Confetti({ count = 90 }: { count?: number }) {
  const [pieces] = useState(() =>
    Array.from({ length: count }, (_, i) => {
      const star = i % 9 === 0
      const round = !star && i % 4 === 0
      return {
        left: Math.random() * 100,
        w: star ? 18 + Math.random() * 14 : 7 + Math.random() * 7,
        h: star ? 0 : round ? 0 : 12 + Math.random() * 10,
        star,
        round,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        delay: Math.random() * 1.4,
        duration: 2.6 + Math.random() * 2.2,
        drift: Math.random() * 240 - 120,
        spin: Math.random() * 1080 - 540,
      }
    }),
  )
  const [done, setDone] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setDone(true), 5600)
    return () => clearTimeout(t)
  }, [])
  if (done) return null

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[65] overflow-hidden">
      {pieces.map((p, i) => {
        const style = {
          left: `${p.left}%`,
          width: p.w,
          height: p.star ? undefined : p.round ? p.w : p.h,
          backgroundColor: p.star ? undefined : p.color,
          '--drift': `${p.drift}px`,
          '--spin': `${p.spin}deg`,
          animation: `circus-confetti ${p.duration}s cubic-bezier(0.3, 0.5, 0.6, 1) ${p.delay}s both`,
        } as CSSProperties
        return p.star ? (
          <img key={i} src={theme(i % 2 ? 'sparkle-a' : 'sparkle-b')} alt="" className="absolute -top-10" style={style} />
        ) : (
          <span key={i} className={`absolute -top-6 ${p.round ? 'rounded-full' : 'rounded-[2px]'}`} style={style} />
        )
      })}
    </div>
  )
}

/** Little gold sparkles that trail the mouse pointer (mouse/trackpad only). */
export function SparkleTrail() {
  const layer = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!window.matchMedia('(pointer: fine)').matches) return
    const sources = [theme('sparkle-a'), theme('sparkle-b')]
    let last = 0
    let lastX = 0
    let lastY = 0
    let n = 0

    function move(e: PointerEvent) {
      const el = layer.current
      const now = performance.now()
      if (!el || now - last < 40 || Math.hypot(e.clientX - lastX, e.clientY - lastY) < 22) return
      if (el.childElementCount > 28) return
      last = now
      lastX = e.clientX
      lastY = e.clientY
      const size = 10 + Math.random() * 14
      const img = document.createElement('img')
      img.src = sources[n++ % 2]
      img.alt = ''
      img.className = 'circus-trail'
      img.style.cssText = `left:${e.clientX - size / 2}px;top:${e.clientY - size / 2}px;width:${size}px;--dx:${Math.round(Math.random() * 36 - 18)}px`
      img.addEventListener('animationend', () => img.remove())
      el.appendChild(img)
    }

    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [])

  return <div ref={layer} aria-hidden className="pointer-events-none fixed inset-0 z-[70] overflow-hidden" />
}

/**
 * The curtain across the top of the page: the full top of the curtain artwork
 * in one piece (band, center arch and both swags), with the scalloped valance
 * in front. Always the whole curtain, scaled to the screen width (max 1600px,
 * centered; on wider screens the side drapes fill the edges). Its height is
 * 0.45 × its width; .circus-hero keeps the page content clear of it.
 */
export function Valance() {
  return (
    <>
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-20 flex justify-center overflow-hidden">
        <img src={theme('curtain-top')} alt="" className="circus-curtain-top w-full max-w-[1600px]" />
      </div>
      {/* The scallop strip sits above the spotlight beams (z-25), hiding their lamps. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 z-[26] h-[clamp(22px,4.5vw,64px)]"
        style={{ backgroundImage: `url(${theme('valance')})`, backgroundSize: 'auto 100%', backgroundRepeat: 'repeat-x' }}
      />
    </>
  )
}

/**
 * The slowly turning gold sunburst. Position, size and opacity go in className
 * (on a wrapper that never animates); only the inner image spins. The image's
 * aspect ratio is fixed up front, so centering with translate(-50%) is right
 * even before it loads (iOS Safari otherwise keeps the pre-load offset).
 */
export function SpinningSunburst({
  className,
  style,
  seconds = 40,
}: {
  className: string
  style?: CSSProperties
  seconds?: number
}) {
  return (
    <span aria-hidden className={`pointer-events-none absolute block ${className}`} style={style}>
      <img
        src={theme('sunburst-gold')}
        alt=""
        width={700}
        height={712}
        className="block aspect-[700/712] h-auto w-full max-w-none"
        style={{ animation: `circus-spin ${seconds}s linear infinite` }}
      />
    </span>
  )
}

/** Just the scalloped valance strip, for staff screens that need the room. */
export function ValanceStrip({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none h-[clamp(22px,4.5vw,64px)] ${className}`}
      style={{ backgroundImage: `url(${theme('valance')})`, backgroundSize: 'auto 100%', backgroundRepeat: 'repeat-x' }}
    />
  )
}

interface SparkleSpec {
  top: string
  left: string
  size: number
  delay: number
  variant: 'a' | 'b'
}

/** Twinkling gold sparkles at fixed, hand-placed spots. */
export function Sparkles({ spots, className = '' }: { spots: SparkleSpec[]; className?: string }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 ${className}`}>
      {spots.map((s, i) => (
        <img
          key={i}
          src={theme(s.variant === 'a' ? 'sparkle-a' : 'sparkle-b')}
          alt=""
          className="absolute"
          style={{
            top: s.top,
            left: s.left,
            width: s.size,
            animation: `circus-twinkle ${2.4 + (i % 3) * 0.6}s ease-in-out ${s.delay}s infinite`,
          }}
        />
      ))}
    </div>
  )
}

const BURST_PIECES = ['sparkle-a', 'sparkle-b', 'bola3', 'sparkle-a', 'bola2', 'sparkle-b', 'sparkle-a', 'bola3', 'sparkle-b', 'sparkle-a']

/**
 * The magic hat: tap it and stars and balls burst out. A bobbing "Ketuk topinya!"
 * tag and a pulsing glow make it obvious it can be tapped; the tag goes away
 * after the first tap.
 */
export function MagicHat({ className = '' }: { className?: string }) {
  const [bursts, setBursts] = useState<{ id: number; pieces: { dx: number; dy: number; rot: number; img: string; size: number }[] }[]>([])
  const [tapped, setTapped] = useState(false)
  const nextId = useRef(0)

  function pop() {
    setTapped(true)
    const id = nextId.current++
    const pieces = BURST_PIECES.map((img, i) => {
      const angle = (-160 + (140 / (BURST_PIECES.length - 1)) * i + (Math.random() * 16 - 8)) * (Math.PI / 180)
      const dist = 120 + Math.random() * 120
      return {
        dx: Math.cos(angle) * dist,
        dy: Math.sin(angle) * dist,
        rot: Math.random() * 540 - 270,
        img,
        size: img.startsWith('bola') ? 26 + Math.random() * 14 : 30 + Math.random() * 22,
      }
    })
    setBursts((b) => [...b, { id, pieces }])
    setTimeout(() => setBursts((b) => b.filter((x) => x.id !== id)), 1300)
  }

  return (
    <div className={`relative ${className}`}>
      {!tapped && (
        <span aria-hidden className="pointer-events-none absolute -top-12 left-1/2 z-10 w-max -translate-x-1/2">
          <span className="flex flex-col items-center" style={{ animation: 'circus-hint 1.4s ease-in-out infinite' }}>
            <span className="font-sub flex items-center gap-1.5 rounded-full bg-[#e9b949] px-3.5 py-1 text-sm whitespace-nowrap sm:px-4 sm:py-1.5 sm:text-base text-[#2a1238] shadow-[0_6px_14px_rgb(0_0_0/0.35)] ring-2 ring-[#fff4dc]">
              <img src={theme('sparkle-b')} alt="" className="w-4" />
              Ketuk topinya!
            </span>
            <span className="-mt-px h-0 w-0 border-x-[8px] border-t-[9px] border-x-transparent border-t-[#e9b949]" />
          </span>
        </span>
      )}
      {/* Soft pulsing glow behind the hat. */}
      <span
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-1/2 size-56 -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          background: 'radial-gradient(circle, rgb(246 215 120 / 0.55), rgb(246 215 120 / 0.15) 45%, transparent 68%)',
          animation: 'circus-glow 2s ease-in-out infinite',
        }}
      />
      <button
        type="button"
        onClick={pop}
        aria-label="Topi pesulap — ketuk untuk kejutan"
        title="Ketuk aku!"
        className="group relative block cursor-pointer rounded-full focus-visible:outline-[#f6d778]"
      >
        <img
          src={theme('hat')}
          alt=""
          className="w-36 drop-shadow-[0_12px_18px_rgb(0_0_0/0.45)] transition-transform group-hover:-rotate-6 group-active:scale-90 sm:w-44"
          style={{ animation: 'circus-sway 3.5s ease-in-out infinite' }}
        />
      </button>
      {bursts.map((b) =>
        b.pieces.map((p, i) => (
          <img
            key={`${b.id}-${i}`}
            src={theme(p.img)}
            alt=""
            aria-hidden
            className="pointer-events-none absolute top-[30%] left-1/2"
            style={
              {
                width: p.size,
                marginLeft: -p.size / 2,
                '--dx': `${p.dx}px`,
                '--dy': `${p.dy}px`,
                '--rot': `${p.rot}deg`,
                animation: 'circus-burst 1.2s cubic-bezier(0.2, 0.8, 0.3, 1) forwards',
              } as CSSProperties
            }
          />
        )),
      )}
    </div>
  )
}

/** Wooden stage floor strip with striped skirt, tiled across the width. */
export function StageFloor() {
  return (
    <div
      aria-hidden
      className="h-24 w-full sm:h-32"
      style={{ backgroundImage: `url(${theme('stage-floor')})`, backgroundSize: 'auto 100%', backgroundRepeat: 'repeat-x', backgroundPosition: 'bottom' }}
    />
  )
}

const BEAMS = [
  { side: 'left-[7%]', color: '255 244 220', from: '-58deg', to: '-18deg', dur: '8s', delay: '0s' },
  { side: 'right-[7%]', color: '255 150 205', from: '58deg', to: '18deg', dur: '9.5s', delay: '-2.5s' },
]

/**
 * Two spotlight beams hanging from the top corners, their lamps hidden behind the
 * scalloped strip; in front of the curtain, behind the page content.
 */
export function SpotlightBeams() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-[25] h-[min(140vh,1300px)] overflow-hidden">
      {BEAMS.map((beam) => (
        <div
          key={beam.side}
          className={`absolute top-[0.5vw] ${beam.side} h-full w-[300px] origin-top opacity-55 mix-blend-screen blur-[5px] sm:w-[420px] sm:opacity-100`}
          style={
            {
              translate: beam.side.startsWith('left') ? '-50% 0' : '50% 0',
              '--from': beam.from,
              '--to': beam.to,
              animation: `circus-beam ${beam.dur} ease-in-out ${beam.delay} infinite alternate`,
            } as CSSProperties
          }
        >
          <div
            className="size-full"
            style={{
              clipPath: 'polygon(47% 0, 53% 0, 100% 100%, 0 100%)',
              background: `linear-gradient(to bottom, rgb(${beam.color} / 0.95), rgb(${beam.color} / 0.5) 35%, rgb(${beam.color} / 0.14) 70%, transparent)`,
            }}
          />
        </div>
      ))}
    </div>
  )
}
