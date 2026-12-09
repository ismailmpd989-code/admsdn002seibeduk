import React from 'react';
import { useApp } from '../../context/AppContext';
import { 
  Users, 
  GraduationCap, 
  CalendarCheck, 
  Mail, 
  Award, 
  AlertCircle, 
  ArrowUpRight, 
  Calendar, 
  CheckCircle2, 
  Clock, 
  ChevronRight,
  TrendingUp,
  FileText,
  Sparkles,
  Palette,
  Edit3,
  Shield
} from 'lucide-react';
import { SchoolLogo } from '../common/SchoolLogo';
import { canAccessTab } from '../../utils/accessControl';

export const DashboardOverview: React.FC = () => {
  const { 
    schoolProfile, 
    currentUser, 
    students, 
    teachers, 
    attendance, 
    letters, 
    events, 
    picketLog, 
    grades, 
    curriculumDocs,
    themeConfig,
    setActiveTab 
  } = useApp();

  const totalSiswa = students.length;
  const siswaLaki = students.filter(s => s.jenisKelamin === 'L').length;
  const siswaPerempuan = students.filter(s => s.jenisKelamin === 'P').length;

  const totalGuru = teachers.length;
  const guruPns = teachers.filter(t => t.statusKepegawaian === 'PNS').length;

  // Attendance calculation
  const totalHadir = attendance.filter(a => a.status === 'Hadir').length;
  const totalIzin = attendance.filter(a => a.status === 'Izin').length;
  const totalSakit = attendance.filter(a => a.status === 'Sakit').length;
  const totalAlpa = attendance.filter(a => a.status === 'Alpa').length;
  const totalPresensiRecorded = attendance.length || 1;
  const persentaseHadir = Math.round((totalHadir / totalPresensiRecorded) * 100);

  // Letters pending disposition
  const suratPending = letters.filter(l => l.tipe === 'Masuk' && l.statusDisposisi === 'Belum Disposisi');

  // Academic pass rate
  const totalGrades = grades.length || 1;
  const tuntasGrades = grades.filter(g => g.status === 'Tuntas').length;
  const passRate = Math.round((tuntasGrades / totalGrades) * 100);

  // Upcoming events
  const upcomingEvents = events.slice(0, 3);

  // Weekly attendance simulation data
  const attendanceWeekly = [
    { hari: 'Senin', hadir: 98, sakit: 1.2, izin: 0.8 },
    { hari: 'Selasa', hadir: 96.5, sakit: 2.1, izin: 1.4 },
    { hari: 'Rabu', hadir: persentaseHadir, sakit: Math.round((totalSakit / totalPresensiRecorded) * 100), izin: Math.round((totalIzin / totalPresensiRecorded) * 100) },
    { hari: 'Kamis', hadir: 97.2, sakit: 1.5, izin: 1.3 },
    { hari: 'Jumat', hadir: 95.8, sakit: 2.4, izin: 1.8 },
    { hari: 'Sabtu', hadir: 99.0, sakit: 0.5, izin: 0.5 },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <SchoolLogo className="w-16 h-16 md:w-20 md:h-20 shrink-0 drop-shadow-sm hover:scale-105 transition-transform" />
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 mb-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                SEKOLAH DASAR NEGERI · {schoolProfile.namaSekolah.toUpperCase()}
              </div>
              <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">
                Selamat Datang, {currentUser.namaLengkap}
              </h1>
              <p className="text-xs md:text-sm text-slate-500 mt-1">
                Tahun Ajaran <span className="font-mono text-slate-700 font-semibold">{schoolProfile.tahunAjaranAktif}</span> Semester <span className="font-semibold text-slate-700">{schoolProfile.semesterAktif}</span> · Terpantau {totalSiswa} Siswa SD Aktif dan {totalGuru} Guru Terdaftar
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canAccessTab(currentUser, 'perangkat_ajar') && (
              <button
                onClick={() => setActiveTab('perangkat_ajar')}
                className="px-3.5 py-2 text-xs font-bold text-white rounded-lg shadow-xs transition-opacity flex items-center gap-1.5 whitespace-nowrap"
                style={{ backgroundColor: themeConfig.primaryColor || '#059669' }}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Susun RPM & Soal AI
              </button>
            )}
            <button
              onClick={() => setActiveTab('absen')}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
            >
              + Presensi Kelas 1-6
            </button>
            {canAccessTab(currentUser, 'pengguna') && (
              <button
                onClick={() => setActiveTab('pengguna')}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1 whitespace-nowrap"
              >
                <Edit3 className="w-3.5 h-3.5 text-amber-500" />
                Edit Super Admin
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Primary Key Performance Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Siswa Card */}
        <div 
          onClick={() => setActiveTab('buku_induk')}
          className="bg-white border border-slate-200 rounded-xl p-5 hover:border-emerald-300 transition-colors cursor-pointer group shadow-xs"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Siswa Buku Induk (Kelas 1-6)</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">{totalSiswa}</div>
            <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
              <span>L: <strong className="font-mono text-slate-700">{siswaLaki}</strong></span>
              <span>·</span>
              <span>P: <strong className="font-mono text-slate-700">{siswaPerempuan}</strong></span>
              <span>·</span>
              <span className="text-emerald-700 font-medium">12 Rombel SD</span>
            </div>
          </div>
        </div>

        {/* Perangkat Ajar & Soal (Smart AI) Card */}
        <div 
          onClick={() => canAccessTab(currentUser, 'perangkat_ajar') && setActiveTab('perangkat_ajar')}
          className={`bg-white border border-slate-200 rounded-xl p-5 transition-colors group shadow-xs ${
            canAccessTab(currentUser, 'perangkat_ajar') ? 'hover:border-amber-300 cursor-pointer' : ''
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Perangkat Ajar & Soal AI</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center group-hover:bg-amber-500 group-hover:text-white transition-colors">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">{curriculumDocs.length}</div>
            <div className="flex items-center gap-1.5 text-xs text-amber-700 font-semibold mt-1">
              <span>RPM, STS, SAS, US Tersedia</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>

        {/* Guru & Staf Card */}
        <div 
          onClick={() => canAccessTab(currentUser, 'guru') && setActiveTab('guru')}
          className={`bg-white border border-slate-200 rounded-xl p-5 transition-colors group shadow-xs ${
            canAccessTab(currentUser, 'guru') ? 'hover:border-indigo-300 cursor-pointer' : ''
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Guru & Tenaga Didik</span>
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-colors">
              <GraduationCap className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">{totalGuru}</div>
            <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
              <span>PNS: <strong className="font-mono text-slate-700">{guruPns}</strong></span>
              <span>·</span>
              <span>Non-PNS: <strong className="font-mono text-slate-700">{totalGuru - guruPns}</strong></span>
              <span>·</span>
              <span>Sertifikasi A</span>
            </div>
          </div>
        </div>

        {/* Kehadiran Hari Ini Card */}
        <div 
          onClick={() => setActiveTab('absen')}
          className="bg-white border border-slate-200 rounded-xl p-5 hover:border-emerald-300 transition-colors cursor-pointer group shadow-xs"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Kehadiran Hari Ini</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <CalendarCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">{persentaseHadir}%</div>
            <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
              <span>Hadir: <strong className="font-mono text-slate-700">{totalHadir}</strong></span>
              <span>·</span>
              <span>I/S: <strong className="font-mono text-slate-700">{totalIzin + totalSakit}</strong></span>
              <span>·</span>
              <span>Alpa: <strong className="font-mono text-slate-700">{totalAlpa}</strong></span>
            </div>
          </div>
        </div>

        {/* Persuratan & Disposisi Card */}
        <div 
          onClick={() => setActiveTab('surat')}
          className="bg-white border border-slate-200 rounded-xl p-5 hover:border-amber-300 transition-colors cursor-pointer group shadow-xs"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Surat & Disposisi</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center group-hover:bg-amber-600 group-hover:text-white transition-colors">
              <Mail className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">{letters.length}</div>
            <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
              <span>Masuk: <strong className="font-mono text-slate-700">{letters.filter(l => l.tipe === 'Masuk').length}</strong></span>
              <span>·</span>
              <span className={suratPending.length > 0 ? 'text-amber-700 font-semibold' : 'text-slate-500'}>
                {suratPending.length} Butuh Disposisi
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Charts & Picket Log Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Attendance Trend Chart */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Grafik Kehadiran Mingguan Siswa</h2>
              <p className="text-xs text-slate-500">Persentase kehadiran terdata per hari sekolah aktif</p>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600"></span>
                <span>Hadir</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-400"></span>
                <span>Izin/Sakit</span>
              </span>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            {attendanceWeekly.map((item, idx) => (
              <div key={idx} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-slate-700">{item.hari}</span>
                  <span className="font-mono tabular-nums text-slate-600 font-medium">{item.hadir}% Kehadiran</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden flex">
                  <div 
                    className="bg-emerald-600 h-full transition-all duration-500"
                    style={{ width: `${item.hadir}%` }}
                    title={`Hadir: ${item.hadir}%`}
                  ></div>
                  <div 
                    className="bg-amber-400 h-full transition-all duration-500"
                    style={{ width: `${item.sakit + item.izin}%` }}
                    title={`Izin/Sakit: ${item.sakit + item.izin}%`}
                  ></div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Rata-rata kehadiran semester: <strong className="font-mono text-slate-900">97.4%</strong></span>
            <button 
              onClick={() => setActiveTab('absen')}
              className="text-emerald-700 hover:text-emerald-800 font-medium flex items-center gap-1"
            >
              Buka Lembar Rekap Lengkap <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Picket Summary Today */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-slate-900">Laporan Piket Harian</h2>
              <span className={`text-[11px] px-2 py-0.5 rounded font-medium ${
                picketLog.statusKondisi === 'Kondusif' 
                  ? 'bg-emerald-50 text-emerald-700' 
                  : 'bg-amber-50 text-amber-700'
              }`}>
                {picketLog.statusKondisi}
              </span>
            </div>

            <div className="p-3 bg-slate-50 rounded-lg border border-slate-100 mb-4">
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">PETUGAS PIKET HARI INI</p>
              <ul className="text-xs text-slate-700 mt-1 space-y-0.5">
                {picketLog.petugasPiket.map((p, i) => (
                  <li key={i} className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="text-slate-500">Siswa Terlambat</span>
                <span className="font-mono font-bold text-slate-900 tabular-nums">
                  {picketLog.keterlambatan.length} Siswa
                </span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="text-slate-500">Guru Izin / Tugas Luar</span>
                <span className="font-mono font-bold text-slate-900 tabular-nums">
                  {picketLog.guruBerhalangan.length} Guru
                </span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="text-slate-500">Tamu Dinas / Pengawas</span>
                <span className="font-mono font-bold text-slate-900 tabular-nums">
                  {picketLog.tamuKunjungan.length} Kunjungan
                </span>
              </div>
            </div>

            <div className="mt-4 p-3 bg-slate-50 rounded-lg text-xs text-slate-600 border border-slate-100">
              <p className="font-semibold text-slate-700 text-[11px] mb-1">Catatan Lingkungan Sekolah:</p>
              <p className="line-clamp-2 italic">{picketLog.catatanInsiden}</p>
            </div>
          </div>

          {canAccessTab(currentUser, 'piket') && (
            <div className="mt-5 pt-3 border-t border-slate-100">
              <button
                onClick={() => setActiveTab('piket')}
                className="w-full py-2 text-xs font-medium text-center bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg transition-colors"
              >
                Kelola & Cetak Jurnal Piket
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Two columns: Upcoming Events & Academic Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Agenda Terdekat */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Agenda & Kalender Kegiatan Terdekat</h2>
              <p className="text-xs text-slate-500">Jadwal kegiatan akademik, ujian, dan rapat dinas</p>
            </div>
            <button
              onClick={() => setActiveTab('agenda')}
              className="text-xs text-emerald-700 hover:underline font-medium"
            >
              Lihat Kalender
            </button>
          </div>

          <div className="space-y-3">
            {upcomingEvents.map(evt => (
              <div key={evt.id} className="p-3.5 border border-slate-200 rounded-lg hover:border-slate-300 transition-colors">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
                      {evt.kategori}
                    </span>
                    <h3 className="text-sm font-semibold text-slate-900 mt-0.5">{evt.judul}</h3>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-1">{evt.deskripsi}</p>
                  </div>
                  <span className="text-xs font-mono font-medium text-slate-600 bg-slate-100 px-2 py-1 rounded shrink-0">
                    {evt.tanggalMulai}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-2.5 pt-2 border-t border-slate-100">
                  <span>Lokasi: {evt.lokasi}</span>
                  <span>·</span>
                  <span>PJ: {evt.penanggungJawab.split('(')[0]}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Progres Akademik & KKM */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Pemantauan Progres Akademik (KKM: 75)</h2>
              <p className="text-xs text-slate-500">Evaluasi capaian ketuntasan belajar siswa</p>
            </div>
            <button
              onClick={() => setActiveTab('akademik')}
              className="text-xs text-emerald-700 hover:underline font-medium"
            >
              Buku Nilai & Raport
            </button>
          </div>

          <div className="p-4 bg-emerald-50/60 border border-emerald-100 rounded-lg mb-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-emerald-800">Indeks Ketuntasan Semester Ganjil</p>
              <p className="text-2xl font-bold font-mono text-emerald-950 tabular-nums">{passRate}% Tuntas</p>
            </div>
            <div className="text-right text-xs text-emerald-800">
              <p>Total Mapel Terinput: <strong className="font-mono">{grades.length}</strong></p>
              <p>Perlu Remedial: <strong className="font-mono text-rose-700">{grades.filter(g => g.status === 'Remedial').length} Siswa</strong></p>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">SAMPEL CAPAIAN NILAI SISWA TERBARU</p>
            {grades.slice(0, 3).map(g => (
              <div key={g.id} className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg text-xs">
                <div>
                  <p className="font-semibold text-slate-900">{g.namaSiswa}</p>
                  <p className="text-slate-500 text-[11px]">{g.mataPelajaran} · {g.kelas}</p>
                </div>
                <div className="text-right">
                  <span className="font-mono font-bold text-slate-900 text-sm tabular-nums">{g.nilaiAkhir}</span>
                  <span className={`block text-[10px] font-medium ${g.status === 'Tuntas' ? 'text-emerald-700' : 'text-rose-600'}`}>
                    {g.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
