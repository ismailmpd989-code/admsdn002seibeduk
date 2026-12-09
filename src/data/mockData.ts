import { 
  SchoolProfile, 
  UserAccount, 
  Student, 
  Teacher, 
  AttendanceRecord, 
  PicketLog, 
  SchoolLetter, 
  SchoolEvent, 
  ActivityDocumentation, 
  AcademicGrade, 
  NotificationItem,
  CurriculumDocument,
  ThemeConfig 
} from '../types';

export const ALL_SD_CLASSES = [
  'Kelas 1A', 'Kelas 1B',
  'Kelas 2A', 'Kelas 2B',
  'Kelas 3A', 'Kelas 3B',
  'Kelas 4A', 'Kelas 4B',
  'Kelas 5A', 'Kelas 5B',
  'Kelas 6A', 'Kelas 6B'
];

export const SD_MAPEL_LIST = [
  'Pendidikan Pancasila',
  'Bahasa Indonesia',
  'Matematika',
  'Ilmu Pengetahuan Alam dan Sosial (IPAS)',
  'Pendidikan Agama dan Budi Pekerti',
  'Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)',
  'Seni Rupa & Prakarya',
  'Seni Musik / Tari',
  'Bahasa Inggris (Mulok)',
  'Budaya Melayu Riau (Mulok Daerah)'
];

export const initialThemeConfig: ThemeConfig = {
  primaryColor: '#059669', // Hijau Zamrud Kemendikbud
  themeName: 'Hijau Zamrud Edukasi',
  themePreset: 'emerald',
  cardStyle: 'clean',
  backgroundImageUrl: '',
  backgroundOpacity: 0.08,
  backgroundBlur: 0
};

export const initialSchoolProfile: SchoolProfile = {
  namaSekolah: 'SD Negeri 002 Sei Beduk Kota Batam',
  npsn: '10404456',
  jenjang: 'SD',
  status: 'Negeri',
  akreditasi: 'A (Unggul)',
  kepalaSekolah: 'Hj. Nurhayati, S.Pd., M.M.',
  nipKepalaSekolah: '19681120 199303 2 004',
  logoUrl: '',
  alamat: 'Jl. S. Parman, Duriangkang, Kec. Sei Beduk',
  kelurahan: 'Duriangkang',
  kecamatan: 'Sei Beduk',
  kotaKabupaten: 'Kota Batam',
  provinsi: 'Kepulauan Riau',
  kodePos: '29437',
  telepon: '(0778) 736-2211',
  email: 'sdn002seibeduk.batam@gmail.com',
  website: 'https://sdn002seibeduk-batam.sch.id',
  tahunAjaranAktif: '2026/2027',
  semesterAktif: 'Ganjil',
  visi: 'Mewujudkan peserta didik yang bertaqwa, berakhlak mulia, cerdas, terampil, berkarakter Profil Pelajar Pancasila dan berwawasan lingkungan.',
  misi: [
    'Menanamkan nilai-nilai keimanan, ketaqwaan, dan budi pekerti luhur dalam keseharian siswa SD.',
    'Menyelenggarakan pembelajaran Kurikulum Merdeka yang menyenangkan, interaktif, dan berpusat pada anak.',
    'Meningkatkan kemampuan literasi dasar, numerasi, dan penguasaan sains sejak usia dini.',
    'Membina bakat minat siswa di bidang seni budaya Melayu, olahraga, dan kepramukaan Siaga & Penggalang.',
    'Membangun sinergi harmonis antara sekolah, komite, dan orang tua wali murid di lingkungan Sei Beduk Kota Batam.'
  ]
};

export const initialUsers: UserAccount[] = [
  {
    id: 'usr-admin-1',
    username: 'admin',
    namaLengkap: 'Ismail, S.Pd.I., M.Pd',
    role: 'super_admin',
    email: 'ismailspdi37@gmail.com',
    nomorInduk: '19870512 201101 1 003',
    jabatan: 'Koordinator Tata Usaha & Administrator SIMS SD',
    telepon: '0812-7489-3321',
    password: 'admin'
  },
  {
    id: 'usr-guru-1',
    username: 'guru',
    namaLengkap: 'Zuraida, S.Pd.SD',
    role: 'guru',
    email: 'zuraida@sdn002seibeduk.sch.id',
    nomorInduk: '19790415 200604 2 012',
    kelasTerkait: 'Kelas 4A',
    jabatan: 'Guru Kelas 4A & Pembina Pramuka Penggalang',
    telepon: '0812-7098-7654'
  },
  {
    id: 'usr-siswa-1',
    username: 'siswa',
    namaLengkap: 'Muhammad Al-Fatih Pratama',
    role: 'siswa',
    email: 'alfatih.pratama@siswa.sdn002seibeduk.sch.id',
    nomorInduk: '0158429103',
    kelasTerkait: 'Kelas 4A',
    jabatan: 'Ketua Kelas 4A'
  },
  {
    id: 'usr-ortu-1',
    username: 'ortu',
    namaLengkap: 'H. Suryadi, S.T.',
    role: 'orang_tua',
    email: 'suryadi.batam@gmail.com',
    siswaTerkaitId: 'std-1',
    jabatan: 'Ketua Paguyuban Orang Tua Siswa SD Kelas 4A',
    telepon: '0812-7011-8822'
  }
];

