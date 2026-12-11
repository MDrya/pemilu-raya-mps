-- =============================================================================
-- PEMIRA — online voting with the student's ITB account
--
-- A second way to vote, next to the booths, on the same DPT. A student signs in
-- with their ITB account (Microsoft, or a one-time code sent to the same
-- mailbox); the address is always <NIM>@mahasiswa.itb.ac.id, so the NIM in it
-- finds the voter. Each voter still votes once: whichever channel comes first
-- marks them 'sudah', and the other is refused.
--
-- Ballot secrecy is the same as in the booth: the voter is marked 'sudah' and
-- the tally goes up, but nothing records which voter chose what.
--
-- Additive only (two new columns, three new functions); the booth functions
-- are untouched, so this is safe to run while voting is open. Online voting
-- starts switched off: panitia turns it on from the dashboard.
-- =============================================================================

alter table public.election add column if not exists online_open boolean not null default false;
-- 'online' for votes cast online; null for booth votes (and voters who have not voted).
alter table public.voters add column if not exists voted_via text check (voted_via in ('online'));


-- The NIM of the signed-in student, from their confirmed ITB address; null otherwise.
create or replace function private.online_nim()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select substring(lower(u.email) from '^([0-9]{8})@mahasiswa\.itb\.ac\.id$')
  from auth.users u
  where u.id = auth.uid() and u.email_confirmed_at is not null
$$;


-- -----------------------------------------------------------------------------
-- my_online_ballot: what the online page needs to know about the signed-in student.
--   state: 'bukan_itb' (not a confirmed @mahasiswa.itb.ac.id account),
--          'bukan_dpt' (not on the voter list), 'belum', 'di_bilik', 'sudah'
-- -----------------------------------------------------------------------------
create or replace function public.my_online_ballot()
returns table (state text, nim text, nama text, online_open boolean, election_status text)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_nim text := private.online_nim();
  v public.voters;
  e public.election;
begin
  select * into e from public.election where id = 1;
  if v_nim is null then
    return query select 'bukan_itb'::text, null::text, null::text, e.online_open, e.status;
    return;
  end if;
  select * into v from public.voters where voters.nim = v_nim;
  if not found then
    return query select 'bukan_dpt'::text, v_nim, null::text, e.online_open, e.status;
    return;
  end if;
  return query select v.status, v.nim, v.nama, e.online_open, e.status;
end;
$$;


-- -----------------------------------------------------------------------------
-- cast_online_vote: exactly one option per race, like cast_vote in the booth.
-- -----------------------------------------------------------------------------
create or replace function public.cast_online_vote(p_candidate_ids uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nim text := private.online_nim();
  election_status text;
  is_open boolean;
  voter_status text;
  race_count int;
  chosen_races int;
begin
  if v_nim is null then
    raise exception 'Masuk dengan akun ITB (@mahasiswa.itb.ac.id) untuk memilih';
  end if;

  select status, online_open into election_status, is_open from public.election where id = 1 for share;
  if election_status = 'belum_dibuka' then
    raise exception 'Pemungutan suara belum dibuka';
  elsif election_status = 'ditutup' then
    raise exception 'Pemungutan suara sudah ditutup';
  elsif not is_open then
    raise exception 'Pemungutan suara online sedang ditutup';
  end if;

  select count(distinct race) into race_count from public.candidates;
  select count(distinct c.race) into chosen_races
    from public.candidates c
    join public.tally t on t.candidate_id = c.id
    where c.id = any(p_candidate_ids);
  if p_candidate_ids is null
     or cardinality(p_candidate_ids) <> race_count
     or chosen_races <> race_count then
    raise exception 'Pilihan tidak lengkap atau tidak valid';
  end if;

  -- The row lock serializes a double submit, and a booth unlock for the same voter.
  select status into voter_status from public.voters where nim = v_nim for update;
  if not found then
    raise exception 'NIM Anda tidak terdaftar di DPT. Hubungi panitia.';
  elsif voter_status = 'sudah' then
    raise exception 'Anda sudah menggunakan hak suara';
  elsif voter_status = 'di_bilik' then
    raise exception 'Anda sedang tercatat di bilik. Hubungi panitia.';
  end if;

  update public.voters set status = 'sudah', voted_via = 'online' where nim = v_nim;
  update public.tally set vote_count = vote_count + 1 where candidate_id = any(p_candidate_ids);
  update public.public_turnout set voted_count = voted_count + 1 where id = 1;
end;
$$;


-- Panitia switches the online channel on or off (only while voting is open).
create or replace function public.set_online_voting(p_open boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_status text;
begin
  perform private.require_role('panitia');
  select status into current_status from public.election where id = 1 for update;
  if p_open and current_status <> 'dibuka' then
    raise exception 'Buka pemungutan suara terlebih dahulu';
  end if;
  update public.election set online_open = coalesce(p_open, false) where id = 1;
end;
$$;


-- How many of the 'sudah' voters voted online (for the panitia dashboard).
create or replace function public.online_vote_count()
returns int
language sql
stable
security definer
set search_path = ''
as $$
  select case when public.my_role() = 'panitia'
    then (select count(*)::int from public.voters where status = 'sudah' and voted_via = 'online')
  end
$$;


revoke all on function private.online_nim() from public, anon, authenticated;
revoke all on function public.my_online_ballot(), public.cast_online_vote(uuid[]),
  public.set_online_voting(boolean), public.online_vote_count() from public, anon;
grant execute on function public.my_online_ballot(), public.cast_online_vote(uuid[]),
  public.set_online_voting(boolean), public.online_vote_count() to authenticated;
