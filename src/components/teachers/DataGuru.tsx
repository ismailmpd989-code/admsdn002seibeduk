import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { Teacher } from '../../types';
import { PrintKopSurat } from '../common/PrintKopSurat';
import { PrintPdfButtons } from '../common/PrintPdfButtons';
import { 
  GraduationCap, 
  Search, 
  Plus, 
  Printer, 
  Edit3, 
  Trash2, 
  Mail, 
  Phone, 
  CheckCircle,
  X,
  Upload 
} from 'lucide-react';
import { DataImporterModal } from '../common/DataImporterModal';

export const DataGuru: React.FC = () => {
  const { teachers, addTeacher, updateTeacher, deleteTeacher, deleteManyTeachers, currentUser } = useApp();
  const isSuperAdmin = currentUser.role === 'super_admin';

  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showImporterModal, setShowImporterModal] = useState(false);
  const [editTeacher, setEditTeacher] = useState<Teacher | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Teacher | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [actionToast, setActionToast] = useState<string | null>(null);
  const selectAllCheckboxRef = useRef<HTMLInputElement>(null);

  const triggerToast = (msg: string) => {
    setActionToast(msg);
    setTimeout(() => setActionToast(null), 3500);
  };

  const initialForm: Omit<Teacher, 'id'> = {
    nip: '',
    nuptk: '',
    namaLengkap: '',
    gelar: 'S.Pd.',
    jenisKelamin: 'L',
    mataPelajaran: '',
    jabatan: 'Guru Mata Pelajaran',
    statusKepegawaian: 'PNS',
    email: '',
    telepon: '',
    pendidikanTerakhir: 'S1 Pendidikan',
    jamMengajar: 24,
    isActive: true
  };

  const [formData, setFormData] = useState<Omit<Teacher, 'id'>>(initialForm);

  const displayedTeachers = teachers.filter(t => {
    const q = searchQuery.toLowerCase().trim();
    const matchSearch =
      !q ||
      (t.namaLengkap || '').toLowerCase().includes(q) ||
      (t.mataPelajaran || '').toLowerCase().includes(q) ||
      (t.nip || '').toLowerCase().includes(q) ||
      (t.nuptk || '').toLowerCase().includes(q) ||
      (t.jabatan || '').toLowerCase().includes(q);

    const matchStatus =
      filterStatus === 'all' ||
      t.statusKepegawaian === filterStatus ||
      (filterStatus === 'GTT' && (t.statusKepegawaian === 'GTT' || t.statusKepegawaian === 'Honorer'));
    return matchSearch && matchStatus;
  });

  const handleOpenAdd = () => {
    setFormData({
      ...initialForm,
      nip: `198${Math.floor(100000000000000 + Math.random() * 900000000000000)}`
    });
    setShowAddModal(true);
  };

  const handleSaveAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.namaLengkap || !formData.mataPelajaran) return;
    addTeacher(formData);
    setShowAddModal(false);
    triggerToast(`Data guru/staf "${formData.namaLengkap}" berhasil ditambahkan.`);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTeacher) return;
    updateTeacher(editTeacher.id, formData);
    setEditTeacher(null);
    triggerToast(`Data guru/staf "${formData.namaLengkap}" berhasil diperbarui.`);
  };

  const visibleIds = displayedTeachers.map(t => t.id);
  const validSelectedIds = selectedIds.filter(id => teachers.some(t => t.id === id));
  const selectedVisibleCount = visibleIds.filter(id => validSelectedIds.includes(id)).length;
  const allVisibleSelected = visibleIds.length > 0 && selectedVisibleCount === visibleIds.length;
  const someVisibleSelected = selectedVisibleCount > 0 && !allVisibleSelected;

  useEffect(() => {
    if (selectAllCheckboxRef.current) {
      selectAllCheckboxRef.current.indeterminate = someVisibleSelected;
    }
  }, [someVisibleSelected]);

  const handleToggleSelectAll = () => {
    if (allVisibleSelected) {
      const visibleSet = new Set(visibleIds);
      setSelectedIds(prev => prev.filter(id => !visibleSet.has(id)));
    } else {
      setSelectedIds(prev => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleToggleRow = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const deletedName = deleteTarget.namaLengkap;
    deleteTeacher(deleteTarget.id);
    setSelectedIds(prev => prev.filter(id => id !== deleteTarget.id));
    if (editTeacher?.id === deleteTarget.id) {
      setEditTeacher(null);
    }
    setDeleteTarget(null);
    triggerToast(`Data guru/staf "${deletedName}" berhasil dihapus.`);
  };

  const handleConfirmBulkDelete = () => {
    if (validSelectedIds.length === 0) return;
    const count = validSelectedIds.length;
    deleteManyTeachers(validSelectedIds);
    if (editTeacher && validSelectedIds.includes(editTeacher.id)) {
      setEditTeacher(null);
    }
    setSelectedIds([]);
    setConfirmBulkDelete(false);
    triggerToast(`${count} data guru/staf berhasil dihapus secara massal.`);
  };

  return (
    <div className="space-y-6">
      {actionToast && (
        <div className="no-print bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-3 rounded-xl shadow-xs flex items-center justify-between gap-3 text-xs font-semibold">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionToast}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionToast(null)}
            className="text-emerald-700 hover:text-emerald-950 p-1 rounded"
            aria-label="Tutup notifikasi"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
      {/* Top Header */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700 mb-1">
            <GraduationCap className="w-4 h-4" />
            DIREKTORI PENDIDIK & TENAGA KEPENDIDIKAN (PTK)
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Data Guru & Tenaga Kependidikan
          </h1>
          <p className="text-xs text-slate-500">
            Daftar profil dewan guru, nomor identitas kepegawaian (NIP/NUPTK), dan tugas tambahan
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isSuperAdmin && (
            <button
              type="button"
              onClick={() => setShowImporterModal(true)}
              className="px-3.5 py-2 text-xs font-semibold text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg shadow-2xs flex items-center gap-1.5 transition-colors"
              title="Unggah data dewan guru dari berkas CSV komputer"
            >
              <Upload className="w-3.5 h-3.5 text-indigo-600" />
              Upload Data Guru dari PC
            </button>
          )}
          <PrintPdfButtons
            docTitle="Daftar-Nominatif-PTK"
            printLabel="Cetak Nominatif PTK"
            pdfLabel="Unduh PDF"
          />
          {isSuperAdmin && (
            <button
              type="button"
              onClick={handleOpenAdd}
              className="px-3.5 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Guru Baru
            </button>
          )}
        </div>
      </div>

      {/* Filter and Search */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex-1 min-w-[260px] relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Cari nama guru, mata pelajaran, NIP, atau jabatan..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">Status Kepegawaian:</span>
          <select
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
            className="text-xs px-2.5 py-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 focus:outline-none focus:border-indigo-600"
          >
            <option value="all">Semua Status</option>
            <option value="PNS">PNS (Pegawai Negeri Sipil)</option>
            <option value="PPPK">PPPK</option>
            <option value="GTT">GTT / Honorer</option>
          </select>
        </div>
      </div>

      {/* Print Kop Surat */}
      <PrintKopSurat judulDokumen="DAFTAR NOMINATIF GURU DAN TENAGA KEPENDIDIKAN" nomorDokumen="421.3/PTK-NOM/2026" />

      {/* Bulk Selection Action Bar */}
      {isSuperAdmin && validSelectedIds.length > 0 && (
        <div className="no-print bg-rose-50 border border-rose-200 rounded-xl px-4 py-3 shadow-xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-rose-900">
            <span className="inline-flex items-center justify-center min-w-6 h-6 px-2 rounded-full bg-rose-600 text-white font-mono text-[11px]">
              {validSelectedIds.length}
            </span>
            <span>data guru/staf dipilih untuk tindakan massal</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
            >
              Batal Pilih
            </button>
            <button
              type="button"
              onClick={() => setConfirmBulkDelete(true)}
              className="px-3.5 py-1.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Hapus Terpilih ({validSelectedIds.length})</span>
            </button>
          </div>
        </div>
      )}

      {/* Teachers Grid / Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold uppercase tracking-wider text-[11px]">
                {isSuperAdmin && (
                  <th className="no-print py-3 pl-4 pr-2 w-10">
                    <input
                      ref={selectAllCheckboxRef}
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={handleToggleSelectAll}
                      disabled={displayedTeachers.length === 0}
                      aria-label="Pilih semua data guru yang tampil"
                      title="Pilih semua baris yang tampil"
                      className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer accent-indigo-600"
                    />
                  </th>
                )}
                <th className="py-3 px-4">No</th>
                <th className="py-3 px-4">Nama Lengkap & NIP</th>
                <th className="py-3 px-4">Mata Pelajaran</th>
                <th className="py-3 px-4">Tugas & Jabatan</th>
                <th className="py-3 px-4">Status & Beban Jam</th>
                <th className="py-3 px-4">Kontak Dinas</th>
                <th className="no-print py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayedTeachers.length === 0 ? (
                <tr>
                  <td colSpan={isSuperAdmin ? 8 : 7} className="py-8 text-center text-slate-400">
                    Tidak ditemukan guru yang cocok dengan pencarian.
                  </td>
                </tr>
              ) : (
                displayedTeachers.map((t, idx) => {
                  const isSelected = validSelectedIds.includes(t.id);
                  return (
                  <tr
                    key={t.id || `guru-row-${idx}`}
                    className={`transition-colors ${
                      isSelected ? 'bg-indigo-50/70 hover:bg-indigo-50' : 'hover:bg-slate-50/70'
                    }`}
                  >
                    {isSuperAdmin && (
                      <td className="no-print py-3 pl-4 pr-2 w-10">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleRow(t.id)}
                          aria-label={`Pilih ${t.namaLengkap}`}
                          className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer accent-indigo-600"
                        />
                      </td>
                    )}
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-500">{idx + 1}</td>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-slate-900 block">
                        {t.gelar ? `${t.namaLengkap}, ${t.gelar}` : t.namaLengkap}
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono">NIP: {t.nip || '-'}</span>
                      <span className="text-[10px] text-slate-400 block font-mono">NUPTK: {t.nuptk || '-'}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-slate-800">{t.mataPelajaran}</span>
                      <span className="block text-[10px] text-slate-500">{t.pendidikanTerakhir}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-block px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[11px] font-medium">
                        {t.jabatan}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono">
                      <span className="font-semibold text-slate-800">{t.statusKepegawaian}</span>
                      <span className="block text-[10px] text-slate-500">{t.jamMengajar} Jam / Minggu</span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      <div className="flex items-center gap-1.5 text-[11px]">
                        <Mail className="w-3 h-3 text-slate-400" />
                        <span>{t.email || '-'}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] mt-0.5 font-mono">
                        <Phone className="w-3 h-3 text-slate-400" />
                        <span>{t.telepon || '-'}</span>
                      </div>
                    </td>
                    <td className="no-print py-3 px-4 text-right">
                      {isSuperAdmin && (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditTeacher(t);
                              setFormData({ ...initialForm, ...t });
                            }}
                            className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded cursor-pointer transition-colors"
                            title="Edit Guru"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(t)}
                            className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded cursor-pointer transition-colors"
                            title="Hapus Guru / Staf"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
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

      {/* Add / Edit Teacher Modal */}
      {(showAddModal || editTeacher) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-xl p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-base font-bold text-slate-900">
                {showAddModal ? 'Tambah Guru / Staf Pendidik Baru' : `Edit Data Guru: ${editTeacher?.namaLengkap}`}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowAddModal(false);
                  setEditTeacher(null);
                }}
                className="text-slate-400 hover:text-slate-600 p-1 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={showAddModal ? handleSaveAdd : handleSaveEdit} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Nama Lengkap (Tanpa Gelar) *</label>
                  <input
                    type="text"
                    required
                    value={formData.namaLengkap}
                    onChange={e => setFormData({ ...formData, namaLengkap: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                    placeholder="Contoh: Siti Rahmawati"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Gelar Akademik</label>
                  <input
                    type="text"
                    value={formData.gelar}
                    onChange={e => setFormData({ ...formData, gelar: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                    placeholder="M.Pd., S.Si."
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">NIP (18 Digit)</label>
                  <input
                    type="text"
                    value={formData.nip}
                    onChange={e => setFormData({ ...formData, nip: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">NUPTK (16 Digit)</label>
                  <input
                    type="text"
                    value={formData.nuptk}
                    onChange={e => setFormData({ ...formData, nuptk: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Mata Pelajaran Diampu *</label>
                  <input
                    type="text"
                    required
                    value={formData.mataPelajaran}
                    onChange={e => setFormData({ ...formData, mataPelajaran: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                    placeholder="Contoh: Matematika Peminatan"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Jabatan / Tugas Tambahan</label>
                  <input
                    type="text"
                    value={formData.jabatan}
                    onChange={e => setFormData({ ...formData, jabatan: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                    placeholder="Wali Kelas X MIPA 1 / Pembina OSIS"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Status Kepegawaian</label>
                  <select
                    value={formData.statusKepegawaian}
                    onChange={e => setFormData({ ...formData, statusKepegawaian: e.target.value as 'PNS' | 'PPPK' | 'GTT' | 'Honorer' })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
                  >
                    <option value="PNS">PNS</option>
                    <option value="PPPK">PPPK</option>
                    <option value="GTT">GTT (Guru Tidak Tetap)</option>
                    <option value="Honorer">Honorer Sekolah</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Jam Mengajar (Minggu)</label>
                  <input
                    type="number"
                    value={formData.jamMengajar}
                    onChange={e => setFormData({ ...formData, jamMengajar: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Email Resmi</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                    placeholder="guru@teladannusantara.sch.id"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">No. WhatsApp / HP</label>
                  <input
                    type="text"
                    value={formData.telepon}
                    onChange={e => setFormData({ ...formData, telepon: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 font-mono"
                    placeholder="0812-3456-7890"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
                    setEditTeacher(null);
                  }}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium"
                >
                  Simpan Data Guru
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal (replaces blocked browser confirm) */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-sm p-6 text-center">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-3">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-1">
              Hapus Data Guru / Staf?
            </h3>
            <p className="text-xs text-slate-600 mb-2 leading-relaxed">
              Anda akan menghapus data{' '}
              <strong className="text-slate-900">
                {deleteTarget.gelar ? `${deleteTarget.namaLengkap}, ${deleteTarget.gelar}` : deleteTarget.namaLengkap}
              </strong>{' '}
              ({deleteTarget.jabatan || 'PTK'}) dari direktori sekolah.
            </p>
            {deleteTarget.nip && (
              <p className="text-[11px] font-mono text-slate-500 mb-5">
                NIP: {deleteTarget.nip}
              </p>
            )}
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
                onClick={handleConfirmDelete}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Ya, Hapus</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Confirmation Modal */}
      {confirmBulkDelete && validSelectedIds.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-sm p-6 text-center">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-3">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-1">
              Hapus {validSelectedIds.length} Data Terpilih?
            </h3>
            <p className="text-xs text-slate-600 mb-4 leading-relaxed">
              Anda akan menghapus <strong className="text-slate-900">{validSelectedIds.length} data guru/staf</strong> yang dicentang dari direktori sekolah secara bersamaan.
            </p>
            <div className="grid grid-cols-2 gap-2.5 mt-4">
              <button
                type="button"
                onClick={() => setConfirmBulkDelete(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmBulkDelete}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Ya, Hapus ({validSelectedIds.length})</span>
              </button>
            </div>
          </div>
        </div>
      )}
      <DataImporterModal
        isOpen={showImporterModal}
        onClose={() => setShowImporterModal(false)}
        defaultType="guru"
      />
    </div>
  );
};