export const initialStudents: Student[] = [
  // Kelas 1
  {
    id: 'std-4',
    nis: '26270101',
    nisn: '0186201948',
    namaLengkap: 'Raffi Ahmad Pratama',
    namaPanggilan: 'Raffi',
    jenisKelamin: 'L',
    kelas: 'Kelas 1A',
    jurusan: 'Kurikulum Merdeka SD',
    tempatLahir: 'Batam',
    tanggalLahir: '2019-09-15',
    agama: 'Islam',
    alamat: 'Perumahan Nusa Indah Blok B No. 12, Mangsang, Sei Beduk',
    teleponSiswa: '0852-7811-2233',
    namaAyah: 'Ahmad Fauzi',
    pekerjaanAyah: 'Teknisi Industri',
    namaIbu: 'Nurjanah',
    pekerjaanIbu: 'Pedagang',
    teleponOrtu: '0852-7811-2233',
    tahunMasuk: 2026,
    asalSekolah: 'RA Al-Ikhlas Sei Beduk',
    status: 'Aktif',
    catatanPrestasi: 'Juara 1 Lomba Hafalan Surat Pendek Juz Amma FASI'
  },
  {
    id: 'std-7',
    nis: '26270102',
    nisn: '0189445102',
    namaLengkap: 'Zahra Humaira Azzahra',
    namaPanggilan: 'Zahra',
    jenisKelamin: 'P',
    kelas: 'Kelas 1B',
    jurusan: 'Kurikulum Merdeka SD',
    tempatLahir: 'Batam',
    tanggalLahir: '2019-11-04',
    agama: 'Islam',
    alamat: 'Perum Pancur Biru Lestari 2 Blok G No. 14, Duriangkang',
    teleponSiswa: '0812-6655-4433',
    namaAyah: 'Irwan Setiawan',
    pekerjaanAyah: 'Wiraswasta',
    namaIbu: 'Fatimah Az-Zahra',
    pekerjaanIbu: 'Guru Honorer',
    teleponOrtu: '0812-6655-4433',
    tahunMasuk: 2026,
    asalSekolah: 'TK Pembina 1 Batam',
    status: 'Aktif'
  },

  // Kelas 2
  {
    id: 'std-8',
    nis: '25260201',
    nisn: '0173429188',
    namaLengkap: 'Arya Bima Sena',
    namaPanggilan: 'Arya',
    jenisKelamin: 'L',
    kelas: 'Kelas 2A',
    jurusan: 'Kurikulum Merdeka SD',
    tempatLahir: 'Tanjungpinang',
    tanggalLahir: '2018-05-12',
    agama: 'Islam',
    alamat: 'Kavling Sei Beduk Indah Blok D No. 20',
    teleponSiswa: '0813-9090-1122',
    namaAyah: 'Bambang Kusuma',
    pekerjaanAyah: 'PNS Bea Cukai',
    namaIbu: 'Ratna Juwita',
    pekerjaanIbu: 'Ibu Rumah Tangga',
    teleponOrtu: '0813-9090-1122',
    tahunMasuk: 2025,
    asalSekolah: 'TK Pertiwi Duriangkang',
    status: 'Aktif',
    catatanPrestasi: 'Juara 2 Lomba Menggambar Bertema Lingkungan Sekolah Sehat'
  },
  {
    id: 'std-5',
    nis: '25260202',
    nisn: '0177712399',
    namaLengkap: 'Nadhira Salsabila',
    namaPanggilan: 'Nadhira',
    jenisKelamin: 'P',
    kelas: 'Kelas 2B',
    jurusan: 'Kurikulum Merdeka SD',
    tempatLahir: 'Batam',
    tanggalLahir: '2018-11-20',
    agama: 'Islam',
    alamat: 'Perumahan Bukit Kemuning Blok D No. 3, Sei Beduk',
    teleponSiswa: '0812-7788-4411',
    namaAyah: 'M. Ridwan, S.E.',
    pekerjaanAyah: 'Staf Logistik Kabil',
    namaIbu: 'Dewi Lestari',
    pekerjaanIbu: 'Wiraswasta',
    teleponOrtu: '0812-7788-4411',
    tahunMasuk: 2025,
    asalSekolah: 'TK Aisyiyah Batam',
    status: 'Aktif',
    catatanPrestasi: 'Juara 1 Lomba Mewarnai Tingkat SD Kecamatan Sei Beduk'
  },

  // Kelas 3
  {
    id: 'std-9',
    nis: '24250301',
    nisn: '0168392110',
    namaLengkap: 'Bilqis Anindya Maheswari',
    namaPanggilan: 'Bilqis',
    jenisKelamin: 'P',
    kelas: 'Kelas 3A',
    jurusan: 'Kurikulum Merdeka SD',
    tempatLahir: 'Batam',
    tanggalLahir: '2017-02-18',
    agama: 'Islam',
    alamat: 'Perumahan GMP Blok B2 No. 10, Sei Beduk',
    teleponSiswa: '0812-5544-3322',
    namaAyah: 'Hendra Gunawan',
    pekerjaanAyah: 'Karyawan Swasta',
    namaIbu: 'Yuliana',
    pekerjaanIbu: 'Apoteker',
    teleponOrtu: '0812-5544-3322',
    tahunMasuk: 2024,
    asalSekolah: 'TK Mutiara Hati',
    status: 'Aktif'
  },
  {
    id: 'std-10',
    nis: '24250302',
    nisn: '0164829105',
    namaLengkap: 'Reyhan Al-Farizi',
    namaPanggilan: 'Reyhan',
    jenisKelamin: 'L',
    kelas: 'Kelas 3B',
    jurusan: 'Kurikulum Merdeka SD',
    tempatLahir: 'Batam',
    tanggalLahir: '2017-08-25',
    agama: 'Islam',
    alamat: 'Kavling Bida Ayu Pintu 2 No. 45',
    teleponSiswa: '0853-2211-9988',
    namaAyah: 'Faisal Basri',
    pekerjaanAyah: 'Buruh Industri',
    namaIbu: 'Halimah',
    pekerjaanIbu: 'Pedagang Kuliner',
    teleponOrtu: '0853-2211-9988',
    tahunMasuk: 2024,
    asalSekolah: 'TK Al-Furqon',
    status: 'Aktif'
  },

  // Kelas 4
  {
    id: 'std-1',
    nis: '23240401',
    nisn: '0158429103',
    namaLengkap: 'Muhammad Al-Fatih Pratama',
    namaPanggilan: 'Fatih',
    jenisKelamin: 'L',
    kelas: 'Kelas 4A',
    jurusan: 'Kurikulum Merdeka SD',
    tempatLahir: 'Batam',
    tanggalLahir: '2016-06-14',
    agama: 'Islam',
    alamat: 'Perumahan Bida Ayu Blok F No. 22, Tanjung Piayu, Sei Beduk, Batam',
    teleponSiswa: '0812-7011-8822',
    namaAyah: 'H. Suryadi, S.T.',
    pekerjaanAyah: 'Karyawan Swasta Mukakuning Batamindo',
    namaIbu: 'dr. Siti Aisyah',
    pekerjaanIbu: 'Dokter Puskesmas Sei Beduk',
    teleponOrtu: '0812-7011-8822',
    tahunMasuk: 2023,
    asalSekolah: 'TK Pertiwi Duriangkang Batam',
    status: 'Aktif',
    catatanPrestasi: 'Juara 1 Lomba Cerdas Cermat Sains SD Tingkat Kecamatan Sei Beduk 2026'
  },
  {
    id: 'std-2',
    nis: '23240402',
    nisn: '0159123845',
    namaLengkap: 'Aisyah Putri Ramadhani',
    namaPanggilan: 'Aisyah',
    jenisKelamin: 'P',
    kelas: 'Kelas 4A',
    jurusan: 'Kurikulum Merdeka SD',
    tempatLahir: 'Tanjungpinang',
    tanggalLahir: '2016-07-28',
    agama: 'Islam',
    alamat: 'Kavling Bukit Sentosa Blok C No. 15, Sei Beduk, Batam',
    teleponSiswa: '0813-6455-7799',
    namaAyah: 'Drs. Herman Syahputra',
    pekerjaanAyah: 'PNS Pemko Batam',
    namaIbu: 'Mariani, S.Pd.',
    pekerjaanIbu: 'Guru PAUD',
    teleponOrtu: '0813-6455-7799',
    tahunMasuk: 2023,
    asalSekolah: 'TK Pembina Batam',
    status: 'Aktif',
    catatanPrestasi: 'Juara 2 Lomba Menari Tradisional Melayu Batam Festival Seni Siswa SD'
  },
  {
    id: 'std-3',
    nis: '23240403',
    nisn: '0155429104',
    namaLengkap: 'Daniel Christian Simanjuntak',
    namaPanggilan: 'Daniel',
    jenisKelamin: 'L',
    kelas: 'Kelas 4A',
    jurusan: 'Kurikulum Merdeka SD',
    tempatLahir: 'Batam',
    tanggalLahir: '2016-03-09',
    agama: 'Kristen',
    alamat: 'Perumahan GMP Duriangkang Blok A4 No. 8, Sei Beduk, Batam',
    teleponSiswa: '0821-7233-4455',
    namaAyah: 'Jansen Simanjuntak',
    pekerjaanAyah: 'Wiraswasta Bengkel Otomotif',
    namaIbu: 'Marta Siregar',
    pekerjaanIbu: 'Ibu Rumah Tangga',
    teleponOrtu: '0821-7233-4455',
    tahunMasuk: 2023,
    asalSekolah: 'TK Cahaya Kasih Batam',
    status: 'Aktif',
    catatanPrestasi: 'Peraih Medali Perunggu Olimpiade Matematika Nalaria Realistik (OMNR) SD'
  },
  {
    id: 'std-11',
    nis: '23240404',
    nisn: '0157788991',
    namaLengkap: 'Shakira Naura Salsabila',
    namaPanggilan: 'Shakira',
    jenisKelamin: 'P',
    kelas: 'Kelas 4B',
    jurusan: 'Kurikulum Merdeka SD',
    tempatLahir: 'Batam',
    tanggalLahir: '2016-05-19',
    agama: 'Islam',
    alamat: 'Perumahan Puri Agung Blok R No. 7, Mangsang',
    teleponSiswa: '0813-2211-7788',
    namaAyah: 'Joko Susilo',
    pekerjaanAyah: 'Wiraswasta',
    namaIbu: 'Endang Purwanti',
    pekerjaanIbu: 'Guru SD',
    teleponOrtu: '0813-2211-7788',
    tahunMasuk: 2023,
    asalSekolah: 'TK Kartini Batam',
    status: 'Aktif'
  },

  // Kelas 5
  {
    id: 'std-12',
    nis: '22230501',
    nisn: '0142998811',
    namaLengkap: 'Kenzo Alvaro Tan',
    namaPanggilan: 'Kenzo',
    jenisKelamin: 'L',
    kelas: 'Kelas 5A',
    jurusan: 'Kurikulum Merdeka SD',
    tempatLahir: 'Batam',
    tanggalLahir: '2015-01-30',
    agama: 'Buddha',
    alamat: 'Kavling Sei Beduk Blok K No. 12',
    teleponSiswa: '0812-9988-7766',
    namaAyah: 'Hendra Tan',
    pekerjaanAyah: 'Pedagang Elektronik',
    namaIbu: 'Meilani',
    pekerjaanIbu: 'Wiraswasta',
    teleponOrtu: '0812-9988-7766',
    tahunMasuk: 2022,
    asalSekolah: 'TK Dharma Mulia',
    status: 'Aktif',
    catatanPrestasi: 'Juara 1 Lomba Robotika Pemula Tingkat Pelajar SD'
  },
  {
    id: 'std-13',
    nis: '22230502',
    nisn: '0148112233',
    namaLengkap: 'Tiara Andini Putri',
    namaPanggilan: 'Tiara',
    jenisKelamin: 'P',
    kelas: 'Kelas 5B',
    jurusan: 'Kurikulum Merdeka SD',
    tempatLahir: 'Medan',
    tanggalLahir: '2015-08-11',
    agama: 'Islam',
    alamat: 'Perumahan Bukit Kemuning Blok B No. 9',
    teleponSiswa: '0852-6633-1122',
    namaAyah: 'Andi Saputra',
    pekerjaanAyah: 'Karyawan BUMN',
    namaIbu: 'Sri Wahyuni',
    pekerjaanIbu: 'Bidan',
    teleponOrtu: '0852-6633-1122',
    tahunMasuk: 2022,
    asalSekolah: 'TK Harapan Bangsa',
    status: 'Aktif'
  },

  // Kelas 6
  {
    id: 'std-6',
    nis: '21220601',
    nisn: '0138891230',
    namaLengkap: 'Farel Pratama Putra',
    namaPanggilan: 'Farel',
    jenisKelamin: 'L',
    kelas: 'Kelas 6A',
    jurusan: 'Kurikulum Merdeka SD',
    tempatLahir: 'Batam',
    tanggalLahir: '2014-04-10',
    agama: 'Islam',
    alamat: 'Pancur Biru Lestari Blok E No. 9, Duriangkang, Sei Beduk',
    teleponSiswa: '0813-7288-9900',
    namaAyah: 'Bambang Sudibyo',
    pekerjaanAyah: 'Pekerja Galangan Kapal Batu Ampar',
    namaIbu: 'Wahyuni',
    pekerjaanIbu: 'Penjahit',
    teleponOrtu: '0813-7288-9900',
    tahunMasuk: 2021,
    asalSekolah: 'TK Hang Tuah Batam',
    status: 'Aktif',
    catatanPrestasi: 'Pemimpin Upacara Bendera Hari Pramuka & Ketua Regu Garuda Penggalang SD'
  },
  {
    id: 'std-14',
    nis: '21220602',
    nisn: '0139944321',
    namaLengkap: 'Kevin Jonathan Silalahi',
    namaPanggilan: 'Kevin',
    jenisKelamin: 'L',
    kelas: 'Kelas 6B',
    jurusan: 'Kurikulum Merdeka SD',
    tempatLahir: 'Batam',
    tanggalLahir: '2014-10-02',
    agama: 'Katolik',
    alamat: 'Perumahan Bida Ayu Pintu 1 Blok C No. 5',
    teleponSiswa: '0821-4455-6677',
    namaAyah: 'Anton Silalahi',
    pekerjaanAyah: 'Staf Administrasi Pelabuhan',
    namaIbu: 'Theresia Hutapea',
    pekerjaanIbu: 'Perawat RSUD Embung Fatimah',
    teleponOrtu: '0821-4455-6677',
    tahunMasuk: 2021,
    asalSekolah: 'TK Santa Maria Batam',
    status: 'Aktif',
    catatanPrestasi: 'Juara 2 Lomba Catur SD Tingkat Kota Batam'
  }
];

