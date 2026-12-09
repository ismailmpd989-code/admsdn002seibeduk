import { SchoolProfile, Student, Teacher } from '../../types';
import {
  AdmUjianState,
  ExamCommitteeMember,
  ExamParticipant,
  ExamRoom,
  ExamSettings,
} from '../../types/exam';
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

export const normalizeRombelName = (raw?: string): string => {
  const cleaned = (raw || '').replace(/\s+/g, ' ').trim();
  return cleaned || 'Tanpa Kelas';
};

const buildRombelSlug = (kelas: string): string => {
  const slug = kelas
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'umum';
};

const buildRombelShortCode = (kelas: string, index: number): string => {
  const withoutKelas = kelas.replace(/^kelas\s+/i, '').trim();
  const compact = withoutKelas.replace(/[^a-zA-Z0-9]+/g, '').toUpperCase();
  if (compact && compact.length <= 6) {
    return `R-${compact}`;
  }
  return `R-${String(index + 1).padStart(2, '0')}`;
};

const pickRoomSupervisors = (
  kelas: string,
  teachers: Teacher[],
  roomIdx: number
): { pengawas1?: Teacher; pengawas2?: Teacher } => {
  const activeTeachers = teachers.filter((t) => t.isActive);
  const pool = activeTeachers.length > 0 ? activeTeachers : teachers;
  if (pool.length === 0) return {};

  const shortToken = kelas.replace(/^kelas\s+/i, '').trim().toLowerCase();
  const fullToken = kelas.trim().toLowerCase();

  const waliIdx = pool.findIndex((t) => {
    const info = `${t.jabatan || ''} ${t.mataPelajaran || ''}`.toLowerCase();
    return (
      (fullToken && info.includes(fullToken)) ||
      (shortToken &&
        (info.includes(`kelas ${shortToken}`) ||
          info.includes(`guru ${shortToken}`) ||
          info.endsWith(shortToken)))
    );
  });

  const idx1 = waliIdx >= 0 ? waliIdx : roomIdx % pool.length;
  const pengawas1 = pool[idx1];
  const idx2 = pool.length > 1 ? (idx1 + 1) % pool.length : idx1;
  const pengawas2 = pool.length > 1 ? pool[idx2] : undefined;

  return { pengawas1, pengawas2 };
};

const pickKetuaPanitia = (teachers: Teacher[]): Teacher | undefined => {
  const activeTeachers = teachers.filter((t) => t.isActive);
  const pool = activeTeachers.length > 0 ? activeTeachers : teachers;
  return pool[1] || pool[0];
};

export const syncExamSettingsWithSchool = (
  prevSettings: Partial<ExamSettings> | undefined,
  schoolProfile: SchoolProfile,
  teachers: Teacher[]
): ExamSettings => {
  const ketua = pickKetuaPanitia(teachers);
  const kota = schoolProfile.kotaKabupaten || 'Kota Batam';
  const defaultKotaTanggal = `${kota}, ${new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })}`;

  return {
    namaUjian: prevSettings?.namaUjian || 'Sumatif Akhir Semester (SAS)',
    singkatanUjian: prevSettings?.singkatanUjian || 'SAS',
    tahunAjaran: schoolProfile.tahunAjaranAktif || prevSettings?.tahunAjaran || '2026/2027',
    semester: schoolProfile.semesterAktif || prevSettings?.semester || 'Ganjil',
    kotaTanggal: prevSettings?.kotaTanggal || defaultKotaTanggal,
    kopBaris1: `PEMERINTAH ${kota.toUpperCase()} - DINAS PENDIDIKAN`,
    kopBaris2: schoolProfile.namaSekolah.toUpperCase(),
    kopBaris3: `${schoolProfile.alamat}, ${kota} ${schoolProfile.kodePos} | Telp. ${schoolProfile.telepon} | Email: ${schoolProfile.email}`,
    kopBaris4: `NPSN: ${schoolProfile.npsn} · Akreditasi: ${schoolProfile.akreditasi} · Website: ${schoolProfile.website}`,
    namaSekolah: schoolProfile.namaSekolah,
    npsn: schoolProfile.npsn,
    kepalaSekolah: schoolProfile.kepalaSekolah,
    nipKepalaSekolah: schoolProfile.nipKepalaSekolah,
    ketuaPanitia: ketua
      ? formatTeacherDisplayName(ketua)
      : prevSettings?.ketuaPanitia || 'Ketua Panitia Ujian',
    nipKetuaPanitia: ketua?.nip || prevSettings?.nipKetuaPanitia || '-',
  };
};

