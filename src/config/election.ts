// Single place for editable election content: name, timeline, and candidate text.
// The database seed (supabase/seed.sql) is generated from the candidate text defined here.

import type { BoothStatus, Candidate, ElectionStatus, Race, VoterStatus } from '../lib/types'

export const ELECTION = {
  /** Full name, used in the document title and the database. */
  name: 'PEMIRA IMDI ITB 2027',
  /** Short name for the hero heading. */
  title: 'PEMIRA IMDI 2027',
  /** Line above the hero heading. */
  school: 'Ikatan Mahasiswa Desain Interior · ITB',
  tagline: 'Pemilihan Ketua Himpunan & Senator IMDI ITB.',
  /** Theme lines from the PEMIRA graphics. */
  theme: 'The Greatest Ringmaster',
  motto: 'Rewrite an IMDIllion Dreams',
  /** Shown above the timeline. */
  period: 'November – Desember 2026',
  boothCount: 3,
}

export const STATUS_LABEL: Record<ElectionStatus, string> = {
  belum_dibuka: 'Belum Dibuka',
  dibuka: 'Pemungutan Suara Berlangsung',
  ditutup: 'Pemungutan Suara Ditutup',
}

export const VOTER_STATUS_LABEL: Record<VoterStatus, string> = {
  belum: 'Belum Memilih',
  di_bilik: 'Di Bilik',
  sudah: 'Sudah Memilih',
}

export const BOOTH_STATUS_LABEL: Record<BoothStatus, string> = {
  terkunci: 'Terkunci',
  terbuka: 'Terbuka',
}

export interface TimelineStage {
  title: string
  /** Display text. */
  date: string
  /** First day of the stage (YYYY-MM-DD), used to highlight it before voting opens. */
  start: string
}

export const TIMELINE: TimelineStage[] = [
  { title: 'Sosialisasi', date: '14 November 2026', start: '2026-11-14' },
  { title: 'Open Berkas', date: '20–24 November 2026', start: '2026-11-20' },
  { title: 'FPT Cakahim', date: '27 November 2026', start: '2026-11-27' },
  { title: 'FPT Casenat', date: '30 November 2026', start: '2026-11-30' },
  { title: 'Hearing & Pemungutan Suara', date: '11 Desember 2026', start: '2026-12-11' },
  { title: 'Pengumuman Hasil', date: '11 Desember 2026', start: '2026-12-11' },
]

/** Index of the voting stage in TIMELINE. */
export const VOTING_STAGE = 4

/**
 * Which timeline stage to highlight. While voting is open or closed the election
 * status decides; before that, the latest stage whose start date has passed, up to
 * the voting stage (so on voting day it is highlighted before the polls open).
 */
export function activeStage(status: ElectionStatus, today = new Date()): number {
  if (status === 'dibuka') return VOTING_STAGE
  if (status === 'ditutup') return TIMELINE.length - 1
  const todayKey = today.toLocaleDateString('sv-SE') // YYYY-MM-DD in local time
  let active = 0
  TIMELINE.forEach((stage, i) => {
    if (i <= VOTING_STAGE && stage.start <= todayKey) active = i
  })
  return active
}

/**
 * Online voting with the student's ITB account (branch pemilu-online). The
 * address is always <NIM>@mahasiswa.itb.ac.id. Turn a sign-in method off here
 * if it is not set up in Supabase (see supabase/ONLINE_VOTING.md).
 */
export const ONLINE = {
  emailDomain: 'mahasiswa.itb.ac.id',
  /**
   * "Masuk dengan Microsoft": Supabase's Azure provider, limited to ITB's tenant.
   * Off: students can't register apps in ITB's tenant (portal says "You don't have
   * access"). Turn on once ITB IT registers the app.
   */
  microsoft: false,
  /** One-time code emailed to <NIM>@mahasiswa.itb.ac.id (needs custom SMTP in Supabase). */
  emailCode: true,
}