export const initialTeachers: Teacher[] = [
  {
    id: 'tch-1',
    nip: '19790415 200604 2 012',
    nuptk: '7442754656300022',
    namaLengkap: 'Zuraida',
    gelar: 'S.Pd.SD',
    jenisKelamin: 'P',
    mataPelajaran: 'Guru Kelas 4 (Tematik & IPAS)',
    jabatan: 'Wali Kelas 4A & Pembina Pramuka Penggalang',
    statusKepegawaian: 'PNS',
    email: 'zuraida@sdn002seibeduk.sch.id',
    telepon: '0812-7098-7654',
    pendidikanTerakhir: 'S1 PGSD Universitas Terbuka Batam',
    jamMengajar: 28,
    isActive: true
  },
  {
    id: 'tch-2',
    nip: '19820820 200801 1 008',
    nuptk: '8537758660200013',
    namaLengkap: 'Dedi Saputra',
    gelar: 'S.Pd.I.',
    jenisKelamin: 'L',
    mataPelajaran: 'Pendidikan Agama Islam (PAI) & Budi Pekerti',
    jabatan: 'Koordinator Keagamaan & Pembina Rohis SD',
    statusKepegawaian: 'PNS',
    email: 'dedi.saputra@sdn002seibeduk.sch.id',
    telepon: '0813-6411-2233',
    pendidikanTerakhir: 'S1 Tarbiyah STAI Ibnu Sina Batam',
    jamMengajar: 24,
    isActive: true
  },
  {
    id: 'tch-3',
    nip: '19880912 201402 2 006',
    nuptk: '9641763665300031',
    namaLengkap: 'Rina Marlina',
    gelar: 'S.Pd.SD',
    jenisKelamin: 'P',
    mataPelajaran: 'Guru Kelas 1 (Calistung Dasar & Profil Pancasila)',
    jabatan: 'Wali Kelas 1A & Pembina UKS / Dokter Kecil',
    statusKepegawaian: 'PPPK',
    email: 'rina.marlina@sdn002seibeduk.sch.id',
    telepon: '0852-7100-3344',
    pendidikanTerakhir: 'S1 PGSD Universitas Riau',
    jamMengajar: 28,
    isActive: true
  },
  {
    id: 'tch-4',
    nip: '19910325 201903 1 009',
    nuptk: '4351767669130082',
    namaLengkap: 'Budi Hartono',
    gelar: 'S.Pd.',
    jenisKelamin: 'L',
    mataPelajaran: 'Pendidikan Jasmani, Olahraga & Kesehatan (PJOK)',
    jabatan: 'Koordinator Petugas Piket & Pelatih Senam Anak Sehat',
    statusKepegawaian: 'PNS',
    email: 'budi.hartono@sdn002seibeduk.sch.id',
    telepon: '0812-7554-3210',
    pendidikanTerakhir: 'S1 Pendidikan Jasmani UNP',
    jamMengajar: 24,
    isActive: true
  },
  {
    id: 'tch-5',
    nip: '19950510 202201 2 015',
    nuptk: '2140770671230043',
    namaLengkap: 'Siti Fatimah',
    gelar: 'S.Pd.',
    jenisKelamin: 'P',
    mataPelajaran: 'Seni Rupa, Seni Budaya & Bahasa Inggris SD',
    jabatan: 'Guru Kelas 2B & Pembina Seni Tari Melayu',
    statusKepegawaian: 'GTT',
    email: 'siti.fatimah@sdn002seibeduk.sch.id',
    telepon: '0813-7234-5678',
    pendidikanTerakhir: 'S1 Pendidikan Bahasa UMRAH',
    jamMengajar: 24,
    isActive: true
  },
  {
    id: 'tch-6',
    nip: '19850214 201001 1 011',
    nuptk: '5142763665200042',
    namaLengkap: 'Agus Setiawan',
    gelar: 'S.Pd.SD',
    jenisKelamin: 'L',
    mataPelajaran: 'Guru Kelas 6 (Persiapan Asesmen Akhir Jenjang SD & AKM)',
    jabatan: 'Wali Kelas 6A & Koordinator Tim Asesmen Sekolah',
    statusKepegawaian: 'PNS',
    email: 'agus.setiawan@sdn002seibeduk.sch.id',
    telepon: '0812-6899-1234',
    pendidikanTerakhir: 'S1 PGSD UPI Bandung',
    jamMengajar: 28,
    isActive: true
  }
];

