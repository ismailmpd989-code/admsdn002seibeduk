export type UserRole = 'super_admin' | 'guru' | 'siswa' | 'orang_tua';

export interface UserAccount {
  id: string;
  username: string;
  namaLengkap: string;
  role: UserRole;
  email: string;
  avatar?: string;
  nomorInduk?: string; // NIP atau NISN
  kelasTerkait?: string;
  siswaTerkaitId?: string; // Khusus orang tua
  jabatan?: string;
  telepon?: string;
  password?: string;
}

export interface SchoolProfile {
  namaSekolah: string;
  npsn: string;
  jenjang: 'SD' | 'SMP' | 'SMA' | 'SMK';
  status: 'Negeri' | 'Swasta';
  akreditasi: string;
  kepalaSekolah: string;
  nipKepalaSekolah: string;
  logoUrl?: string; // Uploaded custom logo or preset
  alamat: string;
  kelurahan: string;
  kecamatan: string;
  kotaKabupaten: string;
  provinsi: string;
  kodePos: string;
  telepon: string;
  email: string;
  website: string;
  tahunAjaranAktif: string;
  semesterAktif: 'Ganjil' | 'Genap';
  visi: string;
  misi: string[];
}

export interface Student {
  id: string;
  nis: string;
  nisn: string;
  namaLengkap: string;
  namaPanggilan: string;
  jenisKelamin: 'L' | 'P';
  kelas: string; // Kelas 1A, Kelas 1B, dst. s/d Kelas 6B
  jurusan: string;
  tempatLahir: string;
  tanggalLahir: string;
  agama: 'Islam' | 'Kristen' | 'Katolik' | 'Hindu' | 'Buddha' | 'Konghucu';
  alamat: string;
  teleponSiswa: string;
  namaAyah: string;
  pekerjaanAyah: string;
  namaIbu: string;
  pekerjaanIbu: string;
  teleponOrtu: string;
  tahunMasuk: number;
  asalSekolah: string;
  status: 'Aktif' | 'Lulus' | 'Pindah' | 'Mutasi';
  catatanPrestasi?: string;
  catatanBK?: string;
  fotoUrl?: string;
}

export interface Teacher {
  id: string;
  nip: string;
  nuptk: string;
  namaLengkap: string;
  gelar: string;
  jenisKelamin: 'L' | 'P';
  mataPelajaran: string;
  jabatan: string;
  statusKepegawaian: 'PNS' | 'PPPK' | 'GTT' | 'Honorer';
  email: string;
  telepon: string;
  pendidikanTerakhir: string;
  jamMengajar: number;
  isActive: boolean;
}

export type AttendanceStatus = 'Hadir' | 'Izin' | 'Sakit' | 'Alpa';

export interface AttendanceRecord {
  id: string;
  tanggal: string; // YYYY-MM-DD
  siswaId: string;
  nisn: string;
  namaSiswa: string;
  kelas: string;
  status: AttendanceStatus;
  keterangan?: string;
  waktuAbsen: string; // HH:mm
}

export interface PicketLog {
  id: string;
  tanggal: string;
  hari: string;
  petugasPiket: string[];
  keterlambatan: {
    id: string;
    namaSiswa: string;
    kelas: string;
    jamMasuk: string;
    alasan: string;
    tindakan: string;
  }[];
  guruBerhalangan: {
    id: string;
    namaGuru: string;
    mapel: string;
    kelas: string;
    jamKe: string;
    keterangan: string;
    tugasDiberikan: string;
    guruPengganti?: string;
  }[];
  tamuKunjungan: {
    id: string;
    namaTamu: string;
    asalInstansi: string;
    keperluan: string;
    bertemuDengan: string;
    jamKunjungan: string;
    noHp: string;
  }[];
  catatanInsiden: string;
  statusKondisi: 'Kondusif' | 'Perlu Perhatian' | 'Darurat';
}

