import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { EventPhotoDoc, SchoolEvent } from '../../types';
import { PrintKopSurat } from '../common/PrintKopSurat';
import { PrintPdfButtons } from '../common/PrintPdfButtons';
import {
  Calendar,
  Plus,
  MapPin,
  User,
  Users,
  Trash2,
  X,
  Upload,
  Image as ImageIcon,
  Eye,
  AlertTriangle,
  Download,
  Camera
} from 'lucide-react';

async function compressImageFileToDataUrl(file: File): Promise<string> {
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });

  if (file.type === 'image/svg+xml') {
    return rawDataUrl;
  }

  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1024;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width >= height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      try {
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      } catch {
        resolve(rawDataUrl);
      }
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

export const AgendaKegiatan: React.FC = () => {
  const { events, addEvent, updateEvent, deleteEvent, currentUser } = useApp();
  const isSuperAdminOrGuru = currentUser.role === 'super_admin' || currentUser.role === 'guru';

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [eventToDelete, setEventToDelete] = useState<SchoolEvent | null>(null);
  const [photoModalEventId, setPhotoModalEventId] = useState<string | null>(null);
  const [previewLightboxPhoto, setPreviewLightboxPhoto] = useState<EventPhotoDoc | null>(null);
  const [isUploadingPhotos, setIsUploadingPhotos] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  const initialForm: Omit<SchoolEvent, 'id'> = {
    judul: '',
    deskripsi: '',
    kategori: 'Akademik',
    tanggalMulai: new Date().toISOString().split('T')[0],
    tanggalSelesai: new Date().toISOString().split('T')[0],
    lokasi: 'Aula Sekolah',
    penanggungJawab: '',
    targetPeserta: 'Seluruh Siswa',
    status: 'Direncanakan',
    fotoKegiatan: []
  };

  const [formData, setFormData] = useState<Omit<SchoolEvent, 'id'>>(initialForm);

  const filteredEvents = events.filter((e) => {
    return selectedCategory === 'all' || e.kategori === selectedCategory;
  });

  const activePhotoEvent = photoModalEventId
    ? events.find((e) => e.id === photoModalEventId) || null
    : null;

  const processFilesToEventPhotos = async (files: FileList | null): Promise<EventPhotoDoc[]> => {
    if (!files || files.length === 0) return [];
    const today = new Date().toISOString().split('T')[0];
    const results: EventPhotoDoc[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!file.type.startsWith('image/')) continue;
      const dataUrl = await compressImageFileToDataUrl(file);
      results.push({
        id: `evt-photo-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
        namaFile: file.name,
        dataUrl,
        keterangan: file.name.replace(/\.[^/.]+$/, ''),
        diunggahOleh: currentUser.namaLengkap,
        tanggalUnggah: today
      });
    }
    return results;
  };

  const handleUploadPhotosForNewForm = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setIsUploadingPhotos(true);
    setUploadNotice(null);
    try {
      const newPhotos = await processFilesToEventPhotos(e.target.files);
      if (newPhotos.length > 0) {
        setFormData((prev) => ({
          ...prev,
          fotoKegiatan: [...(prev.fotoKegiatan || []), ...newPhotos]
        }));
      }
    } catch {
      setUploadNotice('Sebagian file foto gagal diproses. Pastikan format file berupa gambar (JPG/PNG/WebP).');
    } finally {
      setIsUploadingPhotos(false);
      e.target.value = '';
    }
  };

  const handleUploadPhotosForExistingEvent = async (
    evt: SchoolEvent,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setIsUploadingPhotos(true);
    setUploadNotice(null);
    try {
      const newPhotos = await processFilesToEventPhotos(e.target.files);
      if (newPhotos.length > 0) {
        const updatedList = [...(evt.fotoKegiatan || []), ...newPhotos];
        updateEvent(evt.id, { fotoKegiatan: updatedList });
        setUploadNotice(`${newPhotos.length} foto kegiatan berhasil diunggah.`);
      }
    } catch {
      setUploadNotice('Gagal mengunggah foto kegiatan. Silakan coba ulangi.');
    } finally {
      setIsUploadingPhotos(false);
      e.target.value = '';
    }
  };

  const handleUpdatePhotoCaption = (evt: SchoolEvent, photoId: string, keterangan: string) => {
    const updatedList = (evt.fotoKegiatan || []).map((p) =>
      p.id === photoId ? { ...p, keterangan } : p
    );
    updateEvent(evt.id, { fotoKegiatan: updatedList });
  };

  const handleDeletePhotoFromEvent = (evt: SchoolEvent, photoId: string) => {
    const updatedList = (evt.fotoKegiatan || []).filter((p) => p.id !== photoId);
    updateEvent(evt.id, { fotoKegiatan: updatedList });
    if (previewLightboxPhoto?.id === photoId) {
      setPreviewLightboxPhoto(null);
    }
  };

  const handleSaveAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.judul.trim()) return;
    addEvent(formData);
    setShowAddModal(false);
    setFormData(initialForm);
  };

  const handleConfirmDeleteEvent = () => {
    if (!eventToDelete) return;
    const deletedId = eventToDelete.id;
    deleteEvent(deletedId);
    if (photoModalEventId === deletedId) {
      setPhotoModalEventId(null);
    }
    setEventToDelete(null);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 mb-1">
            <Calendar className="w-4 h-4" />
            KALENDER AKADEMIK & AGENDA KEGIATAN SEKOLAH
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Agenda Kegiatan & Kalender Resmi
          </h1>
          <p className="text-xs text-slate-500">
            Jadwal kegiatan akademik, ujian asesmen, rapat dinas dewan guru, hari libur, serta dokumen foto kegiatan
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <PrintPdfButtons
            docTitle="Agenda-Kegiatan-Sekolah"
            printLabel="Cetak Kalender Agenda"
            pdfLabel="Unduh PDF"
          />
          {isSuperAdminOrGuru && (
            <button
              type="button"
              onClick={() => {
                setFormData(initialForm);
                setUploadNotice(null);
                setShowAddModal(true);
              }}
              className="px-3.5 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Kegiatan
            </button>
          )}
        </div>
      </div>

      {/* Filter Category */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto py-1">
          {['all', 'Akademik', 'Ujian', 'Rapat Kedinasan', 'Ekstrakurikuler', 'Upacara / Nasional', 'Hari Libur'].map(
            (cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat === 'all' ? 'Semua Kategori' : cat}
              </button>
            )
          )}
        </div>
      </div>

      <PrintKopSurat judulDokumen="AGENDA DAN KALENDER KEGIATAN RESMI SEKOLAH" nomorDokumen="421.3/AGD-KEG/2026" />

      {/* Events Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredEvents.map((evt) => {
          const photos = evt.fotoKegiatan || [];
          return (
            <div
              key={evt.id}
              className="bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 transition-colors shadow-xs flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-emerald-50 text-emerald-800">
                    {evt.kategori}
                  </span>
                  <span className="font-mono text-xs font-semibold text-slate-700 bg-slate-100 px-2.5 py-1 rounded">
                    {evt.tanggalMulai} {evt.tanggalSelesai !== evt.tanggalMulai ? `s/d ${evt.tanggalSelesai}` : ''}
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-900 mt-2.5">{evt.judul}</h3>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{evt.deskripsi}</p>

                {/* Preview Dokumen Foto Kegiatan pada Kartu */}
                {photos.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-slate-100 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                        <Camera className="w-3.5 h-3.5 text-emerald-600" />
                        Dokumen Foto Kegiatan ({photos.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setUploadNotice(null);
                          setPhotoModalEventId(evt.id);
                        }}
                        className="no-print text-[11px] font-semibold text-emerald-700 hover:underline cursor-pointer"
                      >
                        Lihat Galeri
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {photos.slice(0, 3).map((photo) => (
                        <button
                          key={photo.id}
                          type="button"
                          onClick={() => setPreviewLightboxPhoto(photo)}
                          className="group relative aspect-video rounded-lg overflow-hidden border border-slate-200 bg-slate-100 cursor-pointer"
                          title={photo.keterangan || photo.namaFile}
                        >
                          <img
                            src={photo.dataUrl}
                            alt={photo.keterangan || photo.namaFile}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{evt.lokasi}</span>
                </div>
                <div className="flex items-center gap-2">
                  <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>
                    PJ: <strong>{evt.penanggungJawab}</strong>
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5">
                  <div className="flex items-center gap-2 text-[11px] text-slate-500">
                    <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>Sasaran: {evt.targetPeserta}</span>
                  </div>

                  <div className="no-print flex items-center gap-1.5">
                    {isSuperAdminOrGuru && (
                      <button
                        type="button"
                        onClick={() => {
                          setUploadNotice(null);
                          setPhotoModalEventId(evt.id);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                        title="Upload atau kelola dokumen foto kegiatan"
                      >
                        <Upload className="w-3 h-3" />
                        <span>{photos.length > 0 ? `Foto (${photos.length})` : 'Upload Foto'}</span>
                      </button>
                    )}

                    {isSuperAdminOrGuru && (
                      <button
                        type="button"
                        onClick={() => setEventToDelete(evt)}
                        className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200 text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                        title="Hapus Agenda Kegiatan"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Hapus</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {filteredEvents.length === 0 && (
          <div className="col-span-full bg-white border border-slate-200 rounded-xl p-10 text-center text-xs text-slate-500">
            Belum ada agenda kegiatan pada kategori ini.
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal (Replaces blocked window.confirm) */}
      {eventToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-900">Hapus Agenda Kegiatan?</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Apakah Anda yakin ingin menghapus kegiatan{' '}
                  <strong className="text-slate-900">&ldquo;{eventToDelete.judul}&rdquo;</strong> ({eventToDelete.tanggalMulai})?
                  {(eventToDelete.fotoKegiatan?.length || 0) > 0 && (
                    <span> Termasuk {eventToDelete.fotoKegiatan?.length} dokumen foto kegiatan di dalamnya.</span>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEventToDelete(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteEvent}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Ya, Hapus Agenda
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Galeri & Upload Dokumen Foto Kegiatan Modal */}
      {activePhotoEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl overflow-hidden my-8">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <ImageIcon className="w-5 h-5 text-emerald-400 shrink-0" />
                <div className="min-w-0">
                  <h3 className="font-bold text-sm truncate">
                    Dokumen Foto Kegiatan: {activePhotoEvent.judul}
                  </h3>
                  <p className="text-[11px] text-slate-300">
                    {activePhotoEvent.tanggalMulai} · {activePhotoEvent.lokasi}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPhotoModalEventId(null)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                title="Tutup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto text-xs">
              {isSuperAdminOrGuru && (
                <div className="p-4 bg-emerald-50/80 border border-dashed border-emerald-300 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="font-bold text-emerald-950 text-xs flex items-center gap-1.5">
                      <Upload className="w-4 h-4 text-emerald-700" />
                      Upload Dokumen Foto Kegiatan (JPG / PNG / WebP)
                    </div>
                    <p className="text-[11px] text-emerald-800">
                      Anda dapat memilih satu atau beberapa foto sekaligus sebagai arsip dokumentasi kegiatan ini.
                    </p>
                  </div>

                  <label className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shrink-0 shadow-xs transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isUploadingPhotos ? 'Memproses Foto...' : 'Pilih Foto dari Perangkat'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={isUploadingPhotos}
                      onChange={(e) => handleUploadPhotosForExistingEvent(activePhotoEvent, e)}
                      className="hidden"
                    />
                  </label>
                </div>
              )}

              {uploadNotice && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-lg text-[11px] font-medium">
                  {uploadNotice}
                </div>
              )}

              {(activePhotoEvent.fotoKegiatan?.length || 0) === 0 ? (
                <div className="py-12 border border-slate-200 rounded-xl bg-slate-50 text-center space-y-2">
                  <Camera className="w-10 h-10 text-slate-300 mx-auto" />
                  <p className="font-semibold text-slate-700">Belum ada dokumen foto pada kegiatan ini</p>
                  <p className="text-[11px] text-slate-500">
                    Klik tombol &ldquo;Pilih Foto dari Perangkat&rdquo; di atas untuk melampirkan foto dokumentasi.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {(activePhotoEvent.fotoKegiatan || []).map((photo) => (
                    <div
                      key={photo.id}
                      className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-2xs flex flex-col"
                    >
                      <div className="relative aspect-video bg-slate-100">
                        <img
                          src={photo.dataUrl}
                          alt={photo.keterangan || photo.namaFile}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute top-2 right-2 flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setPreviewLightboxPhoto(photo)}
                            className="p-1.5 rounded-lg bg-slate-900/75 hover:bg-slate-900 text-white cursor-pointer"
                            title="Perbesar Foto"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <a
                            href={photo.dataUrl}
                            download={photo.namaFile || 'foto-kegiatan.jpg'}
                            className="p-1.5 rounded-lg bg-slate-900/75 hover:bg-slate-900 text-white"
                            title="Unduh Foto"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </a>
                          {isSuperAdminOrGuru && (
                            <button
                              type="button"
                              onClick={() => handleDeletePhotoFromEvent(activePhotoEvent, photo.id)}
                              className="p-1.5 rounded-lg bg-rose-600/90 hover:bg-rose-700 text-white cursor-pointer"
                              title="Hapus Foto"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="p-3 space-y-2">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                            Keterangan Foto:
                          </label>
                          {isSuperAdminOrGuru ? (
                            <input
                              type="text"
                              value={photo.keterangan || ''}
                              onChange={(e) =>
                                handleUpdatePhotoCaption(activePhotoEvent, photo.id, e.target.value)
                              }
                              placeholder="Tulis keterangan foto kegiatan..."
                              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-[11px] font-medium text-slate-800"
                            />
                          ) : (
                            <p className="text-[11px] font-semibold text-slate-800">
                              {photo.keterangan || photo.namaFile}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-slate-400">
                          <span className="truncate max-w-[160px]">{photo.namaFile}</span>
                          <span>{photo.tanggalUnggah}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Lightbox Preview Photo */}
      {previewLightboxPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setPreviewLightboxPhoto(null)}
        >
          <div
            className="max-w-4xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-3 bg-slate-900 text-white flex items-center justify-between text-xs">
              <span className="font-semibold truncate">
                {previewLightboxPhoto.keterangan || previewLightboxPhoto.namaFile}
              </span>
              <button
                type="button"
                onClick={() => setPreviewLightboxPhoto(null)}
                className="p-1 rounded hover:bg-white/20 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-slate-950 flex items-center justify-center max-h-[80vh]">
              <img
                src={previewLightboxPhoto.dataUrl}
                alt={previewLightboxPhoto.keterangan || previewLightboxPhoto.namaFile}
                referrerPolicy="no-referrer"
                className="max-h-[78vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {/* Add Event Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-lg p-6 my-8">
            <div className="flex items-center justify-between pb-3 border-b mb-4">
              <h3 className="text-base font-bold text-slate-900">Tambah Agenda Sekolah Baru</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveAdd} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Judul Kegiatan *</label>
                <input
                  type="text"
                  required
                  value={formData.judul}
                  onChange={(e) => setFormData({ ...formData, judul: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                  placeholder="Contoh: Peringatan Hari Pendidikan Nasional / Rapat Kerja..."
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Kategori</label>
                  <select
                    value={formData.kategori}
                    onChange={(e) =>
                      setFormData({ ...formData, kategori: e.target.value as SchoolEvent['kategori'] })
                    }
                    className="w-full px-3 py-2 border rounded-lg bg-white"
                  >
                    <option value="Akademik">Akademik</option>
                    <option value="Ujian">Ujian</option>
                    <option value="Rapat Kedinasan">Rapat Kedinasan</option>
                    <option value="Ekstrakurikuler">Ekstrakurikuler</option>
                    <option value="Upacara / Nasional">Upacara / Nasional</option>
                    <option value="Hari Libur">Hari Libur</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Lokasi Pelaksanaan</label>
                  <input
                    type="text"
                    required
                    value={formData.lokasi}
                    onChange={(e) => setFormData({ ...formData, lokasi: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                    placeholder="Aula Utama / Lapangan"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Tanggal Mulai</label>
                  <input
                    type="date"
                    required
                    value={formData.tanggalMulai}
                    onChange={(e) => setFormData({ ...formData, tanggalMulai: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Tanggal Selesai</label>
                  <input
                    type="date"
                    required
                    value={formData.tanggalSelesai}
                    onChange={(e) => setFormData({ ...formData, tanggalSelesai: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Deskripsi & Tujuan</label>
                <textarea
                  rows={2}
                  value={formData.deskripsi}
                  onChange={(e) => setFormData({ ...formData, deskripsi: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                  placeholder="Rincian kegiatan..."
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Penanggung Jawab (PJ)</label>
                  <input
                    type="text"
                    required
                    value={formData.penanggungJawab}
                    onChange={(e) => setFormData({ ...formData, penanggungJawab: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                    placeholder="Nama Guru / Kepala Sekolah"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Target Peserta</label>
                  <input
                    type="text"
                    required
                    value={formData.targetPeserta}
                    onChange={(e) => setFormData({ ...formData, targetPeserta: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                    placeholder="Semua Siswa / Kelas 1-6"
                  />
                </div>
              </div>

              {/* Upload Dokumen Foto Kegiatan saat Tambah Agenda */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="font-bold text-slate-700 flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5 text-emerald-600" />
                    Upload Dokumen Foto Kegiatan (Opsional)
                  </label>
                  <label className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[11px] flex items-center gap-1 cursor-pointer">
                    <Upload className="w-3 h-3" />
                    <span>{isUploadingPhotos ? 'Memproses...' : 'Pilih Foto'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={isUploadingPhotos}
                      onChange={handleUploadPhotosForNewForm}
                      className="hidden"
                    />
                  </label>
                </div>

                {(formData.fotoKegiatan?.length || 0) > 0 ? (
                  <div className="grid grid-cols-3 gap-2">
                    {(formData.fotoKegiatan || []).map((photo) => (
                      <div
                        key={photo.id}
                        className="relative rounded-lg overflow-hidden border border-slate-200 bg-white"
                      >
                        <img
                          src={photo.dataUrl}
                          alt={photo.namaFile}
                          referrerPolicy="no-referrer"
                          className="w-full h-16 object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setFormData((prev) => ({
                              ...prev,
                              fotoKegiatan: (prev.fotoKegiatan || []).filter((p) => p.id !== photo.id)
                            }))
                          }
                          className="absolute top-1 right-1 p-0.5 rounded bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
                          title="Hapus foto ini"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500">
                    Bisa memilih lebih dari 1 foto kegiatan atau diunggah menyusul setelah agenda tersimpan.
                  </p>
                )}
              </div>

              <div className="pt-3 border-t flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3.5 py-1.5 border rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium cursor-pointer"
                >
                  Simpan Agenda
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
