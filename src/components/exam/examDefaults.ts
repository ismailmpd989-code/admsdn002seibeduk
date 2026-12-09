import { SchoolProfile, Student, Teacher } from '../../types';
import { AdmUjianState, ExamCommitteeMember, ExamParticipant, ExamRoom } from '../../types/exam';
import { formatTeacherDisplayName } from '../../utils/teacherHelpers';

export const ADM_UJIAN_STORAGE_KEY = 'sims_sd_adm_ujian_v1';

const DEMO_STUDENT_NAMES: Array<{ nama: string; jk: 'L' | 'P'; kelas: string }> = [
  { nama: 'Muhammad Al-Fatih Pratama', jk: 'L', kelas: 'Kelas 6A' },
  { nama: 'Aisyah Putri Ramadhani', jk: 'P', kelas: 'Kelas 6A' },
  { nama: 'Raffi Ahmad Kurniawan', jk: 'L', kelas: 'Kelas 6A' },
  { nama: 'Nadia Safira Azzahra', jk: 'P', kelas: 'Kelas 6A' },
  { nama: 'Dimas Arya Saputra', jk: 'L', kelas: 'Kelas 6A' },
  { nama: 'Zahra Amelia Putri', jk: 'P', kelas: 'Kelas 6A' },
  { nama: 'Fajar Nugroho Wibowo', jk: 'L', kelas: 'Kelas 6A' },
  { nama: 'Kirana Dewi Lestari', jk: 'P', kelas: 'Kelas 6A' },
  { nama: 'Rizky Maulana Yusuf', jk: 'L', kelas: 'Kelas 6A' },
  { nama: 'Salwa Nurul Hidayah', jk: 'P', kelas: 'Kelas 6A' },
  { nama: 'Bagas Prakoso', jk: 'L', kelas: 'Kelas 6A' },
  { nama: 'Cinta Rahmawati', jk: 'P', kelas: 'Kelas 6A' },
  { nama: 'Alif Ramadhan Siregar', jk: 'L', kelas: 'Kelas 6B' },
  { nama: 'Kayla Salsabila', jk: 'P', kelas: 'Kelas 6B' },
  { nama: 'Daffa Zulfikar', jk: 'L', kelas: 'Kelas 6B' },
  { nama: 'Mutiara Ananda', jk: 'P', kelas: 'Kelas 6B' },
  { nama: 'Haikal Firdaus', jk: 'L', kelas: 'Kelas 6B' },
  { nama: 'Nabila Khairunnisa', jk: 'P', kelas: 'Kelas 6B' },
  { nama: 'Ilham Akbar', jk: 'L', kelas: 'Kelas 6B' },
  { nama: 'Rania Syakira', jk: 'P', kelas: 'Kelas 6B' },
  { nama: 'Bayu Segara', jk: 'L', kelas: 'Kelas 6B' },
  { nama: 'Tiara Kusuma Wardani', jk: 'P', kelas: 'Kelas 6B' },
  { nama: 'Farhan Hakim', jk: 'L', kelas: 'Kelas 6B' },
  { nama: 'Aulia Fitriani', jk: 'P', kelas: 'Kelas 6B' },
];

export const DEFAULT_TATA_TERTIB_PESERTA: string[] = [
  'Peserta ujian wajib memasuki ruang ujian 15 (lima belas) menit sebelum tanda bel dimulai.',
  'Peserta ujian menempati tempat duduk sesuai dengan nomor meja dan kartu ujian masing-masing.',
  'Peserta wajib membawa kartu ujian peserta dan alat tulis sendiri; dilarang meminjam alat tulis selama ujian berlangsung.',
  'Tas, buku catatan, dan perangkat komunikasi harus diletakkan di bagian depan ruang ujian.',
  'Peserta mulai mengerjakan soal setelah tanda bel berbunyi dan pengawas memberikan izin.',
  'Selama ujian berlangsung peserta dilarang bekerja sama, menyontek, atau meninggalkan ruangan tanpa izin pengawas.',
  'Peserta yang telah selesai sebelum waktu berakhir tetap menjaga ketenangan hingga pengawas mengizinkan keluar ruangan.',
];

