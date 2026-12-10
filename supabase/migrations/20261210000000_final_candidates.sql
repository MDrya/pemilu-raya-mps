-- Final candidates and their visi & misi, from the registration forms.
--   Ketua Himpunan: Theo Andrew Natama Manik
--   Senator:        Mayla Khalishah Ghassani
-- Updates the existing rows in place (same ids, nomor urut, colours), so the
-- tally rows and booths are untouched. Run once in the Supabase SQL editor,
-- before voting opens.

do $$
begin
  if (select status from public.election where id = 1) <> 'belum_dibuka' then
    raise exception 'Jalankan migrasi ini sebelum pemungutan suara dibuka';
  end if;
end $$;

update public.candidates
set ketua_nama = 'Theo Andrew Natama Manik',
    visi = 'IMDI ITB sebagai ruang kolaboratif yang inklusif, partisipatif, dan berkelanjutan dalam mengembangkan potensi anggota, serta menghasilkan karya dan kontribusi yang berdampak bagi masyarakat.',
    misi = array[
      'Mengembangkan ekosistem kekaryaan.',
      'Memperluas relasi dan peluang profesional.',
      'Memberikan dampak baik bagi masyarakat.',
      'Membangun keakraban, rasa memiliki, dan partisipasi yang bermakna.'
    ]
where race = 'cakahim' and kind = 'calon' and nomor_urut = 1;

update public.candidates
set ketua_nama = 'Mayla Khalishah Ghassani',
    visi = 'Mewujudkan kesenatoran IMDI-ITB sebagai ruang yang inklusif, transparan, dan terpercaya. Bersifat proaktif dalam menjangkau seluruh massa untuk menumbuhkan kesadaran akan isu-isu, keberanian bersuara, serta keterhubungan yang utuh dengan KM ITB.',
    misi = array[
      'Mencerdaskan massa secara rutin dan relevan.',
      'Menyediakan wadah aspirasi yang terlihat, setara, dan aman.',
      'Membangun rasa memiliki dan keterlibatan massa.',
      'Membangun tim yang kooperatif dan terus bertumbuh.'
    ]
where race = 'casenat' and kind = 'calon' and nomor_urut = 1;

-- Check: should list Theo (cakahim) and Mayla (casenat).
select race, nomor_urut, ketua_nama from public.candidates where kind = 'calon' order by race;
