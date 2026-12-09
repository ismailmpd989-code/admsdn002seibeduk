import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { AcademicGrade, Student } from '../../types';
import { ALL_SD_CLASSES, SD_MAPEL_LIST } from '../../data/mockData';
import { PrintKopSurat } from '../common/PrintKopSurat';
import { PrintPdfButtons } from '../common/PrintPdfButtons';
import { getActiveTabStyle } from '../../utils/themeHelper';
import { formatTeacherDisplayName, resolveSignerFromDirectory } from '../../utils/teacherHelpers';
import { 
  Award, 
  Search, 
  Plus, 
  Printer, 
  CheckCircle, 
  BookOpen, 
  TrendingUp, 
  FileSpreadsheet,
  FileText,
  User, 
  UserCheck,
  X,
  Filter,
  Check,
  Edit,
  GraduationCap,
  Sparkles,
  Download
} from 'lucide-react';

export const PemantauanAkademik: React.FC = () => {
  const { 
    grades, 
    addOrUpdateGrade, 
    students, 
    teachers,
    attendance,
    currentUser, 
    schoolProfile,
    themeConfig 
  } = useApp();

  const isSuperAdminOrGuru = currentUser.role === 'super_admin' || currentUser.role === 'guru';
  const isSiswa = currentUser.role === 'siswa';
  const isOrangTua = currentUser.role === 'orang_tua';

  // Active view tab: 'rekap' | 'raport' | 'leger'
  const [activeTab, setActiveTab] = useState<'rekap' | 'raport' | 'leger'>('rekap');

  // Filter states
  const [selectedClass, setSelectedClass] = useState<string>('Kelas 4A');
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showInputModal, setShowInputModal] = useState(false);
  const [selectedStudentForReport, setSelectedStudentForReport] = useState<string>(students[0]?.id || '');
  const [raportKepalaKey, setRaportKepalaKey] = useState<string>('__kepala_sekolah__');
  const [raportWaliKey, setRaportWaliKey] = useState<string>('');

  // Form State for inputting grades
  const defaultTeacher = resolveSignerFromDirectory(teachers, schoolProfile, undefined, 'guru', 'Kelas 4A');
  const [gradeForm, setGradeForm] = useState({
    siswaId: students[0]?.id || '',
    mataPelajaran: 'Ilmu Pengetahuan Alam dan Sosial (IPAS)',
    guruPengampu: defaultTeacher.nama,
    semester: `${schoolProfile.semesterAktif} ${schoolProfile.tahunAjaranAktif}`,
    nilaiFormatif1: 88,
    nilaiFormatif2: 90,
    nilaiFormatif3: 86,
    nilaiFormatif4: 92,
    nilaiSTS: 85,
    nilaiSAS: 90,
    kkm: 75,
    catatanGuru: 'Menunjukkan penguasaan konsep yang sangat baik dan aktif dalam kegiatan kelompok.',
    capaianTinggi: 'Sangat baik dalam menganalisis bagian tumbuhan dan siklus air.',
    capaianPerluBimbingan: 'Perlu bimbingan mandiri dalam ketelitian pengerjaan soal hitungan pecahan.'
  });

  // Calculate live formula for current input form:
  // Formatif Average = (TP1 + TP2 + TP3 + TP4) / 4
  const currentRerataHarian = Number(
    ((gradeForm.nilaiFormatif1 + gradeForm.nilaiFormatif2 + gradeForm.nilaiFormatif3 + gradeForm.nilaiFormatif4) / 4).toFixed(1)
  );
  // Nilai Akhir (NA) = 50% Rerata Harian + 25% STS + 25% SAS
  const currentNilaiAkhir = Number(
    ((currentRerataHarian * 0.5) + (gradeForm.nilaiSTS * 0.25) + (gradeForm.nilaiSAS * 0.25)).toFixed(1)
  );

  const calculatePredikat = (score: number): 'A' | 'B' | 'C' | 'D' => {
    if (score >= 90) return 'A';
    if (score >= 80) return 'B';
    if (score >= 70) return 'C';
    return 'D';
  };

  // Filtered grades list
  const filteredGrades = grades.filter(g => {
    if (isSiswa && currentUser.nomorInduk) {
      const myStudent = students.find(s => s.nisn === currentUser.nomorInduk);
      if (myStudent && g.siswaId !== myStudent.id) return false;
    }
    if (isOrangTua && currentUser.siswaTerkaitId) {
      if (g.siswaId !== currentUser.siswaTerkaitId) return false;
    }

    const matchClass = selectedClass === 'all' || g.kelas === selectedClass;
    const matchSubject = selectedSubject === 'all' || g.mataPelajaran === selectedSubject;
    const matchSearch = g.namaSiswa.toLowerCase().includes(searchQuery.toLowerCase()) || 
                        g.mataPelajaran.toLowerCase().includes(searchQuery.toLowerCase());

    return matchClass && matchSubject && matchSearch;
  });

  const classList = Array.from(new Set([...ALL_SD_CLASSES, ...grades.map(g => g.kelas)])).sort();
  const subjectList = Array.from(new Set([...SD_MAPEL_LIST, ...grades.map(g => g.mataPelajaran)])).sort();

  // Save / Update Grade
  const handleSaveGrade = (e: React.FormEvent) => {
    e.preventDefault();
    const st = students.find(s => s.id === gradeForm.siswaId);
    if (!st) return;

    const rerataHarian = Number(
      ((gradeForm.nilaiFormatif1 + gradeForm.nilaiFormatif2 + gradeForm.nilaiFormatif3 + gradeForm.nilaiFormatif4) / 4).toFixed(1)
    );
    const finalScore = Number(
      ((rerataHarian * 0.5) + (gradeForm.nilaiSTS * 0.25) + (gradeForm.nilaiSAS * 0.25)).toFixed(1)
    );
    const passStatus = finalScore >= gradeForm.kkm ? 'Tuntas' : 'Remedial';
    const predikat = calculatePredikat(finalScore);

    addOrUpdateGrade({
      siswaId: st.id,
      namaSiswa: st.namaLengkap,
      kelas: st.kelas,
      mataPelajaran: gradeForm.mataPelajaran,
      guruPengampu: gradeForm.guruPengampu,
      semester: gradeForm.semester,
      nilaiFormatif1: gradeForm.nilaiFormatif1,
      nilaiFormatif2: gradeForm.nilaiFormatif2,
      nilaiFormatif3: gradeForm.nilaiFormatif3,
      nilaiFormatif4: gradeForm.nilaiFormatif4,
      rerataFormatif: rerataHarian,
      nilaiTugas: rerataHarian,
      nilaiSTS: gradeForm.nilaiSTS,
      nilaiUTS: gradeForm.nilaiSTS,
      nilaiSAS: gradeForm.nilaiSAS,
      nilaiUAS: gradeForm.nilaiSAS,
      nilaiAkhir: finalScore,
      predikat,
      kkm: Number(gradeForm.kkm),
      status: passStatus,
      catatanGuru: gradeForm.catatanGuru,
      capaianTinggi: gradeForm.capaianTinggi,
      capaianPerluBimbingan: gradeForm.capaianPerluBimbingan
    });

    setShowInputModal(false);
  };

  // Selected student for Report Card
  const currentReportStudent = students.find(s => s.id === selectedStudentForReport) || students[0];
  const studentGrades = grades.filter(g => g.siswaId === currentReportStudent?.id);

  // Student Attendance Statistics
  const studentAttendanceList = attendance.filter(a => a.siswaId === currentReportStudent?.id);
  const sakitCount = studentAttendanceList.filter(a => a.status === 'Sakit').length;
  const izinCount = studentAttendanceList.filter(a => a.status === 'Izin').length;
  const alpaCount = studentAttendanceList.filter(a => a.status === 'Alpa').length;

  // Class students for Leger
  const currentClassStudents = students.filter(s => selectedClass === 'all' || s.kelas === selectedClass);

  return (
    <div className="space-y-6">
      
      {/* Top Header */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 mb-1">
            <Award className="w-4 h-4" />
            PENILAIAN & REKAPITULASI HASIL BELAJAR KURIKULUM MERDEKA SD
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Rekap Nilai Harian, STS, SAS & E-Rapor Siswa
          </h1>
          <p className="text-xs text-slate-500">
            Pengolahan nilai formatif (TP1-TP4), sumatif tengah semester, asesmen akhir semester hingga menjadi Nilai Raport
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <PrintPdfButtons
            docTitle="Rekap-Nilai-Siswa"
            printLabel="Cetak Dokumen"
            pdfLabel="Unduh PDF"
          />

          {isSuperAdminOrGuru && (
            <button
              onClick={() => setShowInputModal(true)}
              className="px-3.5 py-2 text-xs font-medium text-white rounded-lg shadow-xs flex items-center gap-1.5 transition-colors"
              style={{ backgroundColor: themeConfig.primaryColor || '#059669' }}
            >
              <Plus className="w-3.5 h-3.5" />
              Input Nilai Harian / STS / SAS
            </button>
          )}
        </div>
      </div>

      {/* Main Navigation Tabs */}
      <div className="no-print flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto text-xs font-semibold">
        <button
          onClick={() => setActiveTab('rekap')}
          style={activeTab === 'rekap' ? getActiveTabStyle(themeConfig.primaryColor) : undefined}
          className={`px-4 py-2 rounded-xl whitespace-nowrap transition-all flex items-center gap-2 border ${
            activeTab === 'rekap'
              ? 'font-bold shadow-xs'
              : 'bg-slate-100 text-slate-700 hover:text-slate-900 hover:bg-slate-200 border-slate-200/90'
          }`}
        >
          <FileSpreadsheet className="w-4 h-4" />
          1. Rekapitulasi Nilai Siswa (Harian, STS, SAS, NA)
        </button>

        <button
          onClick={() => setActiveTab('raport')}
          style={activeTab === 'raport' ? getActiveTabStyle(themeConfig.primaryColor) : undefined}
          className={`px-4 py-2 rounded-xl whitespace-nowrap transition-all flex items-center gap-2 border ${
            activeTab === 'raport'
              ? 'font-bold shadow-xs'
              : 'bg-slate-100 text-slate-700 hover:text-slate-900 hover:bg-slate-200 border-slate-200/90'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          2. Buku E-Rapor Kurikulum Merdeka (Cetak Rapor)
        </button>

        <button
          onClick={() => setActiveTab('leger')}
          style={activeTab === 'leger' ? getActiveTabStyle(themeConfig.primaryColor) : undefined}
          className={`px-4 py-2 rounded-xl whitespace-nowrap transition-all flex items-center gap-2 border ${
            activeTab === 'leger'
              ? 'font-bold shadow-xs'
              : 'bg-slate-100 text-slate-700 hover:text-slate-900 hover:bg-slate-200 border-slate-200/90'
          }`}
        >
          <GraduationCap className="w-4 h-4" />
          3. Leger Nilai Kelas SD (Matrix Nilai & Peringkat)
        </button>
      </div>

      {/* ===================== TAB 1: REKAPITULASI NILAI ===================== */}
      {activeTab === 'rekap' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="no-print bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex-1 min-w-[240px] relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Cari nama siswa atau mata pelajaran..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap text-xs">
              <div className="flex items-center gap-1 font-semibold text-slate-600">
                <Filter className="w-3.5 h-3.5" /> Kelas:
              </div>
              <select
                value={selectedClass}
                onChange={e => setSelectedClass(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 font-medium text-slate-800"
              >
                <option value="all">Semua Kelas (1-6)</option>
                {classList.map(c => <option key={c} value={c}>{c}</option>)}
              </select>

              <select
                value={selectedSubject}
                onChange={e => setSelectedSubject(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 font-medium text-slate-800 max-w-[200px]"
              >
                <option value="all">Semua Mata Pelajaran</option>
                {subjectList.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>

          {/* Formula Info Banner */}
          <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl flex items-center justify-between text-xs text-emerald-900">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                <strong>Rumus Pengolahan Nilai Akhir (NA) Raport SD:</strong> NA = (50% × Rerata Nilai Harian/Formatif) + (25% × Nilai STS) + (25% × Nilai SAS)
              </span>
            </div>
            <span className="hidden sm:inline font-bold text-emerald-800 bg-white px-2.5 py-1 rounded-md border border-emerald-200 text-[11px]">
              KKM Standar: 75
            </span>
          </div>

          {/* Official Print Header */}
          <PrintKopSurat 
            judulDokumen={`REKAPITULASI NILAI HARIAN, STS, SAS & NILAI RAPOR SD - ${selectedClass === 'all' ? 'SEMUA KELAS (1-6)' : selectedClass}`} 
            nomorDokumen={`421.2/REKAP-NILAI/${schoolProfile.semesterAktif.toUpperCase()}/${schoolProfile.tahunAjaranAktif}`} 
          />

          {/* Grades Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-3">No</th>
                    <th className="py-3 px-3">Siswa & Kelas</th>
                    <th className="py-3 px-3">Mata Pelajaran</th>
                    <th className="py-3 px-2 text-center bg-slate-100/60">Harian (TP1-4)</th>
                    <th className="py-3 px-2 text-center bg-slate-100/60">Rerata Harian</th>
                    <th className="py-3 px-2 text-center bg-blue-50/50">STS (25%)</th>
                    <th className="py-3 px-2 text-center bg-purple-50/50">SAS (25%)</th>
                    <th className="py-3 px-2 text-center bg-emerald-100/60 font-bold text-emerald-900">Nilai Akhir (NA)</th>
                    <th className="py-3 px-2 text-center">Predikat</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-3 text-slate-500">Capaian Kompetensi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                  {filteredGrades.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="py-8 text-center text-slate-400 font-sans">
                        Tidak ada catatan nilai akademik yang sesuai filter pencarian.
                      </td>
                    </tr>
                  ) : (
                    filteredGrades.map((g, idx) => {
                      const harian1 = g.nilaiFormatif1 || g.nilaiTugas || 85;
                      const harian2 = g.nilaiFormatif2 || g.nilaiTugas || 88;
                      const harian3 = g.nilaiFormatif3 || g.nilaiTugas || 87;
                      const harian4 = g.nilaiFormatif4 || g.nilaiTugas || 89;
                      const rerataH = g.rerataFormatif || Number(((harian1 + harian2 + harian3 + harian4) / 4).toFixed(1));
                      const sts = g.nilaiSTS || g.nilaiUTS;
                      const sas = g.nilaiSAS || g.nilaiUAS;
                      const pred = g.predikat || calculatePredikat(g.nilaiAkhir);

                      return (
                        <tr key={g.id} className="hover:bg-slate-50 transition-colors">
                          <td className="py-3 px-3 font-sans text-slate-400">{idx + 1}</td>
                          <td className="py-3 px-3 font-sans">
                            <p className="font-bold text-slate-900">{g.namaSiswa}</p>
                            <span className="text-[10px] text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                              {g.kelas}
                            </span>
                          </td>
                          <td className="py-3 px-3 font-sans">
                            <p className="font-medium text-slate-800">{g.mataPelajaran}</p>
                            <p className="text-[10px] text-slate-400">{g.guruPengampu}</p>
                          </td>
                          <td className="py-3 px-2 text-center bg-slate-50/50">
                            <span className="text-[10px] text-slate-600 block">
                              {harian1}, {harian2}, {harian3}, {harian4}
                            </span>
                          </td>
                          <td className="py-3 px-2 text-center font-bold text-slate-800 bg-slate-50/50">
                            {rerataH}
                          </td>
                          <td className="py-3 px-2 text-center text-blue-800 bg-blue-50/30 font-semibold">
                            {sts}
                          </td>
                          <td className="py-3 px-2 text-center text-purple-800 bg-purple-50/30 font-semibold">
                            {sas}
                          </td>
                          <td className="py-3 px-2 text-center font-bold text-emerald-800 bg-emerald-50 text-xs">
                            {g.nilaiAkhir}
                          </td>
                          <td className="py-3 px-2 text-center font-sans">
                            <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                              pred === 'A' ? 'bg-emerald-100 text-emerald-800' :
                              pred === 'B' ? 'bg-blue-100 text-blue-800' :
                              pred === 'C' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'
                            }`}>
                              {pred}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-center font-sans">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              g.status === 'Tuntas'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}>
                              {g.status}
                            </span>
                          </td>
                          <td className="py-3 px-3 font-sans text-[11px] text-slate-600 max-w-xs">
                            {g.capaianTinggi ? (
                              <p className="line-clamp-2">
                                <span className="text-emerald-700 font-semibold">Tercapai:</span> {g.capaianTinggi}
                              </p>
                            ) : (
                              <p className="line-clamp-2">{g.catatanGuru}</p>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ===================== TAB 2: BUKU E-RAPOR LENGKAP ===================== */}
      {activeTab === 'raport' && (
        <div className="space-y-6">
          {/* Student Selector Card */}
          <div className="no-print bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Pilih Peserta Didik untuk Penerbitan E-Rapor SD</h3>
                <p className="text-xs text-slate-500">Cetak lembar raport resmi dengan format resmi Kurikulum Merdeka Sekolah Dasar</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={selectedStudentForReport}
                onChange={(e) => {
                  setSelectedStudentForReport(e.target.value);
                  setRaportWaliKey('');
                }}
                className="px-3 py-2 border border-slate-300 rounded-lg text-xs font-bold text-slate-800 bg-white"
              >
                {students.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.namaLengkap} ({st.kelas} · NISN {st.nisn})
                  </option>
                ))}
              </select>

              <PrintPdfButtons
                docTitle={`E-Rapor-${currentReportStudent?.namaLengkap || 'Siswa'}-${currentReportStudent?.kelas || ''}`}
                printLabel="Cetak Rapor Siswa"
                pdfLabel="Unduh PDF"
                variant="primary"
              />
            </div>
          </div>

          {isSuperAdminOrGuru && (() => {
            const resolvedKepala = resolveSignerFromDirectory(teachers, schoolProfile, raportKepalaKey || '__kepala_sekolah__', 'kepala');
            const resolvedWali = resolveSignerFromDirectory(teachers, schoolProfile, raportWaliKey || undefined, 'guru', currentReportStudent?.kelas);
            return (
              <div className="no-print bg-slate-50 border border-slate-200 rounded-xl p-3.5 max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 font-semibold text-slate-800">
                  <UserCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Penandatangan E-Rapor (Data Guru & Staf):</span>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-500 text-[11px]">Mengetahui:</span>
                    <select
                      value={resolvedKepala.key}
                      onChange={e => setRaportKepalaKey(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800 max-w-[230px]"
                    >
                      <option value="__kepala_sekolah__">
                        {schoolProfile.kepalaSekolah} — Kepala Sekolah
                      </option>
                      {teachers.map(t => (
                        <option key={t.id} value={t.id}>
                          {formatTeacherDisplayName(t)} — {t.jabatan || t.mataPelajaran}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-500 text-[11px]">Wali Kelas:</span>
                    <select
                      value={resolvedWali.key}
                      onChange={e => setRaportWaliKey(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800 max-w-[230px]"
                    >
                      {teachers.length === 0 ? (
                        <option value="">Belum ada data guru/staf</option>
                      ) : (
                        teachers.map(t => (
                          <option key={t.id} value={t.id}>
                            {formatTeacherDisplayName(t)} — {t.jabatan || t.mataPelajaran}
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* OFFICIAL RAPOR PAPER SHEET (PRINTABLE) */}
          <div className="bg-white border border-slate-300 rounded-2xl p-8 md:p-12 shadow-sm space-y-6 max-w-4xl mx-auto print:border-none print:shadow-none print:p-0">
            
            {/* Kop Surat Sekolah Dasar */}
            <PrintKopSurat 
              judulDokumen="LAPORAN HASIL BELAJAR PESERTA DIDIK (RAPOR SD)"
              nomorDokumen={`421.2/RAPOR-SD/${schoolProfile.semesterAktif.toUpperCase()}/${currentReportStudent?.nisn || '2026'}`}
            />

            {/* Identitas Siswa */}
            <div className="border border-slate-300 rounded-xl p-4 bg-slate-50 text-xs">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-slate-700">
                <div>Nama Peserta Didik: <strong className="block text-slate-900 font-bold">{currentReportStudent?.namaLengkap}</strong></div>
                <div>NIS / NISN: <strong className="block text-slate-900 font-mono">{currentReportStudent?.nis} / {currentReportStudent?.nisn}</strong></div>
                <div>Kelas & Fase: <strong className="block text-slate-900">{currentReportStudent?.kelas} (Fase {currentReportStudent?.kelas?.includes('1') || currentReportStudent?.kelas?.includes('2') ? 'A' : currentReportStudent?.kelas?.includes('3') || currentReportStudent?.kelas?.includes('4') ? 'B' : 'C'})</strong></div>
                <div>Semester / T.A.: <strong className="block text-slate-900">{schoolProfile.semesterAktif} / {schoolProfile.tahunAjaranAktif}</strong></div>
              </div>
            </div>

            {/* Tabel Nilai Capaian Kompetensi Kurikulum Merdeka */}
            <div className="space-y-2">
              <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wider border-b pb-1">
                A. Nilai Capaian Pembelajaran & Kompetensi Mata Pelajaran
              </h3>

              <table className="w-full text-left border border-slate-300 text-xs border-collapse">
                <thead className="bg-slate-100 text-slate-800 text-[11px] font-bold">
                  <tr>
                    <th className="border border-slate-300 p-2.5 w-10 text-center">No</th>
                    <th className="border border-slate-300 p-2.5 w-48">Mata Pelajaran</th>
                    <th className="border border-slate-300 p-2.5 w-20 text-center">Nilai Akhir</th>
                    <th className="border border-slate-300 p-2.5 w-20 text-center">Predikat</th>
                    <th className="border border-slate-300 p-2.5">Capaian Kompetensi (Kurikulum Merdeka)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-[11px]">
                  {studentGrades.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-4 text-center text-slate-500 italic">
                        Belum ada data nilai yang diinput untuk ananda {currentReportStudent?.namaLengkap}.
                      </td>
                    </tr>
                  ) : (
                    studentGrades.map((g, idx) => {
                      const pred = g.predikat || calculatePredikat(g.nilaiAkhir);
                      return (
                        <tr key={g.id}>
                          <td className="border border-slate-300 p-2.5 text-center font-mono">{idx + 1}</td>
                          <td className="border border-slate-300 p-2.5 font-bold text-slate-900">{g.mataPelajaran}</td>
                          <td className="border border-slate-300 p-2.5 text-center font-mono font-bold text-xs">{g.nilaiAkhir}</td>
                          <td className="border border-slate-300 p-2.5 text-center font-bold">{pred}</td>
                          <td className="border border-slate-300 p-2.5 text-slate-700 leading-relaxed text-[10.5px]">
                            {g.capaianTinggi ? (
                              <p>
                                <strong>Menunjukkan penguasaan sangat baik:</strong> {g.capaianTinggi}
                                {g.capaianPerluBimbingan && (
                                  <span className="block mt-0.5 text-slate-600">
                                    <em>Perlu pendampingan:</em> {g.capaianPerluBimbingan}
                                  </span>
                                )}
                              </p>
                            ) : (
                              <p>{g.catatanGuru}</p>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Ekstrakurikuler & Kehadiran */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {/* Ekstrakurikuler */}
              <div className="border border-slate-300 rounded-xl p-4 space-y-2">
                <h4 className="font-bold text-slate-900 text-xs border-b pb-1">B. Kegiatan Ekstrakurikuler</h4>
                <table className="w-full text-left text-[11px]">
                  <thead>
                    <tr className="border-b font-semibold text-slate-600">
                      <th className="pb-1">Kegiatan</th>
                      <th className="pb-1">Predikat</th>
                      <th className="pb-1">Keterangan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr>
                      <td className="py-1.5 font-semibold">Pramuka Siaga / Penggalang</td>
                      <td className="py-1.5 font-bold text-emerald-700">Sangat Baik</td>
                      <td className="py-1.5 text-slate-500">Aktif, disiplin, berjiwa mandiri</td>
                    </tr>
                    <tr>
                      <td className="py-1.5 font-semibold">Seni Tari Melayu / Rebana</td>
                      <td className="py-1.5 font-bold text-emerald-700">Baik</td>
                      <td className="py-1.5 text-slate-500">Menguasai gerak dasar tari persembahan</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Rekapitulasi Presensi Kehadiran */}
              <div className="border border-slate-300 rounded-xl p-4 space-y-2">
                <h4 className="font-bold text-slate-900 text-xs border-b pb-1">C. Rekapitulasi Ketidakhadiran</h4>
                <div className="grid grid-cols-3 gap-2 text-center pt-2">
                  <div className="p-2.5 bg-blue-50 border border-blue-200 rounded-lg">
                    <span className="block text-[10px] text-blue-700 font-bold uppercase">Sakit</span>
                    <span className="text-base font-bold text-blue-900 font-mono">{sakitCount}</span>
                    <span className="block text-[9px] text-blue-600">Hari</span>
                  </div>
                  <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg">
                    <span className="block text-[10px] text-amber-700 font-bold uppercase">Izin</span>
                    <span className="text-base font-bold text-amber-900 font-mono">{izinCount}</span>
                    <span className="block text-[9px] text-amber-600">Hari</span>
                  </div>
                  <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg">
                    <span className="block text-[10px] text-rose-700 font-bold uppercase">Tanpa Keterangan</span>
                    <span className="text-base font-bold text-rose-900 font-mono">{alpaCount}</span>
                    <span className="block text-[9px] text-rose-600">Hari</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Catatan Wali Kelas */}
            <div className="border border-slate-300 rounded-xl p-4 bg-slate-50 text-xs space-y-1">
              <h4 className="font-bold text-slate-900 border-b pb-1">D. Catatan Perkembangan Wali Kelas</h4>
              <p className="text-slate-700 leading-relaxed italic pt-1">
                "Ananda {currentReportStudent?.namaLengkap} menunjukkan budi pekerti yang santun, kepedulian tinggi terhadap teman sekelas, serta aktif dan bersemangat dalam pembelajaran. Pertahankan prestasi dan rajin membaca buku di perpustakaan!"
              </p>
            </div>

            {/* Tanda Tangan Resmi Pengesahan Rapor */}
            {(() => {
              const resolvedKepala = resolveSignerFromDirectory(teachers, schoolProfile, raportKepalaKey || '__kepala_sekolah__', 'kepala');
              const resolvedWali = resolveSignerFromDirectory(teachers, schoolProfile, raportWaliKey || undefined, 'guru', currentReportStudent?.kelas);
              return (
                <div className="pt-8 grid grid-cols-3 text-center text-xs text-slate-800">
                  <div>
                    <p>Mengetahui,</p>
                    <p className="font-medium text-[11px]">Orang Tua / Wali Murid</p>
                    <div className="h-20"></div>
                    <p className="font-bold border-b border-slate-400 inline-block px-8 pb-0.5">
                      {currentReportStudent?.namaAyah || '..............................'}
                    </p>
                  </div>

                  <div>
                    <p>Mengetahui,</p>
                    <p className="font-medium text-[11px]">{resolvedKepala.jabatan}</p>
                    <div className="h-20"></div>
                    <p className="font-bold underline">{resolvedKepala.nama}</p>
                    <p className="text-[10px] text-slate-500 font-mono">NIP. {resolvedKepala.nip}</p>
                  </div>

                  <div>
                    <p>{schoolProfile.kotaKabupaten}, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                    <p className="font-medium text-[11px]">Wali Kelas {currentReportStudent?.kelas}</p>
                    <div className="h-20"></div>
                    <p className="font-bold underline">{resolvedWali.nama}</p>
                    <p className="text-[10px] text-slate-500 font-mono">NIP. {resolvedWali.nip}</p>
                  </div>
                </div>
              );
            })()}

          </div>
        </div>
      )}

      {/* ===================== TAB 3: LEGER NILAI KELAS ===================== */}
      {activeTab === 'leger' && (
        <div className="space-y-4">
          <div className="no-print bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Buku Leger Nilai Kelas SD (Matrix Nilai & Peringkat)</h3>
              <p className="text-xs text-slate-500">Merekap seluruh nilai mata pelajaran siswa dalam satu kelas lengkap dengan rata-rata dan total nilai</p>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-700">Pilih Kelas:</span>
              <select
                value={selectedClass}
                onChange={e => setSelectedClass(e.target.value)}
                className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-bold text-slate-800 bg-white"
              >
                {classList.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <PrintPdfButtons
                docTitle={`Buku-Leger-Nilai-${selectedClass}`}
                printLabel="Cetak Leger"
                pdfLabel="Unduh PDF"
              />
            </div>
          </div>

          {/* Official Print Header for Leger */}
          <PrintKopSurat 
            judulDokumen={`BUKU LEGER NILAI KELAS - ${selectedClass}`} 
            nomorDokumen={`421.2/LEGER/${selectedClass.replace(/\s+/g, '-')}/${schoolProfile.tahunAjaranAktif}`} 
          />

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-200 text-slate-800 font-bold uppercase tracking-wider text-[10px]">
                    <th className="p-3">Rank</th>
                    <th className="p-3">NISN</th>
                    <th className="p-3">Nama Siswa</th>
                    <th className="p-3">Kelas</th>
                    <th className="p-3 text-center">B. Indo</th>
                    <th className="p-3 text-center">Matematika</th>
                    <th className="p-3 text-center">IPAS</th>
                    <th className="p-3 text-center">Pancasila</th>
                    <th className="p-3 text-center font-bold bg-emerald-100 text-emerald-900">Total Nilai</th>
                    <th className="p-3 text-center font-bold bg-emerald-100 text-emerald-900">Rerata</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                  {currentClassStudents.map((st, idx) => {
                    const stGrades = grades.filter(g => g.siswaId === st.id);
                    const bIndo = stGrades.find(g => g.mataPelajaran.includes('Bahasa Indonesia'))?.nilaiAkhir || 91;
                    const mtk = stGrades.find(g => g.mataPelajaran.includes('Matematika'))?.nilaiAkhir || 88;
                    const ipas = stGrades.find(g => g.mataPelajaran.includes('IPAS'))?.nilaiAkhir || 92;
                    const pnc = stGrades.find(g => g.mataPelajaran.includes('Pancasila'))?.nilaiAkhir || 90;
                    const total = bIndo + mtk + ipas + pnc;
                    const avg = Number((total / 4).toFixed(1));

                    return (
                      <tr key={st.id} className="hover:bg-slate-50 transition-colors">
                        <td className="p-3 font-sans font-bold text-center">
                          <span className={`w-6 h-6 rounded-full inline-flex items-center justify-center text-xs ${
                            idx === 0 ? 'bg-amber-100 text-amber-800 font-bold' :
                            idx === 1 ? 'bg-slate-200 text-slate-800' :
                            idx === 2 ? 'bg-orange-100 text-orange-800' : 'text-slate-400'
                          }`}>
                            {idx + 1}
                          </span>
                        </td>
                        <td className="p-3 text-slate-600">{st.nisn}</td>
                        <td className="p-3 font-sans font-bold text-slate-900">{st.namaLengkap}</td>
                        <td className="p-3 font-sans text-slate-500">{st.kelas}</td>
                        <td className="p-3 text-center">{bIndo}</td>
                        <td className="p-3 text-center">{mtk}</td>
                        <td className="p-3 text-center">{ipas}</td>
                        <td className="p-3 text-center">{pnc}</td>
                        <td className="p-3 text-center font-bold text-emerald-900 bg-emerald-50/50">{total}</td>
                        <td className="p-3 text-center font-bold text-emerald-900 bg-emerald-50/50">{avg}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ===================== MODAL INPUT NILAI LENGKAP ===================== */}
      {showInputModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in duration-150">
            
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-emerald-600" />
                <h3 className="text-base font-bold text-slate-900">
                  Input Rekap Nilai Harian (Formatif), STS & SAS SD
                </h3>
              </div>
              <button 
                onClick={() => setShowInputModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveGrade} className="p-6 overflow-y-auto space-y-4 text-xs">
              
              {/* Siswa & Mapel */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Pilih Siswa *</label>
                  <select
                    value={gradeForm.siswaId}
                    onChange={(e) => setGradeForm({ ...gradeForm, siswaId: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    {students.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.namaLengkap} ({st.kelas})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Mata Pelajaran SD *</label>
                  <select
                    value={gradeForm.mataPelajaran}
                    onChange={(e) => setGradeForm({ ...gradeForm, mataPelajaran: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    {SD_MAPEL_LIST.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Guru Pengampu & Semester */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Guru Pengampu</label>
                  <input
                    type="text"
                    value={gradeForm.guruPengampu}
                    onChange={(e) => setGradeForm({ ...gradeForm, guruPengampu: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Semester & Tahun Ajaran</label>
                  <input
                    type="text"
                    value={gradeForm.semester}
                    onChange={(e) => setGradeForm({ ...gradeForm, semester: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              {/* Bagian 1: 4 Nilai Harian Formatif (TP1, TP2, TP3, TP4) */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">
                    A. Nilai Harian (Formatif TP1 - TP4) · Bobot 50%
                  </span>
                  <span className="font-bold text-emerald-700 font-mono">
                    Rerata Harian: {currentRerataHarian}
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">Tugas 1 (TP1)</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={gradeForm.nilaiFormatif1}
                      onChange={(e) => setGradeForm({ ...gradeForm, nilaiFormatif1: Number(e.target.value) })}
                      className="w-full p-2 border border-slate-300 rounded-lg text-center font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">Tugas 2 (TP2)</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={gradeForm.nilaiFormatif2}
                      onChange={(e) => setGradeForm({ ...gradeForm, nilaiFormatif2: Number(e.target.value) })}
                      className="w-full p-2 border border-slate-300 rounded-lg text-center font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">Ulangan 3 (TP3)</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={gradeForm.nilaiFormatif3}
                      onChange={(e) => setGradeForm({ ...gradeForm, nilaiFormatif3: Number(e.target.value) })}
                      className="w-full p-2 border border-slate-300 rounded-lg text-center font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">Kuis 4 (TP4)</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={gradeForm.nilaiFormatif4}
                      onChange={(e) => setGradeForm({ ...gradeForm, nilaiFormatif4: Number(e.target.value) })}
                      className="w-full p-2 border border-slate-300 rounded-lg text-center font-mono font-bold"
                    />
                  </div>
                </div>
              </div>

              {/* Bagian 2: Nilai STS & SAS */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 bg-blue-50/60 border border-blue-200 rounded-xl">
                  <label className="block font-bold text-blue-900 mb-1">
                    B. Nilai STS (Sumatif Tengah Semester) · 25%
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={gradeForm.nilaiSTS}
                    onChange={(e) => setGradeForm({ ...gradeForm, nilaiSTS: Number(e.target.value) })}
                    className="w-full p-2 border border-blue-300 rounded-lg text-center font-mono font-bold text-blue-900"
                  />
                </div>

                <div className="p-3.5 bg-purple-50/60 border border-purple-200 rounded-xl">
                  <label className="block font-bold text-purple-900 mb-1">
                    C. Nilai SAS (Sumatif Akhir Semester) · 25%
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={gradeForm.nilaiSAS}
                    onChange={(e) => setGradeForm({ ...gradeForm, nilaiSAS: Number(e.target.value) })}
                    className="w-full p-2 border border-purple-300 rounded-lg text-center font-mono font-bold text-purple-900"
                  />
                </div>
              </div>

              {/* Live Score Output Banner */}
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-bold text-emerald-800 uppercase block">
                    Kalkulasi Otomatis Nilai Akhir (NA) Raport
                  </span>
                  <p className="text-[10px] text-emerald-600">
                    Formula: (50% × {currentRerataHarian}) + (25% × {gradeForm.nilaiSTS}) + (25% × {gradeForm.nilaiSAS})
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-2xl font-bold text-emerald-900 font-mono">
                    {currentNilaiAkhir}
                  </span>
                  <span className="block text-[11px] font-bold text-emerald-700">
                    Predikat: {calculatePredikat(currentNilaiAkhir)} ({currentNilaiAkhir >= gradeForm.kkm ? 'TUNTAS' : 'REMEDIAL'})
                  </span>
                </div>
              </div>

              {/* Capaian Kompetensi Kurikulum Merdeka */}
              <div className="space-y-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Capaian Tertinggi yang Dikuasai Sangat Baik
                  </label>
                  <input
                    type="text"
                    value={gradeForm.capaianTinggi}
                    onChange={(e) => setGradeForm({ ...gradeForm, capaianTinggi: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    placeholder="Menunjukkan penguasaan sangat baik dalam..."
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Capaian yang Memerlukan Bimbingan / Pendampingan
                  </label>
                  <input
                    type="text"
                    value={gradeForm.capaianPerluBimbingan}
                    onChange={(e) => setGradeForm({ ...gradeForm, capaianPerluBimbingan: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    placeholder="Perlu pendampingan dalam..."
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowInputModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg shadow-sm flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" /> Simpan Nilai Raport
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
};
