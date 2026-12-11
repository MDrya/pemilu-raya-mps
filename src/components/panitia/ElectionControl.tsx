import { useState } from 'react'
import { formatDateTime } from '../../lib/format'
import { callRpc } from '../../lib/rpc'
import type { Election, ElectionStatus } from '../../lib/types'
import StatusBadge from '../StatusBadge'
import Button from '../ui/Button'
import ConfirmDialog from '../ui/ConfirmDialog'
import { useToast } from '../ui/toast'

export default function ElectionControl({
  election,
  anyBoothOpen,
  onChanged,
}: {
  election: Election
  anyBoothOpen: boolean
  onChanged: () => void
}) {
  const notify = useToast()
  const [confirming, setConfirming] = useState<ElectionStatus | null>(null)
  const [pending, setPending] = useState(false)
  const [confirmingOnline, setConfirmingOnline] = useState(false)

  async function setOnline(open: boolean) {
    setPending(true)
    try {
      await callRpc('set_online_voting', { p_open: open })
      notify(open ? 'Pemungutan suara online dibuka.' : 'Pemungutan suara online ditutup.')
      setConfirmingOnline(false)
      onChanged()
    } catch (e) {
      notify((e as Error).message, 'error')
    } finally {
      setPending(false)
    }
  }

  async function apply(next: ElectionStatus) {
    setPending(true)
    try {
      await callRpc('set_election_status', { new_status: next })
      notify(next === 'dibuka' ? 'Pemungutan suara dibuka.' : 'Pemungutan suara ditutup. Hasil diumumkan.')
      setConfirming(null)
      onChanged()
    } catch (e) {
      notify((e as Error).message, 'error')
    } finally {
      setPending(false)
    }
  }

  return (
    <section
      aria-labelledby="kendali"
      className="flex flex-wrap items-center justify-between gap-6 circus-panel rounded-2xl p-5 sm:p-6"
    >
      <div className="grid gap-3">
        <h2 id="kendali" className="font-sub text-base tracking-widest text-[#b8125f] uppercase">
          Status pemungutan suara
        </h2>
        <StatusBadge status={election.status} />
        <p className="text-sm text-muted">
          {election.opened_at ? `Dibuka ${formatDateTime(election.opened_at)}` : 'Belum pernah dibuka'}
          {election.closed_at && ` · Ditutup ${formatDateTime(election.closed_at)}`}
        </p>
      </div>

      <div className="flex flex-col items-start gap-2 sm:items-end">
        {election.status === 'belum_dibuka' && (
          <Button className="min-h-12 px-6" onClick={() => setConfirming('dibuka')}>
            Buka Pemungutan Suara
          </Button>
        )}
        {election.status === 'dibuka' && (
          <>
            <Button
              variant="danger"
              className="min-h-12 px-6"
              disabled={anyBoothOpen}
              onClick={() => setConfirming('ditutup')}
            >
              Tutup Pemungutan Suara
            </Button>
            {anyBoothOpen && (
              <p className="text-sm text-amber-800">Masih ada bilik terbuka. Tunggu atau batalkan dulu.</p>
            )}
            <div className="mt-2 flex items-center gap-3 rounded-xl bg-white/70 px-3 py-2 ring-1 ring-line">
              <span className="text-sm">
                Online (akun ITB):{' '}
                <strong className={election.online_open ? 'text-emerald-700' : 'text-muted'}>
                  {election.online_open ? 'Dibuka' : 'Ditutup'}
                </strong>
              </span>
              <Button
                variant={election.online_open ? 'secondary' : 'circus'}
                className="min-h-10 px-4 text-sm"
                loading={pending && !confirming}
                onClick={() => (election.online_open ? setOnline(false) : setConfirmingOnline(true))}
              >
                {election.online_open ? 'Tutup Online' : 'Buka Online'}
              </Button>
            </div>
          </>
        )}
        {election.status === 'ditutup' && (
          <p className="max-w-xs text-sm text-muted sm:text-right">
            Pemungutan suara telah ditutup dan hasil sudah tampil di halaman publik.
          </p>
        )}
      </div>

      <ConfirmDialog
        open={confirming === 'dibuka'}
        title="Buka pemungutan suara?"
        confirmLabel="Ya, Buka"
        loading={pending}
        onConfirm={() => apply('dibuka')}
        onCancel={() => setConfirming(null)}
      >
        Panitia dapat mulai membuka bilik untuk pemilih. Angka partisipasi di halaman publik akan bergerak langsung.
      </ConfirmDialog>
      <ConfirmDialog
        open={confirmingOnline}
        title="Buka pemungutan suara online?"
        confirmLabel="Ya, Buka Online"
        loading={pending}
        onConfirm={() => setOnline(true)}
        onCancel={() => setConfirmingOnline(false)}
      >
        Pemilih di DPT dapat memilih lewat halaman /online dengan akun NIM@mahasiswa.itb.ac.id. Setiap pemilih tetap
        hanya satu suara, di bilik atau online.
      </ConfirmDialog>
      <ConfirmDialog
        open={confirming === 'ditutup'}
        title="Tutup pemungutan suara?"
        confirmLabel="Ya, Tutup & Umumkan"
        tone="danger"
        loading={pending}
        onConfirm={() => apply('ditutup')}
        onCancel={() => setConfirming(null)}
      >
        Hasil penghitungan langsung diumumkan di halaman publik.{' '}
        <strong className="text-ink">Pemungutan suara tidak dapat dibuka kembali.</strong>
      </ConfirmDialog>
    </section>
  )
}
