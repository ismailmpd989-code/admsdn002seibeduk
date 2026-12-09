import React, { useState, useMemo, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { ALL_SD_CLASSES } from '../../data/mockData';
import { PrintKopSurat } from '../common/PrintKopSurat';
import { PrintPdfButtons } from '../common/PrintPdfButtons';
import { formatTeacherDisplayName } from '../../utils/teacherHelpers';
import { sortClassNames } from '../../utils/classHelpers';
import { 
  ClipboardList, 
  UserX, 
  UserCheck, 
  Plus, 
  Clock, 
  CheckCircle, 
  Edit3,
  Check,
  Calendar,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

export const JurnalPiket: React.FC = () => {
  const { 
    picketLog, 
    picketSavedDates,
    changePicketDate,
    updatePicketOfficers,
    addLateStudent, 
    addAbsentTeacher, 
    addGuest, 
    updatePicketCondition, 
    teachers,
    students,
    currentUser, 
    schoolProfile 
  } = useApp();

  const dateInputRef = useRef<HTMLInputElement>(null);
  const todayStr = new Date().toISOString().split('T')[0];

  const shiftDateByDays = (dateStr: string, deltaDays: number): string => {
    const [y, m, d] = dateStr.split('-').map(Number);
    if (!y || !m || !d) return todayStr;
    const dt = new Date(y, m - 1, d + deltaDays);
    const yyyy = dt.getFullYear();
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    const dd = String(dt.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };

  const formatTanggalIndo = (dateStr: string): string => {
    const [y, m, d] = dateStr.split('-').map(Number);
    if (!y || !m || !d) return dateStr;
    return new Date(y, m - 1, d).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  const handleOpenCalendar = () => {
    const el = dateInputRef.current;
    if (!el) return;
    try {
      if (typeof el.showPicker === 'function') {
        el.showPicker();
      } else {
        el.focus();
        el.click();
      }
    } catch {
      el.focus();
      el.click();
    }
  };

  const isTeacherOrAdmin = currentUser.role === 'super_admin' || currentUser.role === 'guru';

  const activeTeachers = useMemo(
    () => teachers.filter(t => t.isActive !== false),
    [teachers]
  );

  const classList = useMemo(
    () => sortClassNames(Array.from(new Set([...ALL_SD_CLASSES, ...students.map(s => s.kelas).filter(Boolean)]))),
    [students]
  );

  // Editing picket team panel toggle
  const [isEditingTeam, setIsEditingTeam] = useState(false);

  // Modals state
  const [modalType, setModalType] = useState<'late' | 'teacher' | 'guest' | null>(null);

  // Forms state
  const [lateForm, setLateForm] = useState({
    namaSiswa: '',
    kelas: classList[0] || 'Kelas 4A',
    jamMasuk: '07:15',
    alasan: '',
    tindakan: 'Diberikan pengarahan ramah anak tertib waktu & surat izin masuk kelas'
  });

  const [teacherForm, setTeacherForm] = useState({
    namaGuru: '',
    mapel: '',
    kelas: classList[0] || 'Kelas 4A',
    jamKe: 'Jam 1 - 2 (07.15 - 08.25)',
    keterangan: 'Tugas Dinas Luar / KKG SD',
    tugasDiberikan: '',
    guruPengganti: ''
  });

  const [guestForm, setGuestForm] = useState({
    namaTamu: '',
    asalInstansi: '',
    keperluan: '',
    bertemuDengan: schoolProfile.kepalaSekolah ? `Kepala Sekolah (${schoolProfile.kepalaSekolah})` : 'Kepala Sekolah',
    jamKunjungan: '09:00 - 10:00',
    noHp: ''
  });

  // Resolve coordinator teacher object from live Data Guru & Staf
  const coordinatorName = picketLog.petugasPiket[0] || '';
  const coordinatorTeacher = useMemo(() => {
    if (!coordinatorName) return activeTeachers[0];
    return (
      teachers.find(
        t =>
          formatTeacherDisplayName(t) === coordinatorName ||
          t.namaLengkap.trim().toLowerCase() === coordinatorName.trim().toLowerCase()
      ) || activeTeachers[0]
    );
  }, [teachers, activeTeachers, coordinatorName]);

  const handleChangeCoordinator = (teacherId: string) => {
    const selected = activeTeachers.find(t => t.id === teacherId);
    if (!selected) return;
    const displayName = formatTeacherDisplayName(selected);
    const others = picketLog.petugasPiket.filter(name => name !== displayName);
    updatePicketOfficers([displayName, ...others]);
  };

  const handleToggleTeamMember = (displayName: string) => {
    const exists = picketLog.petugasPiket.includes(displayName);
    if (exists) {
      if (picketLog.petugasPiket.length <= 1) return; // keep at least 1 coordinator
      updatePicketOfficers(picketLog.petugasPiket.filter(name => name !== displayName));
    } else {
      updatePicketOfficers([...picketLog.petugasPiket, displayName]);
    }
  };

  const handleSaveLate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lateForm.namaSiswa) return;
    addLateStudent(lateForm);
    setModalType(null);
    setLateForm({
      namaSiswa: '',
      kelas: classList[0] || 'Kelas 4A',
      jamMasuk: '07:15',
      alasan: '',
      tindakan: 'Diberikan pengarahan ramah anak tertib waktu & surat izin masuk kelas'
    });
  };

  const handleSaveTeacher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacherForm.namaGuru) return;
    addAbsentTeacher(teacherForm);
    setModalType(null);
    setTeacherForm({
      namaGuru: '',
      mapel: '',
      kelas: classList[0] || 'Kelas 4A',
      jamKe: 'Jam 1 - 2 (07.15 - 08.25)',
      keterangan: 'Tugas Dinas Luar / KKG SD',
      tugasDiberikan: '',
      guruPengganti: ''
    });
  };

  const handleSaveGuest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestForm.namaTamu) return;
    addGuest(guestForm);
    setModalType(null);
    setGuestForm({
      namaTamu: '',
      asalInstansi: '',
      keperluan: '',
      bertemuDengan: schoolProfile.kepalaSekolah ? `Kepala Sekolah (${schoolProfile.kepalaSekolah})` : 'Kepala Sekolah',
      jamKunjungan: '09:00 - 10:00',
      noHp: ''
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 mb-1">
            <ClipboardList className="w-4 h-4" />
            LEMBAR JURNAL KETERTIBAN &amp; PIKET HARIAN SEKOLAH
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Jurnal Piket ({picketLog.hari}, {formatTanggalIndo(picketLog.tanggal)})
          </h1>
          <p className="text-xs text-slate-500">
            Pencatatan keterlambatan siswa, guru berhalangan beserta tugas pengganti, dan buku tamu kedinasan
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <PrintPdfButtons
            docTitle={`Jurnal-Piket-${picketLog.tanggal}`}
            printLabel="Cetak Jurnal Piket Hari Ini"
            pdfLabel="Unduh PDF"
          />
        </div>
      </div>

      {/* Calendar Date Adjuster Toolbar */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleOpenCalendar}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
            title="Pilih tanggal kalender untuk menyesuaikan Jurnal Piket"
          >
            <Calendar className="w-4 h-4" />
            <span>Kalender Piket</span>
          </button>

          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => changePicketDate(shiftDateByDays(picketLog.tanggal, -1))}
              className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-white rounded-md transition-colors cursor-pointer"
              title="Hari Sebelumnya"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <input
              ref={dateInputRef}
              type="date"
              value={picketLog.tanggal}
              onChange={e => changePicketDate(e.target.value)}
              aria-label="Tanggal Jurnal Piket"
              className="px-2.5 py-1 text-xs font-mono font-semibold text-slate-800 bg-transparent focus:outline-none cursor-pointer"
            />

            <button
              type="button"
              onClick={() => changePicketDate(shiftDateByDays(picketLog.tanggal, 1))}
              className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-white rounded-md transition-colors cursor-pointer"
              title="Hari Berikutnya"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => changePicketDate(todayStr)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
              picketLog.tanggal === todayStr
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            Hari Ini
          </button>

          <span className="text-xs font-medium text-slate-600 ml-1">
            {picketLog.hari}, {formatTanggalIndo(picketLog.tanggal)}
          </span>
        </div>

        {picketSavedDates.length > 0 && (
          <div className="flex items-center gap-2 text-xs">
            <span className="text-[11px] font-semibold text-slate-500 whitespace-nowrap">
              Riwayat Tanggal:
            </span>
            <select
              value={picketLog.tanggal}
              onChange={e => changePicketDate(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50 font-mono text-slate-700"
            >
              {picketSavedDates.map(d => (
                <option key={d} value={d}>
                  {d} ({formatTanggalIndo(d)})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Status Bar & Duty Officers */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <CheckCircle className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">TIM GURU PIKET BERTUGAS</span>
                {isTeacherOrAdmin && (
                  <button
                    type="button"
                    onClick={() => setIsEditingTeam(prev => !prev)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[10px] font-semibold transition-colors cursor-pointer"
                  >
                    <Edit3 className="w-3 h-3" />
                    {isEditingTeam ? 'Selesai Atur Tim' : 'Pilih dari Data Guru'}
                  </button>
                )}
              </div>
              <p className="text-xs font-semibold text-slate-900 mt-1">
                {picketLog.petugasPiket.length > 0
                  ? picketLog.petugasPiket.join(' · ')
                  : 'Belum ada guru piket dipilih dari Data Guru & Staf'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500">Kondisi Sekolah:</span>
            {isTeacherOrAdmin ? (
              <select
                value={picketLog.statusKondisi}
                onChange={e => updatePicketCondition(e.target.value as 'Kondusif' | 'Perlu Perhatian' | 'Darurat', picketLog.catatanInsiden)}
                className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-slate-50 text-slate-800"
              >
                <option value="Kondusif">🟢 Kondusif &amp; Tertib</option>
                <option value="Perlu Perhatian">🟡 Perlu Perhatian</option>
                <option value="Darurat">🔴 Situasi Darurat</option>
              </select>
            ) : (
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded">
                {picketLog.statusKondisi}
              </span>
            )}
          </div>
        </div>

        {/* Live Selector for Duty Teachers from Data Guru & Staf */}
        {isTeacherOrAdmin && isEditingTeam && (
          <div className="pt-4 border-t border-slate-100 space-y-3">
            {activeTeachers.length === 0 ? (
              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                Belum ada data guru aktif. Silakan tambahkan atau unggah guru di menu Data Guru &amp; Staf terlebih dahulu.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                <div className="md:col-span-5">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Koordinator Guru Piket (Penandatangan Jurnal)
                  </label>
                  <select
                    value={coordinatorTeacher?.id || ''}
                    onChange={e => handleChangeCoordinator(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 font-semibold text-slate-800"
                  >
                    {activeTeachers.map(t => (
                      <option key={t.id} value={t.id}>
                        {formatTeacherDisplayName(t)} {t.nip ? `(NIP: ${t.nip})` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-7">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
                    Pilih Anggota Tim Guru Piket Bertugas (Sesuai Data Guru Aplikasi)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {activeTeachers.map(t => {
                      const displayName = formatTeacherDisplayName(t);
                      const isSelected = picketLog.petugasPiket.includes(displayName);
                      const isCoordinator = picketLog.petugasPiket[0] === displayName;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => handleToggleTeamMember(displayName)}
                          disabled={isCoordinator && picketLog.petugasPiket.length <= 1}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border flex items-center gap-1.5 transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <span className={`w-3.5 h-3.5 rounded flex items-center justify-center border ${
                            isSelected ? 'bg-white text-emerald-700 border-white' : 'border-slate-300'
                          }`}>
                            {isSelected && <Check className="w-2.5 h-2.5" />}
                          </span>
                          <span>{displayName}</span>
                          {isCoordinator && (
                            <span className="text-[9px] px-1 py-0.2 rounded bg-emerald-800 text-emerald-100 uppercase">
                              Koord
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Official Print Header */}
      <PrintKopSurat 
        judulDokumen="LEMBAR JURNAL PETUGAS PIKET HARIAN SEKOLAH" 
        nomorDokumen={`421.3/PKT/${picketLog.tanggal}`} 
      />

      {/* Print-visible Duty Team Summary */}
      <div className="hidden print:flex items-center justify-between text-xs border border-slate-300 rounded px-3 py-2 bg-slate-50">
        <div>
          <strong>Hari / Tanggal:</strong> {picketLog.hari}, {picketLog.tanggal}
        </div>
        <div>
          <strong>Tim Guru Piket Bertugas:</strong> {picketLog.petugasPiket.join(', ') || '-'}
        </div>
        <div>
          <strong>Kondisi:</strong> {picketLog.statusKondisi}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Section 1: Keterlambatan Siswa */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-600" />
              <h2 className="text-sm font-bold text-slate-900">Catatan Keterlambatan Siswa</h2>
            </div>
            {isTeacherOrAdmin && (
              <button
                onClick={() => setModalType('late')}
                className="no-print px-2.5 py-1 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-md flex items-center gap-1"
              >
                <Plus className="w-3 h-3" /> Catat Terlambat
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-100 text-xs">
            {picketLog.keterlambatan.length === 0 ? (
              <p className="py-6 text-center text-slate-400">Nihil. Seluruh siswa tiba tepat waktu.</p>
            ) : (
              picketLog.keterlambatan.map((item, idx) => (
                <div key={item.id} className="py-2.5">
                  <div className="flex items-start justify-between">
                    <div>
                      <strong className="text-slate-900">{item.namaSiswa}</strong>
                      <span className="text-slate-500 ml-2">({item.kelas})</span>
                    </div>
                    <span className="font-mono text-amber-700 font-bold bg-amber-50 px-1.5 py-0.5 rounded text-[11px]">
                      {item.jamMasuk} WIB
                    </span>
                  </div>
                  <p className="text-slate-600 mt-1">Alasan: {item.alasan}</p>
                  <p className="text-slate-400 text-[11px] mt-0.5 italic">Tindakan: {item.tindakan}</p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Section 2: Guru Berhalangan & Tugas Pengganti */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <UserX className="w-4 h-4 text-rose-600" />
              <h2 className="text-sm font-bold text-slate-900">Guru Izin / Berhalangan & Tugas</h2>
            </div>
            {isTeacherOrAdmin && (
              <button
                onClick={() => setModalType('teacher')}
                className="no-print px-2.5 py-1 text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-md flex items-center gap-1"
              >
                <Plus className="w-3 h-3" /> Tambah Izin Guru
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-100 text-xs">
            {picketLog.guruBerhalangan.length === 0 ? (
              <p className="py-6 text-center text-slate-400">Nihil. Seluruh guru mengajar di kelas sesuai jadwal.</p>
            ) : (
              picketLog.guruBerhalangan.map((item) => (
                <div key={item.id} className="py-2.5">
                  <div className="flex items-start justify-between">
                    <div>
                      <strong className="text-slate-900">{item.namaGuru}</strong>
                      <span className="text-slate-500 block text-[11px]">{item.mapel} · Kelas {item.kelas}</span>
                    </div>
                    <span className="font-mono text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded text-[10px]">
                      {item.jamKe}
                    </span>
                  </div>
                  <p className="text-slate-600 mt-1">Keterangan: {item.keterangan}</p>
                  <div className="mt-1.5 p-2 bg-slate-50 rounded border border-slate-200 text-slate-700 text-[11px]">
                    <strong>Tugas Kelas:</strong> {item.tugasDiberikan}
                    {item.guruPengganti && (
                      <span className="block text-indigo-700 font-semibold mt-0.5">
                        Didampingi: {item.guruPengganti}
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Section 3: Buku Tamu Kunjungan Kedinasan & Catatan Insiden */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-emerald-600" />
              <h2 className="text-sm font-bold text-slate-900">Buku Tamu & Kunjungan Resmi Kedinasan</h2>
            </div>
            {isTeacherOrAdmin && (
              <button
                onClick={() => setModalType('guest')}
                className="no-print px-2.5 py-1 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-md flex items-center gap-1"
              >
                <Plus className="w-3 h-3" /> Tambah Tamu
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase text-[10px]">
                  <th className="py-2.5 px-3">Nama Tamu & Instansi</th>
                  <th className="py-2.5 px-3">Keperluan Kunjungan</th>
                  <th className="py-2.5 px-3">Bertemu Dengan</th>
                  <th className="py-2.5 px-3">Waktu & Kontak</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {picketLog.tamuKunjungan.map(t => (
                  <tr key={t.id}>
                    <td className="py-2.5 px-3">
                      <span className="font-semibold text-slate-900 block">{t.namaTamu}</span>
                      <span className="text-[10px] text-slate-500">{t.asalInstansi}</span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-700">{t.keperluan}</td>
                    <td className="py-2.5 px-3 font-medium text-slate-800">{t.bertemuDengan}</td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600">
                      <div>{t.jamKunjungan}</div>
                      <div className="text-[10px] text-slate-400">{t.noHp}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Lingkungan & Tanda Tangan */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900 mb-2">Catatan Kejadian Khusus & Lingkungan</h2>
            {isTeacherOrAdmin ? (
              <textarea
                rows={4}
                value={picketLog.catatanInsiden}
                onChange={e => updatePicketCondition(picketLog.statusKondisi, e.target.value)}
                className="w-full p-2.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-emerald-600"
                placeholder="Catat situasi keamanan, fasilitas, atau kejadian penting..."
              />
            ) : (
              <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-100 italic">
                {picketLog.catatanInsiden}
              </p>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 text-center text-xs">
            <p className="text-slate-500">{schoolProfile.kotaKabupaten}, {picketLog.tanggal}</p>
            <p className="font-semibold text-slate-900 mt-1">Koordinator Guru Piket,</p>
            <div className="h-14"></div>
            <p className="font-bold underline uppercase">
              {coordinatorTeacher ? formatTeacherDisplayName(coordinatorTeacher) : (picketLog.petugasPiket[0] || '-')}
            </p>
            <p className="text-[10px] text-slate-500 font-mono">
              NIP: {coordinatorTeacher?.nip || '-'}
            </p>
          </div>
        </div>
      </div>

      {/* Modal: Catat Keterlambatan */}
      {modalType === 'late' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md p-6">
            <div className="flex items-center justify-between pb-3 border-b mb-4">
              <h3 className="text-base font-bold text-slate-900">Catat Siswa Terlambat Masuk</h3>
              <button onClick={() => setModalType(null)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            <form onSubmit={handleSaveLate} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Nama Siswa *</label>
                <input
                  type="text"
                  list="picket-student-suggestions"
                  required
                  value={lateForm.namaSiswa}
                  onChange={e => {
                    const val = e.target.value;
                    const matchedStudent = students.find(s => s.namaLengkap === val);
                    setLateForm(prev => ({
                      ...prev,
                      namaSiswa: val,
                      kelas: matchedStudent ? matchedStudent.kelas : prev.kelas
                    }));
                  }}
                  className="w-full px-3 py-2 border rounded-lg"
                  placeholder="Pilih atau ketik nama lengkap siswa..."
                />
                <datalist id="picket-student-suggestions">
                  {students.map(s => (
                    <option key={s.id} value={s.namaLengkap} label={`${s.kelas} · NISN ${s.nisn}`} />
                  ))}
                </datalist>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Kelas</label>
                  <select
                    value={lateForm.kelas}
                    onChange={e => setLateForm({ ...lateForm, kelas: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg bg-white"
                  >
                    {classList.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Jam Tiba</label>
                  <input
                    type="time"
                    value={lateForm.jamMasuk}
                    onChange={e => setLateForm({ ...lateForm, jamMasuk: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Alasan Terlambat</label>
                <input
                  type="text"
                  required
                  value={lateForm.alasan}
                  onChange={e => setLateForm({ ...lateForm, alasan: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                  placeholder="Contoh: Ban bocor, hujan lebat..."
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Tindakan Piket</label>
                <input
                  type="text"
                  value={lateForm.tindakan}
                  onChange={e => setLateForm({ ...lateForm, tindakan: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div className="pt-3 border-t flex justify-end gap-2">
                <button type="button" onClick={() => setModalType(null)} className="px-3 py-1.5 border rounded-lg">Batal</button>
                <button type="submit" className="px-3.5 py-1.5 bg-emerald-600 text-white rounded-lg font-medium">Simpan ke Jurnal</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Guru Berhalangan */}
      {modalType === 'teacher' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md p-6">
            <div className="flex items-center justify-between pb-3 border-b mb-4">
              <h3 className="text-base font-bold text-slate-900">Catat Guru Izin / Berhalangan</h3>
              <button onClick={() => setModalType(null)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            <form onSubmit={handleSaveTeacher} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Nama Guru (Data Guru &amp; Staf) *</label>
                <select
                  required
                  value={teacherForm.namaGuru}
                  onChange={e => {
                    const selectedName = e.target.value;
                    const matchedTeacher = activeTeachers.find(
                      t => formatTeacherDisplayName(t) === selectedName
                    );
                    setTeacherForm(prev => ({
                      ...prev,
                      namaGuru: selectedName,
                      mapel: matchedTeacher?.mataPelajaran || prev.mapel
                    }));
                  }}
                  className="w-full px-3 py-2 border rounded-lg bg-white"
                >
                  <option value="">-- Pilih Guru dari Data Aplikasi --</option>
                  {activeTeachers.map(t => {
                    const displayName = formatTeacherDisplayName(t);
                    return (
                      <option key={t.id} value={displayName}>
                        {displayName} ({t.jabatan || t.mataPelajaran})
                      </option>
                    );
                  })}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Mata Pelajaran / Tugas</label>
                  <input
                    type="text"
                    required
                    value={teacherForm.mapel}
                    onChange={e => setTeacherForm({ ...teacherForm, mapel: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                    placeholder="Contoh: Matematika / Tematik..."
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Kelas Target</label>
                  <select
                    required
                    value={teacherForm.kelas}
                    onChange={e => setTeacherForm({ ...teacherForm, kelas: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg bg-white"
                  >
                    {classList.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Jam Pelajaran</label>
                <input
                  type="text"
                  value={teacherForm.jamKe}
                  onChange={e => setTeacherForm({ ...teacherForm, jamKe: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Tugas yang Diberikan</label>
                <textarea
                  rows={2}
                  required
                  value={teacherForm.tugasDiberikan}
                  onChange={e => setTeacherForm({ ...teacherForm, tugasDiberikan: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                  placeholder="Instruksi soal atau bacaan di buku paket hal..."
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Guru Pengganti / Pendamping Piket</label>
                <select
                  value={teacherForm.guruPengganti}
                  onChange={e => setTeacherForm({ ...teacherForm, guruPengganti: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg bg-white"
                >
                  <option value="">-- Pilih Guru Pengganti dari Data Aplikasi (Opsional) --</option>
                  {activeTeachers
                    .filter(t => formatTeacherDisplayName(t) !== teacherForm.namaGuru)
                    .map(t => {
                      const displayName = formatTeacherDisplayName(t);
                      return (
                        <option key={t.id} value={displayName}>
                          {displayName} ({t.jabatan || t.mataPelajaran})
                        </option>
                      );
                    })}
                </select>
              </div>
              <div className="pt-3 border-t flex justify-end gap-2">
                <button type="button" onClick={() => setModalType(null)} className="px-3 py-1.5 border rounded-lg">Batal</button>
                <button type="submit" className="px-3.5 py-1.5 bg-rose-600 text-white rounded-lg font-medium">Simpan ke Jurnal</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Buku Tamu */}
      {modalType === 'guest' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md p-6">
            <div className="flex items-center justify-between pb-3 border-b mb-4">
              <h3 className="text-base font-bold text-slate-900">Registrasi Tamu Kedinasan</h3>
              <button onClick={() => setModalType(null)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            <form onSubmit={handleSaveGuest} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Nama Tamu *</label>
                <input
                  type="text"
                  required
                  value={guestForm.namaTamu}
                  onChange={e => setGuestForm({ ...guestForm, namaTamu: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Asal Instansi / Keterangan</label>
                <input
                  type="text"
                  required
                  value={guestForm.asalInstansi}
                  onChange={e => setGuestForm({ ...guestForm, asalInstansi: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                  placeholder="Dinas Pendidikan / Orang Tua Murid"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Keperluan</label>
                <input
                  type="text"
                  required
                  value={guestForm.keperluan}
                  onChange={e => setGuestForm({ ...guestForm, keperluan: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Bertemu Dengan</label>
                  <input
                    type="text"
                    list="picket-host-suggestions"
                    value={guestForm.bertemuDengan}
                    onChange={e => setGuestForm({ ...guestForm, bertemuDengan: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  />
                  <datalist id="picket-host-suggestions">
                    {schoolProfile.kepalaSekolah && (
                      <option value={`Kepala Sekolah (${schoolProfile.kepalaSekolah})`} />
                    )}
                    {activeTeachers.map(t => (
                      <option key={t.id} value={formatTeacherDisplayName(t)} label={t.jabatan} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">No. HP / WA</label>
                  <input
                    type="text"
                    value={guestForm.noHp}
                    onChange={e => setGuestForm({ ...guestForm, noHp: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg font-mono"
                    placeholder="0812..."
                  />
                </div>
              </div>
              <div className="pt-3 border-t flex justify-end gap-2">
                <button type="button" onClick={() => setModalType(null)} className="px-3 py-1.5 border rounded-lg">Batal</button>
                <button type="submit" className="px-3.5 py-1.5 bg-emerald-600 text-white rounded-lg font-medium">Simpan Tamu</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