export const buildRombelRoomsAndParticipants = ({
  students,
  teachers,
  existingRooms = [],
  existingParticipants = [],
  filterKelas = 'all',
}: {
  students: Student[];
  teachers: Teacher[];
  existingRooms?: ExamRoom[];
  existingParticipants?: ExamParticipant[];
  filterKelas?: string;
}): { rooms: ExamRoom[]; participants: ExamParticipant[] } => {
  const activeStudents = students.filter(
    (s) => s.status === 'Aktif' && (filterKelas === 'all' || normalizeRombelName(s.kelas) === filterKelas)
  );

  if (activeStudents.length === 0) {
    const { pengawas1, pengawas2 } = pickRoomSupervisors('Kelas 1A', teachers, 0);
    return {
      rooms: [
        {
          id: 'ruang-kelas-1a',
          kodeRuang: 'R-1A',
          namaRuang: 'Ruang Kelas 1A',
          lokasi: 'Ruang Belajar Kelas 1A',
          kapasitas: 16,
          kolomMeja: 4,
          pengawas1: pengawas1 ? formatTeacherDisplayName(pengawas1) : 'Guru Pengawas 1',
          nipPengawas1: pengawas1?.nip || '-',
          pengawas2: pengawas2 ? formatTeacherDisplayName(pengawas2) : 'Guru Pengawas 2',
          nipPengawas2: pengawas2?.nip || '-',
        },
      ],
      participants: [],
    };
  }

  // Kelompokkan siswa berdasarkan kelas / rombel masing-masing
  const groupedMap = new Map<string, Student[]>();
  activeStudents.forEach((student) => {
    const rombel = normalizeRombelName(student.kelas);
    const list = groupedMap.get(rombel) || [];
    list.push(student);
    groupedMap.set(rombel, list);
  });

  const sortedRombels = Array.from(groupedMap.keys()).sort((a, b) =>
    a.localeCompare(b, 'id', { numeric: true, sensitivity: 'base' })
  );

  const usedRoomIds = new Set<string>();
  const usedRoomCodes = new Set<string>();
  const existingParticipantByStudentId = new Map<string, ExamParticipant>();
  const existingParticipantByNisn = new Map<string, ExamParticipant>();

  existingParticipants.forEach((p) => {
    if (p.asalSiswaId) existingParticipantByStudentId.set(p.asalSiswaId, p);
    if (p.nisn) existingParticipantByNisn.set(p.nisn, p);
  });

  const rooms: ExamRoom[] = [];
  const participants: ExamParticipant[] = [];

  sortedRombels.forEach((rombel, roomIdx) => {
    const groupStudents = [...(groupedMap.get(rombel) || [])].sort((a, b) =>
      a.namaLengkap.localeCompare(b.namaLengkap, 'id', { sensitivity: 'base' })
    );

    const baseSlug = buildRombelSlug(rombel);
    let roomId = `ruang-${baseSlug}`;
    if (usedRoomIds.has(roomId)) {
      roomId = `ruang-${baseSlug}-${roomIdx + 1}`;
    }
    usedRoomIds.add(roomId);

    let kodeRuang = buildRombelShortCode(rombel, roomIdx);
    if (usedRoomCodes.has(kodeRuang)) {
      kodeRuang = `R-${String(roomIdx + 1).padStart(2, '0')}`;
    }
    usedRoomCodes.add(kodeRuang);

    const namaRuang = /^ruang\s/i.test(rombel) ? rombel : `Ruang ${rombel}`;
    const existingMatch = existingRooms.find(
      (r) =>
        r.id === roomId ||
        r.kodeRuang.toLowerCase() === kodeRuang.toLowerCase() ||
        r.namaRuang.toLowerCase() === namaRuang.toLowerCase()
    );

    const { pengawas1, pengawas2 } = pickRoomSupervisors(rombel, teachers, roomIdx);
    const neededCapacity = Math.max(8, Math.ceil(groupStudents.length / 4) * 4);
    const hasCustomPengawas1 =
      existingMatch?.pengawas1 &&
      !existingMatch.pengawas1.startsWith('Guru Pengawas') &&
      existingMatch.pengawas1.trim() !== '';
    const hasCustomPengawas2 =
      existingMatch?.pengawas2 &&
      !existingMatch.pengawas2.startsWith('Guru Pengawas') &&
      existingMatch.pengawas2.trim() !== '';

    rooms.push({
      id: roomId,
      kodeRuang,
      namaRuang,
      lokasi: existingMatch?.lokasi || `Ruang Belajar ${rombel}`,
      kapasitas: Math.max(existingMatch?.kapasitas || 0, neededCapacity),
      kolomMeja: existingMatch?.kolomMeja || 4,
      pengawas1: pengawas1
        ? formatTeacherDisplayName(pengawas1)
        : hasCustomPengawas1
          ? existingMatch!.pengawas1
          : 'Guru Pengawas 1',
      nipPengawas1: pengawas1?.nip || existingMatch?.nipPengawas1 || '-',
      pengawas2: pengawas2
        ? formatTeacherDisplayName(pengawas2)
        : hasCustomPengawas2
          ? existingMatch!.pengawas2
          : 'Guru Pengawas 2',
      nipPengawas2: pengawas2?.nip || existingMatch?.nipPengawas2 || '-',
    });

    groupStudents.forEach((s, seatIdx) => {
      const safeSid = s.id && s.id !== 'undefined' ? s.id : `std-${roomIdx + 1}-${seatIdx + 1}`;
      const matchedExisting =
        existingParticipantByStudentId.get(safeSid) ||
        (s.nisn ? existingParticipantByNisn.get(s.nisn) : undefined);

      participants.push({
        id: `peserta-${safeSid}`,
        nomorPeserta: `26-${String(roomIdx + 1).padStart(2, '0')}-${String(seatIdx + 1).padStart(3, '0')}`,
        nisn: s.nisn || matchedExisting?.nisn || '-',
        namaLengkap: s.namaLengkap,
        kelas: rombel,
        jenisKelamin: s.jenisKelamin,
        tempatTanggalLahir: `${s.tempatLahir || 'Batam'}, ${s.tanggalLahir || '-'}`,
        ruangId: roomId,
        nomorMeja: seatIdx + 1,
        asalSiswaId: safeSid,
      });
    });
  });

  return { rooms, participants };
};

