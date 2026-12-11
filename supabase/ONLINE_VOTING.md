# Online voting with ITB accounts (branch `pemilu-online`)

Students on the DPT vote at `/online` after signing in with their ITB account,
`<NIM>@mahasiswa.itb.ac.id`. It runs next to the booths on the same DPT; every
voter still has one vote, in a booth **or** online. Panitia switches the online
channel on and off from the dashboard (**Buka Online** / **Tutup Online**, only
while voting is open).

There are two ways to sign in. Both prove the student controls their ITB mailbox,
and you can use either or both (switch them in `ONLINE` in `src/config/election.ts`):

| | Masuk dengan Microsoft ITB | Kode lewat email |
|---|---|---|
| How | ITB's own Microsoft sign-in page | A code is emailed to `NIM@mahasiswa.itb.ac.id`; the student types it in |
| Needs | An app registration **inside ITB's Microsoft tenant** (may need ITB IT) | Custom SMTP in Supabase (free: Brevo or a Gmail app password) |
| Setup time | 15 min if ITB allows students to register apps, otherwise days | ~20 min |

Recommendation: set up the email code first (it doesn't depend on ITB IT), then
try Microsoft; if it works, keep both.

## 1. Database (both methods)

Run `migrations/20261211000000_online_vote.sql` once in the SQL editor. It only
adds things (two columns, four functions); the booth flow is untouched, so it is
safe to run while voting is open. Online voting starts **off**.

## 2. Supabase Auth settings (both methods)

- **Authentication → Sign In / Providers → User Signups**: turn on *Allow new
  users to sign up*. Students get an account the first time they sign in. This is
  safe: a plain account can read nothing (every table is limited to staff roles)
  and can only vote if its confirmed address is `NIM@mahasiswa.itb.ac.id` and the
  NIM is on the DPT.
- **Authentication → URL Configuration → Redirect URLs**: add
  `https://pemilu-raya.vercel.app/online` and the branch preview URL
  (`https://<preview>.vercel.app/online`).

## 3a. Email code

1. Create a free SMTP sender, e.g. **Brevo** (300 emails/day; verify a sender
   address) or a Gmail account with an app password (500/day).
2. **Authentication → Emails → SMTP Settings**: enable custom SMTP and fill in
   host, port, user, password and the sender address.
3. **Authentication → Rate Limits**: raise *emails sent per hour* (the default is
   30 with custom SMTP; 175 voters → use e.g. 200) and *OTP* if shown.
4. **Authentication → Emails → Templates**: in both **Magic Link** and **Confirm
   signup**, show the code instead of a link (Outlook's link scanner can use up
   one-time links before the student clicks them):

   ```html
   <h2>Kode masuk PEMIRA IMDI 2027</h2>
   <p>Kode Anda: <strong style="font-size:24px;letter-spacing:4px">{{ .Token }}</strong></p>
   <p>Berlaku beberapa menit. Abaikan email ini jika Anda tidak meminta kode.</p>
   ```

5. Test with your own NIM: open `/online`, enter the NIM, check Outlook (and Junk).

## 3b. Masuk dengan Microsoft ITB

ITB's tenant (covers `mahasiswa.itb.ac.id`):
`db6e1183-4c65-405c-82ce-7cd53fa6e9dc`

1. Sign in to <https://entra.microsoft.com> with your ITB account →
   **App registrations → New registration**.
   - Name: `PEMIRA IMDI 2027`
   - Supported account types: **Accounts in this organizational directory only
     (single tenant)**, so only ITB accounts can sign in.
   - Redirect URI (Web): `https://<project-ref>.supabase.co/auth/v1/callback`

   If ITB doesn't let students register apps, ask ITB IT (Direktorat TI) to
   register it, or skip this method and use the email code.
2. **Certificates & secrets → New client secret**; copy the *Value* (shown once).
3. **Token configuration → Add optional claim → ID → `email`** (and `xms_edov`
   if offered, so Supabase knows the email is verified).
4. Supabase **Authentication → Sign In / Providers → Azure**: enable; Application
   (client) ID; the secret; **Azure Tenant URL**
   `https://login.microsoftonline.com/db6e1183-4c65-405c-82ce-7cd53fa6e9dc`.
5. Test with your own account. A "needs admin approval" screen means ITB blocks
   user consent: ask ITB IT to grant consent for the app, or use the email code.

Never commit the client secret or SMTP password; they only go in the Supabase dashboard.

## 4. On the day

1. Panitia: **Buka Pemungutan Suara**, then **Buka Online**.
2. Share `https://pemilu-raya.vercel.app/online` (the public page shows a
   *Pilih Online* button while online is open).
3. The dashboard shows how many voted in a booth and online. The integrity check
   covers both.
4. **Tutup Online** at the agreed time, then close voting as usual; the results
   include online votes.

## How it stays one person, one vote, secret

- The NIM comes from the **confirmed** sign-in address only (`private.online_nim()`).
- `cast_online_vote` locks the voter row: a voter who has voted, or is in a
  booth, is refused, and a booth can't be opened for someone who voted online.
- As in the booth, the voter is marked `sudah` and the tally goes up; nothing
  links the voter to their choices. `voters.voted_via = 'online'` records only
  the channel.
- After voting, the page signs the student out (shared phones).

Remote voting has no booth to protect against someone watching or pressuring a
voter; announce that clearly, and check it is allowed by the election rules.