export const initialAttendance: AttendanceRecord[] = [
  {
    id: 'att-1',
    tanggal: '2026-10-14',
    siswaId: 'std-1',
    nisn: '0158429103',
    namaSiswa: 'Muhammad Al-Fatih Pratama',
    kelas: 'Kelas 4A',
    status: 'Hadir',
    waktuAbsen: '06:45',
    keterangan: 'Tepat waktu via Tap Kartu Pelajar Digital'
  },
  {
    id: 'att-2',
    tanggal: '2026-10-14',
    siswaId: 'std-2',
    nisn: '0159123845',
    namaSiswa: 'Aisyah Putri Ramadhani',
    kelas: 'Kelas 4A',
    status: 'Hadir',
    waktuAbsen: '06:50',
    keterangan: 'Tepat waktu via Tap Kartu Pelajar Digital'
  },
  {
    id: 'att-3',
    tanggal: '2026-10-14',
    siswaId: 'std-3',
    nisn: '0155429104',
    namaSiswa: 'Daniel Christian Simanjuntak',
    kelas: 'Kelas 4A',
    status: 'Sakit',
    waktuAbsen: '07:10',
    keterangan: 'Surat dokter: Demam radang tenggorokan'
  },
  {
    id: 'att-4',
    tanggal: '2026-10-14',
    siswaId: 'std-4',
    nisn: '0186201948',
    namaSiswa: 'Raffi Ahmad Pratama',
    kelas: 'Kelas 1A',
    status: 'Hadir',
    waktuAbsen: '06:40',
    keterangan: 'Hadir diantar orang tua'
  },
  {
    id: 'att-5',
    tanggal: '2026-10-14',
    siswaId: 'std-6',
    nisn: '0138891230',
    namaSiswa: 'Farel Pratama Putra',
    kelas: 'Kelas 6A',
    status: 'Hadir',
    waktuAbsen: '06:30',
    keterangan: 'Petugas Upacara & Pembiasaan Pagi'
  }
];

export const initialPicketLog: PicketLog = {
  id: 'pkt-today',
  tanggal: '2026-10-14',
  hari: 'Rabu',
  petugasPiket: ['Budi Hartono, S.Pd.', 'Siti Fatimah, S.Pd.'],
  keterlambatan: [
    {
      id: 'lat-1',
      namaSiswa: 'Kevin Jonathan Silalahi',
      kelas: 'Kelas 6B',
      jamMasuk: '07:18',
      alasan: 'Hujan deras dan ban motor orang tua bocor di Simpang Piayu',
      tindakan: 'Diberikan pembinaan tertib waktu, dicatat di jurnal, dibimbing membaca buku pojok literasi 10 menit lalu masuk kelas'
    }
  ],
  guruBerhalangan: [
    {
      id: 'abs-1',
      namaGuru: 'Zuraida, S.Pd.SD',
      mapel: 'Guru Kelas 4 (Tematik & IPAS)',
      kelas: 'Kelas 4A',
      jamKe: 'Jam ke 3-4 (08.30 - 09.40)',
      keterangan: 'Menghadiri Pelatihan Guru Penggerak Tingkat Kota di BPMP Kepri',
      tugasDiberikan: 'Mengerjakan Lembar Kerja Peserta Didik (LKPD) halaman 42',
      guruPengganti: 'Siti Fatimah, S.Pd.'
    }
  ],
  tamuKunjungan: [
    {
      id: 'vis-1',
      namaTamu: 'dr. Hendra Pratama & Ns. Maya S.',
      asalInstansi: 'UPTD Puskesmas Sei Beduk Kota Batam',
      keperluan: 'Koordinasi Pelaksanaan BIAS (Bulan Imunisasi Anak Sekolah) Kelas 1 dan 2',
      bertemuDengan: 'Kepala Sekolah (Hj. Nurhayati, S.Pd., M.M.) & Tim UKS',
      jamKunjungan: '08:30 WIB',
      noHp: '0812-7009-8811'
    }
  ],
  catatanInsiden: 'Seluruh kegiatan belajar mengajar dari Kelas 1 sampai Kelas 6 berjalan tertib, aman, dan kondusif. Lapangan olahraga telah dibersihkan setelah senam sehat pagi.',
  statusKondisi: 'Kondusif'
};