export const buildCommitteeFromMasterData = (
  schoolProfile: SchoolProfile,
  teachers: Teacher[],
  rooms: ExamRoom[],
  existingCommittee: ExamCommitteeMember[] = []
): ExamCommitteeMember[] => {
  const ketua = pickKetuaPanitia(teachers);

  const autoCommittee: ExamCommitteeMember[] = [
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
  ];

  rooms.forEach((room, idx) => {
    autoCommittee.push({
      id: `pan-ruang-${room.id}`,
      namaLengkap: room.pengawas1 || `Pengawas ${room.namaRuang}`,
      nip: room.nipPengawas1 || '-',
      jabatanPanitia: 'Pengawas Ruang',
      tugas: `Pengawas Sesi Ujian ${room.namaRuang}`,
      ruangTugas: room.namaRuang,
      noKartu: `PGW-${String(idx + 1).padStart(3, '0')}`,
    });
  });

  // Pertahankan anggota tambahan manual yang bukan entri otomatis pan-1/pan-2/pan-ruang-*
  const customManual = existingCommittee.filter(
    (m) =>
      m.id !== 'pan-1' &&
      m.id !== 'pan-2' &&
      !m.id.startsWith('pan-ruang-') &&
      !/^pan-[34]$/.test(m.id)
  );

  return [...autoCommittee, ...customManual];
};