export const DEFAULT_TATA_TERTIB_PENGAWAS: string[] = [
  'Pengawas ruang hadir di sekretariat panitia 20 menit sebelum ujian dimulai untuk mengambil sampul naskah soal dan daftar hadir.',
  'Pengawas memeriksa kesiapan ruang, label nomor meja, serta memastikan amplop soal masih dalam keadaan tersegel.',
  'Pengawas membacakan tata tertib ujian dan membagikan daftar hadir untuk ditandatangani setiap peserta.',
  'Pengawas mengawasi jalannya ujian secara tertib tanpa mengganggu konsentrasi peserta.',
  'Setelah waktu berakhir, pengawas mengumpulkan lembar jawaban, memasukkannya ke amplop hasil, dan mengisi Berita Acara Ujian.',
];

export const createInitialAdmUjianState = (
  schoolProfile: SchoolProfile,
  students: Student[],
  teachers: Teacher[]
): AdmUjianState => {
  const activeTeachers = teachers.filter((t) => t.isActive);
  const ketua = activeTeachers[1] || activeTeachers[0];
  const pengawasA = activeTeachers[2] || activeTeachers[0];
  const pengawasB = activeTeachers[3] || activeTeachers[1] || activeTeachers[0];
  const pengawasC = activeTeachers[4] || activeTeachers[0];
  const pengawasD = activeTeachers[5] || activeTeachers[1] || activeTeachers[0];

  const rooms: ExamRoom[] = [
    {
      id: 'ruang-01',
      kodeRuang: 'R-01',
      namaRuang: 'Ruang Ujian 01',
      lokasi: 'Gedung Utama Lantai 1 (Ruang Kelas 6A)',
      kapasitas: 16,
      kolomMeja: 4,
      pengawas1: pengawasA ? formatTeacherDisplayName(pengawasA) : 'Guru Pengawas 1',
      nipPengawas1: pengawasA?.nip || '-',
      pengawas2: pengawasB ? formatTeacherDisplayName(pengawasB) : 'Guru Pengawas 2',
      nipPengawas2: pengawasB?.nip || '-',
    },
    {
      id: 'ruang-02',
      kodeRuang: 'R-02',
      namaRuang: 'Ruang Ujian 02',
      lokasi: 'Gedung Utama Lantai 1 (Ruang Kelas 6B)',
      kapasitas: 16,
      kolomMeja: 4,
      pengawas1: pengawasC ? formatTeacherDisplayName(pengawasC) : 'Guru Pengawas 3',
      nipPengawas1: pengawasC?.nip || '-',
      pengawas2: pengawasD ? formatTeacherDisplayName(pengawasD) : 'Guru Pengawas 4',
      nipPengawas2: pengawasD?.nip || '-',
    },
  ];

  const committee: ExamCommitteeMember[] = [
    {
      id: 'pan-1',
      namaLengkap: schoolProfile.kepalaSekolah,
      nip: schoolProfile.nipKepalaSekolah,
      jabatanPanitia: 'Penanggung Jawab',
      tugas: 'Pengarah & Penanggung Jawab Umum Ujian',
      ruangTugas: 'Sekretariat',
      noKartu: 'PAN-001',
    },
    {
      id: 'pan-2',
      namaLengkap: ketua ? formatTeacherDisplayName(ketua) : 'Ketua Panitia Ujian',
      nip: ketua?.nip || '-',
      jabatanPanitia: 'Ketua Panitia',
      tugas: 'Koordinator Pelaksanaan & Naskah Soal',
      ruangTugas: 'Sekretariat',
      noKartu: 'PAN-002',
    },
    {
      id: 'pan-3',
      namaLengkap: pengawasA ? formatTeacherDisplayName(pengawasA) : 'Pengawas Ruang 01',
      nip: pengawasA?.nip || '-',
      jabatanPanitia: 'Pengawas Ruang',
      tugas: 'Pengawas Sesi Ujian Ruang 01',
      ruangTugas: 'Ruang Ujian 01',
      noKartu: 'PGW-001',
    },
    {
      id: 'pan-4',
      namaLengkap: pengawasC ? formatTeacherDisplayName(pengawasC) : 'Pengawas Ruang 02',
      nip: pengawasC?.nip || '-',
      jabatanPanitia: 'Pengawas Ruang',
      tugas: 'Pengawas Sesi Ujian Ruang 02',
      ruangTugas: 'Ruang Ujian 02',
      noKartu: 'PGW-002',
    },
  ];

  const sourceStudents = students.filter((s) => s.status === 'Aktif').slice(0, 24);
  const participants: ExamParticipant[] =
    sourceStudents.length >= 6
      ? sourceStudents.map((s, idx) => {
          const roomIndex = idx < 12 ? 0 : 1;
          const meja = roomIndex === 0 ? idx + 1 : idx - 11;
          const safeSid = s.id && s.id !== 'undefined' ? s.id : `std-${idx + 1}`;
          return {
            id: `peserta-${safeSid}-${idx + 1}`,
            nomorPeserta: `26-${String(roomIndex + 1).padStart(2, '0')}-${String(idx + 1).padStart(3, '0')}`,
            nisn: s.nisn,
            namaLengkap: s.namaLengkap,
            kelas: s.kelas,
            jenisKelamin: s.jenisKelamin,
            tempatTanggalLahir: `${s.tempatLahir}, ${s.tanggalLahir}`,
            ruangId: rooms[roomIndex].id,
            nomorMeja: meja,
            asalSiswaId: safeSid,
          };
        })
      : buildDemoParticipants(rooms);

  return {
    settings: {
      namaUjian: 'Sumatif Akhir Semester (SAS)',
      singkatanUjian: 'SAS',
      tahunAjaran: schoolProfile.tahunAjaranAktif || '2026/2027',
      semester: schoolProfile.semesterAktif || 'Ganjil',
      kotaTanggal: `${schoolProfile.kotaKabupaten || 'Kota Batam'}, ${new Date().toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })}`,
      kopBaris1: `PEMERINTAH ${schoolProfile.kotaKabupaten ? schoolProfile.kotaKabupaten.toUpperCase() : 'KOTA BATAM'} - DINAS PENDIDIKAN`,
      kopBaris2: schoolProfile.namaSekolah.toUpperCase(),
      kopBaris3: `${schoolProfile.alamat}, ${schoolProfile.kotaKabupaten} ${schoolProfile.kodePos} | Telp. ${schoolProfile.telepon} | Email: ${schoolProfile.email}`,
      kopBaris4: `NPSN: ${schoolProfile.npsn} · Akreditasi: ${schoolProfile.akreditasi} · Website: ${schoolProfile.website}`,
      namaSekolah: schoolProfile.namaSekolah,
      npsn: schoolProfile.npsn,
      kepalaSekolah: schoolProfile.kepalaSekolah,
      nipKepalaSekolah: schoolProfile.nipKepalaSekolah,
      ketuaPanitia: ketua ? formatTeacherDisplayName(ketua) : 'Ketua Panitia Ujian',
      nipKetuaPanitia: ketua?.nip || '-',
    },
    participants,
    rooms,
    committee,
    schedules: [
      {
        id: 'jdw-1',
        hariTanggal: 'Senin, 7 Desember 2026',
        waktuMulai: '07.30',
        waktuSelesai: '09.00',
        mataPelajaran: 'Pendidikan Agama dan Budi Pekerti',
        kodeMapel: 'PABP-01',
        kelasTarget: 'Kelas 1 - 6',
      },
      {
        id: 'jdw-2',
        hariTanggal: 'Senin, 7 Desember 2026',
        waktuMulai: '09.30',
        waktuSelesai: '11.00',
        mataPelajaran: 'Pendidikan Pancasila',
        kodeMapel: 'PPKN-02',
        kelasTarget: 'Kelas 1 - 6',
      },
      {
        id: 'jdw-3',
        hariTanggal: 'Selasa, 8 Desember 2026',
        waktuMulai: '07.30',
        waktuSelesai: '09.00',
        mataPelajaran: 'Bahasa Indonesia',
        kodeMapel: 'BIND-03',
        kelasTarget: 'Kelas 1 - 6',
      },
      {
        id: 'jdw-4',
        hariTanggal: 'Rabu, 9 Desember 2026',
        waktuMulai: '07.30',
        waktuSelesai: '09.30',
        mataPelajaran: 'Matematika',
        kodeMapel: 'MAT-04',
        kelasTarget: 'Kelas 1 - 6',
      },
      {
        id: 'jdw-5',
        hariTanggal: 'Kamis, 10 Desember 2026',
        waktuMulai: '07.30',
        waktuSelesai: '09.00',
        mataPelajaran: 'Ilmu Pengetahuan Alam dan Sosial (IPAS)',
        kodeMapel: 'IPAS-05',
        kelasTarget: 'Kelas 3 - 6',
      },
      {
        id: 'jdw-6',
        hariTanggal: 'Jumat, 11 Desember 2026',
        waktuMulai: '07.30',
        waktuSelesai: '09.00',
        mataPelajaran: 'Bahasa Inggris & Seni Rupa',
        kodeMapel: 'BING-06',
        kelasTarget: 'Kelas 1 - 6',
      },
    ],
    tataTertibPeserta: DEFAULT_TATA_TERTIB_PESERTA,
    tataTertibPengawas: DEFAULT_TATA_TERTIB_PENGAWAS,
    beritaAcara: {
      nomorBeritaAcara: `BA-SAS/${schoolProfile.npsn}/XII/2026`,
      hariTanggal: 'Senin, 7 Desember 2026',
      waktuPelaksanaan: '07.30 - 09.00 WIB',
      ruangId: 'ruang-01',
      mataPelajaran: 'Bahasa Indonesia',
      nomorTidakHadir: 'Tidak ada (Semua peserta hadir)',
      catatanKejadian: 'Pelaksanaan ujian berjalan dengan tertib, aman, dan lancar tanpa kendala teknis.',
    },
    amplopSoal: {
      mataPelajaran: 'Bahasa Indonesia',
      kodeMapel: 'BIND-03',
      kelasTarget: 'Kelas 6A & 6B',
      hariTanggal: 'Selasa, 8 Desember 2026',
      waktu: '07.30 - 09.00 WIB (90 Menit)',
      ruangId: 'ruang-01',
      jumlahNaskah: 12,
      jumlahCadangan: 2,
      jumlahLembarJawab: 14,
      kodeAmplop: 'AMP-SAS-R01-BIND',
      catatanPengawas: 'Pastikan segel amplop diperiksa bersama peserta sebelum dibuka.',
    },
    lastSavedAt: new Date().toISOString(),
  };
};