export interface SchoolLetter {
  id: string;
  tipe: 'Masuk' | 'Keluar';
  nomorSurat: string;
  nomorAgenda: string;
  tanggalSurat: string;
  tanggalDiterimaKirim: string;
  pengirimAtauTujuan: string;
  perihal: string;
  kategori: 'Dinas Pendidikan' | 'Kemenag' | 'Yayasan' | 'Undangan Kedinasan' | 'Edaran Orang Tua' | 'Kerjasama / MoU' | 'Lainnya';
  statusDisposisi: 'Belum Disposisi' | 'Disposisi: Waka Kurikulum' | 'Disposisi: Waka Kesiswaan' | 'Disposisi: Kepala Tata Usaha' | 'Selesai';
  catatanDisposisi?: string;
  ringkasanIsi: string;
  lampiranAda: boolean;
  fileNama?: string;
  petugasTeacherId?: string;
  petugasNama?: string;
  petugasJabatan?: string;
  petugasNip?: string;
  penandatanganTeacherId?: string;
  penandatanganNama?: string;
  penandatanganJabatan?: string;
  penandatanganNip?: string;
}

export interface EventPhotoDoc {
  id: string;
  namaFile: string;
  dataUrl: string;
  keterangan?: string;
  diunggahOleh?: string;
  tanggalUnggah: string;
}

export interface SchoolEvent {
  id: string;
  judul: string;
  deskripsi: string;
  kategori: 'Akademik' | 'Ujian' | 'Rapat Kedinasan' | 'Ekstrakurikuler' | 'Upacara / Nasional' | 'Hari Libur';
  tanggalMulai: string;
  tanggalSelesai: string;
  lokasi: string;
  penanggungJawab: string;
  targetPeserta: string;
  status: 'Direncanakan' | 'Berlangsung' | 'Selesai';
  fotoKegiatan?: EventPhotoDoc[];
}

export interface ActivityDocumentation {
  id: string;
  judul: string;
  tanggal: string;
  lokasi: string;
  kategori: string;
  ringkasan: string;
  narasiLengkap: string;
  sosmedCaptions: {
    instagram: string;
    whatsappBlast: string;
    facebook: string;
    twitter: string;
  };
  tags: string[];
  totalFoto: number;
}

export interface AcademicGrade {
  id: string;
  siswaId: string;
  namaSiswa: string;
  kelas: string;
  mataPelajaran: string;
  guruPengampu: string;
  semester: string;
  // Kurikulum Merdeka SD: Penilaian Formatif / Harian
  nilaiFormatif1?: number;
  nilaiFormatif2?: number;
  nilaiFormatif3?: number;
  nilaiFormatif4?: number;
  rerataFormatif?: number;
  nilaiTugas: number; // fallback backward compatible
  // Penilaian Sumatif
  nilaiSTS?: number;  // Sumatif Tengah Semester (sebelumnya UTS)
  nilaiUTS: number;   // backward compatible
  nilaiSAS?: number;  // Sumatif Akhir Semester (sebelumnya UAS)
  nilaiUAS: number;   // backward compatible
  nilaiAkhir: number; // Nilai Rapor Akhir
  predikat?: 'A' | 'B' | 'C' | 'D';
  kkm: number;
  status: 'Tuntas' | 'Remedial';
  catatanGuru: string;
  capaianTinggi?: string;
  capaianPerluBimbingan?: string;
}

export interface StudentReportCard {
  siswaId: string;
  namaSiswa: string;
  nis: string;
  nisn: string;
  kelas: string;
  fase: string;
  semester: string;
  tahunAjaran: string;
  grades: AcademicGrade[];
  kehadiran: {
    sakit: number;
    izin: number;
    alpa: number;
  };
  ekskul: {
    nama: string;
    predikat: 'Sangat Baik' | 'Baik' | 'Cukup';
    keterangan: string;
  }[];
  catatanWaliKelas: string;
  peringkatKelas?: number;
  totalSiswaKelas?: number;
}

export interface NotificationItem {
  id: string;
  judul: string;
  pesan: string;
  kategori: 'absensi' | 'surat' | 'piket' | 'akademik' | 'pengumuman';
  targetRole?: UserRole | 'all';
  timestamp: string;
  dibaca: boolean;
  tautanModul?: string;
}

