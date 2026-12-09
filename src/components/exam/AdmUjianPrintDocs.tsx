import React, { useEffect, useMemo, useState } from 'react';
import {
  AdmUjianSection,
  AdmUjianState,
  ExamEnvelopeConfig,
  ExamMinutesData,
  ExamScheduleItem,
} from '../../types/exam';
import { SchoolLogo } from '../common/SchoolLogo';
import { PrintPdfButtons } from '../common/PrintPdfButtons';
import { Plus, Trash2, CheckSquare, FileText } from 'lucide-react';

interface AdmUjianPrintDocsProps {
  section: Exclude<AdmUjianSection, 'pengaturan_kop' | 'peserta_ujian' | 'ruang_panitia'>;
  state: AdmUjianState;
  onUpdateBeritaAcara: (patch: Partial<ExamMinutesData>) => void;
  onUpdateAmplop: (patch: Partial<ExamEnvelopeConfig>) => void;
  onUpdateSchedules: (next: ExamScheduleItem[]) => void;
  onUpdateTataTertibPeserta: (next: string[]) => void;
  onUpdateTataTertibPengawas: (next: string[]) => void;
}

const DOC_TITLES: Record<AdmUjianPrintDocsProps['section'], string> = {
  kartu_peserta: 'Kartu Ujian Peserta',
  kartu_panitia: 'Kartu Panitia dan Pengawas Ujian',
  daftar_hadir: 'Daftar Hadir Peserta Ujian',
  berita_acara: 'Berita Acara Pelaksanaan Ujian',
  denah_ruang: 'Denah Tempat Duduk Ruang Ujian',
  label_meja: 'Label Nomor Meja Peserta Ujian',
  jadwal_tata_tertib: 'Jadwal dan Tata Tertib Ujian',
  sampul_amplop: 'Sampul Amplop Naskah Soal Ujian',
};

const ExamKopHeader: React.FC<{ state: AdmUjianState; subtitle?: string }> = ({
  state,
  subtitle,
}) => {
  const { settings } = state;
  return (
    <div className="mb-5 text-black">
      <div className="flex items-center justify-between gap-4 pb-3 border-b-2 border-black">
        <div className="w-16 h-16 flex items-center justify-center shrink-0">
          <SchoolLogo className="w-16 h-16" />
        </div>
        <div className="text-center flex-1">
          <p className="text-[11px] font-bold uppercase tracking-wider leading-tight">
            {settings.kopBaris1}
          </p>
          <h2 className="text-base font-extrabold uppercase tracking-tight leading-snug mt-0.5">
            {settings.kopBaris2}
          </h2>
          <p className="text-[10px] text-slate-700 leading-tight mt-0.5">
            {settings.kopBaris3}
          </p>
          {settings.kopBaris4 && (
            <p className="text-[10px] text-slate-600 leading-tight">
              {settings.kopBaris4}
            </p>
          )}
        </div>
        <div className="w-16 h-16 flex items-center justify-center shrink-0">
          <div className="w-14 h-14 border border-black flex flex-col items-center justify-center text-[9px] font-bold text-center leading-tight">
            <span>PANITIA</span>
            <span>{settings.singkatanUjian}</span>
            <span>{settings.tahunAjaran.split('/')[0]}</span>
          </div>
        </div>
      </div>
      <div className="border-b border-black mt-0.5 mb-4" />
      {subtitle && (
        <div className="text-center mb-4">
          <h3 className="text-sm font-extrabold uppercase underline tracking-wide">
            {subtitle}
          </h3>
          <p className="text-xs font-semibold mt-0.5">
            {settings.namaUjian} · Tahun Ajaran {settings.tahunAjaran} · Semester {settings.semester}
          </p>
        </div>
      )}
    </div>
  );
};