export const syncAdmUjianWithMasterData = ({
  prev,
  schoolProfile,
  students,
  teachers,
  filterKelas = 'all',
}: {
  prev?: AdmUjianState;
  schoolProfile: SchoolProfile;
  students: Student[];
  teachers: Teacher[];
  filterKelas?: string;
}): AdmUjianState => {
  const base = prev || createInitialAdmUjianState(schoolProfile, students, teachers);
  const settings = syncExamSettingsWithSchool(base.settings, schoolProfile, teachers);
  const { rooms, participants } = buildRombelRoomsAndParticipants({
    students,
    teachers,
    existingRooms: base.rooms,
    existingParticipants: base.participants,
    filterKelas,
  });

  const committee = buildCommitteeFromMasterData(
    schoolProfile,
    teachers,
    rooms,
    base.committee
  );

  const firstRoom = rooms[0];
  const validBeritaRoom =
    rooms.find((r) => r.id === base.beritaAcara?.ruangId) || firstRoom;
  const validAmplopRoom =
    rooms.find((r) => r.id === base.amplopSoal?.ruangId) || firstRoom;
  const amplopCount = participants.filter((p) => p.ruangId === validAmplopRoom?.id).length;

  return {
    ...base,
    settings,
    rooms,
    participants,
    committee,
    beritaAcara: {
      ...base.beritaAcara,
      nomorBeritaAcara: base.beritaAcara?.nomorBeritaAcara || `BA-${settings.singkatanUjian}/${schoolProfile.npsn}/XII/2026`,
      ruangId: validBeritaRoom?.id || firstRoom?.id || 'ruang-kelas-1a',
    },
    amplopSoal: {
      ...base.amplopSoal,
      ruangId: validAmplopRoom?.id || firstRoom?.id || 'ruang-kelas-1a',
      jumlahNaskah: amplopCount > 0 ? amplopCount : base.amplopSoal.jumlahNaskah,
      jumlahLembarJawab: amplopCount > 0 ? amplopCount + (base.amplopSoal.jumlahCadangan || 2) : base.amplopSoal.jumlahLembarJawab,
      kelasTarget:
        validAmplopRoom?.namaRuang.replace(/^Ruang\s+/i, '') || base.amplopSoal.kelasTarget,
    },
    lastSavedAt: new Date().toISOString(),
  };
};

