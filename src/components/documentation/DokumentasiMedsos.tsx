import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ActivityDocumentation } from '../../types';
import { 
  Camera, 
  Share2, 
  Copy, 
  Check, 
  MessageSquare, 
  Plus, 
  Globe, 
  Calendar, 
  MapPin, 
  Sparkles, 
  Trash2,
  X 
} from 'lucide-react';

export const DokumentasiMedsos: React.FC = () => {
  const { documentations, addDocumentation, deleteDocumentation, currentUser, schoolProfile } = useApp();
  const isSuperAdminOrGuru = currentUser.role === 'super_admin' || currentUser.role === 'guru';

  const [selectedDoc, setSelectedDoc] = useState<ActivityDocumentation>(documentations[0]);
  const [activeSocialTab, setActiveSocialTab] = useState<'instagram' | 'whatsapp' | 'facebook' | 'twitter'>('instagram');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // Add form
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState(new Date().toISOString().split('T')[0]);
  const [newLocation, setNewLocation] = useState('Lingkungan Kampus Sekolah');
  const [newCategory, setNewCategory] = useState('Prestasi & Ekstrakurikuler');
  const [newSummary, setNewSummary] = useState('');
  const [newNarrative, setNewNarrative] = useState('');

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const handleSaveAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle || !newSummary) return;

    // Auto-generate rich multi-platform captions
    const tagsArr = ['SMAN1Teladan', 'SekolahPenggerak', 'PrestasiSiswa', 'PendidikanMaju'];
    const autoCaptions = {
      instagram: `✨📸 ${newTitle.toUpperCase()}! 🏛️\n\n${newSummary}\n\n${newNarrative.substring(0, 300)}...\n\nYuk berikan apresiasi terbaik kalian di kolom komentar! 👇💬\n\n#${schoolProfile.namaSekolah.replace(/\s+/g, '')} #PendidikanBerkualitas #SiswaTeladan #GenerasiEmas2045 #PrestasiPelajar`,
      whatsappBlast: `📢 *KABAR RESMI ${schoolProfile.namaSekolah.toUpperCase()}*\n\nBapak/Ibu Orang Tua & Wali Murid yang kami banggakan,\n\nDengan rasa syukur kami sampaikan warta kegiatan:\n*${newTitle}*\n\n📅 Waktu: ${newDate}\n📍 Tempat: ${newLocation}\n\n${newSummary}\n\nDokumentasi selengkapnya dapat disimak melalui portal resmi sekolah:\n🌐 ${schoolProfile.website}\n\nSalam hormat,\n*Tim Humas & Publikasi ${schoolProfile.namaSekolah}*`,
      facebook: `Kegiatan ${newTitle} telah berlangsung dengan lancar dan penuh semangat kebersamaan di ${schoolProfile.namaSekolah}. ${newNarrative} Terima kasih kepada segenap dewan guru, staf TU, serta komite sekolah yang senantiasa mendukung perkembangan talenta peserta didik kami.`,
      twitter: `Warta Kegiatan Terkini: ${newTitle} di ${newLocation}. ${newSummary} #TeladanNusantara #PendidikanBermutu #SekolahMaju`
    };

    addDocumentation({
      judul: newTitle,
      tanggal: newDate,
      lokasi: newLocation,
      kategori: newCategory,
      ringkasan: newSummary,
      narasiLengkap: newNarrative || newSummary,
      sosmedCaptions: autoCaptions,
      tags: tagsArr,
      totalFoto: 6
    });

    setShowAddModal(false);
    setNewTitle('');
    setNewSummary('');
    setNewNarrative('');
  };

  const getActiveCaption = () => {
    if (!selectedDoc) return '';
    if (activeSocialTab === 'whatsapp') {
      return selectedDoc.sosmedCaptions.whatsappBlast;
    }
    return selectedDoc.sosmedCaptions[activeSocialTab];
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 mb-1">
            <Camera className="w-4 h-4" />
            HUMAS & DOKUMENTASI TERINTEGRASI MEDIA SOSIAL
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Dokumentasi Kegiatan & Publikasi Media Sosial
          </h1>
          <p className="text-xs text-slate-500">
            Arsip liputan kegiatan sekolah dan blast publikasi instan ke Instagram, WhatsApp Grup Wali Murid, Facebook, & Twitter
          </p>
        </div>

        {isSuperAdminOrGuru && (
          <button
            onClick={() => setShowAddModal(true)}
            className="px-3.5 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Upload Dokumentasi Baru
          </button>
        )}
      </div>

      {/* Main Split Grid: Activities on Left, Social Media Studio on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left List: Documentations */}
        <div className="lg:col-span-5 space-y-3">
          <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider px-1">
            DAFTAR ARSIP DOKUMENTASI RESMI
          </p>

          {documentations.map(doc => {
            const isSelected = selectedDoc?.id === doc.id;
            return (
              <div
                key={doc.id}
                onClick={() => setSelectedDoc(doc)}
                className={`p-4 rounded-xl border transition-all cursor-pointer ${
                  isSelected 
                    ? 'border-emerald-600 bg-white shadow-xs ring-1 ring-emerald-500' 
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                    {doc.kategori}
                  </span>
                  <span className="text-[11px] font-mono text-slate-500">{doc.tanggal}</span>
                </div>

                <h3 className="text-sm font-bold text-slate-900 mt-2 line-clamp-2 leading-snug">
                  {doc.judul}
                </h3>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                  {doc.ringkasan}
                </p>

                <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-slate-100 text-[11px] text-slate-400">
                  <span className="flex items-center gap-1">
                    <Camera className="w-3 h-3" /> {doc.totalFoto} Foto Dokumentasi
                  </span>
                  <span className="text-emerald-700 font-medium">Buka Studio Medsos →</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Panel: Social Media Hub Studio */}
        {selectedDoc && (
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 shadow-xs flex flex-col justify-between">
            <div>
              {/* Event Header in Studio */}
              <div className="pb-4 border-b border-slate-100">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-emerald-700">{selectedDoc.kategori}</span>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Calendar className="w-3.5 h-3.5" />
                    <span className="font-mono">{selectedDoc.tanggal}</span>
                  </div>
                </div>
                <h2 className="text-base font-bold text-slate-900 mt-1">{selectedDoc.judul}</h2>
                <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  <span>{selectedDoc.lokasi}</span>
                </div>
              </div>

              {/* Photo Showcase Graphic Card */}
              <div className="my-4 p-4 rounded-xl bg-slate-900 text-white flex flex-col items-center justify-center text-center relative overflow-hidden min-h-[160px]">
                <div className="absolute inset-0 bg-gradient-to-br from-emerald-950 via-slate-900 to-slate-950 opacity-90"></div>
                <div className="relative z-10 p-2">
                  <div className="w-10 h-10 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto mb-2">
                    <Camera className="w-5 h-5" />
                  </div>
                  <p className="text-xs font-semibold text-emerald-300 uppercase tracking-widest">
                    GALERI LIPUTAN RESMI
                  </p>
                  <p className="text-sm font-bold text-white mt-1 max-w-md">
                    "{selectedDoc.judul}"
                  </p>
                  <div className="flex items-center justify-center gap-2 mt-2 text-[11px] text-slate-400">
                    <span>{selectedDoc.totalFoto} File Terverifikasi</span>
                    <span>·</span>
                    <span>Resolusi HD Siap Publikasi</span>
                  </div>
                </div>
              </div>

              {/* Social Media Selector Buttons */}
              <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-lg mb-4 text-xs font-medium">
                <button
                  onClick={() => setActiveSocialTab('instagram')}
                  className={`flex-1 py-1.5 px-2 rounded-md transition-all flex items-center justify-center gap-1.5 ${
                    activeSocialTab === 'instagram' 
                      ? 'bg-white text-rose-600 shadow-xs font-bold' 
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>Instagram Feed</span>
                </button>
                <button
                  onClick={() => setActiveSocialTab('whatsapp')}
                  className={`flex-1 py-1.5 px-2 rounded-md transition-all flex items-center justify-center gap-1.5 ${
                    activeSocialTab === 'whatsapp' 
                      ? 'bg-white text-emerald-700 shadow-xs font-bold' 
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>WhatsApp Blast Ortu</span>
                </button>
                <button
                  onClick={() => setActiveSocialTab('facebook')}
                  className={`flex-1 py-1.5 px-2 rounded-md transition-all flex items-center justify-center gap-1.5 ${
                    activeSocialTab === 'facebook' 
                      ? 'bg-white text-blue-600 shadow-xs font-bold' 
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>Facebook Page</span>
                </button>
                <button
                  onClick={() => setActiveSocialTab('twitter')}
                  className={`flex-1 py-1.5 px-2 rounded-md transition-all flex items-center justify-center gap-1.5 ${
                    activeSocialTab === 'twitter' 
                      ? 'bg-white text-slate-900 shadow-xs font-bold' 
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>Twitter / X</span>
                </button>
              </div>

              {/* Caption Box */}
              <div className="relative">
                <div className="flex items-center justify-between mb-1.5 text-xs">
                  <span className="font-semibold text-slate-700">
                    Template Teks Siap Upload ({activeSocialTab.toUpperCase()}):
                  </span>
                  <button
                    onClick={() => handleCopy(getActiveCaption(), activeSocialTab)}
                    className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50 rounded transition-colors"
                  >
                    {copiedKey === activeSocialTab ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-700 font-bold">Tersalin ke Clipboard!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Salin Teks Caption</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-sans text-slate-800 whitespace-pre-wrap leading-relaxed max-h-56 overflow-y-auto">
                  {getActiveCaption()}
                </div>
              </div>
            </div>

            {/* Direct Blast / Action bar */}
            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Humas Terpadu · Otomatis sinkronisasi ke seluruh akun sekolah</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const waText = encodeURIComponent(selectedDoc.sosmedCaptions.whatsappBlast);
                    window.open(`https://api.whatsapp.com/send?text=${waText}`, '_blank');
                  }}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium flex items-center gap-1.5 shadow-xs"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Kirim Blast ke WA Wali Murid
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Upload New Documentation Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-lg p-6">
            <div className="flex items-center justify-between pb-3 border-b mb-4">
              <h3 className="text-base font-bold text-slate-900">Upload Dokumentasi & Rilis Medsos</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            <form onSubmit={handleSaveAdd} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Judul Liputan / Kegiatan *</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg"
                  placeholder="Contoh: Upacara Peringatan Hari Pahlawan 2026..."
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Tanggal Pelaksanaan</label>
                  <input
                    type="date"
                    value={newDate}
                    onChange={e => setNewDate(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Kategori</label>
                  <select
                    value={newCategory}
                    onChange={e => setNewCategory(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg bg-white"
                  >
                    <option value="Kurikulum & Proyek Siswa">Kurikulum & Proyek Siswa</option>
                    <option value="Prestasi Akademik">Prestasi Akademik</option>
                    <option value="Ekstrakurikuler & Olahraga">Ekstrakurikuler & Olahraga</option>
                    <option value="Peringatan Hari Besar">Peringatan Hari Besar</option>
                    <option value="Kemitraan & Tamu Dinas">Kemitraan & Tamu Dinas</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Lokasi</label>
                <input
                  type="text"
                  value={newLocation}
                  onChange={e => setNewLocation(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Ringkasan Berita (1 Paragraf) *</label>
                <textarea
                  rows={2}
                  required
                  value={newSummary}
                  onChange={e => setNewSummary(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg"
                  placeholder="Ringkasan poin utama kegiatan yang memikat pembaca..."
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Narasi Lengkap Berita</label>
                <textarea
                  rows={3}
                  value={newNarrative}
                  onChange={e => setNewNarrative(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg"
                  placeholder="Deskripsi jalannya acara dan sambutan kepala sekolah..."
                />
              </div>

              <div className="pt-3 border-t flex justify-end gap-2">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-3.5 py-1.5 border rounded-lg">Batal</button>
                <button type="submit" className="px-4 py-1.5 bg-emerald-600 text-white rounded-lg font-medium flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  Generate Publikasi Medsos
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