// ======================== TEMA & WARNA DASHBOARD ========================
export interface ThemeConfig {
  primaryColor: string; // Hex color: '#059669', '#2563eb', '#7c3aed', '#dc2626', '#d97706', '#0d9488', '#334155', or custom
  themeName: string;
  themePreset: 'emerald' | 'blue' | 'purple' | 'crimson' | 'amber' | 'teal' | 'slate' | 'custom';
  cardStyle: 'clean' | 'soft' | 'elevated';
  backgroundImageUrl?: string; // Custom uploaded image from PC or preset
  backgroundOpacity: number; // 0.03 to 0.40
  backgroundBlur: number; // 0 to 10
}

// =================== PERANGKAT AJAR & BANK SOAL (SMART AI) ===================
export type PerangkatType = 
  | 'rpm' 
  | 'sts' 
  | 'sas' 
  | 'us' 
  | 'anbk'
  | 'harian'
  | 'cp' 
  | 'atp' 
  | 'prota' 
  | 'promes' 
  | 'lkpd' 
  | 'kktp' 
  | 'jurnal';

export type OpsiPgType = 'ABC' | 'ABCD' | 'ABCDE';

export type LevelKognitifType = 'C1' | 'C2' | 'C3' | 'C4' | 'C5' | 'C6';

export type VisualModeType = 'tanpa' | 'otomatis' | 'semua' | 'kustom';

export type VisualStyleType =
  | 'otomatis'
  | 'ilustrasi_sd'
  | 'diagram_ipa'
  | 'grafik_data'
  | 'geometri_matematika'
  | 'komik_cerita';

export interface DistribusiSoalConfig {
  pilihanGanda: number;
  isianSingkat: number;
  uraian: number;
  menjodohkan: number;
  benarSalah: number;
}

export interface SoalItem {
  nomor: number;
  jenis: 'Pilihan Ganda' | 'Isian Singkat' | 'Uraian' | 'Menjodohkan' | 'Benar/Salah';
  pertanyaan: string;
  stimulus?: string;
  visualImageUrl?: string;
  visualCaption?: string;
  visualPrompt?: string;
  visualStyle?: VisualStyleType;
  pilihan?: {
    a: string;
    b: string;
    c: string;
    d?: string;
    e?: string;
  };
  kunciJawaban: string;
  pembahasan: string;
  levelKognitif: LevelKognitifType;
  indikatorSoal?: string;
  bobot: number;
}

export interface CurriculumDocument {
  id: string;
  tipe: PerangkatType;
  judul: string;
  kelas: 'Kelas 1' | 'Kelas 2' | 'Kelas 3' | 'Kelas 4' | 'Kelas 5' | 'Kelas 6';
  fase: 'Fase A (Kelas 1-2)' | 'Fase B (Kelas 3-4)' | 'Fase C (Kelas 5-6)';
  mataPelajaran: string;
  semester: 'Ganjil' | 'Genap';
  alokasiWaktu?: string;
  topikBab: string;
  modelPembelajaran?: string;
  deskripsiUmum?: string;
  komponenRpm?: {
    identitas: {
      satuanPendidikan: string;
      mataPelajaran: string;
      faseKelas: string;
      alokasiWaktu: string;
      tahunAjaran: string;
      guruPengampu: string;
    };
    capaianPembelajaran: string;
    tujuanPembelajaran: string[];
    profilPelajarPancasila: string[];
    saranaPrasarana: string[];
    targetPesertaDidik: string;
    pemahamanBermakna: string;
    pertanyaanPemantik: string[];
    kegiatanPembelajaran: {
      pendahuluan: string[];
      inti: string[];
      penutup: string[];
    };
    asesmen: {
      diagnostik: string;
      formatif: string;
      sumatif: string;
    };
    pengayaanRemedial: string;
    refleksiGuruDanSiswa: string;
  };
  soalList?: SoalItem[];
  jumlahSoal?: number;
  jenisSoal?: string;
  opsiPg?: OpsiPgType;
  distribusiSoal?: DistribusiSoalConfig;
  levelKognitifTarget?: LevelKognitifType[];
  visualMode?: VisualModeType;
  visualStyle?: VisualStyleType;
  visualPromptCustom?: string;
  lampiranLkpd?: string;
  rubrikPenilaian?: string;
  kontenTeksLengkap?: string;
  penyusun: string;
  nipPenyusun?: string;
  tanggalDibuat: string;
  isAiGenerated: boolean;
}