export const createInitialAdmUjianState = (
  schoolProfile: SchoolProfile,
  students: Student[],
  teachers: Teacher[]
): AdmUjianState => {
  const settings = syncExamSettingsWithSchool(undefined, schoolProfile, teachers);
  const activeStudents = students.filter((s) => s.status === 'Aktif');

  let rooms: ExamRoom[];
  let participants: ExamParticipant[];

  if (activeStudents.length > 0) {
    const built = buildRombelRoomsAndParticipants({
      students: activeStudents,
      teachers,
    });
    rooms = built.rooms;
    participants = built.participants;
  } else {
    const rombel6a = pickRoomSupervisors('Kelas 6A', teachers, 0);
    const rombel6b = pickRoomSupervisors('Kelas 6B', teachers, 1);
    rooms = [
      {
        id: 'ruang-kelas-6a',
        kodeRuang: 'R-6A',
        namaRuang: 'Ruang Kelas 6A',
        lokasi: 'Ruang Belajar Kelas 6A',
        kapasitas: 16,
        kolomMeja: 4,
        pengawas1: rombel6a.pengawas1
          ? formatTeacherDisplayName(rombel6a.pengawas1)
          : 'Guru Pengawas 1',
        nipPengawas1: rombel6a.pengawas1?.nip || '-',
        pengawas2: rombel6a.pengawas2
          ? formatTeacherDisplayName(rombel6a.pengawas2)
          : 'Guru Pengawas 2',
        nipPengawas2: rombel6a.pengawas2?.nip || '-',
      },
      {
        id: 'ruang-kelas-6b',
        kodeRuang: 'R-6B',
        namaRuang: 'Ruang Kelas 6B',
        lokasi: 'Ruang Belajar Kelas 6B',
        kapasitas: 16,
        kolomMeja: 4,
        pengawas1: rombel6b.pengawas1
          ? formatTeacherDisplayName(rombel6b.pengawas1)
          : 'Guru Pengawas 3',
        nipPengawas1: rombel6b.pengawas1?.nip || '-',
        pengawas2: rombel6b.pengawas2
          ? formatTeacherDisplayName(rombel6b.pengawas2)
          : 'Guru Pengawas 4',
        nipPengawas2: rombel6b.pengawas2?.nip || '-',
      },
    ];
    participants = buildDemoParticipants(rooms);
  }

  const committee = buildCommitteeFromMasterData(schoolProfile, teachers, rooms);
  const firstRoom = rooms[0];
  const firstRoomCount = participants.filter((p) => p.ruangId === firstRoom?.id).length;

  return {
    settings,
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
      ruangId: firstRoom?.id || 'ruang-kelas-1a',
      mataPelajaran: 'Bahasa Indonesia',
      nomorTidakHadir: 'Tidak ada (Semua peserta hadir)',
      catatanKejadian:
        'Pelaksanaan ujian berjalan dengan tertib, aman, dan lancar tanpa kendala teknis.',
    },
    amplopSoal: {
      mataPelajaran: 'Bahasa Indonesia',
      kodeMapel: 'BIND-03',
      kelasTarget: firstRoom?.namaRuang.replace(/^Ruang\s+/i, '') || 'Kelas 1A',
      hariTanggal: 'Selasa, 8 Desember 2026',
      waktu: '07.30 - 09.00 WIB (90 Menit)',
      ruangId: firstRoom?.id || 'ruang-kelas-1a',
      jumlahNaskah: firstRoomCount || 12,
      jumlahCadangan: 2,
      jumlahLembarJawab: (firstRoomCount || 12) + 2,
      kodeAmplop: `AMP-SAS-${firstRoom?.kodeRuang || 'R01'}-BIND`,
      catatanPengawas: 'Pastikan segel amplop diperiksa bersama peserta sebelum dibuka.',
    },
    lastSavedAt: new Date().toISOString(),
  };
};

export const buildDemoParticipants = (rooms: ExamRoom[]): ExamParticipant[] => {
  const room6a =
    rooms.find((r) => r.namaRuang.toLowerCase().includes('6a')) || rooms[0];
  const room6b =
    rooms.find((r) => r.namaRuang.toLowerCase().includes('6b')) || rooms[1] || room6a;

  let seat6a = 0;
  let seat6b = 0;

  return DEMO_STUDENT_NAMES.map((item, idx) => {
    const is6a = item.kelas === 'Kelas 6A';
    const seatNo = is6a ? ++seat6a : ++seat6b;
    const roomNo = is6a ? '01' : '02';
    return {
      id: `demo-peserta-${idx + 1}`,
      nomorPeserta: `26-${roomNo}-${String(seatNo).padStart(3, '0')}`,
      nisn: `01584${String(10000 + idx * 137).slice(0, 5)}`,
      namaLengkap: item.nama,
      kelas: item.kelas,
      jenisKelamin: item.jk,
      tempatTanggalLahir: `Batam, ${String((idx % 28) + 1).padStart(2, '0')} Mei 2014`,
      ruangId: is6a ? room6a?.id || 'ruang-kelas-6a' : room6b?.id || 'ruang-kelas-6b',
      nomorMeja: seatNo,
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
