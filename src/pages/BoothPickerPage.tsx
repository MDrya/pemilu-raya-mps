import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { ValanceStrip } from '../components/circus/Circus'
import Button from '../components/ui/Button'
import FullPageMessage from '../components/ui/FullPageMessage'
import { useAuth } from '../lib/auth'
import { errorMessage } from '../lib/errors'
import { getSupabase } from '../lib/supabase'
import type { Booth } from '../lib/types'

// Shown to a booth device after login: pick which booth this device is.
export default function BoothPickerPage() {
  const { signOut } = useAuth()
  const [booths, setBooths] = useState<Pick<Booth, 'id' | 'label'>[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getSupabase()
      .from('booths')
      .select('id, label')
      .order('id')
      .then(({ data, error }) => (error ? setError(errorMessage(error)) : setBooths(data)))
  }, [])

  if (error) return <FullPageMessage title="Gagal memuat bilik">{error}</FullPageMessage>
  if (!booths) return <FullPageMessage title="Memuat…" loading />

  return (
    <main className="circus-backdrop flex min-h-svh flex-col items-center justify-center gap-10 px-6 pt-20 pb-10 text-center">
      <ValanceStrip className="absolute inset-x-0 top-0" />
      <div>
        <h1 className="gold-text font-[Sandana] text-5xl">Perangkat ini adalah…</h1>
        <p className="font-sub mt-2 text-lg text-[#fff4dc]/85">Pilih nomor bilik untuk perangkat ini.</p>
      </div>
      <ul className="flex flex-wrap justify-center gap-8">
        {booths.map((booth) => (
          <li key={booth.id}>
            <Link
              to={`/bilik/${booth.id}`}
              className="circus-marquee flex h-40 w-56 items-center justify-center font-[Sandana] text-4xl text-[#b8125f] transition-transform hover:-rotate-2 hover:scale-105"
            >
              {booth.label}
            </Link>
          </li>
        ))}
      </ul>
      <Button variant="ghost" className="text-[#fff4dc] hover:bg-white/10 hover:text-white" onClick={signOut}>
        Keluar
      </Button>
    </main>
  )
}
