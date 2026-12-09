import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { Student } from '../../types';
import { ALL_SD_CLASSES } from '../../data/mockData';
import { PrintKopSurat } from '../common/PrintKopSurat';
import { PrintPdfButtons } from '../common/PrintPdfButtons';
import { formatTeacherDisplayName, resolveSignerFromDirectory } from '../../utils/teacherHelpers';
import { sortClassNames } from '../../utils/classHelpers';
import { 
  Search, 
  Plus, 
  Printer, 
  Filter, 
  Edit3, 
  Trash2, 
  Eye, 
  UserCheck, 
  Award, 
  FileText, 
  X, 
  Check,
  CheckCircle,
  Upload 
} from 'lucide-react';
import { DataImporterModal } from '../common/DataImporterModal';

export const BukuIndukSiswa: React.FC = () => {
  const { students, teachers, addStudent, updateStudent, deleteStudent, deleteManyStudents, currentUser, schoolProfile } = useApp();

  const isSuperAdminOrGuru = currentUser.role === 'super_admin' || currentUser.role === 'guru';
  const isSuperAdmin = currentUser.role === 'super_admin';
  const isSiswa = currentUser.role === 'siswa';

  // State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClass, setSelectedClass] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [viewStudent, setViewStudent] = useState<Student | null>(null);
  const [sheetKepalaKey, setSheetKepalaKey] = useState<string>('__kepala_sekolah__');
  const [sheetPetugasKey, setSheetPetugasKey] = useState<string>('');
  const [editStudent, setEditStudent] = useState<Student | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [actionToast, setActionToast] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showImporterModal, setShowImporterModal] = useState(false);
  const [isPrintMode, setIsPrintMode] = useState(false);
  const selectAllCheckboxRef = useRef<HTMLInputElement>(null);

  const triggerToast = (msg: string) => {
    setActionToast(msg);
    setTimeout(() => setActionToast(null), 3500);
  };

  // Form state for add/edit
  const initialFormState: Omit<Student, 'id'> = {
    nis: '',
    nisn: '',
    namaLengkap: '',
    namaPanggilan: '',
    jenisKelamin: 'L',
    kelas: 'Kelas 4A',
    jurusan: 'Kurikulum Merdeka SD',
    tempatLahir: 'Batam',
    tanggalLahir: '2015-01-01',
    agama: 'Islam',
    alamat: '',
    teleponSiswa: '',
    namaAyah: '',
    pekerjaanAyah: '',
    namaIbu: '',
    pekerjaanIbu: '',
    teleponOrtu: '',
    tahunMasuk: 2026,
    asalSekolah: '',
    status: 'Aktif',
    catatanPrestasi: ''
  };

  const [formData, setFormData] = useState<Omit<Student, 'id'>>(initialFormState);

  // Filter students based on search, grade level / rombel, and status
  const displayedStudents = students.filter(student => {
    if (isSiswa && currentUser.nomorInduk && student.nisn !== currentUser.nomorInduk) {
      return false;
    }
    const matchSearch = 
      student.namaLengkap.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.nisn.includes(searchQuery) ||
      student.nis.includes(searchQuery);

    const matchClass = selectedClass === 'all' 
      ? true 
      : selectedClass.startsWith('Tingkat') 
        ? student.kelas.includes(selectedClass.replace('Tingkat ', ''))
        : student.kelas === selectedClass;

    const matchStatus = selectedStatus === 'all' || student.status === selectedStatus;

    return matchSearch && matchClass && matchStatus;
  });

  const classList = sortClassNames(
    Array.from(new Set([...ALL_SD_CLASSES, ...students.map(s => s.kelas).filter(Boolean)]))
  );

  const handleOpenAdd = () => {
    setFormData({
      ...initialFormState,
      nis: `2425${Math.floor(1000 + Math.random() * 9000)}`,
      nisn: `008${Math.floor(1000000 + Math.random() * 9000000)}`
    });
    setShowAddModal(true);
  };

  const handleOpenEdit = (student: Student) => {
    setEditStudent(student);
    setFormData({ ...student });
  };

  const handleSaveAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.namaLengkap || !formData.nisn) return;
    addStudent(formData);
    setShowAddModal(false);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editStudent) return;
    updateStudent(editStudent.id, formData);
    setEditStudent(null);
  };

  const visibleIds = displayedStudents.map(s => s.id);
  const validSelectedIds = selectedIds.filter(id => students.some(s => s.id === id));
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
    deleteStudent(deleteTarget.id);
    setSelectedIds(prev => prev.filter(id => id !== deleteTarget.id));
    if (viewStudent?.id === deleteTarget.id) setViewStudent(null);
    if (editStudent?.id === deleteTarget.id) setEditStudent(null);
    setDeleteTarget(null);
    triggerToast(`Data siswa "${deletedName}" berhasil dihapus.`);
  };

  const handleConfirmBulkDelete = () => {
    if (validSelectedIds.length === 0) return;
    const count = validSelectedIds.length;
    deleteManyStudents(validSelectedIds);
    if (viewStudent && validSelectedIds.includes(viewStudent.id)) setViewStudent(null);
    if (editStudent && validSelectedIds.includes(editStudent.id)) setEditStudent(null);
    setSelectedIds([]);
    setConfirmBulkDelete(false);
    triggerToast(`${count} data siswa berhasil dihapus secara massal.`);
  };

  const resolvedSheetKepala = resolveSignerFromDirectory(
    teachers,
    schoolProfile,
    sheetKepalaKey || '__kepala_sekolah__',
    'kepala'
  );
  const resolvedSheetPetugas = resolveSignerFromDirectory(
    teachers,
    schoolProfile,
    sheetPetugasKey || undefined,
    'staf'
  );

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
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 mb-1">
            <FileText className="w-4 h-4" />
            REGISTRASI POKOK PENDIDIKAN NASIONAL
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Buku Induk Siswa (Master Student Ledger)
          </h1>
          <p className="text-xs text-slate-500">
            Pencatatan data profil, riwayat akademis, orang tua/wali, dan legalitas kesiswaan
          </p>
        </div>

        {isSuperAdminOrGuru && (
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setShowImporterModal(true)}
              className="px-3.5 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg shadow-2xs flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Unggah berkas CSV atau Excel dari komputer"
            >
              <Upload className="w-3.5 h-3.5 text-emerald-600" />
              Upload Data Siswa dari PC
            </button>
            <PrintPdfButtons
              docTitle={`Buku-Induk-${selectedClass === 'all' ? 'Semua-Kelas' : selectedClass}`}
              printLabel="Cetak Daftar"
              pdfLabel="Unduh PDF"
            />
            <button
              onClick={handleOpenAdd}
              className="px-3.5 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Siswa Baru
            </button>
          </div>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex-1 min-w-[260px] relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Cari nama siswa, NISN, atau NIS..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-500"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1 text-xs text-slate-500">
            <Filter className="w-3.5 h-3.5" />
            <span>Kelas:</span>
          </div>
          <select
            value={selectedClass}
            onChange={e => setSelectedClass(e.target.value)}
            className="text-xs px-2.5 py-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 focus:outline-none focus:border-emerald-600"
          >
            <option value="all">Semua Kelas</option>
            {classList.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <select
            value={selectedStatus}
            onChange={e => setSelectedStatus(e.target.value)}
            className="text-xs px-2.5 py-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 focus:outline-none focus:border-emerald-600"
          >
            <option value="all">Semua Status</option>
            <option value="Aktif">Aktif</option>
            <option value="Lulus">Lulus</option>
            <option value="Pindah">Pindah</option>
          </select>
        </div>
      </div>

      {/* Printable Kop Surat for Table Print */}
      <PrintKopSurat judulDokumen="REKAPITULASI BUKU INDUK SISWA" nomorDokumen="421.3/B-IND/2026" />

      {/* Bulk Selection Action Bar */}
      {isSuperAdmin && validSelectedIds.length > 0 && (
        <div className="no-print bg-rose-50 border border-rose-200 rounded-xl px-4 py-3 shadow-xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-rose-900">
            <span className="inline-flex items-center justify-center min-w-6 h-6 px-2 rounded-full bg-rose-600 text-white font-mono text-[11px]">
              {validSelectedIds.length}
            </span>
            <span>data siswa dipilih untuk tindakan massal</span>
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

      {/* Student Ledger Table */}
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
                      disabled={displayedStudents.length === 0}
                      aria-label="Pilih semua data siswa yang tampil"
                      title="Pilih semua baris yang tampil"
                      className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer accent-emerald-600"
                    />
                  </th>
                )}
                <th className="py-3 px-4">No</th>
                <th className="py-3 px-4">NIS / NISN</th>
                <th className="py-3 px-4">Nama Lengkap & Panggilan</th>
                <th className="py-3 px-4">L/P</th>
                <th className="py-3 px-4">Kelas & Jurusan</th>
                <th className="py-3 px-4">TTL & Alamat</th>
                <th className="py-3 px-4">Nama Orang Tua</th>
                <th className="py-3 px-4">Status</th>
                <th className="no-print py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayedStudents.length === 0 ? (
                <tr>
                  <td colSpan={isSuperAdmin ? 10 : 9} className="py-8 text-center text-slate-400">
                    Tidak ada data siswa yang cocok dengan filter.
                  </td>
                </tr>
              ) : (
                displayedStudents.map((std, idx) => {
                  const isSelected = validSelectedIds.includes(std.id);
                  return (
                  <tr
                    key={std.id}
                    className={`transition-colors ${
                      isSelected ? 'bg-emerald-50/60 hover:bg-emerald-50' : 'hover:bg-slate-50/70'
                    }`}
                  >
                    {isSuperAdmin && (
                      <td className="no-print py-3 pl-4 pr-2 w-10">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleRow(std.id)}
                          aria-label={`Pilih ${std.namaLengkap}`}
                          className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer accent-emerald-600"
                        />
                      </td>
                    )}
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-500">{idx + 1}</td>
                    <td className="py-3 px-4 font-mono tabular-nums">
                      <span className="font-semibold text-slate-900 block">{std.nisn}</span>
                      <span className="text-[10px] text-slate-400">NIS: {std.nis}</span>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        onClick={() => setViewStudent(std)}
                        className="font-semibold text-slate-900 hover:text-emerald-700 text-left block"
                      >
                        {std.namaLengkap}
                      </button>
                      <span className="text-[10px] text-slate-500 italic">Panggilan: {std.namaPanggilan}</span>
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-700">
                      {std.jenisKelamin === 'L' ? 'Laki-laki' : 'Perempuan'}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-slate-800">{std.kelas}</span>
                      <span className="block text-[10px] text-slate-500">{std.jurusan} · Masuk {std.tahunMasuk}</span>
                    </td>
                    <td className="py-3 px-4 max-w-[200px]">
                      <span className="block text-slate-700 truncate">{std.tempatLahir}, {std.tanggalLahir}</span>
                      <span className="block text-[10px] text-slate-400 truncate">{std.alamat}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="block text-slate-800 font-medium">{std.namaAyah}</span>
                      <span className="block text-[10px] text-slate-400">{std.teleponOrtu}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-medium ${
                        std.status === 'Aktif' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {std.status}
                      </span>
                    </td>
                    <td className="no-print py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setViewStudent(std)}
                          className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded"
                          title="Lihat Rincian Buku Induk"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <PrintPdfButtons
                          docTitle={`Lembar-Buku-Induk-${std.namaLengkap}-${std.nisn}`}
                          variant="icon"
                          onPrepare={() => setViewStudent(std)}
                        />
                        {isSuperAdminOrGuru && (
                          <>
                            <button
                              onClick={() => handleOpenEdit(std)}
                              className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded"
                              title="Edit Data Siswa"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            {isSuperAdmin && (
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(std)}
                                className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded cursor-pointer transition-colors"
                                title="Hapus Siswa"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="p-3 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between text-xs text-slate-500">
          <span>Menampilkan <strong className="font-mono text-slate-700">{displayedStudents.length}</strong> siswa</span>
          <span>Standar Format Dapodik & Buku Induk Depdikbud RI</span>
        </div>
      </div>

      {/* Student Detail Modal & Official Print Sheet */}
      {viewStudent && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs overflow-y-auto"
          data-print-modal="true"
        >
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-3xl my-8 p-6 md:p-8">
            <div className="no-print flex items-center justify-between pb-4 border-b border-slate-200 mb-6">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-emerald-600" />
                <h3 className="text-base font-bold text-slate-900">Lembar Buku Induk Siswa Resmi</h3>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <PrintPdfButtons
                  docTitle={`Lembar-Buku-Induk-${viewStudent.namaLengkap}-${viewStudent.nisn}`}
                  printLabel="Cetak Lembar Ini"
                  pdfLabel="Unduh PDF"
                  variant="primary"
                />
                <button
                  onClick={() => setViewStudent(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Signer Selector Bar (No-Print) */}
            {isSuperAdminOrGuru && (
              <div className="no-print mb-5 p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-emerald-950 text-xs flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-emerald-700" />
                    Pilih Petugas & Pejabat Penandatangan Lembar (Data Guru & Staf)
                  </span>
                  <span className="text-[10px] text-emerald-700 font-medium">Untuk cetak resmi</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Pejabat Pengesah (Kiri)
                    </label>
                    <select
                      value={resolvedSheetKepala.key}
                      onChange={e => setSheetKepalaKey(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-white text-slate-800 font-medium"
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
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Petugas Pengelola Buku Induk TU (Kanan)
                    </label>
                    <select
                      value={resolvedSheetPetugas.key}
                      onChange={e => setSheetPetugasKey(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-white text-slate-800 font-medium"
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
            )}

            {/* Official KOP Surat on Sheet */}
            <PrintKopSurat judulDokumen="LEMBAR BUKU INDUK SISWA" nomorDokumen={`BIS/${viewStudent.nisn}/${schoolProfile.tahunAjaranAktif}`} />

            {/* Student Sheet Content */}
            <div className="space-y-6 text-xs text-slate-800">
              {/* Header Box */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 bg-slate-50 rounded-lg border border-slate-200">
                <div className="flex items-center gap-4">
                  <div className="w-20 h-24 bg-slate-200 rounded border border-slate-300 flex flex-col items-center justify-center text-[10px] text-slate-500 font-mono text-center p-1 shrink-0">
                    <span>PASFOTO</span>
                    <span>3 x 4 CM</span>
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">{viewStudent.namaLengkap}</h2>
                    <p className="text-slate-500">Nama Panggilan: <span className="font-semibold text-slate-700">{viewStudent.namaPanggilan}</span></p>
                    <p className="font-mono text-emerald-700 font-semibold mt-1">NISN: {viewStudent.nisn} · NIS: {viewStudent.nis}</p>
                    <p className="text-slate-600 mt-0.5">Kelas: <strong>{viewStudent.kelas}</strong> ({viewStudent.jurusan}) · Tahun Masuk {viewStudent.tahunMasuk}</p>
                  </div>
                </div>
                <div className="text-right sm:border-l sm:border-slate-200 sm:pl-4">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">STATUS KESISWAAN</span>
                  <p className="text-sm font-bold text-emerald-700">{viewStudent.status}</p>
                  <p className="text-[11px] text-slate-500 mt-1">Agama: {viewStudent.agama}</p>
                </div>
              </div>

              {/* Data Section 1: Data Pribadi */}
              <div>
                <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] border-b pb-1 mb-2">
                  A. Keterangan Tentang Diri Peserta Didik
                </h4>
                <div className="grid grid-cols-2 gap-y-1.5 gap-x-4">
                  <div><span className="text-slate-500">1. Nama Lengkap:</span> <strong className="ml-1">{viewStudent.namaLengkap}</strong></div>
                  <div><span className="text-slate-500">2. Jenis Kelamin:</span> <span className="ml-1">{viewStudent.jenisKelamin === 'L' ? 'Laki-laki' : 'Perempuan'}</span></div>
                  <div><span className="text-slate-500">3. Tempat, Tgl Lahir:</span> <span className="ml-1">{viewStudent.tempatLahir}, {viewStudent.tanggalLahir}</span></div>
                  <div><span className="text-slate-500">4. Agama:</span> <span className="ml-1">{viewStudent.agama}</span></div>
                  <div><span className="text-slate-500">5. Alamat Tempat Tinggal:</span> <span className="ml-1">{viewStudent.alamat}</span></div>
                  <div><span className="text-slate-500">6. No. Telepon/HP:</span> <span className="ml-1 font-mono">{viewStudent.teleponSiswa}</span></div>
                  <div><span className="text-slate-500">7. Sekolah Asal:</span> <span className="ml-1">{viewStudent.asalSekolah}</span></div>
                  <div><span className="text-slate-500">8. Diterima di Tingkat:</span> <span className="ml-1">{viewStudent.kelas} (Tahun {viewStudent.tahunMasuk})</span></div>
                </div>
              </div>

              {/* Data Section 2: Data Orang Tua */}
              <div>
                <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] border-b pb-1 mb-2">
                  B. Keterangan Tentang Orang Tua / Wali
                </h4>
                <div className="grid grid-cols-2 gap-y-1.5 gap-x-4">
                  <div><span className="text-slate-500">1. Nama Ayah Kandung:</span> <strong className="ml-1">{viewStudent.namaAyah}</strong></div>
                  <div><span className="text-slate-500">2. Pekerjaan Ayah:</span> <span className="ml-1">{viewStudent.pekerjaanAyah}</span></div>
                  <div><span className="text-slate-500">3. Nama Ibu Kandung:</span> <strong className="ml-1">{viewStudent.namaIbu}</strong></div>
                  <div><span className="text-slate-500">4. Pekerjaan Ibu:</span> <span className="ml-1">{viewStudent.pekerjaanIbu}</span></div>
                  <div><span className="text-slate-500">5. No. Telepon Orang Tua:</span> <span className="ml-1 font-mono">{viewStudent.teleponOrtu}</span></div>
                  <div><span className="text-slate-500">6. Alamat Orang Tua:</span> <span className="ml-1">{viewStudent.alamat}</span></div>
                </div>
              </div>

              {/* Data Section 3: Catatan Prestasi */}
              {viewStudent.catatanPrestasi && (
                <div>
                  <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] border-b pb-1 mb-2">
                    C. Catatan Prestasi & Penghargaan
                  </h4>
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded text-amber-900 font-medium">
                    🏆 {viewStudent.catatanPrestasi}
                  </div>
                </div>
              )}

              {/* Signature block for official print */}
              <div className="pt-8 grid grid-cols-2 text-center text-xs">
                <div>
                  <p>Mengetahui,</p>
                  <p className="font-semibold text-slate-900">{resolvedSheetKepala.jabatan}</p>
                  <div className="h-16"></div>
                  <p className="font-bold underline uppercase">{resolvedSheetKepala.nama}</p>
                  <p className="text-[10px] font-mono">NIP: {resolvedSheetKepala.nip}</p>
                </div>
                <div>
                  <p>{schoolProfile.kotaKabupaten}, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                  <p className="font-semibold text-slate-900">Petugas Pengelola Buku Induk ({resolvedSheetPetugas.jabatan})</p>
                  <div className="h-16"></div>
                  <p className="font-bold underline uppercase">{resolvedSheetPetugas.nama}</p>
                  <p className="text-[10px] font-mono">NIP: {resolvedSheetPetugas.nip}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Student Modal */}
      {(showAddModal || editStudent) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-2xl my-8 p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <h3 className="text-base font-bold text-slate-900">
                {showAddModal ? 'Tambah Data Siswa ke Buku Induk' : `Edit Data Siswa: ${editStudent?.namaLengkap}`}
              </h3>
              <button
                onClick={() => {
                  setShowAddModal(false);
                  setEditStudent(null);
                }}
                className="text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            <form onSubmit={showAddModal ? handleSaveAdd : handleSaveEdit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Nama Lengkap *</label>
                  <input
                    type="text"
                    required
                    value={formData.namaLengkap}
                    onChange={e => setFormData({ ...formData, namaLengkap: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-emerald-600"
                    placeholder="Contoh: Muhammad Rizky Pratama"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Nama Panggilan</label>
                  <input
                    type="text"
                    value={formData.namaPanggilan}
                    onChange={e => setFormData({ ...formData, namaPanggilan: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-emerald-600"
                    placeholder="Contoh: Rizky"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">NISN (10 Digit) *</label>
                  <input
                    type="text"
                    required
                    value={formData.nisn}
                    onChange={e => setFormData({ ...formData, nisn: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-emerald-600 font-mono"
                    placeholder="0081234567"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">NIS Sekolah</label>
                  <input
                    type="text"
                    value={formData.nis}
                    onChange={e => setFormData({ ...formData, nis: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-emerald-600 font-mono"
                    placeholder="24251001"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Kelas Rombel</label>
                  <select
                    value={formData.kelas}
                    onChange={e => setFormData({ ...formData, kelas: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
                  >
                    {sortClassNames(
                      Array.from(new Set([...classList, formData.kelas].filter(Boolean)))
                    ).map(kelasOpt => (
                      <option key={kelasOpt} value={kelasOpt}>
                        {kelasOpt}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Jenis Kelamin</label>
                  <select
                    value={formData.jenisKelamin}
                    onChange={e => setFormData({ ...formData, jenisKelamin: e.target.value as 'L' | 'P' })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
                  >
                    <option value="L">Laki-laki</option>
                    <option value="P">Perempuan</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Tempat Lahir</label>
                  <input
                    type="text"
                    value={formData.tempatLahir}
                    onChange={e => setFormData({ ...formData, tempatLahir: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                    placeholder="Jakarta"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Tanggal Lahir</label>
                  <input
                    type="date"
                    value={formData.tanggalLahir}
                    onChange={e => setFormData({ ...formData, tanggalLahir: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Nama Ayah</label>
                  <input
                    type="text"
                    value={formData.namaAyah}
                    onChange={e => setFormData({ ...formData, namaAyah: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Nama Ibu</label>
                  <input
                    type="text"
                    value={formData.namaIbu}
                    onChange={e => setFormData({ ...formData, namaIbu: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-medium text-slate-700 mb-1">Alamat Lengkap</label>
                  <input
                    type="text"
                    value={formData.alamat}
                    onChange={e => setFormData({ ...formData, alamat: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                    placeholder="Jl. Merdeka No. 10..."
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-medium text-slate-700 mb-1">Catatan Prestasi Siswa</label>
                  <input
                    type="text"
                    value={formData.catatanPrestasi || ''}
                    onChange={e => setFormData({ ...formData, catatanPrestasi: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                    placeholder="Juara 1 OSN Matematika..."
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
                    setEditStudent(null);
                  }}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium"
                >
                  {showAddModal ? 'Simpan Siswa ke Buku Induk' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Single Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-sm p-6 text-center">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-3">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-1">
              Hapus Data Siswa?
            </h3>
            <p className="text-xs text-slate-600 mb-2 leading-relaxed">
              Anda akan menghapus data <strong className="text-slate-900">{deleteTarget.namaLengkap}</strong> ({deleteTarget.kelas}) dari Buku Induk Siswa.
            </p>
            <p className="text-[11px] font-mono text-slate-500 mb-4">
              NISN: {deleteTarget.nisn} · NIS: {deleteTarget.nis}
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
              Hapus {validSelectedIds.length} Data Siswa?
            </h3>
            <p className="text-xs text-slate-600 mb-4 leading-relaxed">
              Anda akan menghapus <strong className="text-slate-900">{validSelectedIds.length} data siswa</strong> yang dicentang dari Buku Induk secara bersamaan.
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

      {/* Modal Impor Data Siswa dari PC */}
      <DataImporterModal
        isOpen={showImporterModal}
        onClose={() => setShowImporterModal(false)}
        defaultType="siswa"
      />
    </div>
  );
};
