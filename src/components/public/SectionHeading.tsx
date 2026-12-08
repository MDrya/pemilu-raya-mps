import { useInView } from 'motion/react'
import { useRef, type ReactNode } from 'react'
import { theme } from '../circus/theme'

// Section title on the pink ribbon from the PEMIRA graphics, centered like the posts.
// The ribbon unrolls from the middle when it scrolls into view.
export default function SectionHeading({
  id,
  eyebrow,
  title,
  aside,
}: {
  id: string
  eyebrow: string
  title: string
  aside?: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const shown = useInView(ref, { once: true, margin: '0px 0px -12% 0px' })

  return (
    <div ref={ref} data-shown={shown || undefined} className="relative mb-8 flex flex-col items-center text-center sm:mb-10">
      {/* A faint golden sunburst turning behind the ribbon. */}
      <img
        src={theme('sunburst-gold')}
        alt=""
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-1/2 w-56 max-w-none -translate-x-1/2 -translate-y-[58%] opacity-25 sm:w-72"
        style={{ animation: 'circus-spin 60s linear infinite' }}
      />
      <p className="font-sub circus-rise relative mb-1 text-sm tracking-[0.25em] text-[#f6d778] uppercase">{eyebrow}</p>
      <h2
        id={id}
        className="circus-ribbon circus-unfurl font-display relative text-lg text-[#fff4dc] drop-shadow-[0_1px_1px_rgb(0_0_0/0.35)] sm:text-[1.35rem]"
      >
        {title}
      </h2>
      {aside && <div className="relative mt-3">{aside}</div>}
    </div>
  )
}