export const initialLetters: SchoolLetter[] = [
  {
    id: 'ltr-in-1',
    tipe: 'Masuk',
    nomorSurat: '421.2/1420/DISDIK-SD/2026',
    nomorAgenda: 'AGD/2026/X/089',
    tanggalSurat: '2026-10-10',
    tanggalDiterimaKirim: '2026-10-12',
    pengirimAtauTujuan: 'Dinas Pendidikan Kota Batam - Bidang Pembinaan SD',
    perihal: 'Pemberitahuan Pelaksanaan Gladi Bersih ANBK SD Tahun 2026 Gelombang I & II',
    kategori: 'Dinas Pendidikan',
    statusDisposisi: 'Disposisi: Waka Kurikulum',
    catatanDisposisi: 'Mohon persiapkan laboratorium komputer, pastikan jaringan internet stabil, dan sinkronisasi data Dapodik siswa kelas 5.',
    ringkasanIsi: 'Dinas Pendidikan menetapkan jadwal gladi bersih Asesmen Nasional Berbasis Komputer (ANBK) untuk peserta didik kelas 5 SD mulai tanggal 20 Oktober 2026.',
    lampiranAda: true,
    fileNama: 'Surat_Edaran_ANBK_SD_Batam_2026.pdf'
  },
  {
    id: 'ltr-out-1',
    tipe: 'Keluar',
    nomorSurat: '421.2/045/SDN002-SB/X/2026',
    nomorAgenda: 'AGD-K/2026/054',
    tanggalSurat: '2026-10-13',
    tanggalDiterimaKirim: '2026-10-13',
    pengirimAtauTujuan: 'Seluruh Orang Tua / Wali Murid Kelas 1 s/d 6 SDN 002 Sei Beduk',
    perihal: 'Undangan Rapat Paguyuban Kelas dan Sosialisasi Program Kurikulum Merdeka Semester Ganjil',
    kategori: 'Edaran Orang Tua',
    statusDisposisi: 'Selesai',
    catatanDisposisi: 'Telah disebarkan melalui grup WhatsApp Paguyuban Kelas dan edaran cetak.',
    ringkasanIsi: 'Penyampaian rencana kegiatan pembelajaran terpadu, Proyek P5 bertema Kewirausahaan Lokal Melayu, dan evaluasi hasil belajar tengah semester.',
    lampiranAda: false
  }
];

export const initialEvents: SchoolEvent[] = [
  {
    id: 'ev-1',
    judul: 'Gladi Bersih ANBK Kelas 5 SD Tahun 2026',
    deskripsi: 'Simulasi dan gladi bersih pelaksanaan Asesmen Nasional Berbasis Komputer bagi seluruh siswa sampel kelas 5.',
    kategori: 'Ujian',
    tanggalMulai: '2026-10-20',
    tanggalSelesai: '2026-10-22',
    lokasi: 'Laboratorium Komputer & Multimedia SDN 002 Sei Beduk',
    penanggungJawab: 'Ismail, S.Pd.I., M.Pd (Proktor) & Agus Setiawan, S.Pd.',
    targetPeserta: 'Peserta Didik Kelas 5 (30 Siswa Sampel Utama + 5 Cadangan)',
    status: 'Direncanakan'
  },
  {
    id: 'ev-2',
    judul: 'Gelar Karya P5: Bazar Kreativitas & Budaya Melayu Cilik',
    deskripsi: 'Pameran hasil karya siswa SD dari Kelas 1 sampai Kelas 6 berupa hasta karya daur ulang dan olahan kuliner tradisional khas Kepulauan Riau.',
    kategori: 'Akademik',
    tanggalMulai: '2026-11-05',
    tanggalSelesai: '2026-11-06',
    lokasi: 'Halaman Utama & Koridor Selasar Sekolah',
    penanggungJawab: 'Zuraida, S.Pd.SD & Tim Koordinator P5 SD',
    targetPeserta: 'Seluruh Siswa Kelas 1 - 6, Komite Sekolah & Orang Tua Murid',
    status: 'Direncanakan'
  }
];

export const initialDocumentations: ActivityDocumentation[] = [
  {
    id: 'doc-1',
    judul: 'Upacara Bendera Peringatan Hari Kesaktian Pancasila & Pembiasaan Senam Anak Sehat',
    tanggal: '2026-10-01',
    lokasi: 'Lapangan Upacara SDN 002 Sei Beduk Kota Batam',
    kategori: 'Upacara & Karakter',
    ringkasan: 'Pelaksanaan upacara bendera khidmat yang dipimpin oleh regu Pramuka Siaga & Penggalang dengan pembina upacara Kepala Sekolah.',
    narasiLengkap: 'SD Negeri 002 Sei Beduk menggelar upacara bendera yang diikuti seluruh siswa Kelas 1 sampai Kelas 6 beserta majelis guru. Dalam amanatnya, Ibu Kepala Sekolah Hj. Nurhayati menekankan pentingnya pengamalan nilai-nilai Profil Pelajar Pancasila seperti gotong royong, tepa salira, dan kecintaan pada tanah air Indonesia.',
    sosmedCaptions: {
      instagram: '✨ Membangun generasi unggul berkarakter Profil Pelajar Pancasila! 🇮🇩 Pagi ini seluruh tunas bangsa SDN 002 Sei Beduk Kota Batam mengikuti upacara bendera dengan penuh khidmat. "Anak hebat berkarakter kuat, cerdas, dan santun!"\n\n#SDN002SeiBeduk #SekolahRamahAnak #ProfilPelajarPancasila #MerdekaBelajar #PendidikanDasarBatam',
      whatsappBlast: '*[SDN 002 SEI BEDUK KOTA BATAM]*\nYth. Bapak/Ibu Orang Tua Murid,\nAlhamdulillah upacara bendera dan kegiatan pembiasaan literasi pagi siswa Kelas 1 s/d 6 telah terlaksana dengan lancar dan tertib. Terima kasih atas dukungan Bapak/Ibu yang senantiasa mengantarkan ananda tepat waktu sebelum pukul 07.00 WIB.\nSalam hangat,\nDewan Guru & Staf Tata Usaha.',
      facebook: 'Dokumentasi kegiatan Upacara Pagi SDN 002 Sei Beduk Kota Batam. Siswa-siswi tampak bersemangat menyanyikan lagu Indonesia Raya dan mengheningkan cipta. Mari terus rawat nilai-nilai budi pekerti anak-anak kita sejak dini di jenjang Sekolah Dasar.',
      twitter: 'Semangat pagi dari tunas bangsa SDN 002 Sei Beduk Kota Batam! Upacara bendera hari ini dipimpin petugas cilik Kelas 6 dengan penuh disiplin. 🇮🇩🌱 #MerdekaBelajar #SekolahDasarBatam'
    },
    tags: ['UpacaraBendera', 'ProfilPelajarPancasila', 'KarakterAnakSD', 'SeiBedukBatam'],
    totalFoto: 8
  }
];