export const buildDemoParticipants = (rooms: ExamRoom[]): ExamParticipant[] => {
  const r1 = rooms[0]?.id || 'ruang-01';
  const r2 = rooms[1]?.id || r1;

  return DEMO_STUDENT_NAMES.map((item, idx) => {
    const isFirstRoom = idx < 12;
    return {
      id: `demo-peserta-${idx + 1}`,
      nomorPeserta: `26-${isFirstRoom ? '01' : '02'}-${String(idx + 1).padStart(3, '0')}`,
      nisn: `01584${String(10000 + idx * 137).slice(0, 5)}`,
      namaLengkap: item.nama,
      kelas: item.kelas,
      jenisKelamin: item.jk,
      tempatTanggalLahir: `Batam, ${String((idx % 28) + 1).padStart(2, '0')} Mei 2014`,
      ruangId: isFirstRoom ? r1 : r2,
      nomorMeja: isFirstRoom ? idx + 1 : idx - 11,
    };
  });
};

export const buildDemoAdmUjianState = (
  schoolProfile: SchoolProfile,
  teachers: Teacher[]
): AdmUjianState => {
  const base = createInitialAdmUjianState(schoolProfile, [], teachers);
  return {
    ...base,
    participants: buildDemoParticipants(base.rooms),
    lastSavedAt: new Date().toISOString(),
  };
};
