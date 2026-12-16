# PEMIRA IMDI ITB 2027 — E-Voting System

The voting system used for **PEMIRA IMDI ITB 2027** ("The Greatest Ringmaster"), the election of the Ketua
Himpunan and the Senator of Ikatan Mahasiswa Desain Interior ITB, held on **11 December 2026**.

**Live:** <https://pemilu-raya.vercel.app>

- **Booth voting:** panitia verifies a voter at the desk and unlocks a booth device; the voter fills in both
  ballots there.
- **Online voting:** voters on the list can also vote at `/online` with their ITB account
  (`NIM@mahasiswa.itb.ac.id`). Each voter still has exactly one vote, in a booth *or* online.
- **Public page:** live turnout for everyone; per-candidate numbers stay sealed until voting closes, then the
  results are revealed with a count-up.

| Ketua Himpunan | Senator |
|---|---|
| <img src="docs/screenshots/hasil-ketua-himpunan.jpg" alt="Result: Ketua Himpunan" width="270"> | <img src="docs/screenshots/hasil-senator.jpg" alt="Result: Senator" width="270"> |

**Final result.** Both races were a single candidate against **kotak kosong** (the empty box), where the
candidate needs more than 50% to be elected. Theo Andrew Natama Manik was elected Ketua Himpunan (65.3%) and
Mayla Khalishah Ghassani was elected Senator (90.3%), with 72 of 173 voters taking part.

> **No real voter data is in this repository.** The seed ships fictional demo voters; the real voter list (DPT)
> is imported from a git-ignored `private/` folder.

## How it works

**In the polling room**

1. **Panitia** finds the voter at the desk (by name, full NIM, or its last digits) and **unlocks one booth**.
2. The **booth** (a laptop in kiosk mode) switches to the ballot in real time. The voter chooses for each race
   in turn (Ketua Himpunan, then Senator), confirms once, and the booth **locks itself** again.

**Online**

1. Panitia switches online voting on from the dashboard (**Buka Online**), only while voting is open.
2. The voter opens `/online`, enters their NIM, and receives a one-time code in their ITB Outlook mailbox.
   The page has a step-by-step guide with links to Outlook (web and app).
3. After the code, the same two ballots and confirmation as in the booth; the page signs out when done.

**Everyone**

- The **public page** shows live turnout ("72 dari 173 pemilih"), never per-candidate numbers.
- When panitia **closes voting**, the results are published and revealed on the public page.

| Route | Who | Purpose |
|---|---|---|
| `/` | Everyone | Hero, timeline, candidates' visi & misi, live turnout, results after close |
| `/online` | Voters | Sign in with an emailed code to `NIM@mahasiswa.itb.ac.id`, then vote |
| `/login` | Staff | Email + password |
| `/panitia` | Panitia | Open/close voting, online switch, voter desk, booth monitor, integrity check |
| `/bilik/:id` | Booth device | Kiosk ballot for booth 1, 2, 3 |

## Architecture

```mermaid
flowchart LR
  subgraph Browser["Browser (Vite + React SPA on Vercel)"]
    P["Public page /"]
    O["Online voting /online"]
    A["Panitia /panitia"]
    B["Booth kiosk /bilik/:id"]
  end

  subgraph Supabase
    Auth["Auth<br/>staff password · voter email code"]
    RPC["RPC functions<br/>security definer<br/>role check + row locks"]
    RT["Realtime"]
    subgraph DB["Postgres (RLS on every table)"]
      PUB["candidates · election<br/>public_turnout · public_results<br/>(public read)"]
      STAFF["voters · booths · booth_assignments<br/>(panitia/booth read)"]
      T["tally<br/>(no client access)"]
    end
  end

  P -- "read" --> PUB
  A -- "read" --> STAFF
  B -- "read booth" --> STAFF
  A -- "open/close, assign, cancel, online switch" --> RPC
  B -- "cast_vote" --> RPC
  O -- "my_online_ballot, cast_online_vote" --> RPC
  A & B & O -. "sign in" .-> Auth
  RPC -- "only writer" --> DB
  DB -- "public_turnout, public_results, booths" --> RT
  RT -. "live updates" .-> P & A & B
```

There is no custom backend: every rule lives in Postgres functions, so the browser can't bypass them.

## Ballot secrecy

**Who voted** and **what they chose** are never stored together.

- `voters.status` records only *that* someone voted (`belum` → `di_bilik` → `sudah`), and `voted_via` only
  whether it was online.
- `tally` holds one counter per ballot option. There are no per-vote rows, timestamps, or session ids.
- In the booth, `cast_vote` receives the booth number and the chosen options, never a voter id; the
  booth assignment is deleted in the same transaction.
- Online, `cast_online_vote` finds the voter from the confirmed sign-in address, marks them `sudah`, and adds
  to the tally in one transaction, without linking the two.
- `tally` has **no** client access (RLS on, no grants). Even panitia sees only totals while voting is open.
- `public_results` stays **empty** until voting closes. Before that, per-candidate numbers exist in no API
  response.

## One person, one vote