export const initialAcademicGrades: AcademicGrade[] = [
  {
    id: 'grd-1',
    siswaId: 'std-1',
    namaSiswa: 'Muhammad Al-Fatih Pratama',
    kelas: 'Kelas 4A',
    mataPelajaran: 'Ilmu Pengetahuan Alam dan Sosial (IPAS)',
    guruPengampu: 'Zuraida, S.Pd.SD',
    semester: 'Ganjil 2026/2027',
    nilaiTugas: 92,
    nilaiUTS: 88,
    nilaiUAS: 95,
    nilaiAkhir: 92.1,
    kkm: 75,
    status: 'Tuntas',
    catatanGuru: 'Sangat memahami materi rantai makanan, fotosintesis tumbuhan, dan siklus air. Aktif dalam eksperimen sains kelompok.'
  },
  {
    id: 'grd-2',
    siswaId: 'std-2',
    namaSiswa: 'Aisyah Putri Ramadhani',
    kelas: 'Kelas 4A',
    mataPelajaran: 'Bahasa Indonesia SD',
    guruPengampu: 'Zuraida, S.Pd.SD',
    semester: 'Ganjil 2026/2027',
    nilaiTugas: 95,
    nilaiUTS: 90,
    nilaiUAS: 92,
    nilaiAkhir: 92.3,
    kkm: 75,
    status: 'Tuntas',
    catatanGuru: 'Kemampuan membaca nyaring dan intonasi sangat baik. Mampu menemukan ide pokok paragraf dengan cepat.'
  },
  {
    id: 'grd-3',
    siswaId: 'std-4',
    namaSiswa: 'Raffi Ahmad Pratama',
    kelas: 'Kelas 1A',
    mataPelajaran: 'Pendidikan Pancasila',
    guruPengampu: 'Rina Marlina, S.Pd.SD',
    semester: 'Ganjil 2026/2027',
    nilaiTugas: 90,
    nilaiUTS: 88,
    nilaiUAS: 92,
    nilaiAkhir: 90.2,
    kkm: 75,
    status: 'Tuntas',
    catatanGuru: 'Mampu menyebutkan simbol dan sila-sila Pancasila serta menunjukkan sikap bersahabat dan santun.'
  },
  {
    id: 'grd-4',
    siswaId: 'std-6',
    namaSiswa: 'Farel Pratama Putra',
    kelas: 'Kelas 6A',
    mataPelajaran: 'Matematika',
    guruPengampu: 'Agus Setiawan, S.Pd.SD',
    semester: 'Ganjil 2026/2027',
    nilaiTugas: 86,
    nilaiUTS: 84,
    nilaiUAS: 88,
    nilaiAkhir: 86.2,
    kkm: 75,
    status: 'Tuntas',
    catatanGuru: 'Menguasai konsep luas bangun ruang lingkaran dan tabung. Sangat siap menghadapi asesmen kelulusan SD.'
  }
];

export const initialNotifications: NotificationItem[] = [
  {
    id: 'notif-1',
    judul: 'Disposisi Surat Dinas Pendidikan Kota Batam',
    pesan: 'Surat Masuk dari Disdik Batam No. 421.2/1420 perihal Jadwal ANBK Jenjang SD 2026 telah terdaftar di buku agenda.',
    kategori: 'surat',
    targetRole: 'all',
    timestamp: '2026-10-14 07:15',
    dibaca: false,
    tautanModul: 'surat'
  },
  {
    id: 'notif-2',
    judul: 'Laporan Siswa Sakit (Kelas 4A)',
    pesan: 'Siswa Daniel Christian Simanjuntak berhalangan hadir (Sakit Demam). Pemberitahuan wali murid telah diterima.',
    kategori: 'absensi',
    targetRole: 'guru',
    timestamp: '2026-10-14 07:15',
    dibaca: false,
    tautanModul: 'absen'
  },
  {
    id: 'notif-3',
    judul: 'Penyusunan Modul Ajar RPM & Bank Soal',
    pesan: 'Fitur Smart AI Kurikulum Merdeka telah siap digunakan untuk menyusun RPM Kelas 1-6, Soal STS, SAS, dan US.',
    kategori: 'akademik',
    targetRole: 'guru',
    timestamp: '2026-10-14 08:00',
    dibaca: false,
    tautanModul: 'perangkat_ajar'
  }
];

