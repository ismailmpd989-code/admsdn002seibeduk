import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { SchoolLetter } from '../../types';
import { PrintKopSurat } from '../common/PrintKopSurat';
import { PrintPdfButtons } from '../common/PrintPdfButtons';
import { formatTeacherDisplayName, resolveSignerFromDirectory } from '../../utils/teacherHelpers';
import { 
  Mail, 
  Send, 
  Inbox, 
  Search, 
  Plus, 
  Printer, 
  FileText, 
  CheckCircle, 
  Clock, 
  X, 
  Eye, 
  Trash2,
  UserCheck 
} from 'lucide-react';

export const Persuratan: React.FC = () => {
  const { letters, teachers, addLetter, updateLetter, updateLetterDisposition, deleteLetter, currentUser, schoolProfile } = useApp();

  const isSuperAdminOrGuru = currentUser.role === 'super_admin' || currentUser.role === 'guru';
  const isOrangTua = currentUser.role === 'orang_tua';

  const [activeSubTab, setActiveSubTab] = useState<'all' | 'Masuk' | 'Keluar'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLetter, setSelectedLetter] = useState<SchoolLetter | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SchoolLetter | null>(null);

  // Selected signers for printing Buku Agenda Surat
  const [agendaPetugasId, setAgendaPetugasId] = useState<string>('');
  const [agendaPenandatanganId, setAgendaPenandatanganId] = useState<string>('__kepala_sekolah__');

  // Form state
  const createInitialForm = (): Omit<SchoolLetter, 'id'> => {
    const defaultPetugas = resolveSignerFromDirectory(teachers, schoolProfile, undefined, 'staf');
    const defaultPenandatangan = resolveSignerFromDirectory(teachers, schoolProfile, '__kepala_sekolah__', 'kepala');
    return {
      tipe: 'Masuk',
      nomorSurat: '',
      nomorAgenda: `AGD/${new Date().getFullYear()}/X/0${letters.length + 1}`,
      tanggalSurat: new Date().toISOString().split('T')[0],
      tanggalDiterimaKirim: new Date().toISOString().split('T')[0],
      pengirimAtauTujuan: '',
      perihal: '',
      kategori: 'Dinas Pendidikan',
      statusDisposisi: 'Belum Disposisi',
      ringkasanIsi: '',
      lampiranAda: true,
      petugasTeacherId: defaultPetugas.key,
      petugasNama: defaultPetugas.nama,
      petugasJabatan: defaultPetugas.jabatan,
      petugasNip: defaultPetugas.nip,
      penandatanganTeacherId: defaultPenandatangan.key,
      penandatanganNama: defaultPenandatangan.nama,
      penandatanganJabatan: defaultPenandatangan.jabatan,
      penandatanganNip: defaultPenandatangan.nip
    };
  };

  const [formData, setFormData] = useState<Omit<SchoolLetter, 'id'>>(createInitialForm);

  // Disposition quick form
  const [disposisiForm, setDisposisiForm] = useState({
    status: 'Disposisi: Waka Kurikulum' as SchoolLetter['statusDisposisi'],
    catatan: ''
  });

  const displayedLetters = letters.filter(l => {
    if (isOrangTua && l.kategori !== 'Edaran Orang Tua') {
      return false;
    }
    const matchType = activeSubTab === 'all' || l.tipe === activeSubTab;
    const matchSearch = 
      l.nomorSurat.toLowerCase().includes(searchQuery.toLowerCase()) ||
      l.perihal.toLowerCase().includes(searchQuery.toLowerCase()) ||
      l.pengirimAtauTujuan.toLowerCase().includes(searchQuery.toLowerCase());
    return matchType && matchSearch;
  });

  const resolvedAgendaPetugas = resolveSignerFromDirectory(teachers, schoolProfile, agendaPetugasId || undefined, 'staf');
  const resolvedAgendaPenandatangan = resolveSignerFromDirectory(
    teachers,
    schoolProfile,
    agendaPenandatanganId || '__kepala_sekolah__',
    'kepala'
  );

  const resolvedLetterPetugas = selectedLetter
    ? selectedLetter.petugasTeacherId && teachers.some(t => t.id === selectedLetter.petugasTeacherId)
      ? resolveSignerFromDirectory(teachers, schoolProfile, selectedLetter.petugasTeacherId, 'staf')
      : selectedLetter.petugasTeacherId === ''
        ? resolveSignerFromDirectory(teachers, schoolProfile, undefined, 'staf')
        : resolveSignerFromDirectory(teachers, schoolProfile, undefined, 'staf')
    : resolveSignerFromDirectory(teachers, schoolProfile, undefined, 'staf');

  const resolvedLetterPenandatangan = selectedLetter
    ? resolveSignerFromDirectory(
        teachers,
        schoolProfile,
        selectedLetter.penandatanganTeacherId || '__kepala_sekolah__',
        'kepala'
      )
    : resolveSignerFromDirectory(teachers, schoolProfile, '__kepala_sekolah__', 'kepala');

  const handleSelectLetterPetugas = (teacherId: string) => {
    if (!selectedLetter) return;
    const signer = resolveSignerFromDirectory(teachers, schoolProfile, teacherId, 'staf');
    const updatedFields: Partial<SchoolLetter> = {
      petugasTeacherId: signer.key,
      petugasNama: signer.nama,
      petugasJabatan: signer.jabatan,
      petugasNip: signer.nip
    };
    updateLetter(selectedLetter.id, updatedFields);
    setSelectedLetter(prev => prev ? { ...prev, ...updatedFields } : null);
  };

  const handleSelectLetterPenandatangan = (signerKey: string) => {
    if (!selectedLetter) return;
    const signer = resolveSignerFromDirectory(teachers, schoolProfile, signerKey, 'kepala');
    const updatedFields: Partial<SchoolLetter> = {
      penandatanganTeacherId: signer.key,
      penandatanganNama: signer.nama,
      penandatanganJabatan: signer.jabatan,
      penandatanganNip: signer.nip
    };
    updateLetter(selectedLetter.id, updatedFields);
    setSelectedLetter(prev => prev ? { ...prev, ...updatedFields } : null);
  };

  const handleSaveAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nomorSurat || !formData.perihal) return;
    addLetter(formData);
    setShowAddModal(false);
  };

  const handleUpdateDisposition = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLetter) return;
    updateLetterDisposition(selectedLetter.id, disposisiForm.status, disposisiForm.catatan);
    setSelectedLetter(prev => prev ? { ...prev, statusDisposisi: disposisiForm.status, catatanDisposisi: disposisiForm.catatan } : null);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 mb-1">
            <Mail className="w-4 h-4" />
            TATA PERSURATAN KEDINASAN & AGENDA RESMI
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            {isOrangTua ? 'Surat Edaran & Pengumuman Sekolah' : 'Buku Agenda Surat Masuk & Surat Keluar'}
          </h1>
          <p className="text-xs text-slate-500">
            Penatausahaan arsip surat masuk, pengarsipan surat keluar, dan lembar disposisi pimpinan
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <PrintPdfButtons
            docTitle="Buku-Agenda-Persuratan"
            printLabel="Cetak Agenda Surat"
            pdfLabel="Unduh PDF"
          />
          {isSuperAdminOrGuru && (
            <button
              onClick={() => {
                setFormData(createInitialForm());
                setShowAddModal(true);
              }}
              className="px-3.5 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Catat Surat Baru
            </button>
          )}
        </div>
      </div>

      {/* Filter and Tabs */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            onClick={() => setActiveSubTab('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              activeSubTab === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Semua Surat ({letters.length})
          </button>
          <button
            onClick={() => setActiveSubTab('Masuk')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 ${
              activeSubTab === 'Masuk' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Inbox className="w-3.5 h-3.5" />
            Surat Masuk ({letters.filter(l => l.tipe === 'Masuk').length})
          </button>
          <button
            onClick={() => setActiveSubTab('Keluar')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 ${
              activeSubTab === 'Keluar' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            Surat Keluar ({letters.filter(l => l.tipe === 'Keluar').length})
          </button>
        </div>

        <div className="flex-1 max-w-sm relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Cari nomor surat, perihal, atau instansi..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-emerald-600"
          />
        </div>
      </div>

      {/* Signer Selector Bar for Printable Agenda */}
      {isSuperAdminOrGuru && (
        <div className="no-print bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 font-semibold text-slate-800">
            <UserCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Petugas & Penandatangan Cetak Buku Agenda (dari Data Guru & Staf):</span>
          </div>
          <div className="flex flex-wrap items-center gap-3 flex-1 justify-end">
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 text-[11px]">Petugas Agenda:</span>
              <select
                value={resolvedAgendaPetugas.key}
                onChange={e => setAgendaPetugasId(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800 max-w-[240px]"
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
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 text-[11px]">Mengetahui:</span>
              <select
                value={resolvedAgendaPenandatangan.key}
                onChange={e => setAgendaPenandatanganId(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800 max-w-[240px]"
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
          </div>
        </div>
      )}

      {/* Official Print Header */}
      <PrintKopSurat judulDokumen="BUKU AGENDA SURAT MASUK DAN SURAT KELUAR" nomorDokumen="421.3/AGD-SRT/2026" />

      {/* Letters Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">No. Agenda</th>
                <th className="py-3 px-4">Tipe</th>
                <th className="py-3 px-4">Nomor & Tanggal Surat</th>
                <th className="py-3 px-4">Pengirim / Penerima</th>
                <th className="py-3 px-4">Perihal & Kategori</th>
                <th className="py-3 px-4">Status Disposisi</th>
                <th className="no-print py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayedLetters.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    Tidak ada arsip persuratan yang ditemukan.
                  </td>
                </tr>
              ) : (
                displayedLetters.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-mono font-medium text-slate-700 tabular-nums">
                      {l.nomorAgenda}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold ${
                        l.tipe === 'Masuk' ? 'bg-emerald-50 text-emerald-700' : 'bg-indigo-50 text-indigo-700'
                      }`}>
                        {l.tipe === 'Masuk' ? <Inbox className="w-3 h-3" /> : <Send className="w-3 h-3" />}
                        {l.tipe}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-slate-900 block font-mono text-[11px]">{l.nomorSurat}</span>
                      <span className="text-[10px] text-slate-400 font-mono">Tgl: {l.tanggalSurat}</span>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-800">
                      {l.pengirimAtauTujuan}
                    </td>
                    <td className="py-3 px-4 max-w-[280px]">
                      <span className="font-semibold text-slate-900 block truncate">{l.perihal}</span>
                      <span className="text-[10px] text-slate-500">{l.kategori}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-medium ${
                        l.statusDisposisi === 'Belum Disposisi'
                          ? 'bg-amber-50 text-amber-700'
                          : l.statusDisposisi === 'Selesai'
                          ? 'bg-slate-100 text-slate-700'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}>
                        {l.statusDisposisi}
                      </span>
                      {l.catatanDisposisi && (
                        <span className="block text-[10px] text-slate-500 italic truncate max-w-[200px] mt-0.5">
                          "{l.catatanDisposisi}"
                        </span>
                      )}
                    </td>
                    <td className="no-print py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => {
                            setSelectedLetter(l);
                            setDisposisiForm({
                              status: l.statusDisposisi,
                              catatan: l.catatanDisposisi || ''
                            });
                          }}
                          className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-slate-100 rounded"
                          title="Buka Lembar Disposisi"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {currentUser.role === 'super_admin' && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(l)}
                            className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded cursor-pointer transition-colors"
                            title="Hapus Surat"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Print-only Signature Block for Buku Agenda */}
      <div className="hidden print:grid grid-cols-2 text-center text-xs text-slate-800 pt-8">
        <div>
          <p>Mengetahui,</p>
          <p className="font-semibold text-slate-900">{resolvedAgendaPenandatangan.jabatan}</p>
          <div className="h-16"></div>
          <p className="font-bold underline uppercase">{resolvedAgendaPenandatangan.nama}</p>
          <p className="text-[10px] font-mono">NIP: {resolvedAgendaPenandatangan.nip}</p>
        </div>
        <div>
          <p>{schoolProfile.kotaKabupaten}, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
          <p className="font-semibold text-slate-900">Petugas Tata Usaha / Agenda ({resolvedAgendaPetugas.jabatan})</p>
          <div className="h-16"></div>
          <p className="font-bold underline uppercase">{resolvedAgendaPetugas.nama}</p>
          <p className="text-[10px] font-mono">NIP: {resolvedAgendaPetugas.nip}</p>
        </div>
      </div>

      {/* Disposisi & Letter Detail Modal */}
      {selectedLetter && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs overflow-y-auto"
          data-print-modal="true"
        >
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-2xl my-8 p-6 md:p-8">
            <div className="no-print flex items-center justify-between pb-4 border-b border-slate-200 mb-6">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-emerald-600" />
                <h3 className="text-base font-bold text-slate-900">Lembar Disposisi Surat Kedinasan</h3>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <PrintPdfButtons
                  docTitle={`Lembar-Disposisi-${selectedLetter.nomorAgenda.replace(/\//g, '-')}`}
                  printLabel="Cetak Lembar Ini"
                  pdfLabel="Unduh PDF"
                  variant="primary"
                />
                <button
                  onClick={() => setSelectedLetter(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <PrintKopSurat judulDokumen="LEMBAR DISPOSISI KEPALA SEKOLAH" nomorDokumen={selectedLetter.nomorAgenda} />

            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4 p-3 bg-slate-50 rounded-lg border border-slate-200">
                <div>
                  <span className="text-slate-500 text-[10px] uppercase font-bold block">SURAT DARI / KEPADA</span>
                  <span className="font-bold text-slate-900 text-sm block mt-0.5">{selectedLetter.pengirimAtauTujuan}</span>
                  <span className="text-slate-500 text-[11px]">Kategori: {selectedLetter.kategori}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] uppercase font-bold block">NOMOR & TANGGAL SURAT</span>
                  <span className="font-mono font-bold text-slate-900 text-xs block mt-0.5">{selectedLetter.nomorSurat}</span>
                  <span className="text-slate-500 text-[11px] font-mono">Tertanggal: {selectedLetter.tanggalSurat}</span>
                </div>
              </div>

              <div>
                <span className="font-bold text-slate-700 block mb-1">Perihal / Isi Ringkas Surat:</span>
                <p className="p-3 bg-white border border-slate-200 rounded-lg text-slate-800 leading-relaxed font-medium">
                  {selectedLetter.perihal}
                </p>
                <p className="text-slate-600 mt-2 text-xs leading-relaxed">
                  {selectedLetter.ringkasanIsi}
                </p>
              </div>

              {/* Disposition Action Form for Kepala Sekolah / Admin */}
              {isSuperAdminOrGuru && (
                <div className="no-print mt-6 p-4 bg-emerald-50/60 border border-emerald-200 rounded-xl space-y-3">
                  <h4 className="font-bold text-emerald-950 text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <CheckCircle className="w-4 h-4 text-emerald-700" />
                    Instruksi & Disposisi Pimpinan
                  </h4>

                  <form onSubmit={handleUpdateDisposition} className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-700 font-medium mb-1">Diteruskan Kepada (Disposisi)</label>
                        <select
                          value={disposisiForm.status}
                          onChange={e => setDisposisiForm({ ...disposisiForm, status: e.target.value as SchoolLetter['statusDisposisi'] })}
                          className="w-full px-3 py-1.5 border rounded-lg bg-white"
                        >
                          <option value="Belum Disposisi">Belum Disposisi</option>
                          <option value="Disposisi: Waka Kurikulum">Waka Bidang Kurikulum</option>
                          <option value="Disposisi: Waka Kesiswaan">Waka Bidang Kesiswaan</option>
                          <option value="Disposisi: Kepala Tata Usaha">Kepala Tata Usaha (KTU)</option>
                          <option value="Selesai">Telah Ditindaklanjuti & Selesai</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-slate-700 font-medium mb-1">Catatan Instruksi</label>
                        <input
                          type="text"
                          value={disposisiForm.catatan}
                          onChange={e => setDisposisiForm({ ...disposisiForm, catatan: e.target.value })}
                          className="w-full px-3 py-1.5 border rounded-lg bg-white"
                          placeholder="Instruksi tindak lanjut dinas..."
                        />
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium"
                      >
                        Simpan Disposisi
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* Signer Customization Panel (No-Print) */}
              {isSuperAdminOrGuru && (
                <div className="no-print p-3.5 bg-indigo-50/70 border border-indigo-200 rounded-xl space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-bold text-indigo-950 text-xs flex items-center gap-1.5">
                      <UserCheck className="w-4 h-4 text-indigo-700" />
                      Pilih Petugas & Pejabat Penandatangan Surat (Data Guru & Staf)
                    </h4>
                    <span className="text-[10px] text-indigo-700 font-medium">
                      Otomatis tampil saat dicetak
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Penerima Berkas / Petugas Agenda
                      </label>
                      <select
                        value={resolvedLetterPetugas.key}
                        onChange={e => handleSelectLetterPetugas(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs border border-indigo-200 rounded-lg bg-white text-slate-800 font-medium"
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
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Pejabat Penandatangan / Disposisi
                      </label>
                      <select
                        value={resolvedLetterPenandatangan.key}
                        onChange={e => handleSelectLetterPenandatangan(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs border border-indigo-200 rounded-lg bg-white text-slate-800 font-medium"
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
                  </div>
                </div>
              )}

              {/* Print Signature Block */}
              <div className="pt-8 grid grid-cols-2 text-center text-xs">
                <div>
                  <p>Tanggal Diterima: {selectedLetter.tanggalDiterimaKirim}</p>
                  <p className="font-semibold text-slate-900">Penerima Berkas / Petugas Agenda,</p>
                  <p className="text-[10px] text-slate-600">{resolvedLetterPetugas.jabatan}</p>
                  <div className="h-14"></div>
                  <p className="font-bold underline uppercase">{resolvedLetterPetugas.nama}</p>
                  <p className="text-[10px] font-mono">NIP: {resolvedLetterPetugas.nip}</p>
                </div>
                <div>
                  <p>Disposisi Oleh,</p>
                  <p className="font-semibold text-slate-900">{resolvedLetterPenandatangan.jabatan}</p>
                  <div className="h-14"></div>
                  <p className="font-bold underline uppercase">{resolvedLetterPenandatangan.nama}</p>
                  <p className="text-[10px] font-mono">NIP: {resolvedLetterPenandatangan.nip}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add New Letter Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-lg p-6">
            <div className="flex items-center justify-between pb-3 border-b mb-4">
              <h3 className="text-base font-bold text-slate-900">Registrasi Surat Masuk / Surat Keluar Baru</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            <form onSubmit={handleSaveAdd} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Tipe Surat</label>
                  <select
                    value={formData.tipe}
                    onChange={e => setFormData({ ...formData, tipe: e.target.value as 'Masuk' | 'Keluar' })}
                    className="w-full px-3 py-2 border rounded-lg bg-white"
                  >
                    <option value="Masuk">Surat Masuk</option>
                    <option value="Keluar">Surat Keluar</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Kategori Instansi</label>
                  <select
                    value={formData.kategori}
                    onChange={e => setFormData({ ...formData, kategori: e.target.value as SchoolLetter['kategori'] })}
                    className="w-full px-3 py-2 border rounded-lg bg-white"
                  >
                    <option value="Dinas Pendidikan">Dinas Pendidikan</option>
                    <option value="Kemenag">Kemenag</option>
                    <option value="Yayasan">Yayasan</option>
                    <option value="Edaran Orang Tua">Edaran Orang Tua</option>
                    <option value="Undangan Kedinasan">Undangan Kedinasan</option>
                    <option value="Kerjasama / MoU">Kerjasama / MoU</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Nomor Surat Resmi *</label>
                <input
                  type="text"
                  required
                  value={formData.nomorSurat}
                  onChange={e => setFormData({ ...formData, nomorSurat: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg font-mono"
                  placeholder="Contoh: 421.3/812/DISDIK/X/2026"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Tanggal Surat</label>
                  <input
                    type="date"
                    value={formData.tanggalSurat}
                    onChange={e => setFormData({ ...formData, tanggalSurat: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Pengirim / Penerima *</label>
                  <input
                    type="text"
                    required
                    value={formData.pengirimAtauTujuan}
                    onChange={e => setFormData({ ...formData, pengirimAtauTujuan: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                    placeholder="Nama Instansi / Sasaran"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Perihal Surat *</label>
                <input
                  type="text"
                  required
                  value={formData.perihal}
                  onChange={e => setFormData({ ...formData, perihal: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                  placeholder="Contoh: Pemberitahuan Gladi Bersih ABM..."
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Ringkasan Isi Berkas</label>
                <textarea
                  rows={2}
                  value={formData.ringkasanIsi}
                  onChange={e => setFormData({ ...formData, ringkasanIsi: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                  placeholder="Uraian singkat pokok surat..."
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Petugas Agenda / Penerima Berkas
                  </label>
                  <select
                    value={formData.petugasTeacherId || ''}
                    onChange={e => {
                      const signer = resolveSignerFromDirectory(teachers, schoolProfile, e.target.value, 'staf');
                      setFormData({
                        ...formData,
                        petugasTeacherId: signer.key,
                        petugasNama: signer.nama,
                        petugasJabatan: signer.jabatan,
                        petugasNip: signer.nip
                      });
                    }}
                    className="w-full px-3 py-2 border rounded-lg bg-white text-xs"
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
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Pejabat Penandatangan / Disposisi
                  </label>
                  <select
                    value={formData.penandatanganTeacherId || '__kepala_sekolah__'}
                    onChange={e => {
                      const signer = resolveSignerFromDirectory(teachers, schoolProfile, e.target.value, 'kepala');
                      setFormData({
                        ...formData,
                        penandatanganTeacherId: signer.key,
                        penandatanganNama: signer.nama,
                        penandatanganJabatan: signer.jabatan,
                        penandatanganNip: signer.nip
                      });
                    }}
                    className="w-full px-3 py-2 border rounded-lg bg-white text-xs"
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
              </div>

              <div className="pt-3 border-t flex justify-end gap-2">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-3.5 py-1.5 border rounded-lg">Batal</button>
                <button type="submit" className="px-4 py-1.5 bg-emerald-600 text-white rounded-lg font-medium">Simpan Arsip</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Letter Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-sm p-6 text-center">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-3">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-1">
              Hapus Arsip Surat?
            </h3>
            <p className="text-xs text-slate-600 mb-2 leading-relaxed">
              Anda akan menghapus arsip surat <strong className="text-slate-900">{deleteTarget.nomorSurat}</strong> ({deleteTarget.perihal}).
            </p>
            <div className="grid grid-cols-2 gap-2.5 mt-4">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteLetter(deleteTarget.id);
                  if (selectedLetter?.id === deleteTarget.id) setSelectedLetter(null);
                  setDeleteTarget(null);
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Ya, Hapus</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
