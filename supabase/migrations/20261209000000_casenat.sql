-- =============================================================================
-- PEMIRA — a second race on the same ballot: Casenat (Calon Senator)
--
-- 1. candidates.race: 'cakahim' (Ketua Himpunan) or 'casenat' (Senator).
--    Nomor urut and the kotak kosong option are now per race.
-- 2. One booth visit = one choice in EVERY race, recorded together:
--    cast_vote(p_booth_id, p_candidate_ids uuid[]) replaces cast_vote(int, uuid).
-- 3. get_integrity: every race must hold exactly one vote per voter who voted.
-- 4. demo_simulate: one random choice per race for each simulated voter.
-- 5. Adds the Casenat options (Citra Christiani Siregar vs Kotak Kosong).
--
-- Run before voting opens. Existing candidates become race 'cakahim'.
-- =============================================================================

do $$
begin
  if exists (select 1 from public.election where status <> 'belum_dibuka') then
    raise exception 'Jalankan migrasi ini sebelum pemungutan suara dibuka';
  end if;
end;
$$;

alter table public.candidates
  add column race text not null default 'cakahim'
  check (race in ('cakahim', 'casenat'));

alter table public.candidates drop constraint candidates_nomor_urut_key;
alter table public.candidates add constraint candidates_race_nomor_urut_key unique (race, nomor_urut);

-- One kotak kosong option per race.
drop index public.candidates_one_kotak_kosong;
create unique index candidates_one_kotak_kosong
  on public.candidates (race) where kind = 'kotak_kosong';


-- The Casenat options (PLACEHOLDER visi & misi, like the Cakahim ones).
insert into public.candidates (race, kind, nomor_urut, ketua_nama, wakil_nama, visi, misi, accent_color)
values
  ('casenat', 'calon', 1, 'Citra Christiani Siregar', null,
   'Menjadi senator yang membawa suara anggota IMDI ITB ke tingkat KM ITB secara jujur dan terbuka.',
   array[
     'Menyerap aspirasi anggota IMDI secara rutin di setiap angkatan.',
     'Menyampaikan kepentingan IMDI dalam setiap sidang Kongres KM ITB.',
     'Melaporkan hasil kerja senator kepada anggota secara berkala dan transparan.'
   ],
   '#7a1fa2'),
  ('casenat', 'kotak_kosong', 2, 'Kotak Kosong', null,
   'Pilih kotak kosong jika Anda tidak menyetujui calon tunggal. Calon tunggal hanya terpilih jika memperoleh lebih dari 50% suara; jika tidak, calon dinyatakan tidak terpilih.',
   '{}'::text[],
   '#2337b3')
on conflict (race, nomor_urut) do nothing;

insert into public.tally (candidate_id)
select id from public.candidates
on conflict (candidate_id) do nothing;


-- -----------------------------------------------------------------------------
-- cast_vote: one choice per race, all recorded in one transaction.
-- -----------------------------------------------------------------------------

drop function public.cast_vote(int, uuid);

create or replace function public.cast_vote(p_booth_id int, p_candidate_ids uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  election_status text;
  booth_status text;
  assigned_voter uuid;
  race_count int;
  chosen_races int;
begin
  perform private.require_role('bilik');

  select status into election_status from public.election where id = 1 for share;
  if election_status = 'belum_dibuka' then
    raise exception 'Pemungutan suara belum dibuka';
  elsif election_status = 'ditutup' then
    raise exception 'Pemungutan suara sudah ditutup';
  end if;

  -- Serializes double taps: the second call waits here, then sees 'terkunci'.
  select status into booth_status from public.booths where id = p_booth_id for update;
  if not found then
    raise exception 'Bilik tidak ditemukan';
  elsif booth_status = 'terkunci' then
    raise exception 'Bilik sedang terkunci';
  end if;

  -- Exactly one valid option for every race: as many ids as races, each id a
  -- real ballot option, and no race picked twice.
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

  delete from public.booth_assignments where booth_id = p_booth_id
    returning voter_id into assigned_voter;
  if assigned_voter is null then
    raise exception 'Tidak ada pemilih di bilik ini. Hubungi panitia.';
  end if;

  update public.voters set status = 'sudah' where id = assigned_voter and status = 'di_bilik';
  if not found then
    raise exception 'Pemilih sudah menggunakan hak suaranya';
  end if;

  update public.tally set vote_count = vote_count + 1 where candidate_id = any(p_candidate_ids);
  update public.booths set status = 'terkunci', unlocked_at = null where id = p_booth_id;
  update public.public_turnout set voted_count = voted_count + 1 where id = 1;
end;
$$;


-- -----------------------------------------------------------------------------
-- get_integrity: totals only. tally_total is the number of votes in a race;
-- when the races disagree it shows the one furthest from voters_sudah.
-- -----------------------------------------------------------------------------

create or replace function public.get_integrity()
returns table (voters_sudah int, tally_total int, turnout_count int, ok boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_role('panitia');

  return query
    with race_totals as (
      select c.race, coalesce(sum(t.vote_count), 0)::int as total
      from public.candidates c
      left join public.tally t on t.candidate_id = c.id
      group by c.race
    ),
    totals as (
      select
        (select count(*)::int from public.voters where status = 'sudah') as v,
        (select voted_count from public.public_turnout where id = 1) as p
    )
    select
      totals.v,
      coalesce((select r.total from race_totals r order by abs(r.total - totals.v) desc limit 1), 0),
      totals.p,
      totals.v = totals.p and not exists (select 1 from race_totals r where r.total <> totals.v)
    from totals;
end;
$$;


-- -----------------------------------------------------------------------------
-- demo_simulate: one random option per race for each simulated voter.
-- -----------------------------------------------------------------------------

create or replace function public.demo_simulate(n int)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  election_status text;
  picked_voter uuid;
  cast_count int := 0;
begin
  perform private.require_role('panitia');
  perform private.require_demo_tools();

  if n is null or n < 1 or n > 1000 then
    raise exception 'Jumlah pemilih harus antara 1 dan 1000';
  end if;

  select status into election_status from public.election where id = 1 for share;
  if election_status <> 'dibuka' then
    raise exception 'Pemungutan suara belum dibuka';
  end if;

  for picked_voter in
    select id from public.voters where status = 'belum'
    order by random() limit n
    for update skip locked
  loop
    update public.voters set status = 'sudah' where id = picked_voter;
    update public.tally set vote_count = vote_count + 1
      where candidate_id in (
        select distinct on (c.race) c.id
        from public.candidates c
        join public.tally t on t.candidate_id = c.id
        order by c.race, random()
      );
    cast_count := cast_count + 1;
  end loop;

  update public.public_turnout set voted_count = voted_count + cast_count where id = 1;
  return cast_count;
end;
$$;


revoke all on function public.cast_vote(int, uuid[]) from public, anon;
grant execute on function public.cast_vote(int, uuid[]) to authenticated;