// =================== DOKUMEN PERANGKAT AJAR & BANK SOAL (SMART AI) ===================
export const initialCurriculumDocuments: CurriculumDocument[] = [
  {
    id: 'cur-rpm-1',
    tipe: 'rpm',
    judul: 'Modul Ajar / RPM IPAS: Bagian Tubuh Tumbuhan & Fotosintesis',
    kelas: 'Kelas 4',
    fase: 'Fase B (Kelas 3-4)',
    mataPelajaran: 'Ilmu Pengetahuan Alam dan Sosial (IPAS)',
    semester: 'Ganjil',
    alokasiWaktu: '2 JP (2 x 35 Menit)',
    topikBab: 'Bab 1 - Tumbuhan Sumber Kehidupan di Bumi (Topik A: Bagian Tubuh Tumbuhan)',
    modelPembelajaran: 'Problem Based Learning (PBL) Berdiferensiasi',
    deskripsiUmum: 'Perangkat ajar interaktif untuk siswa kelas 4 SD dalam memahami bagian-bagian tumbuhan dan fungsi penting fotosintesis bagi makhluk hidup.',
    komponenRpm: {
      identitas: {
        satuanPendidikan: 'SD Negeri 002 Sei Beduk Kota Batam',
        mataPelajaran: 'Ilmu Pengetahuan Alam dan Sosial (IPAS)',
        faseKelas: 'Fase B / Kelas 4',
        alokasiWaktu: '2 JP (2 x 35 Menit)',
        tahunAjaran: '2026/2027',
        guruPengampu: 'Zuraida, S.Pd.SD'
      },
      capaianPembelajaran: 'Peserta didik menganalisis hubungan antara bentuk serta fungsi bagian tubuh pada tumbuhan (akar, batang, daun, bunga, buah, dan biji) serta kaitannya dengan fotosintesis.',
      tujuanPembelajaran: [
        'Mengidentifikasi bagian-bagian tubuh tumbuhan beserta fungsinya masing-masing melalui pengamatan langsung di halaman sekolah.',
        'Menjelaskan proses fotosintesis secara sederhana dengan bantuan bagan visual fotosintesis.',
        'Menyimpulkan pentingnya fotosintesis bagi ketersediaan oksigen dan makanan bagi manusia serta hewan.'
      ],
      profilPelajarPancasila: [
        'Beriman, Bertakwa kepada Tuhan YME dan Berakhlak Mulia (Mensyukuri ciptaan Tuhan berupa tumbuh-tumbuhan hijau)',
        'Bernalar Kritis (Menganalisis mengapa daun berwarna hijau dan memerlukan sinar matahari)',
        'Bergotong Royong (Bekerja sama dalam kelompok pengamatan spesimen daun dan akar)'
      ],
      saranaPrasarana: [
        'Tumbuhan hidup di pot (koleksi taman sekolah)',
        'Lembar Kerja Peserta Didik (LKPD) bergambar',
        'Kaca pembesar (lup) sederhana',
        'Proyektor dan infografis siklus fotosintesis'
      ],
      targetPesertaDidik: 'Peserta Didik Reguler Kelas 4 SD (28 Siswa) dengan diferensiasi konten visual dan kinestetik',
      pemahamanBermakna: 'Tumbuhan adalah produsen utama di bumi. Tanpa tumbuhan yang berfotosintesis, makhluk hidup di bumi tidak dapat bernapas dan mendapatkan makanan.',
      pertanyaanPemantik: [
        'Anak-anak, mengapa daun sebagian besar berwarna hijau?',
        'Tumbuhan tidak punya mulut seperti kita, lalu bagaimana cara tumbuhan makan?',
        'Apa yang terjadi jika di lingkungan sekolah kita tidak ada pohon sama sekali?'
      ],
      kegiatanPembelajaran: {
        pendahuluan: [
          'Guru menyapa siswa dengan salam hangat, berdoa bersama, dan mengecek kehadiran (5 menit).',
          'Apersepsi: Guru memperlihatkan sehelai daun segar dan setangkai bunga bougenville (5 menit).',
          'Penyampaian tujuan pembelajaran dan aturan kerja kelompok eksplorasi taman sekolah (5 menit).'
        ],
        inti: [
          'Eksplorasi Lapangan: Siswa dibagi menjadi kelompok kecil beranggotakan 4 anak menuju taman sekolah mengamati daun, batang, dan akar tanaman (15 menit).',
          'Diskusi Kelompok: Siswa mencatat hasil pengamatan pada LKPD dan mewarnai diagram bagian tumbuhan (15 menit).',
          'Simulasi Fotosintesis: Siswa memperagakan peran "Matahari", "Air", "Klorofil", dan "Karbondioksida" yang menghasilkan "Oksigen" dan "Gula" (10 menit).',
          'Presentasi: Perwakilan kelompok mempresentasikan hasil amatan di depan kelas secara bergantian (10 menit).'
        ],
        penutup: [
          'Guru bersama siswa menyimpulkan materi pembelajaran hari ini (5 menit).',
          'Refleksi singkat: Apa hal paling menarik yang kalian pelajari hari ini? (3 menit).',
          'Doa penutup dan pesan moral untuk senantiasa menyiram tanaman di rumah (2 menit).'
        ]
      },
      asesmen: {
        diagnostik: 'Tanya jawab pemantik di awal pembelajaran tentang bagian tumbuhan yang siswa ketahui.',
        formatif: 'Observasi keaktifan kerja sama saat observasi taman dan kelengkapan pengisian LKPD kelompok.',
        sumatif: 'Tes lisan dan kuis singkat 5 soal pilihan ganda di akhir topik pembelajaran.'
      },
      pengayaanRemedial: 'Siswa dengan pemahaman cepat diminta membuat kliping 3 jenis daun yang berbeda (menjari, menyirip, sejajar). Siswa remedial didampingi guru dengan media kartu bergambar.',
      refleksiGuruDanSiswa: 'Apakah seluruh siswa antusias saat pengamatan di luar kelas? Bagian mana dari simulasi fotosintesis yang membutuhkan penjelasan visual lebih mendalam?'
    },
    penyusun: 'Zuraida, S.Pd.SD',
    nipPenyusun: '19790415 200604 2 012',
    tanggalDibuat: '2026-10-10',
    isAiGenerated: false
  },
  {
    id: 'cur-sts-1',
    tipe: 'sts',
    judul: 'Naskah Soal STS Matematika Kelas 5 SD (Pecahan & Desimal)',
    kelas: 'Kelas 5',
    fase: 'Fase C (Kelas 5-6)',
    mataPelajaran: 'Matematika',
    semester: 'Ganjil',
    alokasiWaktu: '60 Menit',
    topikBab: 'Operasi Penjumlahan, Pengurangan Pecahan dan Desimal',
    jumlahSoal: 4,
    jenisSoal: 'Kombinasi (Pilihan Ganda & Isian Singkat)',
    deskripsiUmum: 'Naskah Sumatif Tengah Semester (STS) Kurikulum Merdeka lengkap dengan stimulus kontekstual anak SD, kunci jawaban, dan kisi-kisi.',
    soalList: [
      {
        nomor: 1,
        jenis: 'Pilihan Ganda',
        pertanyaan: 'Ibu membeli 1/2 kg gula pasir dan 3/4 kg tepung terigu di warung dekat sekolah. Berapakah berat total belanjaan Ibu seluruhnya?',
        pilihan: {
          a: '4/6 kg',
          b: '5/4 kg (atau 1 1/4 kg)',
          c: '3/8 kg',
          d: '4/4 kg'
        },
        kunciJawaban: 'B',
        pembahasan: 'Samakan penyebut menjadi 4: 1/2 = 2/4. Maka 2/4 + 3/4 = 5/4 kg = 1 1/4 kg.',
        levelKognitif: 'C3',
        indikatorSoal: 'Disajikan cerita kontekstual, siswa dapat menghitung penjumlahan dua pecahan berpenyebut berbeda.',
        bobot: 10
      },
      {
        nomor: 2,
        jenis: 'Pilihan Ganda',
        pertanyaan: 'Pak Budi memiliki sebidang tanah. Sebanyak 0,4 bagian ditanami jagung dan 0,35 bagian ditanami singkong. Bagian tanah yang telah ditanami adalah...',
        pilihan: {
          a: '0,39 bagian',
          b: '0,435 bagian',
          c: '0,75 bagian',
          d: '0,09 bagian'
        },
        kunciJawaban: 'C',
        pembahasan: '0,40 + 0,35 = 0,75 bagian.',
        levelKognitif: 'C2',
        indikatorSoal: 'Siswa dapat menjumlahkan dua bilangan desimal dua angka di belakang koma.',
        bobot: 10
      },
      {
        nomor: 3,
        jenis: 'Isian Singkat',
        pertanyaan: 'Bentuk persen (%) dari pecahan 3/5 adalah ...',
        kunciJawaban: '60%',
        pembahasan: '3/5 x 100% = 300/5 % = 60%.',
        levelKognitif: 'C2',
        indikatorSoal: 'Siswa dapat mengubah bentuk pecahan biasa menjadi bentuk persen.',
        bobot: 15
      },
      {
        nomor: 4,
        jenis: 'Uraian',
        pertanyaan: 'Siti memiliki pita sepanjang 2,5 meter. Siti memberikan pita sepanjang 0,75 meter kepada Lani dan 1,2 meter kepada Dayu untuk menghias kartu ucapan. Berapakah sisa panjang pita Siti sekarang? Tuliskan langkah pengerjaannya!',
        kunciJawaban: '0,55 meter',
        pembahasan: 'Total pita yang diberikan = 0,75 + 1,20 = 1,95 meter. Sisa pita = 2,50 - 1,95 = 0,55 meter.',
        levelKognitif: 'C4',
        indikatorSoal: 'Siswa dapat memecahkan masalah operasi campuran pengurangan desimal dua langkah.',
        bobot: 25
      }
    ],
    penyusun: 'Tim Guru Matematika SD',
    tanggalDibuat: '2026-10-11',
    isAiGenerated: false
  },
  {
    id: 'cur-sas-1',
    tipe: 'sas',
    judul: 'Naskah Soal SAS Bahasa Indonesia Kelas 1 SD (Literasi Menyenangkan)',
    kelas: 'Kelas 1',
    fase: 'Fase A (Kelas 1-2)',
    mataPelajaran: 'Bahasa Indonesia',
    semester: 'Ganjil',
    alokasiWaktu: '60 Menit',
    topikBab: 'Mengenal Huruf, Bunyi Kata, dan Kalimat Sederhana Sehari-hari',
    jumlahSoal: 3,
    jenisSoal: 'Pilihan Ganda & Menyusun Suku Kata',
    deskripsiUmum: 'Soal Sumatif Akhir Semester (SAS) ramah anak kelas 1 SD dengan pilihan ganda bergambar dan menyusun suku kata.',
    soalList: [
      {
        nomor: 1,
        jenis: 'Pilihan Ganda',
        pertanyaan: 'Huruf vokal pada kata "S E K O L A H" adalah...',
        pilihan: {
          a: 'S, K, L, H',
          b: 'E, O, A',
          c: 'S, E, K',
          d: 'L, A, H'
        },
        kunciJawaban: 'B',
        pembahasan: 'Huruf vokal adalah a, i, u, e, o. Pada kata sekolah terdapat e, o, dan a.',
        levelKognitif: 'C1',
        bobot: 15
      },
      {
        nomor: 2,
        jenis: 'Pilihan Ganda',
        pertanyaan: 'Hewan yang diawali dengan suku kata "KU-" adalah...',
        pilihan: {
          a: 'Kambing',
          b: 'Kucing',
          c: 'Kelinci',
          d: 'Kijang'
        },
        kunciJawaban: 'B',
        pembahasan: 'Kucing berawal dari suku kata Ku - cing.',
        levelKognitif: 'C1',
        bobot: 15
      },
      {
        nomor: 3,
        jenis: 'Isian Singkat',
        pertanyaan: 'Lengkapi kalimat santun berikut: "..., bolehkah saya meminjam pensil warnamu?"',
        kunciJawaban: 'Permisi / Maaf / Tolong',
        pembahasan: 'Kata santun untuk meminjam barang teman adalah Permisi atau Tolong.',
        levelKognitif: 'C2',
        bobot: 20
      }
    ],
    penyusun: 'Rina Marlina, S.Pd.SD',
    tanggalDibuat: '2026-10-12',
    isAiGenerated: false
  },
  {
    id: 'cur-us-1',
    tipe: 'us',
    judul: 'Bank Soal Ujian Sekolah (US) / Asesmen Akhir Jenjang SD Kelas 6',
    kelas: 'Kelas 6',
    fase: 'Fase C (Kelas 5-6)',
    mataPelajaran: 'Ilmu Pengetahuan Alam dan Sosial (IPAS)',
    semester: 'Genap',
    alokasiWaktu: '90 Menit',
    topikBab: 'Materi Esensial IPA SD: Rantai Makanan, Energi Alternatif, dan Pelestarian Lingkungan',
    jumlahSoal: 2,
    jenisSoal: 'Pilihan Ganda & Literasi Sains AKM',
    deskripsiUmum: 'Simulasi Ujian Sekolah Standar Kelulusan SD berbasis AKM Sains terintegrasi literasi lingkungan hidup.',
    soalList: [
      {
        nomor: 1,
        jenis: 'Pilihan Ganda',
        stimulus: 'Di sebuah ekosistem sawah terdapat padi, belalang, katak, ular, dan elang. Akibat penggunaan pestisida kimia berlebihan, populasi katak menurun drastis.',
        pertanyaan: 'Dampak langsung yang paling mungkin terjadi pada ekosistem tersebut adalah...',
        pilihan: {
          a: 'Populasi padi meningkat pesat',
          b: 'Populasi belalang meningkat dan tanaman padi rusak',
          c: 'Populasi elang bertambah banyak',
          d: 'Populasi ular meningkat tajam'
        },
        kunciJawaban: 'B',
        pembahasan: 'Katak adalah predator belalang. Jika katak berkurang, populasi belalang melonjak sehingga merusak padi.',
        levelKognitif: 'C4',
        indikatorSoal: 'Siswa dapat menganalisis dampak kepunahan salah satu komponen dalam jaring-jaring makanan.',
        bobot: 20
      },
      {
        nomor: 2,
        jenis: 'Pilihan Ganda',
        pertanyaan: 'Contoh penerapan energi alternatif yang ramah lingkungan dan tidak pernah habis di Kepulauan Riau adalah pemanfaatan...',
        pilihan: {
          a: 'Batu bara untuk pembangkit listrik',
          b: 'Minyak bumi untuk mesin diesel nelayan',
          c: 'Panel surya dan turbin angin pantai',
          d: 'Gas elpiji tabung'
        },
        kunciJawaban: 'C',
        pembahasan: 'Sinar matahari (sel surya) dan angin pesisir adalah sumber energi terbarukan yang ramah lingkungan.',
        levelKognitif: 'C3',
        bobot: 20
      },
      {
        nomor: 3,
        jenis: 'Uraian',
        pertanyaan: 'Sebutkan 3 upaya nyata yang dapat dilakukan oleh siswa Sekolah Dasar untuk melestarikan sumber daya air bersih di lingkungan rumah dan sekolah!',
        kunciJawaban: '1. Mematikan kran air saat tidak digunakan / menyikat gigi. 2. Tidak membuang sampah atau limbah plastik ke selokan/sungai. 3. Menanam pohon/tanaman di sekitar halaman sekolah untuk menjaga daerah resapan air.',
        pembahasan: 'Tiga pilar konservasi air anak SD: hemat penggunaan, cegah polusi, dan perbanyak resapan.',
        levelKognitif: 'C3',
        bobot: 30
      }
    ],
    penyusun: 'Agus Setiawan, S.Pd.SD & Tim Ujian Sekolah',
    tanggalDibuat: '2026-10-13',
    isAiGenerated: false
  }
];