All writes go through `security definer` RPC functions (see `supabase/migrations/`). Each checks the caller and
runs as one transaction with row locks.

| Rule | Enforced by |
|---|---|
| A booth can only vote while unlocked | `cast_vote` locks the booth row and rejects `terkunci` |
| Every ballot covers every race exactly once | `cast_vote` / `cast_online_vote` check one valid option per race |
| Double-tapping "Ya, Saya Yakin" counts once | UI guard; the second call waits on the lock, then is refused |
| A voter can't vote twice, in any channel | voter row locked; `belum` required (booth assignment and online vote alike) |
| Only real ITB accounts on the list vote online | NIM taken from a **confirmed** `@mahasiswa.itb.ac.id` address, checked against the DPT |
| Voting can't close while a booth is open | `set_election_status` locks all booths and checks them |
| No votes after close, no reopening | status checks in every function |
| Integrity | voters `sudah` = each race's total = public turnout, shown green/red on the dashboard |

## Known limitations

- **Online voting has no booth.** Nobody can stop a voter being watched or pressured at home; it relies on the
  election rules and announcements.
- **Email delivery.** Codes are sent through a free SMTP relay from a personal address; Outlook may file them
  under Junk (the guide says so).
- **Timing correlation.** Someone with direct database access watching `tally` live could match a change to
  the moment a voter finished. Batching or delaying tally updates is out of scope.
- **Trust in the operator.** Whoever holds the Supabase admin credentials could alter data directly; there is
  no append-only audit log.
- **One shared booth account.** All booth devices sign in as `bilik` (a booth still needs panitia to unlock it).

## Tech stack

Vite · React 19 · TypeScript · Tailwind CSS 4 · Motion · React Router · Supabase (Postgres, Auth, Realtime,
RLS) · Vercel

## Setup

Requirements: Node.js 22.18+ and a free [Supabase](https://supabase.com) project.

```bash
npm install
cp .env.example .env.local   # then fill in the two values
npm run dev
```

1. **Database:** follow [`supabase/README.md`](supabase/README.md): run the migrations in order, the seed,
   create the two staff users, and link their roles.
2. **Environment:** `.env.local` needs `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (the anon/publishable
   key, never the service_role key).
3. **Online voting (optional):** custom SMTP, email template, and sign-up settings in
   [`supabase/ONLINE_VOTING.md`](supabase/ONLINE_VOTING.md).
4. Open `http://localhost:5173`. Staff log in at `/login`.

### Content

Election name, timeline, races, and candidates live in [`src/config/election.ts`](src/config/election.ts).
After changing candidates, run `npm run seed:generate`. On a database already in use, change candidate text
with a migration instead of re-running the seed (the seed wipes election data).

In development, `http://localhost:5173/?mock` shows the public page with mock data and a panel to switch
states (including results and a tie) without touching the database.

### Real voter list (DPT), kept private

1. Put the list in `private/voters.csv` with the header `nim,angkatan,nama`. `private/` is git-ignored; never
   commit real names or NIMs.
2. Run `npm run voters:import`. It validates every row (8-digit NIM matching the angkatan, no duplicates) and
   writes `private/voters.sql`.
3. Run `private/voters.sql` in the Supabase SQL editor. It replaces all voters and refuses to run once any
   vote has been recorded.

### Before the real vote

- Rehearse with the real room and devices, then **Reset Demo**.
- Run `supabase/demo_tools_off.sql` so Reset and Simulasi are hidden and refused (`demo_tools_on.sql` turns them
  back on afterwards).
- Keep the desk laptops on `/panitia` and the booth laptops on `/bilik/1`, `/bilik/2`, `/bilik/3` (fullscreen:
  hold the booth name for 2 seconds).

### Verify against a Supabase project

```bash
npm run verify
```

Signs in as anon, panitia, and bilik and runs a full election against the database: access rules, rejected
double assignments, a simultaneous double tap, three booths at once, closing, and Realtime payloads. It resets
the election at the start and end, so use it only for rehearsals, with demo tools on.

### Deploy (Vercel)

Import the repository in Vercel (framework preset: Vite), add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`,
and deploy. `vercel.json` rewrites every path to `index.html`, so deep links like `/bilik/1` work.

## Project structure

```
src/
  config/election.ts     content: name, timeline, races, candidates, online sign-in options
  pages/                 one file per route (Public, Online, Login, Panitia, BoothPicker, Bilik)
  components/public/     hero, timeline, candidate panels, turnout, results
  components/panitia/    election control, voter desk, booth monitor, stats, demo tools
  components/bilik/      ballot, confirmation, kiosk screens (shared with /online)
  components/circus/     "The Greatest Ringmaster" theme: curtains, marquee, sparkles, confetti
  lib/                   Supabase client, auth, types, formatting
supabase/
  migrations/            schema, RLS, RPC functions, Realtime (run in order)
  seed.sql               generated by scripts/generate-seed.ts
  ONLINE_VOTING.md       online voting setup
scripts/                 seed generator, DPT import, end-to-end verify
```
