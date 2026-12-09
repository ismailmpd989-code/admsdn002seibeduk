import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { AttendanceStatus } from '../../types';
import { ALL_SD_CLASSES } from '../../data/mockData';
import { PrintKopSurat } from '../common/PrintKopSurat';
import { PrintPdfButtons } from '../common/PrintPdfButtons';
import { sortClassNames } from '../../utils/classHelpers';
import { 
  CalendarCheck, 
  QrCode, 
  CheckCheck, 
  Clock, 
  Users
} from 'lucide-react';

export const AbsenHarian: React.FC = () => {
  const { 
    students, 
    attendance, 
    updateAttendance, 
    markAllClassPresent, 
    currentUser, 
    triggerAudioChime 
  } = useApp();

  const isOrangTua = currentUser.role === 'orang_tua';
  const isSiswa = currentUser.role === 'siswa';
  const canEdit = currentUser.role === 'super_admin' || currentUser.role === 'guru';

  const todayStr = new Date().toISOString().split('T')[0];
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [selectedClass, setSelectedClass] = useState<string>('all');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [scanMessage, setScanMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Count students per class directly from live Buku Induk data
  const classCountMap = useMemo(() => {
    const map = new Map<string, number>();
    students.forEach(s => {
      const k = (s.kelas || 'Kelas 1A').trim();
      map.set(k, (map.get(k) || 0) + 1);
    });
    return map;
  }, [students]);

  const activeStudentClasses = useMemo(
    () => sortClassNames(Array.from(classCountMap.keys())),
    [classCountMap]
  );

  const classList = useMemo(
    () => sortClassNames(Array.from(new Set([...ALL_SD_CLASSES, ...activeStudentClasses]))),
    [activeStudentClasses]
  );

  // Keep selectedClass synced when Buku Induk student data changes (e.g. after CSV upload/replace)
  useEffect(() => {
    if (isSiswa || isOrangTua) return;
    if (selectedClass !== 'all' && !classCountMap.has(selectedClass)) {
      setSelectedClass(activeStudentClasses[0] || 'all');
    }
  }, [students, classCountMap, activeStudentClasses, isSiswa, isOrangTua, selectedClass]);

  // Filter students based on role or selection (live from Buku Induk)
  const targetStudents = students.filter(s => {
    if (isSiswa && currentUser.nomorInduk) {
      return s.nisn === currentUser.nomorInduk;
    }
    if (isOrangTua && currentUser.siswaTerkaitId) {
      return s.id === currentUser.siswaTerkaitId;
    }
    if (selectedClass === 'all') {
      return true;
    }
    return s.kelas === selectedClass;
  });

  // Calculate statistics for current class/date
  const recordsMap = new Map<string, { status: AttendanceStatus; keterangan?: string; waktu?: string }>();
  attendance.forEach(rec => {
    if (rec.tanggal === selectedDate) {
      recordsMap.set(rec.siswaId, {
        status: rec.status,
        keterangan: rec.keterangan,
        waktu: rec.waktuAbsen
      });
    }
  });

  let countHadir = 0;
  let countIzin = 0;
  let countSakit = 0;
  let countAlpa = 0;

  targetStudents.forEach(s => {
    const rec = recordsMap.get(s.id);
    const st = rec ? rec.status : 'Alpa'; // default if not marked
    if (st === 'Hadir') countHadir++;
    else if (st === 'Izin') countIzin++;
    else if (st === 'Sakit') countSakit++;
    else countAlpa++;
  });

  const total = targetStudents.length;
  const persenHadir = total > 0 ? Math.round((countHadir / total) * 100) : 0;

  // Barcode / RFID Tap Simulator
  const handleSimulateScan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcodeInput.trim()) return;

    const matched = students.find(s => s.nisn === barcodeInput.trim() || s.nis === barcodeInput.trim());
    if (matched) {
      updateAttendance(matched.id, 'Hadir', 'Presensi Barcode/Kartu Pelajar Digital', selectedDate);
      triggerAudioChime();
      setScanMessage({
        text: `Berhasil! Presensi Hadir tercatat untuk ${matched.namaLengkap} (${matched.kelas})`,
        type: 'success'
      });
      setBarcodeInput('');
    } else {
      setScanMessage({
        text: `NISN atau Kartu "${barcodeInput}" tidak terdaftar di Buku Induk!`,
        type: 'error'
      });
    }

    setTimeout(() => setScanMessage(null), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 mb-1">
            <CalendarCheck className="w-4 h-4" />
            SISTEM PRESENSI & KONTROL KEHADIRAN DIGITAL
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Absen Harian Siswa & Guru
          </h1>
          <p className="text-xs text-slate-500">
            Pencatatan kehadiran kelas, pemindaian kartu digital, dan pemantauan real-time untuk orang tua
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <PrintPdfButtons
            docTitle={`Rekap-Presensi-${selectedClass === 'all' ? 'Semua-Kelas' : selectedClass.replace(/\s+/g, '-')}-${selectedDate}`}
            printLabel="Cetak Rekap Presensi"
            pdfLabel="Unduh PDF"
          />
          {canEdit && (
            <button
              type="button"
              onClick={() => markAllClassPresent(selectedClass, selectedDate)}
              disabled={targetStudents.length === 0}
              className="px-3.5 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              Tandai Semua Hadir ({selectedClass === 'all' ? 'Semua Kelas' : selectedClass})
            </button>
          )}
        </div>
      </div>

      {/* Barcode & RFID Scanner Simulator Box (If Teacher / Admin) */}
      {canEdit && (
        <div className="no-print bg-slate-900 text-white rounded-xl p-5 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                <QrCode className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Pemindai Barcode / RFID Presensi Otomatis</h3>
                <p className="text-xs text-slate-400">
                  Scan atau ketik NISN kartu pelajar siswa untuk mencatat kehadiran tepat waktu
                </p>
              </div>
            </div>

            <form onSubmit={handleSimulateScan} className="flex items-center gap-2 w-full md:w-auto">
              <input
                type="text"
                placeholder="Contoh: 0087419283 (NISN Rizky)"
                value={barcodeInput}
                onChange={e => setBarcodeInput(e.target.value)}
                className="px-3 py-1.5 text-xs bg-slate-800 border border-slate-700 rounded-lg text-white font-mono placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 w-full md:w-64"
              />
              <button
                type="submit"
                className="px-3.5 py-1.5 text-xs font-medium bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition-colors whitespace-nowrap"
              >
                Tap Masuk
              </button>
            </form>
          </div>

          {/* Quick Simulation Chips */}
          <div className="mt-3 pt-3 border-t border-slate-800 flex items-center gap-2 flex-wrap text-xs">
            <span className="text-slate-400 text-[11px]">Uji Coba Cepat:</span>
            {students.slice(0, 3).map(s => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  updateAttendance(s.id, 'Hadir', 'Scan Kartu Pelajar RFID Gerbang Sekolah', selectedDate);
                  triggerAudioChime();
                  setScanMessage({
                    text: `Presensi otomatis sukses: ${s.namaLengkap} (${s.kelas})`,
                    type: 'success'
                  });
                  setTimeout(() => setScanMessage(null), 3500);
                }}
                className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-mono border border-slate-700 transition-colors"
              >
                + Tap {s.namaPanggilan} · {s.kelas} ({s.nisn})
              </button>
            ))}
          </div>

          {scanMessage && (
            <div className={`mt-3 p-2.5 rounded text-xs font-medium ${
              scanMessage.type === 'success' ? 'bg-emerald-900/50 text-emerald-200 border border-emerald-700' : 'bg-rose-900/50 text-rose-200 border border-rose-700'
            }`}>
              {scanMessage.text}
            </div>
          )}
        </div>
      )}

      {/* Control Bar & Date Selector */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-wrap">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
              Tanggal Presensi
            </label>
            <input
              type="date"
              value={selectedDate}
              onChange={e => setSelectedDate(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50 font-mono text-slate-700"
            />
          </div>

          {!isSiswa && !isOrangTua && (
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                Pilih Kelas (Sinkron Buku Induk)
              </label>
              <select
                value={selectedClass}
                onChange={e => setSelectedClass(e.target.value)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50 font-semibold text-slate-700"
              >
                <option value="all">
                  Semua Kelas ({students.length} siswa)
                </option>
                {classList.map(c => {
                  const count = classCountMap.get(c) || 0;
                  return (
                    <option key={c} value={c}>
                      {c} ({count} siswa)
                    </option>
                  );
                })}
              </select>
            </div>
          )}

          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-800 font-medium self-end">
            <Users className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>
              Tersinkron Buku Induk: <strong>{students.length}</strong> siswa · <strong>{activeStudentClasses.length}</strong> kelas aktif
            </span>
          </div>
        </div>

        {/* Live Stat Badges */}
        <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
          <div className="text-center">
            <span className="block text-slate-400 text-[10px] font-sans">TOTAL</span>
            <span className="font-bold text-slate-900 text-sm">{total}</span>
          </div>
          <div className="text-center">
            <span className="block text-emerald-600 text-[10px] font-sans">HADIR</span>
            <span className="font-bold text-emerald-700 text-sm">{countHadir}</span>
          </div>
          <div className="text-center">
            <span className="block text-amber-600 text-[10px] font-sans">IZIN</span>
            <span className="font-bold text-amber-700 text-sm">{countIzin}</span>
          </div>
          <div className="text-center">
            <span className="block text-blue-600 text-[10px] font-sans">SAKIT</span>
            <span className="font-bold text-blue-700 text-sm">{countSakit}</span>
          </div>
          <div className="text-center">
            <span className="block text-rose-600 text-[10px] font-sans">ALPA</span>
            <span className="font-bold text-rose-700 text-sm">{countAlpa}</span>
          </div>
          <div className="pl-3 border-l border-slate-200 text-center">
            <span className="block text-slate-400 text-[10px] font-sans">% KEHADIRAN</span>
            <span className="font-bold text-emerald-800 text-sm">{persenHadir}%</span>
          </div>
        </div>
      </div>

      {/* Official Print Header */}
      <PrintKopSurat 
        judulDokumen={`REKAPITULASI DAFTAR HADIR SISWA - ${selectedClass === 'all' ? 'SEMUA KELAS' : selectedClass}`} 
        nomorDokumen={`421.3/ABS/${selectedClass === 'all' ? 'ALL' : selectedClass.replace(/\s+/g, '-')}/${selectedDate}`} 
      />

      {/* Student Attendance List */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">No</th>
                <th className="py-3 px-4">NISN / NIS</th>
                <th className="py-3 px-4">Nama Siswa</th>
                <th className="py-3 px-4">Kelas</th>
                <th className="py-3 px-4">Waktu Absen</th>
                <th className="py-3 px-4 text-center">Status Kehadiran</th>
                <th className="py-3 px-4">Keterangan Khusus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {targetStudents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    Tidak ada siswa terdaftar untuk kelas ini.
                  </td>
                </tr>
              ) : (
                targetStudents.map((s, idx) => {
                  const rec = recordsMap.get(s.id);
                  const currentStatus: AttendanceStatus = rec ? rec.status : 'Alpa';
                  const currentKeterangan = rec?.keterangan || '';
                  const currentWaktu = rec?.waktu || '-';

                  return (
                    <tr key={s.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-500">{idx + 1}</td>
                      <td className="py-3 px-4 font-mono tabular-nums">
                        <span className="font-semibold text-slate-900 block">{s.nisn}</span>
                        <span className="text-[10px] text-slate-400">{s.nis}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-semibold text-slate-900 block">{s.namaLengkap}</span>
                        <span className="text-[10px] text-slate-500">{s.jenisKelamin === 'L' ? 'Laki-laki' : 'Perempuan'}</span>
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-700">{s.kelas}</td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-600">
                        {currentWaktu !== '-' ? (
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3 text-slate-400" />
                            {currentWaktu} WIB
                          </span>
                        ) : '-'}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {canEdit ? (
                          <div className="inline-flex rounded-lg p-0.5 bg-slate-100 border border-slate-200">
                            {(['Hadir', 'Izin', 'Sakit', 'Alpa'] as AttendanceStatus[]).map(st => {
                              const isSelected = currentStatus === st;
                              return (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() => updateAttendance(s.id, st, undefined, selectedDate)}
                                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-all ${
                                    isSelected
                                      ? st === 'Hadir' ? 'bg-emerald-600 text-white shadow-xs' :
                                        st === 'Izin' ? 'bg-amber-500 text-white shadow-xs' :
                                        st === 'Sakit' ? 'bg-blue-600 text-white shadow-xs' :
                                        'bg-rose-600 text-white shadow-xs'
                                      : 'text-slate-600 hover:text-slate-900'
                                  }`}
                                >
                                  {st}
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <span className={`inline-block px-2.5 py-1 rounded-md text-xs font-semibold ${
                            currentStatus === 'Hadir' ? 'bg-emerald-50 text-emerald-700' :
                            currentStatus === 'Izin' ? 'bg-amber-50 text-amber-700' :
                            currentStatus === 'Sakit' ? 'bg-blue-50 text-blue-700' :
                            'bg-rose-50 text-rose-700'
                          }`}>
                            {currentStatus}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {canEdit ? (
                          <input
                            key={`${s.id}-${selectedDate}-${currentKeterangan}`}
                            type="text"
                            placeholder="Catatan surat sakit / dispensasi..."
                            defaultValue={currentKeterangan}
                            onBlur={e => updateAttendance(s.id, currentStatus, e.target.value, selectedDate)}
                            className="w-full px-2 py-1 text-xs border border-transparent hover:border-slate-200 focus:border-emerald-600 focus:bg-white rounded transition-colors"
                          />
                        ) : (
                          <span>{currentKeterangan || '-'}</span>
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
  );
};