export interface RaceInfo {
  id: Race
  /** The position, e.g. "Ketua Himpunan". */
  title: string
  /** The candidate's title, e.g. "Calon Ketua Himpunan". */
  calonTitle: string
  /** The short name used by IMDI, e.g. "Cakahim". */
  short: string
}

/** The races on the ballot, in ballot order: the booth asks for them one by one. */
export const RACES: RaceInfo[] = [
  { id: 'cakahim', title: 'Ketua Himpunan', calonTitle: 'Calon Ketua Himpunan', short: 'Cakahim' },
  { id: 'casenat', title: 'Senator', calonTitle: 'Calon Senator', short: 'Casenat' },
]

// Ballot options. In each race a single candidate (calon tunggal) runs against
// "kotak kosong": the candidate is elected only with more than 50% of the votes.
// Ids are placeholders for mock data; the database assigns real ones.
// The Casenat rows were added by supabase/migrations/20261209000000_casenat.sql.
export const CANDIDATES: Candidate[] = [
  {
    id: 'calon-01',
    race: 'cakahim',
    kind: 'calon',
    nomor_urut: 1,
    ketua_nama: 'Theo Andrew Natama Manik',
    wakil_nama: null,
    // Visi & misi as written on the candidate's registration form.
    visi: 'IMDI ITB sebagai ruang kolaboratif yang inklusif, partisipatif, dan berkelanjutan dalam mengembangkan potensi anggota, serta menghasilkan karya dan kontribusi yang berdampak bagi masyarakat.',
    misi: [
      'Mengembangkan ekosistem kekaryaan.',
      'Memperluas relasi dan peluang profesional.',
      'Memberikan dampak baik bagi masyarakat.',
      'Membangun keakraban, rasa memiliki, dan partisipasi yang bermakna.',
    ],
    accent_color: '#b8125f', // circus magenta
    photo_url: null,
  },
  {
    id: 'kotak-kosong',
    race: 'cakahim',
    kind: 'kotak_kosong',
    nomor_urut: 2,
    ketua_nama: 'Kotak Kosong',
    wakil_nama: null,
    visi: 'Pilih kotak kosong jika Anda tidak menyetujui calon tunggal. Calon tunggal hanya terpilih jika memperoleh lebih dari 50% suara; jika tidak, calon dinyatakan tidak terpilih.',
    misi: [],
    accent_color: '#2337b3', // circus royal blue
    photo_url: null,
  },
  {
    id: 'casenat-01',
    race: 'casenat',
    kind: 'calon',
    nomor_urut: 1,
    ketua_nama: 'Mayla Khalishah Ghassani',
    wakil_nama: null,
    // Visi & misi as written on the candidate's registration form.
    visi: 'Mewujudkan kesenatoran IMDI-ITB sebagai ruang yang inklusif, transparan, dan terpercaya. Bersifat proaktif dalam menjangkau seluruh massa untuk menumbuhkan kesadaran akan isu-isu, keberanian bersuara, serta keterhubungan yang utuh dengan KM ITB.',
    misi: [
      'Mencerdaskan massa secara rutin dan relevan.',
      'Menyediakan wadah aspirasi yang terlihat, setara, dan aman.',
      'Membangun rasa memiliki dan keterlibatan massa.',
      'Membangun tim yang kooperatif dan terus bertumbuh.',
    ],
    accent_color: '#7a1fa2', // circus purple
    photo_url: null,
  },
  {
    id: 'casenat-kotak-kosong',
    race: 'casenat',
    kind: 'kotak_kosong',
    nomor_urut: 2,
    ketua_nama: 'Kotak Kosong',
    wakil_nama: null,
    visi: 'Pilih kotak kosong jika Anda tidak menyetujui calon tunggal. Calon tunggal hanya terpilih jika memperoleh lebih dari 50% suara; jika tidak, calon dinyatakan tidak terpilih.',
    misi: [],
    accent_color: '#2337b3', // circus royal blue
    photo_url: null,
  },
]
