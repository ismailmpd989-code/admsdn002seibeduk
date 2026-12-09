import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { SchoolProfile } from '../../types';
import { PrintKopSurat } from '../common/PrintKopSurat';
import { PrintPdfButtons } from '../common/PrintPdfButtons';
import { SchoolLogo } from '../common/SchoolLogo';
import { 
  Building2, 
  Save, 
  Printer, 
  MapPin, 
  Mail, 
  Globe, 
  Phone, 
  ShieldCheck, 
  BookOpen,
  Check,
  Award,
  Upload,
  Image as ImageIcon,
  RotateCcw,
  Sparkles,
  FileSpreadsheet
} from 'lucide-react';
import { DataImporterModal } from '../common/DataImporterModal';

export const ProfilSekolah: React.FC = () => {
  const {
    schoolProfile,
    updateSchoolProfile,
    currentUser,
    themeConfig,
    syncLatestSnapshotNow,
    pullLatestSnapshotNow,
  } = useApp();
  const isSuperAdmin = currentUser.role === 'super_admin';

  const [formData, setFormData] = useState<SchoolProfile>({ ...schoolProfile });
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [logoNotice, setLogoNotice] = useState<string | null>(null);
  const [showImporterModal, setShowImporterModal] = useState(false);
  const [syncActionNotice, setSyncActionNotice] = useState<string | null>(null);
  const [isSyncingSnapshot, setIsSyncingSnapshot] = useState(false);

  const logoFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setFormData({ ...schoolProfile });
  }, [schoolProfile]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateSchoolProfile(formData);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  // Upload Logo from Computer
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setLogoNotice('Harap pilih file gambar (PNG, JPG, SVG, WebP).');
      setTimeout(() => setLogoNotice(null), 3500);
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setLogoNotice('Ukuran gambar maksimal 5 MB.');
      setTimeout(() => setLogoNotice(null), 3500);
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      const updated = { ...formData, logoUrl: result };
      setFormData(updated);
      updateSchoolProfile(updated);
      setLogoNotice('Logo sekolah kustom berhasil diunggah dari komputer!');
      setTimeout(() => setLogoNotice(null), 3000);
    };
    reader.readAsDataURL(file);
  };

  const handleResetLogo = () => {
    const updated = { ...formData, logoUrl: '' };
    setFormData(updated);
    updateSchoolProfile(updated);
    if (logoFileInputRef.current) logoFileInputRef.current.value = '';
    setLogoNotice('Logo sekolah telah dikembalikan ke logo vektor standar.');
    setTimeout(() => setLogoNotice(null), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 mb-1">
            <Building2 className="w-4 h-4" />
            IDENTITAS & LEGALITAS POKOK SATUAN PENDIDIKAN
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Profil & Pengaturan Sekolah Dasar (SD)
          </h1>
          <p className="text-xs text-slate-500">
            Pengelolaan identitas lembaga, logo resmi sekolah, Nomor Pokok Sekolah Nasional (NPSN), akreditasi BAN-SM, dan tahun ajaran aktif
          </p>
        </div>

        <PrintPdfButtons
          docTitle="Profil-Satuan-Pendidikan"
          printLabel="Cetak Profil Lembaga"
          pdfLabel="Unduh PDF"
        />
      </div>

      <PrintKopSurat judulDokumen="PROFIL DAN LEGALITAS SATUAN PENDIDIKAN" nomorDokumen={`421.3/SK-PROFIL/${schoolProfile.npsn}`} />

      {/* Official School Logo Showcase & Uploader Card */}
      <div className="no-print bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 text-white rounded-2xl p-6 shadow-md border border-slate-700/60">
        <div className="flex flex-col md:flex-row items-center gap-6">
          <div className="p-3 bg-white/10 rounded-2xl backdrop-blur-xs border border-white/20 shrink-0 relative group">
            <SchoolLogo className="w-28 h-28 drop-shadow-xl" logoUrl={formData.logoUrl} />
            {isSuperAdmin && (
              <button
                type="button"
                onClick={() => logoFileInputRef.current?.click()}
                className="absolute inset-0 bg-black/50 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-[10px] font-bold text-white gap-1"
              >
                <Upload className="w-4 h-4" />
                Ganti Logo
              </button>
            )}
          </div>

          <div className="flex-1 text-center md:text-left">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-300 bg-emerald-500/20 px-2.5 py-0.5 rounded-full border border-emerald-400/30">
                LOGO RESMI SATUAN PENDIDIKAN
              </span>
              {formData.logoUrl && (
                <span className="text-[10px] uppercase font-bold tracking-widest text-amber-300 bg-amber-500/20 px-2.5 py-0.5 rounded-full border border-amber-400/30">
                  LOGO KUSTOM DIUNGGAH
                </span>
              )}
            </div>

            <h2 className="text-xl font-bold text-white mt-1.5">
              {formData.namaSekolah}
            </h2>
            <p className="text-xs text-slate-300 mt-1 max-w-xl leading-relaxed">
              Logo ini otomatis ditampilkan pada Wordmark Navbar, Kop Surat resmi pencetakan raport / buku induk, dan seluruh dokumen Kurikulum Merdeka.
            </p>

            {/* Logo Actions */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mt-4">
              <input
                type="file"
                ref={logoFileInputRef}
                onChange={handleLogoUpload}
                accept="image/*"
                className="hidden"
              />

              {isSuperAdmin && (
                <>
                  <button
                    type="button"
                    onClick={() => logoFileInputRef.current?.click()}
                    className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-md transition-all hover:scale-102"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Upload Logo Sekolah dari Komputer/PC
                  </button>

                  {formData.logoUrl && (
                    <button
                      type="button"
                      onClick={handleResetLogo}
                      className="px-3.5 py-2 bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white rounded-xl font-semibold text-xs flex items-center gap-1.5 border border-white/20 transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Gunakan Logo Standar
                    </button>
                  )}
                </>
              )}
            </div>

            {logoNotice && (
              <p className="text-xs text-emerald-300 font-bold mt-2 flex items-center gap-1 justify-center md:justify-start">
                <Check className="w-3.5 h-3.5" /> {logoNotice}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Main Profile Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-slate-900">Identitas Utama Satuan Pendidikan</h2>
            {savedSuccess && (
              <span className="text-xs text-emerald-700 font-bold flex items-center gap-1">
                <Check className="w-4 h-4" /> Perubahan Berhasil Disimpan!
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="md:col-span-2">
              <label className="block font-medium text-slate-700 mb-1">Nama Satuan Pendidikan *</label>
              <input
                type="text"
                required
                disabled={!isSuperAdmin}
                value={formData.namaSekolah}
                onChange={e => setFormData({ ...formData, namaSekolah: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg bg-white disabled:bg-slate-50 font-semibold"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">NPSN (8 Digit) *</label>
              <input
                type="text"
                required
                disabled={!isSuperAdmin}
                value={formData.npsn}
                onChange={e => setFormData({ ...formData, npsn: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg bg-white font-mono disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Jenjang Pendidikan *</label>
              <select
                disabled={!isSuperAdmin}
                value={formData.jenjang}
                onChange={e => setFormData({ ...formData, jenjang: e.target.value as 'SD' | 'SMP' | 'SMA' | 'SMK' })}
                className="w-full px-3 py-2 border rounded-lg bg-white disabled:bg-slate-50 font-bold text-emerald-800"
              >
                <option value="SD">SD (Sekolah Dasar)</option>
                <option value="SMP">SMP (Sekolah Menengah Pertama)</option>
                <option value="SMA">SMA (Sekolah Menengah Atas)</option>
                <option value="SMK">SMK (Sekolah Menengah Kejuruan)</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Status Sekolah</label>
              <select
                disabled={!isSuperAdmin}
                value={formData.status}
                onChange={e => setFormData({ ...formData, status: e.target.value as 'Negeri' | 'Swasta' })}
                className="w-full px-3 py-2 border rounded-lg bg-white disabled:bg-slate-50"
              >
                <option value="Negeri">Negeri</option>
                <option value="Swasta">Swasta</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Peringkat Akreditasi</label>
              <input
                type="text"
                disabled={!isSuperAdmin}
                value={formData.akreditasi}
                onChange={e => setFormData({ ...formData, akreditasi: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg bg-white disabled:bg-slate-50 font-semibold text-emerald-800"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Tahun Ajaran Aktif</label>
              <input
                type="text"
                disabled={!isSuperAdmin}
                value={formData.tahunAjaranAktif}
                onChange={e => setFormData({ ...formData, tahunAjaranAktif: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg bg-white font-mono disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Semester Aktif</label>
              <select
                disabled={!isSuperAdmin}
                value={formData.semesterAktif}
                onChange={e => setFormData({ ...formData, semesterAktif: e.target.value as 'Ganjil' | 'Genap' })}
                className="w-full px-3 py-2 border rounded-lg bg-white disabled:bg-slate-50 font-semibold"
              >
                <option value="Ganjil">Semester Ganjil</option>
                <option value="Genap">Semester Genap</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Kepala Sekolah *</label>
              <input
                type="text"
                required
                disabled={!isSuperAdmin}
                value={formData.kepalaSekolah}
                onChange={e => setFormData({ ...formData, kepalaSekolah: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg bg-white disabled:bg-slate-50 font-semibold"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block font-medium text-slate-700 mb-1">NIP Kepala Sekolah</label>
              <input
                type="text"
                disabled={!isSuperAdmin}
                value={formData.nipKepalaSekolah}
                onChange={e => setFormData({ ...formData, nipKepalaSekolah: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg bg-white font-mono disabled:bg-slate-50"
              />
            </div>
          </div>
        </div>

        {/* Alamat & Kontak */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">Lokasi & Kontak Resmi</h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="md:col-span-3">
              <label className="block font-medium text-slate-700 mb-1">Alamat Jalan</label>
              <input
                type="text"
                disabled={!isSuperAdmin}
                value={formData.alamat}
                onChange={e => setFormData({ ...formData, alamat: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg bg-white disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Kota / Kabupaten</label>
              <input
                type="text"
                disabled={!isSuperAdmin}
                value={formData.kotaKabupaten}
                onChange={e => setFormData({ ...formData, kotaKabupaten: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg bg-white disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Provinsi</label>
              <input
                type="text"
                disabled={!isSuperAdmin}
                value={formData.provinsi}
                onChange={e => setFormData({ ...formData, provinsi: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg bg-white disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Kode Pos</label>
              <input
                type="text"
                disabled={!isSuperAdmin}
                value={formData.kodePos}
                onChange={e => setFormData({ ...formData, kodePos: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg bg-white font-mono disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Nomor Telepon</label>
              <input
                type="text"
                disabled={!isSuperAdmin}
                value={formData.telepon}
                onChange={e => setFormData({ ...formData, telepon: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg bg-white disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Email Resmi</label>
              <input
                type="email"
                disabled={!isSuperAdmin}
                value={formData.email}
                onChange={e => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg bg-white disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Website Lembaga</label>
              <input
                type="text"
                disabled={!isSuperAdmin}
                value={formData.website}
                onChange={e => setFormData({ ...formData, website: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg bg-white disabled:bg-slate-50"
              />
            </div>
          </div>
        </div>

        {/* Visi & Misi */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">Visi & Misi Satuan Pendidikan</h2>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Visi Lembaga</label>
              <textarea
                rows={2}
                disabled={!isSuperAdmin}
                value={formData.visi}
                onChange={e => setFormData({ ...formData, visi: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg bg-white disabled:bg-slate-50 leading-relaxed"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">Misi Lembaga (Poin-poin)</label>
              <div className="space-y-2">
                {formData.misi.map((m, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="w-5 text-center font-bold text-slate-400 text-xs">{idx + 1}.</span>
                    <input
                      type="text"
                      disabled={!isSuperAdmin}
                      value={m}
                      onChange={e => {
                        const newMisi = [...formData.misi];
                        newMisi[idx] = e.target.value;
                        setFormData({ ...formData, misi: newMisi });
                      }}
                      className="flex-1 px-3 py-1.5 border rounded-lg bg-white disabled:bg-slate-50 text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {isSuperAdmin && (
          <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isSyncingSnapshot}
                onClick={async () => {
                  setIsSyncingSnapshot(true);
                  const ok = await syncLatestSnapshotNow();
                  setIsSyncingSnapshot(false);
                  setSyncActionNotice(
                    ok
                      ? 'Seluruh data terbaru (Siswa, Guru, Profil, ADM Ujian, Persuratan, Agenda) berhasil disimpan ke server untuk Share & Publish.'
                      : 'Gagal menyinkronkan snapshot ke server.'
                  );
                  setTimeout(() => setSyncActionNotice(null), 4500);
                }}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-xl flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
              >
                <Upload className="w-3.5 h-3.5 text-emerald-400" />
                Simpan Versi Terbaru untuk Share & Publish
              </button>
              <button
                type="button"
                disabled={isSyncingSnapshot}
                onClick={async () => {
                  setIsSyncingSnapshot(true);
                  const ok = await pullLatestSnapshotNow();
                  setIsSyncingSnapshot(false);
                  setSyncActionNotice(
                    ok
                      ? 'Data aplikasi berhasil diperbarui ke versi terbaru dari server.'
                      : 'Belum ada snapshot tersimpan di server.'
                  );
                  setTimeout(() => setSyncActionNotice(null), 4500);
                }}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 font-semibold text-xs rounded-xl flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Muat Versi Terbaru
              </button>
            </div>

            <button
              type="submit"
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-2 transition-all hover:scale-101 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Simpan Pembaruan Profil Sekolah
            </button>
          </div>
        )}

        {syncActionNotice && (
          <div className="no-print bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl px-4 py-3 text-xs font-medium flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{syncActionNotice}</span>
          </div>
        )}
      </form>
    </div>
  );
};