export const AdmUjianPrintDocs: React.FC<AdmUjianPrintDocsProps> = ({
  section,
  state,
  onUpdateBeritaAcara,
  onUpdateAmplop,
  onUpdateSchedules,
  onUpdateTataTertibPeserta,
  onUpdateTataTertibPengawas,
}) => {
  const [selectedRoomId, setSelectedRoomId] = useState<string>(
    state.rooms[0]?.id || 'all'
  );
  const [selectedScheduleId, setSelectedScheduleId] = useState<string>(
    state.schedules[0]?.id || ''
  );
  const [jadwalPrintMode, setJadwalPrintMode] = useState<'all' | 'jadwal' | 'tatib'>('all');

  // Schedule & Tata Tertib quick editors
  const [newJadwal, setNewJadwal] = useState({
    hariTanggal: '',
    waktuMulai: '07.30',
    waktuSelesai: '09.00',
    mataPelajaran: '',
    kodeMapel: '',
    kelasTarget: 'Kelas 1 - 6',
  });
  const [newTatibPeserta, setNewTatibPeserta] = useState('');
  const [newTatibPengawas, setNewTatibPengawas] = useState('');

  useEffect(() => {
    if (selectedRoomId !== 'all' && !state.rooms.some((r) => r.id === selectedRoomId)) {
      setSelectedRoomId(state.rooms[0]?.id || 'all');
    }
  }, [state.rooms, selectedRoomId]);

  const activeRoom = useMemo(() => {
    return (
      state.rooms.find((r) => r.id === selectedRoomId) ||
      state.rooms[0] || {
        id: 'ruang-kelas-1a',
        kodeRuang: 'R-1A',
        namaRuang: 'Ruang Kelas 1A',
        lokasi: 'Ruang Belajar Kelas 1A',
        kapasitas: 16,
        kolomMeja: 4,
        pengawas1: 'Pengawas 1',
        nipPengawas1: '-',
        pengawas2: 'Pengawas 2',
        nipPengawas2: '-',
      }
    );
  }, [state.rooms, selectedRoomId]);

  const participantsForRoom = useMemo(() => {
    const filtered =
      selectedRoomId === 'all'
        ? state.participants
        : state.participants.filter((p) => p.ruangId === activeRoom.id);
    return [...filtered].sort((a, b) => a.nomorMeja - b.nomorMeja);
  }, [state.participants, selectedRoomId, activeRoom.id]);

  const activeSchedule = useMemo(() => {
    return state.schedules.find((s) => s.id === selectedScheduleId) || state.schedules[0];
  }, [state.schedules, selectedScheduleId]);

  const roomLookup = useMemo(() => {
    const map = new Map<string, string>();
    state.rooms.forEach((r) => map.set(r.id, `${r.kodeRuang} (${r.namaRuang})`));
    return map;
  }, [state.rooms]);

  const beritaRoom =
    state.rooms.find((r) => r.id === state.beritaAcara.ruangId) || activeRoom;
  const beritaParticipants = state.participants.filter(
    (p) => p.ruangId === beritaRoom.id
  );
  const beritaTerdaftar = beritaParticipants.length;
  const beritaHadir =
    typeof state.beritaAcara.jumlahHadirManual === 'number'
      ? Math.min(beritaTerdaftar, Math.max(0, state.beritaAcara.jumlahHadirManual))
      : beritaTerdaftar;
  const beritaTidakHadir = Math.max(0, beritaTerdaftar - beritaHadir);

  const amplopRoom =
    state.rooms.find((r) => r.id === state.amplopSoal.ruangId) || activeRoom;

  const handleAddJadwal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newJadwal.hariTanggal.trim() || !newJadwal.mataPelajaran.trim()) return;
    const item: ExamScheduleItem = {
      id: `jdw-${Date.now()}`,
      hariTanggal: newJadwal.hariTanggal.trim(),
      waktuMulai: newJadwal.waktuMulai.trim() || '07.30',
      waktuSelesai: newJadwal.waktuSelesai.trim() || '09.00',
      mataPelajaran: newJadwal.mataPelajaran.trim(),
      kodeMapel: newJadwal.kodeMapel.trim() || 'MAPEL',
      kelasTarget: newJadwal.kelasTarget.trim() || 'Kelas 1 - 6',
    };
    onUpdateSchedules([...state.schedules, item]);
    setNewJadwal({
      hariTanggal: '',
      waktuMulai: '07.30',
      waktuSelesai: '09.00',
      mataPelajaran: '',
      kodeMapel: '',
      kelasTarget: 'Kelas 1 - 6',
    });
  };

  return (
    <div className="space-y-4">
      {/* Top Action Bar & Filters */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            {DOC_TITLES[section]}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {state.settings.namaUjian} · Tahun Ajaran {state.settings.tahunAjaran} · Siap Cetak & Ekspor PDF
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(section === 'kartu_peserta' ||
            section === 'daftar_hadir' ||
            section === 'denah_ruang' ||
            section === 'label_meja') && (
            <select
              value={selectedRoomId}
              onChange={(e) => setSelectedRoomId(e.target.value)}
              aria-label="Pilih Ruang Ujian"
              className="px-3 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {(section === 'kartu_peserta' || section === 'label_meja') && (
                <option value="all">Semua Ruang ({state.participants.length} Peserta)</option>
              )}
              {state.rooms.map((r) => {
                const count = state.participants.filter((p) => p.ruangId === r.id).length;
                return (
                  <option key={r.id} value={r.id}>
                    {r.kodeRuang} - {r.namaRuang} ({count} Siswa)
                  </option>
                );
              })}
            </select>
          )}

          {section === 'daftar_hadir' && state.schedules.length > 0 && (
            <select
              value={selectedScheduleId}
              onChange={(e) => setSelectedScheduleId(e.target.value)}
              aria-label="Pilih Mata Pelajaran"
              className="px-3 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 max-w-[240px]"
            >
              {state.schedules.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.mataPelajaran} ({s.hariTanggal})
                </option>
              ))}
            </select>
          )}

          {section === 'jadwal_tata_tertib' && (
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'all', label: 'Lengkap' },
                  { id: 'jadwal', label: 'Jadwal' },
                  { id: 'tatib', label: 'Tata Tertib' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setJadwalPrintMode(m.id)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    jadwalPrintMode === m.id
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          )}

          <PrintPdfButtons
            docTitle={`${DOC_TITLES[section]} ${state.settings.singkatanUjian}`}
            printTargetSelector="#adm-ujian-print-area"
            variant="primary"
          />
        </div>
      </div>

      {/* Inline Editor Controls for Berita Acara */}
      {section === 'berita_acara' && (
        <div className="no-print bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Nomor Berita Acara
            </label>
            <input
              type="text"
              value={state.beritaAcara.nomorBeritaAcara}
              onChange={(e) => onUpdateBeritaAcara({ nomorBeritaAcara: e.target.value })}
              className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Ruang Ujian
            </label>
            <select
              value={state.beritaAcara.ruangId}
              onChange={(e) => onUpdateBeritaAcara({ ruangId: e.target.value })}
              className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
            >
              {state.rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.kodeRuang} - {r.namaRuang}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Mata Pelajaran
            </label>
            <input
              type="text"
              value={state.beritaAcara.mataPelajaran}
              onChange={(e) => onUpdateBeritaAcara({ mataPelajaran: e.target.value })}
              className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Hari & Tanggal Pelaksanaan
            </label>
            <input
              type="text"
              value={state.beritaAcara.hariTanggal}
              onChange={(e) => onUpdateBeritaAcara({ hariTanggal: e.target.value })}
              className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Waktu Pelaksanaan
            </label>
            <input
              type="text"
              value={state.beritaAcara.waktuPelaksanaan}
              onChange={(e) => onUpdateBeritaAcara({ waktuPelaksanaan: e.target.value })}
              className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Jumlah Peserta Hadir (Maks. {beritaTerdaftar})
            </label>
            <input
              type="number"
              min={0}
              max={beritaTerdaftar}
              value={beritaHadir}
              onChange={(e) =>
                onUpdateBeritaAcara({ jumlahHadirManual: Number(e.target.value) })
              }
              className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg font-mono tabular-nums"
            />
          </div>
          <div className="md:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Nomor Peserta Tidak Hadir
              </label>
              <input
                type="text"
                value={state.beritaAcara.nomorTidakHadir}
                onChange={(e) => onUpdateBeritaAcara({ nomorTidakHadir: e.target.value })}
                className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Catatan Kejadian Selama Ujian
              </label>
              <input
                type="text"
                value={state.beritaAcara.catatanKejadian}
                onChange={(e) => onUpdateBeritaAcara({ catatanKejadian: e.target.value })}
                className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
              />
            </div>
          </div>
        </div>
      )}

      {/* Inline Editor Controls for Sampul Amplop Soal */}
      {section === 'sampul_amplop' && (
        <div className="no-print bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Mata Pelajaran
            </label>
            <input
              type="text"
              value={state.amplopSoal.mataPelajaran}
              onChange={(e) => onUpdateAmplop({ mataPelajaran: e.target.value })}
              className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Kode Mapel / Amplop
            </label>
            <input
              type="text"
              value={state.amplopSoal.kodeAmplop}
              onChange={(e) => onUpdateAmplop({ kodeAmplop: e.target.value })}
              className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Hari & Tanggal
            </label>
            <input
              type="text"
              value={state.amplopSoal.hariTanggal}
              onChange={(e) => onUpdateAmplop({ hariTanggal: e.target.value })}
              className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Waktu Ujian
            </label>
            <input
              type="text"
              value={state.amplopSoal.waktu}
              onChange={(e) => onUpdateAmplop({ waktu: e.target.value })}
              className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Ruang Tujuan
            </label>
            <select
              value={state.amplopSoal.ruangId}
              onChange={(e) => onUpdateAmplop({ ruangId: e.target.value })}
              className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
            >
              {state.rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.kodeRuang} - {r.namaRuang}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Kelas Target
            </label>
            <input
              type="text"
              value={state.amplopSoal.kelasTarget}
              onChange={(e) => onUpdateAmplop({ kelasTarget: e.target.value })}
              className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Jumlah Naskah Soal
            </label>
            <input
              type="number"
              min={0}
              value={state.amplopSoal.jumlahNaskah}
              onChange={(e) => onUpdateAmplop({ jumlahNaskah: Number(e.target.value) })}
              className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg font-mono tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Naskah Cadangan / Lembar Jawab
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={0}
                value={state.amplopSoal.jumlahCadangan}
                onChange={(e) => onUpdateAmplop({ jumlahCadangan: Number(e.target.value) })}
                aria-label="Cadangan"
                className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg font-mono tabular-nums"
              />
              <input
                type="number"
                min={0}
                value={state.amplopSoal.jumlahLembarJawab}
                onChange={(e) =>
                  onUpdateAmplop({ jumlahLembarJawab: Number(e.target.value) })
                }
                aria-label="Lembar Jawaban"
                className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg font-mono tabular-nums"
              />
            </div>
          </div>
        </div>
      )}

      {/* Inline Editor Controls for Jadwal & Tata Tertib */}
      {section === 'jadwal_tata_tertib' && (
        <div className="no-print bg-white border border-slate-200 rounded-xl p-4 space-y-4">
          <form onSubmit={handleAddJadwal} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2 items-end">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Hari & Tanggal
              </label>
              <input
                type="text"
                required
                placeholder="Senin, 7 Des 2026"
                value={newJadwal.hariTanggal}
                onChange={(e) => setNewJadwal((p) => ({ ...p, hariTanggal: e.target.value }))}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Waktu
              </label>
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  value={newJadwal.waktuMulai}
                  onChange={(e) => setNewJadwal((p) => ({ ...p, waktuMulai: e.target.value }))}
                  className="w-full px-2 py-1.5 text-xs border border-slate-200 rounded-lg font-mono"
                />
                <span className="text-xs text-slate-400">-</span>
                <input
                  type="text"
                  value={newJadwal.waktuSelesai}
                  onChange={(e) => setNewJadwal((p) => ({ ...p, waktuSelesai: e.target.value }))}
                  className="w-full px-2 py-1.5 text-xs border border-slate-200 rounded-lg font-mono"
                />
              </div>
            </div>
            <div className="lg:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Mata Pelajaran
              </label>
              <input
                type="text"
                required
                placeholder="Nama Mata Pelajaran"
                value={newJadwal.mataPelajaran}
                onChange={(e) => setNewJadwal((p) => ({ ...p, mataPelajaran: e.target.value }))}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Kelas / Kode
              </label>
              <input
                type="text"
                value={newJadwal.kelasTarget}
                onChange={(e) => setNewJadwal((p) => ({ ...p, kelasTarget: e.target.value }))}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <button
              type="submit"
              className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Jadwal
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
            <div className="flex gap-2">
              <input
                type="text"
                value={newTatibPeserta}
                onChange={(e) => setNewTatibPeserta(e.target.value)}
                placeholder="Tambah poin tata tertib peserta..."
                className="flex-1 px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newTatibPeserta.trim()) return;
                  onUpdateTataTertibPeserta([...state.tataTertibPeserta, newTatibPeserta.trim()]);
                  setNewTatibPeserta('');
                }}
                className="px-3 py-1.5 text-xs font-semibold bg-slate-800 hover:bg-slate-900 text-white rounded-lg shrink-0 cursor-pointer"
              >
                + Peserta
              </button>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newTatibPengawas}
                onChange={(e) => setNewTatibPengawas(e.target.value)}
                placeholder="Tambah poin tata tertib pengawas..."
                className="flex-1 px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newTatibPengawas.trim()) return;
                  onUpdateTataTertibPengawas([...state.tataTertibPengawas, newTatibPengawas.trim()]);
                  setNewTatibPengawas('');
                }}
                className="px-3 py-1.5 text-xs font-semibold bg-slate-800 hover:bg-slate-900 text-white rounded-lg shrink-0 cursor-pointer"
              >
                + Pengawas
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Sheet Surface */}
      <div
        id="adm-ujian-print-area"
        className="bg-white border border-slate-200 rounded-xl p-6 md:p-8 text-slate-900"
      >
        {/* 1. KARTU UJIAN PESERTA */}
        {section === 'kartu_peserta' && (
          <div className="space-y-4">
            {participantsForRoom.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500">
                Belum ada peserta ujian pada pilihan ruang ini.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {participantsForRoom.map((p) => {
                  const ruang = state.rooms.find((r) => r.id === p.ruangId);
                  return (
                    <div
                      key={p.id}
                      className="border-2 border-slate-900 p-3.5 bg-white avoid-break flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center gap-2.5 pb-2 border-b-2 border-slate-900">
                          <SchoolLogo className="w-10 h-10 shrink-0" />
                          <div className="text-center flex-1">
                            <p className="text-[9px] font-bold uppercase tracking-wider leading-tight">
                              {state.settings.kopBaris1}
                            </p>
                            <p className="text-[11px] font-extrabold uppercase leading-tight">
                              {state.settings.namaSekolah}
                            </p>
                            <p className="text-[10px] font-bold uppercase text-slate-800 mt-0.5">
                              KARTU PESERTA {state.settings.singkatanUjian} · TA {state.settings.tahunAjaran}
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-12 gap-2.5 py-2.5 text-[11px]">
                          <div className="col-span-9 space-y-1">
                            <div className="grid grid-cols-12">
                              <span className="col-span-5 text-slate-600">No. Peserta</span>
                              <span className="col-span-7 font-bold font-mono tabular-nums">
                                : {p.nomorPeserta}
                              </span>
                            </div>
                            <div className="grid grid-cols-12">
                              <span className="col-span-5 text-slate-600">Nama Lengkap</span>
                              <span className="col-span-7 font-bold uppercase truncate">
                                : {p.namaLengkap}
                              </span>
                            </div>
                            <div className="grid grid-cols-12">
                              <span className="col-span-5 text-slate-600">NISN</span>
                              <span className="col-span-7 font-mono tabular-nums">
                                : {p.nisn}
                              </span>
                            </div>
                            <div className="grid grid-cols-12">
                              <span className="col-span-5 text-slate-600">Kelas</span>
                              <span className="col-span-7 font-semibold">
                                : {p.kelas}
                              </span>
                            </div>
                            <div className="grid grid-cols-12">
                              <span className="col-span-5 text-slate-600">Ruang / Meja</span>
                              <span className="col-span-7 font-bold font-mono tabular-nums">
                                : {ruang?.kodeRuang || '-'} · Meja {String(p.nomorMeja).padStart(2, '0')}
                              </span>
                            </div>
                          </div>

                          <div className="col-span-3 flex flex-col items-center justify-center">
                            <div className="w-16 h-20 border border-dashed border-slate-500 flex flex-col items-center justify-center text-[9px] text-slate-500 bg-slate-50">
                              <span>PAS FOTO</span>
                              <span>3 x 4</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-300 flex items-end justify-between text-[9px]">
                        <p className="text-slate-600 max-w-[55%] leading-snug">
                          Kartu wajib dibawa selama mengikuti {state.settings.namaUjian}.
                        </p>
                        <div className="text-right">
                          <p>{state.settings.kotaTanggal}</p>
                          <p className="font-semibold">Kepala Sekolah,</p>
                          <div className="h-6" />
                          <p className="font-bold underline">{state.settings.kepalaSekolah}</p>
                          <p className="font-mono text-[8px]">NIP. {state.settings.nipKepalaSekolah}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 2. KARTU PANITIA / PENGAWAS */}
        {section === 'kartu_panitia' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.committee.map((member) => (
              <div
                key={member.id}
                className="border-2 border-slate-900 p-4 bg-white avoid-break flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-2.5 pb-2.5 border-b-2 border-slate-900">
                    <SchoolLogo className="w-10 h-10 shrink-0" />
                    <div className="text-center flex-1">
                      <p className="text-[9px] font-bold uppercase tracking-wider">
                        {state.settings.kopBaris1}
                      </p>
                      <p className="text-[11px] font-extrabold uppercase">
                        {state.settings.namaSekolah}
                      </p>
                      <p className="text-[10px] font-bold uppercase mt-0.5 bg-slate-900 text-white py-0.5 px-2 inline-block">
                        KARTU TANDA PANITIA / PENGAWAS
                      </p>
                    </div>
                  </div>

                  <div className="py-3 space-y-1.5 text-[11px]">
                    <div className="grid grid-cols-12">
                      <span className="col-span-4 text-slate-600">No. Kartu</span>
                      <span className="col-span-8 font-bold font-mono tabular-nums">
                        : {member.noKartu}
                      </span>
                    </div>
                    <div className="grid grid-cols-12">
                      <span className="col-span-4 text-slate-600">Nama</span>
                      <span className="col-span-8 font-bold">
                        : {member.namaLengkap}
                      </span>
                    </div>
                    <div className="grid grid-cols-12">
                      <span className="col-span-4 text-slate-600">NIP</span>
                      <span className="col-span-8 font-mono tabular-nums">
                        : {member.nip}
                      </span>
                    </div>
                    <div className="grid grid-cols-12">
                      <span className="col-span-4 text-slate-600">Jabatan</span>
                      <span className="col-span-8 font-bold uppercase">
                        : {member.jabatanPanitia}
                      </span>
                    </div>
                    <div className="grid grid-cols-12">
                      <span className="col-span-4 text-slate-600">Ruang Tugas</span>
                      <span className="col-span-8 font-semibold">
                        : {member.ruangTugas}
                      </span>
                    </div>
                    <div className="grid grid-cols-12">
                      <span className="col-span-4 text-slate-600">Uraian Tugas</span>
                      <span className="col-span-8">
                        : {member.tugas}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-300 flex items-end justify-between text-[9px]">
                  <span className="font-semibold text-slate-700">
                    {state.settings.namaUjian} · TA {state.settings.tahunAjaran}
                  </span>
                  <div className="text-right">
                    <p>{state.settings.kotaTanggal}</p>
                    <p className="font-semibold">Kepala Sekolah,</p>
                    <div className="h-6" />
                    <p className="font-bold underline">{state.settings.kepalaSekolah}</p>
                    <p className="font-mono text-[8px]">NIP. {state.settings.nipKepalaSekolah}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 3. DAFTAR HADIR PESERTA */}
        {section === 'daftar_hadir' && (
          <div>
            <ExamKopHeader state={state} subtitle="DAFTAR HADIR PESERTA UJIAN" />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs mb-4 bg-slate-50 border border-slate-300 p-3">
              <div>
                <p>
                  <span className="text-slate-600">Ruang Ujian:</span>{' '}
                  <strong>
                    {activeRoom.kodeRuang} · {activeRoom.namaRuang}
                  </strong>
                </p>
                <p>
                  <span className="text-slate-600">Lokasi:</span> {activeRoom.lokasi}
                </p>
              </div>
              <div>
                <p>
                  <span className="text-slate-600">Mata Pelajaran:</span>{' '}
                  <strong>{activeSchedule?.mataPelajaran || '-'}</strong>
                </p>
                <p>
                  <span className="text-slate-600">Hari / Waktu:</span>{' '}
                  {activeSchedule
                    ? `${activeSchedule.hariTanggal} · ${activeSchedule.waktuMulai}-${activeSchedule.waktuSelesai}`
                    : '-'}
                </p>
              </div>
            </div>

            <table className="w-full text-xs border-collapse border border-slate-800">
              <thead>
                <tr className="bg-slate-100 text-slate-900">
                  <th className="border border-slate-800 px-2 py-2 text-center w-10">No</th>
                  <th className="border border-slate-800 px-2.5 py-2 text-left">Nomor Peserta</th>
                  <th className="border border-slate-800 px-2.5 py-2 text-left">Nama Peserta</th>
                  <th className="border border-slate-800 px-2 py-2 text-center">Kelas</th>
                  <th className="border border-slate-800 px-2 py-2 text-center w-12">L/P</th>
                  <th className="border border-slate-800 px-3 py-2 text-center w-44" colSpan={2}>
                    Tanda Tangan
                  </th>
                </tr>
              </thead>
              <tbody>
                {participantsForRoom.map((p, idx) => {
                  const isOdd = idx % 2 === 0;
                  return (
                    <tr key={p.id}>
                      <td className="border border-slate-800 px-2 py-2 text-center font-mono tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="border border-slate-800 px-2.5 py-2 font-mono tabular-nums font-semibold">
                        {p.nomorPeserta}
                      </td>
                      <td className="border border-slate-800 px-2.5 py-2 font-medium">
                        {p.namaLengkap}
                      </td>
                      <td className="border border-slate-800 px-2 py-2 text-center">
                        {p.kelas}
                      </td>
                      <td className="border border-slate-800 px-2 py-2 text-center font-mono">
                        {p.jenisKelamin}
                      </td>
                      <td className="border border-slate-800 px-2 py-2 text-left text-[10px] text-slate-500 w-22">
                        {isOdd ? `${idx + 1}. ..........` : ''}
                      </td>
                      <td className="border border-slate-800 px-2 py-2 text-left text-[10px] text-slate-500 w-22">
                        {!isOdd ? `${idx + 1}. ..........` : ''}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div className="mt-4 grid grid-cols-3 gap-3 text-xs border border-slate-800 p-3 avoid-break">
              <div>
                Jumlah Terdaftar:{' '}
                <strong className="font-mono tabular-nums">{participantsForRoom.length}</strong> siswa
              </div>
              <div>Jumlah Hadir: ........... siswa</div>
              <div>Jumlah Tidak Hadir: ........... siswa</div>
            </div>

            <div className="mt-8 grid grid-cols-2 gap-8 text-xs avoid-break">
              <div className="text-center">
                <p>Pengawas Ruang 1,</p>
                <div className="h-14" />
                <p className="font-bold underline">{activeRoom.pengawas1}</p>
                <p className="font-mono text-[10px]">NIP. {activeRoom.nipPengawas1}</p>
              </div>
              <div className="text-center">
                <p>
                  {state.settings.kotaTanggal}
                  <br />
                  Pengawas Ruang 2,
                </p>
                <div className="h-14" />
                <p className="font-bold underline">{activeRoom.pengawas2}</p>
                <p className="font-mono text-[10px]">NIP. {activeRoom.nipPengawas2}</p>
              </div>
            </div>
          </div>
        )}

        {/* 4. BERITA ACARA UJIAN */}
        {section === 'berita_acara' && (
          <div className="space-y-4 text-xs leading-relaxed">
            <ExamKopHeader
              state={state}
              subtitle="BERITA ACARA PENYELENGGARAAN UJIAN"
            />
            <p className="text-center font-mono text-xs -mt-2 mb-4">
              Nomor: {state.beritaAcara.nomorBeritaAcara}
            </p>

            <p className="text-justify">
              Pada hari ini <strong>{state.beritaAcara.hariTanggal}</strong> pukul{' '}
              <strong className="font-mono">{state.beritaAcara.waktuPelaksanaan}</strong>, bertempat di{' '}
              <strong>
                {state.settings.namaSekolah} ({beritaRoom.kodeRuang} - {beritaRoom.namaRuang})
              </strong>
              , telah diselenggarakan kegiatan <strong>{state.settings.namaUjian}</strong> Tahun Ajaran{' '}
              <strong>{state.settings.tahunAjaran}</strong> untuk mata pelajaran{' '}
              <strong>{state.beritaAcara.mataPelajaran}</strong>.
            </p>

            <table className="w-full border-collapse border border-slate-800 my-4">
              <tbody>
                <tr>
                  <td className="border border-slate-800 px-3 py-2 w-1/2 font-semibold bg-slate-50">
                    Jumlah Peserta Terdaftar
                  </td>
                  <td className="border border-slate-800 px-3 py-2 font-mono tabular-nums font-bold">
                    {beritaTerdaftar} Orang
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-3 py-2 font-semibold bg-slate-50">
                    Jumlah Peserta Hadir
                  </td>
                  <td className="border border-slate-800 px-3 py-2 font-mono tabular-nums font-bold">
                    {beritaHadir} Orang
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-3 py-2 font-semibold bg-slate-50">
                    Jumlah Peserta Tidak Hadir
                  </td>
                  <td className="border border-slate-800 px-3 py-2 font-mono tabular-nums font-bold">
                    {beritaTidakHadir} Orang
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-3 py-2 font-semibold bg-slate-50">
                    Nomor Peserta Tidak Hadir
                  </td>
                  <td className="border border-slate-800 px-3 py-2">
                    {state.beritaAcara.nomorTidakHadir}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-3 py-2 font-semibold bg-slate-50">
                    Catatan Kejadian Khusus
                  </td>
                  <td className="border border-slate-800 px-3 py-2">
                    {state.beritaAcara.catatanKejadian}
                  </td>
                </tr>
              </tbody>
            </table>

            <p className="text-justify">
              Demikian Berita Acara penyelenggaraan ujian ini dibuat dengan sesungguhnya untuk dapat dipergunakan sebagaimana mestinya.
            </p>

            <div className="pt-6 grid grid-cols-3 gap-4 text-center avoid-break">
              <div>
                <p>Pengawas 1,</p>
                <div className="h-14" />
                <p className="font-bold underline">{beritaRoom.pengawas1}</p>
                <p className="font-mono text-[10px]">NIP. {beritaRoom.nipPengawas1}</p>
              </div>
              <div>
                <p>Pengawas 2,</p>
                <div className="h-14" />
                <p className="font-bold underline">{beritaRoom.pengawas2}</p>
                <p className="font-mono text-[10px]">NIP. {beritaRoom.nipPengawas2}</p>
              </div>
              <div>
                <p>Kepala Sekolah,</p>
                <div className="h-14" />
                <p className="font-bold underline">{state.settings.kepalaSekolah}</p>
                <p className="font-mono text-[10px]">NIP. {state.settings.nipKepalaSekolah}</p>
              </div>
            </div>
          </div>
        )}

        {/* 5. DENAH RUANG UJIAN */}
        {section === 'denah_ruang' && (
          <div className="space-y-5">
            <ExamKopHeader
              state={state}
              subtitle={`DENAH TEMPAT DUDUK · ${activeRoom.kodeRuang} (${activeRoom.namaRuang})`}
            />

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-slate-50 border border-slate-300 px-4 py-2.5">
              <span>
                Lokasi: <strong>{activeRoom.lokasi}</strong>
              </span>
              <span className="font-mono tabular-nums">
                Kapasitas: <strong>{activeRoom.kapasitas} Meja</strong> · Terisi:{' '}
                <strong>{participantsForRoom.length} Peserta</strong>
              </span>
            </div>

            {/* Front of Classroom: Board & Proctor Desk */}
            <div className="space-y-3">
              <div className="w-2/3 mx-auto border-2 border-slate-900 bg-slate-900 text-white text-center py-2 text-xs font-bold tracking-widest uppercase">
                PAPAN TULIS DEPAN KELAS
              </div>

              <div className="flex items-center justify-between gap-4 px-2">
                <div className="border border-dashed border-slate-600 px-3 py-1.5 text-[10px] font-bold uppercase text-slate-700">
                  PINTU MASUK
                </div>
                <div className="border-2 border-slate-800 bg-slate-100 px-5 py-2 text-center">
                  <p className="text-[10px] font-extrabold uppercase">MEJA PENGAWAS RUANG</p>
                  <p className="text-[10px] text-slate-700 mt-0.5">
                    1. {activeRoom.pengawas1} · 2. {activeRoom.pengawas2}
                  </p>
                </div>
                <div className="w-20" />
              </div>
            </div>

            {/* Seating Grid */}
            <div
              className={`grid gap-3 pt-2 ${
                activeRoom.kolomMeja === 2
                  ? 'grid-cols-2'
                  : activeRoom.kolomMeja === 3
                  ? 'grid-cols-3'
                  : 'grid-cols-2 sm:grid-cols-4'
              }`}
            >
              {Array.from({ length: Math.max(activeRoom.kapasitas, participantsForRoom.length) }).map(
                (_, idx) => {
                  const deskNo = idx + 1;
                  const occupant = participantsForRoom.find((p) => p.nomorMeja === deskNo);
                  return (
                    <div
                      key={deskNo}
                      className={`border-2 p-2.5 text-center min-h-[82px] flex flex-col justify-between ${
                        occupant
                          ? 'border-slate-800 bg-white'
                          : 'border-dashed border-slate-300 bg-slate-50 text-slate-400'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] border-b border-slate-200 pb-1">
                        <span className="font-bold font-mono tabular-nums bg-slate-900 text-white px-1.5 py-0.5">
                          M-{String(deskNo).padStart(2, '0')}
                        </span>
                        <span className="font-mono tabular-nums text-[9px] text-slate-600">
                          {occupant ? occupant.nomorPeserta : 'KOSONG'}
                        </span>
                      </div>
                      <div className="py-1">
                        <p className="text-[11px] font-bold leading-tight text-slate-900 line-clamp-2">
                          {occupant ? occupant.namaLengkap : 'Meja Kosong'}
                        </p>
                        {occupant && (
                          <p className="text-[9px] text-slate-600 mt-0.5">{occupant.kelas}</p>
                        )}
                      </div>
                    </div>
                  );
                }
              )}
            </div>

            <div className="pt-4 flex justify-end text-xs avoid-break">
              <div className="text-center">
                <p>{state.settings.kotaTanggal}</p>
                <p className="font-semibold">Ketua Panitia Ujian,</p>
                <div className="h-12" />
                <p className="font-bold underline">{state.settings.ketuaPanitia}</p>
                <p className="font-mono text-[10px]">NIP. {state.settings.nipKetuaPanitia}</p>
              </div>
            </div>
          </div>
        )}

        {/* 6. LABEL NOMOR MEJA */}
        {section === 'label_meja' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {participantsForRoom.map((p) => (
              <div
                key={p.id}
                className="border-2 border-dashed border-slate-800 p-3 bg-white avoid-break flex flex-col justify-between"
              >
                <div className="flex items-center justify-between border-b border-slate-300 pb-1.5 mb-2">
                  <span className="text-[9px] font-bold uppercase text-slate-700 truncate">
                    {state.settings.singkatanUjian} · {state.settings.namaSekolah}
                  </span>
                  <span className="text-[10px] font-bold font-mono tabular-nums">
                    {roomLookup.get(p.ruangId)?.split(' ')[0] || 'R-01'}
                  </span>
                </div>

                <div className="flex items-center gap-3 my-1">
                  <div className="w-16 h-16 border-2 border-slate-900 flex flex-col items-center justify-center shrink-0 bg-slate-900 text-white">
                    <span className="text-[8px] uppercase tracking-wider">MEJA</span>
                    <span className="text-2xl font-extrabold font-mono tabular-nums leading-none">
                      {String(p.nomorMeja).padStart(2, '0')}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-mono tabular-nums font-bold text-slate-700">
                      {p.nomorPeserta}
                    </p>
                    <p className="text-xs font-extrabold text-slate-900 uppercase leading-snug line-clamp-2">
                      {p.namaLengkap}
                    </p>
                    <p className="text-[10px] text-slate-600 mt-0.5">
                      {p.kelas} · NISN {p.nisn}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 7. JADWAL & TATA TERTIB */}
        {section === 'jadwal_tata_tertib' && (
          <div className="space-y-6 text-xs">
            <ExamKopHeader
              state={state}
              subtitle={
                jadwalPrintMode === 'jadwal'
                  ? 'JADWAL PELAKSANAAN UJIAN'
                  : jadwalPrintMode === 'tatib'
                  ? 'TATA TERTIB PESERTA & PENGAWAS UJIAN'
                  : 'JADWAL PELAKSANAAN & TATA TERTIB UJIAN'
              }
            />

            {(jadwalPrintMode === 'all' || jadwalPrintMode === 'jadwal') && (
              <div className="space-y-2">
                <h4 className="font-bold text-sm uppercase tracking-wide flex items-center gap-1.5">
                  <FileText className="w-4 h-4 no-print" />
                  A. Jadwal Mata Pelajaran Ujian
                </h4>
                <table className="w-full border-collapse border border-slate-800">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="border border-slate-800 px-2.5 py-2 text-center w-10">No</th>
                      <th className="border border-slate-800 px-2.5 py-2 text-left">Hari / Tanggal</th>
                      <th className="border border-slate-800 px-2.5 py-2 text-center">Waktu</th>
                      <th className="border border-slate-800 px-2.5 py-2 text-left">Mata Pelajaran</th>
                      <th className="border border-slate-800 px-2.5 py-2 text-center">Kelas</th>
                      <th className="border border-slate-800 px-2 py-2 text-center no-print w-12">
                        Hapus
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {state.schedules.map((s, idx) => (
                      <tr key={s.id}>
                        <td className="border border-slate-800 px-2.5 py-2 text-center font-mono tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="border border-slate-800 px-2.5 py-2 font-medium">
                          {s.hariTanggal}
                        </td>
                        <td className="border border-slate-800 px-2.5 py-2 text-center font-mono tabular-nums">
                          {s.waktuMulai} - {s.waktuSelesai}
                        </td>
                        <td className="border border-slate-800 px-2.5 py-2 font-bold">
                          {s.mataPelajaran}
                        </td>
                        <td className="border border-slate-800 px-2.5 py-2 text-center">
                          {s.kelasTarget}
                        </td>
                        <td className="border border-slate-800 px-2 py-2 text-center no-print">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateSchedules(state.schedules.filter((item) => item.id !== s.id))
                            }
                            className="p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                            title="Hapus Jadwal"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {(jadwalPrintMode === 'all' || jadwalPrintMode === 'tatib') && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                <div className="border border-slate-800 p-4 space-y-2 avoid-break">
                  <h4 className="font-bold text-xs uppercase border-b border-slate-300 pb-1.5">
                    Tata Tertib Peserta Ujian
                  </h4>
                  <ol className="list-decimal pl-4 space-y-1.5 leading-relaxed">
                    {state.tataTertibPeserta.map((rule, idx) => (
                      <li key={idx} className="group">
                        <div className="flex items-start justify-between gap-2">
                          <span>{rule}</span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateTataTertibPeserta(
                                state.tataTertibPeserta.filter((_, i) => i !== idx)
                              )
                            }
                            className="no-print text-rose-500 hover:text-rose-700 shrink-0 cursor-pointer"
                            title="Hapus Poin"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="border border-slate-800 p-4 space-y-2 avoid-break">
                  <h4 className="font-bold text-xs uppercase border-b border-slate-300 pb-1.5">
                    Tata Tertib Pengawas Ruang
                  </h4>
                  <ol className="list-decimal pl-4 space-y-1.5 leading-relaxed">
                    {state.tataTertibPengawas.map((rule, idx) => (
                      <li key={idx}>
                        <div className="flex items-start justify-between gap-2">
                          <span>{rule}</span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateTataTertibPengawas(
                                state.tataTertibPengawas.filter((_, i) => i !== idx)
                              )
                            }
                            className="no-print text-rose-500 hover:text-rose-700 shrink-0 cursor-pointer"
                            title="Hapus Poin"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            )}

            <div className="pt-6 grid grid-cols-2 gap-8 text-center avoid-break">
              <div>
                <p>Mengetahui,</p>
                <p className="font-semibold">Kepala Sekolah,</p>
                <div className="h-14" />
                <p className="font-bold underline">{state.settings.kepalaSekolah}</p>
                <p className="font-mono text-[10px]">NIP. {state.settings.nipKepalaSekolah}</p>
              </div>
              <div>
                <p>{state.settings.kotaTanggal}</p>
                <p className="font-semibold">Ketua Panitia Ujian,</p>
                <div className="h-14" />
                <p className="font-bold underline">{state.settings.ketuaPanitia}</p>
                <p className="font-mono text-[10px]">NIP. {state.settings.nipKetuaPanitia}</p>
              </div>
            </div>
          </div>
        )}

        {/* 8. SAMPUL AMPLOP SOAL */}
        {section === 'sampul_amplop' && (
          <div className="border-4 border-double border-slate-900 p-6 space-y-5">
            <div className="flex items-center justify-between border-b-2 border-slate-900 pb-3">
              <div className="border-2 border-slate-900 px-3 py-1 text-center">
                <p className="text-[10px] font-extrabold uppercase tracking-widest">
                  DOKUMEN NEGARA
                </p>
                <p className="text-[11px] font-black uppercase text-rose-700 tracking-wider">
                  SANGAT RAHASIA
                </p>
              </div>
              <div className="text-right font-mono text-xs">
                <p className="font-bold">KODE AMPLOP: {state.amplopSoal.kodeAmplop}</p>
                <p>TAHUN AJARAN {state.settings.tahunAjaran}</p>
              </div>
            </div>

            <ExamKopHeader
              state={state}
              subtitle={`SAMPUL NASKAH SOAL ${state.settings.namaUjian.toUpperCase()}`}
            />

            <div className="border-2 border-slate-900 p-5 bg-slate-50 text-center space-y-1">
              <p className="text-xs uppercase font-semibold tracking-wider text-slate-600">
                MATA PELAJARAN
              </p>
              <h3 className="text-xl font-extrabold uppercase tracking-tight text-slate-900">
                {state.amplopSoal.mataPelajaran}
              </h3>
              <p className="text-xs font-semibold text-slate-700">
                {state.amplopSoal.kelasTarget} · Ruang Tujuan: {amplopRoom.kodeRuang} ({amplopRoom.namaRuang})
              </p>
            </div>

            <table className="w-full text-xs border-collapse border border-slate-900">
              <tbody>
                <tr>
                  <td className="border border-slate-900 px-3 py-2 font-semibold w-1/3 bg-slate-100">
                    Hari / Tanggal Ujian
                  </td>
                  <td className="border border-slate-900 px-3 py-2 font-bold">
                    {state.amplopSoal.hariTanggal}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-900 px-3 py-2 font-semibold bg-slate-100">
                    Waktu Pengerjaan
                  </td>
                  <td className="border border-slate-900 px-3 py-2 font-mono">
                    {state.amplopSoal.waktu}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-900 px-3 py-2 font-semibold bg-slate-100">
                    Isi Amplop Soal
                  </td>
                  <td className="border border-slate-900 px-3 py-2 font-mono tabular-nums">
                    Naskah Soal: <strong>{state.amplopSoal.jumlahNaskah}</strong> eks · Cadangan:{' '}
                    <strong>{state.amplopSoal.jumlahCadangan}</strong> eks · Lembar Jawaban:{' '}
                    <strong>{state.amplopSoal.jumlahLembarJawab}</strong> lbr
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-900 px-3 py-2 font-semibold bg-slate-100">
                    Kelengkapan Administrasi
                  </td>
                  <td className="border border-slate-900 px-3 py-2">
                    <div className="flex flex-wrap items-center gap-4">
                      <span className="inline-flex items-center gap-1">
                        <CheckSquare className="w-3.5 h-3.5" /> Daftar Hadir (2 rangkap)
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <CheckSquare className="w-3.5 h-3.5" /> Berita Acara (2 rangkap)
                      </span>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>

            <p className="text-[11px] italic text-slate-700 border border-slate-300 p-2.5 bg-white">
              Catatan Panitia: {state.amplopSoal.catatanPengawas}
            </p>

            <div className="pt-4 grid grid-cols-2 gap-8 text-xs text-center avoid-break">
              <div>
                <p>Diserahkan oleh Panitia Ujian,</p>
                <div className="h-14" />
                <p className="font-bold underline">{state.settings.ketuaPanitia}</p>
                <p className="font-mono text-[10px]">NIP. {state.settings.nipKetuaPanitia}</p>
              </div>
              <div>
                <p>Diterima oleh Pengawas Ruang {amplopRoom.kodeRuang},</p>
                <div className="h-14" />
                <p className="font-bold underline">{amplopRoom.pengawas1}</p>
                <p className="font-mono text-[10px]">NIP. {amplopRoom.nipPengawas1}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
