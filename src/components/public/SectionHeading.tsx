import type { ReactNode } from 'react'
import { theme } from '../circus/theme'

// Section title on the pink ribbon from the PEMIRA graphics, centered like the posts.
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
  return (
    <div className="mb-8 flex flex-col items-center text-center sm:mb-10">
      <p className="font-sub mb-1 text-sm tracking-[0.25em] text-[#f6d778] uppercase">{eyebrow}</p>
      {/* The ribbon stretches to fit the title; its band sits slightly above center. */}
      <div
        className="inline-flex max-w-full min-w-72 items-center justify-center bg-[length:100%_100%] bg-no-repeat px-16 pt-4 pb-8 sm:min-w-96 sm:px-24 sm:pt-5 sm:pb-10"
        style={{ backgroundImage: `url(${theme('ribbon')})` }}
      >
        <h2
          id={id}
          className="font-display text-2xl leading-tight text-[#fff4dc] drop-shadow-[0_2px_2px_rgb(0_0_0/0.35)] sm:text-3xl"
        >
          {title}
        </h2>
      </div>
      {aside && <div className="mt-3">{aside}</div>}
    </div>
  )
}
