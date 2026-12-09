export type AdmUjianSection =
  | 'pengaturan_kop'
  | 'peserta_ujian'
  | 'ruang_panitia'
  | 'kartu_peserta'
  | 'kartu_panitia'
  | 'daftar_hadir'
  | 'berita_acara'
  | 'denah_ruang'
  | 'label_meja'
  | 'jadwal_tata_tertib'
  | 'sampul_amplop';

export interface ExamSettings {
  namaUjian: string;
  singkatanUjian: string;
  tahunAjaran: string;
  semester: 'Ganjil' | 'Genap';
  kotaTanggal: string;
  kopBaris1: string;
  kopBaris2: string;
  kopBaris3: string;
  kopBaris4: string;
  namaSekolah: string;
  npsn: string;
  kepalaSekolah: string;
  nipKepalaSekolah: string;
  ketuaPanitia: string;
  nipKetuaPanitia: string;
}

export interface ExamParticipant {
  id: string;
  nomorPeserta: string;
  nisn: string;
  namaLengkap: string;
  kelas: string;
  jenisKelamin: 'L' | 'P';
  tempatTanggalLahir: string;
  ruangId: string;
  nomorMeja: number;
  asalSiswaId?: string;
}

export interface ExamRoom {
  id: string;
  kodeRuang: string;
  namaRuang: string;
  lokasi: string;
  kapasitas: number;
  kolomMeja: number;
  pengawas1: string;
  nipPengawas1: string;
  pengawas2: string;
  nipPengawas2: string;
}

export interface ExamCommitteeMember {
  id: string;
  namaLengkap: string;
  nip: string;
  jabatanPanitia: string;
  tugas: string;
  ruangTugas: string;
  noKartu: string;
}

export interface ExamScheduleItem {
  id: string;
  hariTanggal: string;
  waktuMulai: string;
  waktuSelesai: string;
  mataPelajaran: string;
  kodeMapel: string;
  kelasTarget: string;
}

export interface ExamMinutesData {
  nomorBeritaAcara: string;
  hariTanggal: string;
  waktuPelaksanaan: string;
  ruangId: string;
  mataPelajaran: string;
  jumlahHadirManual?: number;
  nomorTidakHadir: string;
  catatanKejadian: string;
}

export interface ExamEnvelopeConfig {
  mataPelajaran: string;
  kodeMapel: string;
  kelasTarget: string;
  hariTanggal: string;
  waktu: string;
  ruangId: string;
  jumlahNaskah: number;
  jumlahCadangan: number;
  jumlahLembarJawab: number;
  kodeAmplop: string;
  catatanPengawas: string;
}

export interface AdmUjianState {
  settings: ExamSettings;
  participants: ExamParticipant[];
  rooms: ExamRoom[];
  committee: ExamCommitteeMember[];
  schedules: ExamScheduleItem[];
  tataTertibPeserta: string[];
  tataTertibPengawas: string[];
  beritaAcara: ExamMinutesData;
  amplopSoal: ExamEnvelopeConfig;
  lastSavedAt: string;
}
