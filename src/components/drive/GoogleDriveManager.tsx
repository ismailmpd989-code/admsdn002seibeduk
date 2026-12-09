import React, { useEffect, useState, useRef, useCallback } from 'react';
import { User } from 'firebase/auth';
import {
  HardDrive,
  Folder,
  FolderPlus,
  Upload,
  Search,
  RefreshCw,
  Trash2,
  RotateCcw,
  Download,
  Eye,
  Edit3,
  Star,
  FileText,
  Image as ImageIcon,
  FileSpreadsheet,
  File as FileIcon,
  ExternalLink,
  ChevronRight,
  Home,
  CloudUpload,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  X,
  Grid,
  List,
  Clock,
  LogOut,
  ArchiveRestore,
  FileCode2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Student, Teacher } from '../../types';
import {
  initDriveAuth,
  signInWithGoogleDrive,
  signOutGoogleDrive,
  getDriveAccessToken,
  getDriveAbout,
  listDriveFiles,
  createDriveFolder,
  ensureDriveFolder,
  uploadFileToDrive,
  updateDriveFileMetadata,
  deleteDriveFilePermanently,
  downloadDriveFileBlob,
  fetchDriveFileText,
  listRecentDriveActivity,
  DriveFileItem,
  DriveAboutInfo,
  DriveActivityItem,
  DriveAuthError,
} from '../../services/googleDriveService';
import { GoogleSignInButton } from './GoogleSignInButton';
import { GoogleAppsScriptModal } from './GoogleAppsScriptModal';

type FilterTab =
  | 'all'
  | 'folders'
  | 'documents'
  | 'media'
  | 'starred'
  | 'sims_backups'
  | 'trash'
  | 'activity';

interface FolderCrumb {
  id: string;
  name: string;
}

interface PendingConfirmAction {
  title: string;
  description: string;
  affectedItems?: string[];
  confirmLabel: string;
  variant: 'danger' | 'warning' | 'primary';
  onConfirm: () => Promise<void>;
}

interface SimsBackupPayload {
  appName: string;
  version: string;
  exportedAt: string;
  exportedBy: string;
  schoolProfile: {
    namaSekolah?: string;
    npsn?: string;
  };
  counts: {
    students: number;
    teachers: number;
    letters: number;
    events: number;
    curriculumDocs: number;
    grades: number;
  };
  data: {
    students: Student[];
    teachers: Teacher[];
    letters: unknown[];
    events: unknown[];
    curriculumDocs: unknown[];
    grades: unknown[];
    picketLog: unknown;
  };
}

const formatBytes = (bytesStr?: string): string => {
  if (!bytesStr) return '-';
  const bytes = Number(bytesStr);
  if (Number.isNaN(bytes) || bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const idx = Math.floor(Math.log(bytes) / Math.log(1024));
  const value = bytes / Math.pow(1024, idx);
  return `${value.toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
};

const formatDateTime = (iso?: string): string => {
  if (!iso) return '-';
  try {
    return new Date(iso).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
};

export const GoogleDriveManager: React.FC = () => {
  const {
    schoolProfile,
    currentUser,
    students,
    teachers,
    letters,
    events,
    curriculumDocs,
    grades,
    picketLog,
    importStudents,
    importTeachers,
  } = useApp();

  const [needsAuth, setNeedsAuth] = useState<boolean>(() => !getDriveAccessToken());
  const [driveUser, setDriveUser] = useState<User | null>(null);
  const [aboutInfo, setAboutInfo] = useState<DriveAboutInfo | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [breadcrumbs, setBreadcrumbs] = useState<FolderCrumb[]>([
    { id: 'root', name: 'My Drive' },
  ]);
  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');

  const [files, setFiles] = useState<DriveFileItem[]>([]);
  const [activities, setActivities] = useState<DriveActivityItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isBusyAction, setIsBusyAction] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Modals
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirmAction | null>(null);
  const [showNewFolderModal, setShowNewFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  const [renameTarget, setRenameTarget] = useState<DriveFileItem | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const [previewFile, setPreviewFile] = useState<DriveFileItem | null>(null);
  const [previewBlobUrl, setPreviewBlobUrl] = useState<string | null>(null);
  const [previewText, setPreviewText] = useState<string | null>(null);
  const [previewBackupData, setPreviewBackupData] = useState<SimsBackupPayload | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);

  const [pendingUploadFiles, setPendingUploadFiles] = useState<File[]>([]);
  const [showAppsScriptModal, setShowAppsScriptModal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const currentFolderId = breadcrumbs[breadcrumbs.length - 1]?.id || 'root';

  const handleAuthError = useCallback((err: unknown) => {
    if (err instanceof DriveAuthError) {
      setNeedsAuth(true);
      setAboutInfo(null);
      setFiles([]);
      setErrorMsg(err.message);
      return true;
    }
    return false;
  }, []);

  const loadDriveData = useCallback(async () => {
    if (!getDriveAccessToken()) {
      setNeedsAuth(true);
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);
    setSelectedIds([]);

    try {
      const about = await getDriveAbout();
      setAboutInfo(about);

      if (filterTab === 'activity') {
        const recent = await listRecentDriveActivity();
        setActivities(recent);
        setFiles([]);
      } else {
        const res = await listDriveFiles({
          folderId: currentFolderId,
          searchQuery: activeSearch,
          filterMode: filterTab,
          pageSize: 60,
        });
        setFiles(res.files);
      }
    } catch (err: unknown) {
      if (!handleAuthError(err)) {
        setErrorMsg(
          err instanceof Error ? err.message : 'Gagal memuat data Google Drive.'
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, [currentFolderId, activeSearch, filterTab, handleAuthError]);

  useEffect(() => {
    const unsubscribe = initDriveAuth(
      (user) => {
        setDriveUser(user);
        setNeedsAuth(false);
      },
      (user) => {
        setDriveUser(user);
        setNeedsAuth(true);
      }
    );
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!needsAuth && getDriveAccessToken()) {
      void loadDriveData();
    }
  }, [needsAuth, loadDriveData]);

  useEffect(() => {
    return () => {
      if (previewBlobUrl) {
        URL.revokeObjectURL(previewBlobUrl);
      }
    };
  }, [previewBlobUrl]);

  const showSuccess = (msg: string) => {
    setStatusBanner(msg);
    setTimeout(() => {
      setStatusBanner((prev) => (prev === msg ? null : prev));
    }, 4500);
  };

  const handleGoogleLogin = async () => {
    setIsLoggingIn(true);
    setErrorMsg(null);
    try {
      const result = await signInWithGoogleDrive();
      setDriveUser(result.user);
      setNeedsAuth(false);
      showSuccess(`Terhubung ke Google Drive sebagai ${result.user.email || result.user.displayName}`);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Login Google Drive dibatalkan atau gagal.'
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleGoogleLogout = async () => {
    await signOutGoogleDrive();
    setDriveUser(null);
    setAboutInfo(null);
    setFiles([]);
    setActivities([]);
    setNeedsAuth(true);
    setStatusBanner(null);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveSearch(searchInput.trim());
  };

  const handleOpenFolder = (folder: DriveFileItem) => {
    if (filterTab !== 'all' && filterTab !== 'folders') {
      setFilterTab('all');
    }
    setActiveSearch('');
    setSearchInput('');
    setBreadcrumbs((prev) => [...prev, { id: folder.id, name: folder.name }]);
  };

  const handleBreadcrumbClick = (index: number) => {
    setActiveSearch('');
    setSearchInput('');
    setBreadcrumbs((prev) => prev.slice(0, index + 1));
  };

  const handleCreateFolderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newFolderName.trim();
    if (!trimmed) return;

    setShowNewFolderModal(false);
    setPendingConfirm({
      title: 'Konfirmasi Pembuatan Folder Baru',
      description: `Buat folder baru bernama "${trimmed}" di dalam "${breadcrumbs[breadcrumbs.length - 1]?.name || 'My Drive'}"?`,
      affectedItems: [trimmed],
      confirmLabel: 'Buat Folder',
      variant: 'primary',
      onConfirm: async () => {
        await createDriveFolder(trimmed, currentFolderId);
        setNewFolderName('');
        showSuccess(`Folder "${trimmed}" berhasil dibuat di Google Drive.`);
        await loadDriveData();
      },
    });
  };

  const handleFilePickerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files ? Array.from(e.target.files) : [];
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (selected.length === 0) return;

    setPendingUploadFiles(selected);
    setPendingConfirm({
      title: `Unggah ${selected.length} Berkas ke Google Drive?`,
      description: `Berkas berikut akan diunggah ke folder "${breadcrumbs[breadcrumbs.length - 1]?.name || 'My Drive'}":`,
      affectedItems: selected.map((f) => `${f.name} (${formatBytes(String(f.size))})`),
      confirmLabel: `Unggah ${selected.length} Berkas`,
      variant: 'primary',
      onConfirm: async () => {
        for (const f of selected) {
          await uploadFileToDrive(
            f,
            f.name,
            f.type || 'application/octet-stream',
            currentFolderId,
            `Diunggah dari SIMS Nusantara (${schoolProfile.namaSekolah})`
          );
        }
        setPendingUploadFiles([]);
        showSuccess(`${selected.length} berkas berhasil diunggah ke Google Drive.`);
        await loadDriveData();
      },
    });
  };

  const handleTriggerSimsBackup = () => {
    const dateStamp = new Date().toISOString().split('T')[0];
    const fileName = `SIMS_Nusantara_Backup_${schoolProfile.npsn || 'SD'}_${dateStamp}.json`;

    setPendingConfirm({
      title: 'Backup Arsip SIMS Nusantara ke Google Drive?',
      description: `Data berikut akan diekspor dan disimpan ke folder "Arsip SIMS Nusantara" di Google Drive Anda:`,
      affectedItems: [
        `Nama File: ${fileName}`,
        `Data Siswa: ${students.length} siswa`,
        `Data Guru & Staf: ${teachers.length} pegawai`,
        `Agenda Persuratan: ${letters.length} surat`,
        `Agenda Kegiatan: ${events.length} kegiatan`,
        `Perangkat Ajar & Soal: ${curriculumDocs.length} dokumen`,
        `Rekap Nilai Akademik: ${grades.length} entri`,
      ],
      confirmLabel: 'Simpan Backup ke Drive',
      variant: 'primary',
      onConfirm: async () => {
        const archiveFolder = await ensureDriveFolder('Arsip SIMS Nusantara', 'root');
        const payload: SimsBackupPayload = {
          appName: 'SIMS Nusantara SD',
          version: '1.0',
          exportedAt: new Date().toISOString(),
          exportedBy: currentUser.namaLengkap,
          schoolProfile: {
            namaSekolah: schoolProfile.namaSekolah,
            npsn: schoolProfile.npsn,
          },
          counts: {
            students: students.length,
            teachers: teachers.length,
            letters: letters.length,
            events: events.length,
            curriculumDocs: curriculumDocs.length,
            grades: grades.length,
          },
          data: {
            students,
            teachers,
            letters,
            events,
            curriculumDocs,
            grades,
            picketLog,
          },
        };

        const jsonBlob = new Blob([JSON.stringify(payload, null, 2)], {
          type: 'application/json',
        });
        await uploadFileToDrive(
          jsonBlob,
          fileName,
          'application/json',
          archiveFolder.id,
          `Backup data ${schoolProfile.namaSekolah} oleh ${currentUser.namaLengkap}`
        );
        showSuccess(`Backup "${fileName}" berhasil disimpan di folder Arsip SIMS Nusantara.`);
        await loadDriveData();
      },
    });
  };

  const handleOpenRename = (file: DriveFileItem) => {
    setRenameTarget(file);
    setRenameValue(file.name);
  };

  const handleRenameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameTarget) return;
    const trimmed = renameValue.trim();
    if (!trimmed || trimmed === renameTarget.name) {
      setRenameTarget(null);
      return;
    }
    const target = renameTarget;
    setRenameTarget(null);

    setPendingConfirm({
      title: 'Konfirmasi Ubah Nama File',
      description: `Apakah Anda yakin ingin mengubah nama "${target.name}" menjadi "${trimmed}" di Google Drive?`,
      affectedItems: [`Sebelum: ${target.name}`, `Sesudah: ${trimmed}`],
      confirmLabel: 'Simpan Perubahan Nama',
      variant: 'warning',
      onConfirm: async () => {
        await updateDriveFileMetadata(target.id, { name: trimmed });
        showSuccess(`Nama file diperbarui menjadi "${trimmed}".`);
        await loadDriveData();
      },
    });
  };

  const handleToggleStar = (file: DriveFileItem) => {
    const nextStar = !file.starred;
    setPendingConfirm({
      title: nextStar ? 'Tandai Berbintang?' : 'Hapus Tanda Bintang?',
      description: nextStar
        ? `Tambahkan "${file.name}" ke daftar file berbintang di Google Drive?`
        : `Hapus tanda bintang dari "${file.name}" di Google Drive?`,
      affectedItems: [file.name],
      confirmLabel: nextStar ? 'Beri Bintang' : 'Hapus Bintang',
      variant: 'primary',
      onConfirm: async () => {
        await updateDriveFileMetadata(file.id, { starred: nextStar });
        showSuccess(
          nextStar
            ? `"${file.name}" ditandai berbintang.`
            : `Tanda bintang pada "${file.name}" dihapus.`
        );
        await loadDriveData();
      },
    });
  };

  const handleTrashFiles = (targets: DriveFileItem[]) => {
    if (targets.length === 0) return;
    setPendingConfirm({
      title: `Pindahkan ${targets.length} Item ke Sampah?`,
      description: `Item berikut akan dipindahkan ke folder Sampah (Trash) Google Drive Anda:`,
      affectedItems: targets.map((f) => f.name),
      confirmLabel: `Pindah ke Sampah (${targets.length})`,
      variant: 'warning',
      onConfirm: async () => {
        for (const item of targets) {
          await updateDriveFileMetadata(item.id, { trashed: true });
        }
        showSuccess(`${targets.length} item dipindahkan ke Sampah Google Drive.`);
        await loadDriveData();
      },
    });
  };

  const handleRestoreFiles = (targets: DriveFileItem[]) => {
    if (targets.length === 0) return;
    setPendingConfirm({
      title: `Pulihkan ${targets.length} Item dari Sampah?`,
      description: `Item berikut akan dipulihkan dari Sampah kembali ke Google Drive:`,
      affectedItems: targets.map((f) => f.name),
      confirmLabel: `Pulihkan (${targets.length})`,
      variant: 'primary',
      onConfirm: async () => {
        for (const item of targets) {
          await updateDriveFileMetadata(item.id, { trashed: false });
        }
        showSuccess(`${targets.length} item berhasil dipulihkan.`);
        await loadDriveData();
      },
    });
  };

  const handlePermanentDeleteFiles = (targets: DriveFileItem[]) => {
    if (targets.length === 0) return;
    setPendingConfirm({
      title: `Hapus Permanen ${targets.length} Item?`,
      description: `PERINGATAN: Tindakan ini akan menghapus ${targets.length} item secara permanen dari Google Drive dan tidak dapat dibatalkan.`,
      affectedItems: targets.map((f) => f.name),
      confirmLabel: `Hapus Permanen (${targets.length})`,
      variant: 'danger',
      onConfirm: async () => {
        for (const item of targets) {
          await deleteDriveFilePermanently(item.id);
        }
        showSuccess(`${targets.length} item dihapus permanen dari Google Drive.`);
        await loadDriveData();
      },
    });
  };

  const handleDownloadFile = async (file: DriveFileItem) => {
    setIsBusyAction(true);
    setErrorMsg(null);
    try {
      const blob = await downloadDriveFileBlob(file);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const isGoogleDoc = file.mimeType.startsWith('application/vnd.google-apps.');
      let ext = '';
      if (isGoogleDoc) {
        if (file.mimeType.includes('spreadsheet')) ext = '.xlsx';
        else if (file.mimeType.includes('document')) ext = '.docx';
        else if (file.mimeType.includes('presentation')) ext = '.pptx';
        else ext = '.pdf';
      }
      a.download = file.name.endsWith(ext) ? file.name : `${file.name}${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showSuccess(`Berhasil mengunduh "${file.name}".`);
    } catch (err: unknown) {
      if (!handleAuthError(err)) {
        setErrorMsg(err instanceof Error ? err.message : 'Gagal mengunduh file.');
      }
    } finally {
      setIsBusyAction(false);
    }
  };

  const handlePreviewFile = async (file: DriveFileItem) => {
    if (previewBlobUrl) {
      URL.revokeObjectURL(previewBlobUrl);
      setPreviewBlobUrl(null);
    }
    setPreviewText(null);
    setPreviewBackupData(null);
    setPreviewFile(file);
    setIsPreviewLoading(true);

    try {
      if (file.mimeType.startsWith('image/')) {
        const blob = await downloadDriveFileBlob(file);
        setPreviewBlobUrl(URL.createObjectURL(blob));
      } else if (
        file.mimeType === 'application/json' ||
        file.mimeType.startsWith('text/') ||
        file.name.endsWith('.json') ||
        file.name.endsWith('.txt') ||
        file.name.endsWith('.csv')
      ) {
        const txt = await fetchDriveFileText(file.id);
        setPreviewText(txt.slice(0, 12000));
        if (file.name.includes('SIMS_Nusantara_Backup') || file.name.endsWith('.json')) {
          try {
            const parsed = JSON.parse(txt) as SimsBackupPayload;
            if (parsed?.appName === 'SIMS Nusantara SD' && parsed?.data) {
              setPreviewBackupData(parsed);
            }
          } catch {
            // not a SIMS backup JSON
          }
        }
      }
    } catch (err: unknown) {
      if (!handleAuthError(err)) {
        setPreviewText(
          `Pratinjau langsung tidak tersedia: ${err instanceof Error ? err.message : 'Kesalahan jaringan'}`
        );
      }
    } finally {
      setIsPreviewLoading(false);
    }
  };

  const handleRestoreSimsBackup = (backup: SimsBackupPayload, mode: 'append' | 'replace') => {
    const studentCount = Array.isArray(backup.data?.students) ? backup.data.students.length : 0;
    const teacherCount = Array.isArray(backup.data?.teachers) ? backup.data.teachers.length : 0;

    setPendingConfirm({
      title:
        mode === 'replace'
          ? 'Timpa Data Siswa & Guru dari Backup Drive?'
          : 'Gabungkan Data Siswa & Guru dari Backup Drive?',
      description:
        mode === 'replace'
          ? 'Data siswa dan guru lokal akan digantikan oleh arsip dari Google Drive ini:'
          : 'Data siswa dan guru dari arsip Google Drive akan ditambahkan ke data yang sudah ada:',
      affectedItems: [
        `Sumber Sekolah: ${backup.schoolProfile?.namaSekolah || '-'}`,
        `Tanggal Backup: ${formatDateTime(backup.exportedAt)}`,
        `Data Siswa: ${studentCount} siswa`,
        `Data Guru: ${teacherCount} guru`,
      ],
      confirmLabel: mode === 'replace' ? 'Timpa & Pulihkan' : 'Tambahkan Data',
      variant: mode === 'replace' ? 'danger' : 'primary',
      onConfirm: async () => {
        let addedStudents = 0;
        let addedTeachers = 0;
        if (Array.isArray(backup.data?.students) && backup.data.students.length > 0) {
          addedStudents = importStudents(backup.data.students, mode);
        }
        if (Array.isArray(backup.data?.teachers) && backup.data.teachers.length > 0) {
          addedTeachers = importTeachers(backup.data.teachers, mode);
        }
        setPreviewFile(null);
        showSuccess(
          `Berhasil memulihkan ${addedStudents} data siswa dan ${addedTeachers} data guru dari Google Drive.`
        );
      },
    });
  };

  const executePendingConfirm = async () => {
    if (!pendingConfirm) return;
    setIsBusyAction(true);
    setErrorMsg(null);
    try {
      await pendingConfirm.onConfirm();
      setPendingConfirm(null);
    } catch (err: unknown) {
      setPendingConfirm(null);
      if (!handleAuthError(err)) {
        setErrorMsg(err instanceof Error ? err.message : 'Operasi gagal dijalankan.');
      }
    } finally {
      setIsBusyAction(false);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectedFiles = files.filter((f) => selectedIds.includes(f.id));

  const getFileIcon = (mimeType: string) => {
    if (mimeType === 'application/vnd.google-apps.folder') {
      return <Folder className="w-5 h-5 text-amber-500 fill-amber-100" />;
    }
    if (mimeType.startsWith('image/')) {
      return <ImageIcon className="w-5 h-5 text-emerald-600" />;
    }
    if (
      mimeType.includes('spreadsheet') ||
      mimeType.includes('excel') ||
      mimeType.includes('csv')
    ) {
      return <FileSpreadsheet className="w-5 h-5 text-green-600" />;
    }
    if (
      mimeType.includes('document') ||
      mimeType === 'application/pdf' ||
      mimeType.includes('text/') ||
      mimeType === 'application/json'
    ) {
      return <FileText className="w-5 h-5 text-blue-600" />;
    }
    return <FileIcon className="w-5 h-5 text-slate-500" />;
  };

  const quotaUsage = Number(aboutInfo?.storageQuota?.usage || 0);
  const quotaLimit = Number(aboutInfo?.storageQuota?.limit || 0);
  const quotaPercent = quotaLimit > 0 ? Math.min(100, Math.round((quotaUsage / quotaLimit) * 100)) : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 mb-1">
            <HardDrive className="w-4 h-4" />
            PENYIMPANAN CLOUD TERPADU SEKOLAH
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Google Drive Sekolah & Arsip Cloud
          </h1>
          <p className="text-xs text-slate-500">
            Kelola berkas sekolah, perangkat ajar, foto dokumentasi, serta cadangkan data SIMS Nusantara langsung ke Google Drive.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAppsScriptModal(true)}
            className="px-3.5 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <FileCode2 className="w-3.5 h-3.5 text-indigo-600" />
            Google Apps Script (Code.gs)
          </button>

          {!needsAuth && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                onChange={handleFilePickerChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isBusyAction}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
              >
                <Upload className="w-3.5 h-3.5" />
                Unggah File
              </button>
              <button
                type="button"
                onClick={() => {
                  setNewFolderName('');
                  setShowNewFolderModal(true);
                }}
                disabled={isBusyAction}
                className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
              >
                <FolderPlus className="w-3.5 h-3.5 text-amber-600" />
                Folder Baru
              </button>
              <button
                type="button"
                onClick={handleTriggerSimsBackup}
                disabled={isBusyAction}
                className="px-3.5 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
              >
                <CloudUpload className="w-3.5 h-3.5 text-emerald-600" />
                Backup Data SIMS
              </button>
            </>
          )}
        </div>
      </div>

      {/* Banners */}
      {statusBanner && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl px-4 py-3 text-xs font-medium flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{statusBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="text-emerald-600 hover:text-emerald-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-3 text-xs font-medium flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="text-rose-600 hover:text-rose-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Auth Gate */}
      {needsAuth ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 md:p-12 shadow-xs text-center max-w-2xl mx-auto">
          <div className="w-16 h-16 rounded-2xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center mx-auto mb-5">
            <HardDrive className="w-8 h-8" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 mb-2">
            Hubungkan Akun Google Drive Sekolah
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed max-w-lg mx-auto mb-6">
            Masuk dengan akun Google untuk menelusuri folder, mengunggah dokumen dan foto kegiatan, serta mencadangkan arsip SIMS Nusantara ({schoolProfile.namaSekolah}) ke Google Drive atas izin Anda.
          </p>

          <div className="flex flex-col items-center gap-4">
            <GoogleSignInButton
              onClick={handleGoogleLogin}
              disabled={isLoggingIn}
              label={isLoggingIn ? 'Menghubungkan...' : 'Sign in with Google'}
            />

            <div className="flex items-center gap-2 text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                Token akses disimpan hanya di memori sesi browser dan setiap perubahan berkas meminta konfirmasi Anda terlebih dahulu.
              </span>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Account & Storage Quota Bar */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {aboutInfo?.user?.photoLink || driveUser?.photoURL ? (
                <img
                  src={aboutInfo?.user?.photoLink || driveUser?.photoURL || ''}
                  alt={aboutInfo?.user?.displayName || 'Google User'}
                  className="w-10 h-10 rounded-full border border-slate-200 object-cover"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-blue-600 text-white font-bold text-sm flex items-center justify-center">
                  {(aboutInfo?.user?.displayName || driveUser?.displayName || 'G').charAt(0).toUpperCase()}
                </div>
              )}
              <div>
                <p className="text-sm font-bold text-slate-900">
                  {aboutInfo?.user?.displayName || driveUser?.displayName || 'Akun Google Drive'}
                </p>
                <p className="text-xs text-slate-500">
                  {aboutInfo?.user?.emailAddress || driveUser?.email || 'Terhubung ke Google Drive'}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              {aboutInfo?.storageQuota && (
                <div className="min-w-[210px]">
                  <div className="flex items-center justify-between text-[11px] text-slate-600 mb-1">
                    <span className="font-semibold">Penyimpanan Drive</span>
                    <span className="font-mono">
                      {formatBytes(aboutInfo.storageQuota.usage)}
                      {quotaLimit > 0 ? ` / ${formatBytes(aboutInfo.storageQuota.limit)}` : ''}
                    </span>
                  </div>
                  <progress
                    value={quotaLimit > 0 ? quotaPercent : 20}
                    max={100}
                    className="w-full h-2 rounded-full overflow-hidden accent-blue-600 bg-slate-100 [&::-webkit-progress-bar]:bg-slate-100 [&::-webkit-progress-value]:bg-blue-600 [&::-moz-progress-bar]:bg-blue-600"
                  />
                </div>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void loadDriveData()}
                  disabled={isLoading}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                  Muat Ulang
                </button>
                <button
                  type="button"
                  onClick={handleGoogleLogout}
                  className="px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Putuskan Akun
                </button>
              </div>
            </div>
          </div>

          {/* Filter Tabs + Search + View Switch */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: 'Semua File' },
                    { id: 'folders', label: 'Folder' },
                    { id: 'documents', label: 'Dokumen & PDF' },
                    { id: 'media', label: 'Foto & Video' },
                    { id: 'starred', label: 'Berbintang' },
                    { id: 'sims_backups', label: 'Backup SIMS' },
                    { id: 'trash', label: 'Sampah' },
                    { id: 'activity', label: 'Aktivitas Terbaru' },
                  ] as Array<{ id: FilterTab; label: string }>
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilterTab(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      filterTab === tab.id
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                {filterTab !== 'activity' && (
                  <form onSubmit={handleSearchSubmit} className="relative flex-1 sm:w-64">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      placeholder="Cari nama berkas di Drive..."
                      className="w-full pl-8 pr-8 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    {activeSearch && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchInput('');
                          setActiveSearch('');
                        }}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </form>
                )}

                <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden shrink-0">
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    className={`p-1.5 ${
                      viewMode === 'list' ? 'bg-slate-900 text-white' : 'bg-white text-slate-500 hover:bg-slate-50'
                    }`}
                    title="Tampilan Daftar"
                  >
                    <List className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    className={`p-1.5 ${
                      viewMode === 'grid' ? 'bg-slate-900 text-white' : 'bg-white text-slate-500 hover:bg-slate-50'
                    }`}
                    title="Tampilan Grid"
                  >
                    <Grid className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Breadcrumbs */}
            {(filterTab === 'all' || filterTab === 'folders') && !activeSearch && (
              <div className="flex flex-wrap items-center gap-1 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                {breadcrumbs.map((crumb, idx) => {
                  const isLast = idx === breadcrumbs.length - 1;
                  return (
                    <React.Fragment key={crumb.id}>
                      {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-slate-400" />}
                      <button
                        type="button"
                        onClick={() => handleBreadcrumbClick(idx)}
                        className={`flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-slate-200/70 transition-colors ${
                          isLast ? 'font-bold text-slate-900' : 'text-slate-600'
                        }`}
                      >
                        {idx === 0 && <Home className="w-3.5 h-3.5 text-blue-600" />}
                        <span>{crumb.name}</span>
                      </button>
                    </React.Fragment>
                  );
                })}
              </div>
            )}

            {/* Bulk Selection Action Bar */}
            {selectedIds.length > 0 && filterTab !== 'activity' && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-bold text-blue-900">
                  {selectedIds.length} item dipilih
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {filterTab === 'trash' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleRestoreFiles(selectedFiles)}
                        className="px-3 py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Pulihkan
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePermanentDeleteFiles(selectedFiles)}
                        className="px-3 py-1.5 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-lg flex items-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Hapus Permanen
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleTrashFiles(selectedFiles)}
                      className="px-3 py-1.5 text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white rounded-lg flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Pindah ke Sampah
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    className="px-3 py-1.5 text-xs font-semibold bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-lg cursor-pointer"
                  >
                    Batal Pilih
                  </button>
                </div>
              </div>
            )}

            {/* Main Content Area */}
            {isLoading ? (
              <div className="py-16 text-center text-xs text-slate-500">
                <RefreshCw className="w-6 h-6 text-blue-600 animate-spin mx-auto mb-2" />
                Memuat data dari Google Drive...
              </div>
            ) : filterTab === 'activity' ? (
              activities.length === 0 ? (
                <div className="py-14 text-center text-xs text-slate-500">
                  <Clock className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  Belum ada log aktivitas terbaru yang tersedia untuk akun ini.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                  {activities.map((act, idx) => (
                    <div key={idx} className="p-3.5 flex items-center justify-between gap-4 hover:bg-slate-50">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                          <Clock className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 truncate">
                            {act.actors.join(', ')} · {act.primaryAction}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            Target: {act.targets.join(', ')}
                          </p>
                        </div>
                      </div>
                      <span className="text-[11px] text-slate-400 font-mono shrink-0">
                        {formatDateTime(act.timestamp)}
                      </span>
                    </div>
                  ))}
                </div>
              )
            ) : files.length === 0 ? (
              <div className="py-14 text-center text-xs text-slate-500">
                <Folder className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                {activeSearch
                  ? `Tidak ditemukan berkas yang cocok dengan "${activeSearch}".`
                  : 'Folder ini masih kosong.'}
              </div>
            ) : viewMode === 'grid' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                {files.map((file) => {
                  const isFolder = file.mimeType === 'application/vnd.google-apps.folder';
                  const isSelected = selectedIds.includes(file.id);
                  return (
                    <div
                      key={file.id}
                      className={`border rounded-xl p-3.5 bg-white transition-all flex flex-col justify-between gap-3 ${
                        isSelected ? 'border-blue-500 ring-1 ring-blue-500 bg-blue-50/20' : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => (isFolder ? handleOpenFolder(file) : void handlePreviewFile(file))}
                          className="flex items-start gap-2.5 text-left min-w-0 flex-1 cursor-pointer"
                        >
                          <div className="p-2 rounded-lg bg-slate-50 border border-slate-100 shrink-0">
                            {getFileIcon(file.mimeType)}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 truncate" title={file.name}>
                              {file.name}
                            </p>
                            <p className="text-[10px] text-slate-400 mt-0.5">
                              {isFolder ? 'Folder' : formatBytes(file.size)} · {formatDateTime(file.modifiedTime)}
                            </p>
                          </div>
                        </button>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelect(file.id)}
                          aria-label={`Pilih ${file.name}`}
                          className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 mt-1 cursor-pointer"
                        />
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                        <div className="flex items-center gap-1">
                          {!isFolder && (
                            <button
                              type="button"
                              onClick={() => void handlePreviewFile(file)}
                              className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-md"
                              title="Pratinjau"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {!isFolder && (
                            <button
                              type="button"
                              onClick={() => void handleDownloadFile(file)}
                              className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-md"
                              title="Unduh"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleOpenRename(file)}
                            className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-md"
                            title="Ganti Nama"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleStar(file)}
                            className={`p-1.5 rounded-md ${
                              file.starred
                                ? 'text-amber-500 bg-amber-50'
                                : 'text-slate-400 hover:text-amber-500 hover:bg-amber-50'
                            }`}
                            title={file.starred ? 'Hapus Bintang' : 'Beri Bintang'}
                          >
                            <Star className={`w-3.5 h-3.5 ${file.starred ? 'fill-amber-400' : ''}`} />
                          </button>
                        </div>

                        <div className="flex items-center gap-1">
                          {file.webViewLink && (
                            <a
                              href={file.webViewLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-md"
                              title="Buka di Google Drive"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                          {filterTab === 'trash' ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleRestoreFiles([file])}
                                className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-md"
                                title="Pulihkan"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handlePermanentDeleteFiles([file])}
                                className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md"
                                title="Hapus Permanen"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleTrashFiles([file])}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md"
                              title="Pindah ke Sampah"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      <th className="p-3 w-8">
                        <input
                          type="checkbox"
                          checked={files.length > 0 && selectedIds.length === files.length}
                          onChange={(e) =>
                            setSelectedIds(e.target.checked ? files.map((f) => f.id) : [])
                          }
                          aria-label="Pilih semua berkas"
                          className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                        />
                      </th>
                      <th className="p-3">Nama Berkas</th>
                      <th className="p-3 hidden md:table-cell">Ukuran</th>
                      <th className="p-3 hidden sm:table-cell">Diubah</th>
                      <th className="p-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {files.map((file) => {
                      const isFolder = file.mimeType === 'application/vnd.google-apps.folder';
                      const isSelected = selectedIds.includes(file.id);
                      return (
                        <tr
                          key={file.id}
                          className={`hover:bg-slate-50 transition-colors ${
                            isSelected ? 'bg-blue-50/40' : ''
                          }`}
                        >
                          <td className="p-3">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelect(file.id)}
                              aria-label={`Pilih ${file.name}`}
                              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                            />
                          </td>
                          <td className="p-3">
                            <button
                              type="button"
                              onClick={() =>
                                isFolder ? handleOpenFolder(file) : void handlePreviewFile(file)
                              }
                              className="flex items-center gap-2.5 text-left font-semibold text-slate-900 hover:text-blue-700 cursor-pointer"
                            >
                              {getFileIcon(file.mimeType)}
                              <span className="truncate max-w-[260px] sm:max-w-[380px]">
                                {file.name}
                              </span>
                            </button>
                          </td>
                          <td className="p-3 text-slate-500 font-mono hidden md:table-cell">
                            {isFolder ? '-' : formatBytes(file.size)}
                          </td>
                          <td className="p-3 text-slate-500 hidden sm:table-cell">
                            {formatDateTime(file.modifiedTime)}
                          </td>
                          <td className="p-3">
                            <div className="flex items-center justify-end gap-1">
                              {!isFolder && (
                                <button
                                  type="button"
                                  onClick={() => void handlePreviewFile(file)}
                                  className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-md"
                                  title="Pratinjau"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {!isFolder && (
                                <button
                                  type="button"
                                  onClick={() => void handleDownloadFile(file)}
                                  className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-md"
                                  title="Unduh"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleOpenRename(file)}
                                className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-md"
                                title="Ganti Nama"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleStar(file)}
                                className={`p-1.5 rounded-md ${
                                  file.starred
                                    ? 'text-amber-500 bg-amber-50'
                                    : 'text-slate-400 hover:text-amber-500 hover:bg-amber-50'
                                }`}
                                title={file.starred ? 'Hapus Bintang' : 'Beri Bintang'}
                              >
                                <Star className={`w-3.5 h-3.5 ${file.starred ? 'fill-amber-400' : ''}`} />
                              </button>
                              {file.webViewLink && (
                                <a
                                  href={file.webViewLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-md"
                                  title="Buka di Google Drive"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              )}
                              {filterTab === 'trash' ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleRestoreFiles([file])}
                                    className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-md"
                                    title="Pulihkan"
                                  >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handlePermanentDeleteFiles([file])}
                                    className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md"
                                    title="Hapus Permanen"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleTrashFiles([file])}
                                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md"
                                  title="Pindah ke Sampah"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* Modal: New Folder */}
      {showNewFolderModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleCreateFolderSubmit}
            className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <FolderPlus className="w-5 h-5 text-amber-500" />
                Buat Folder Google Drive
              </h3>
              <button
                type="button"
                onClick={() => setShowNewFolderModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nama Folder Baru
              </label>
              <input
                type="text"
                required
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Contoh: Arsip Soal UTS Semester 1"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewFolderModal(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
              >
                Lanjutkan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Rename File */}
      {renameTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleRenameSubmit}
            className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-amber-600" />
                Ganti Nama Item
              </h3>
              <button
                type="button"
                onClick={() => setRenameTarget(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nama Baru
              </label>
              <input
                type="text"
                required
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRenameTarget(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-lg"
              >
                Lanjutkan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Preview File / Restore Backup */}
      {previewFile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                {getFileIcon(previewFile.mimeType)}
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 truncate">
                    {previewFile.name}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {formatBytes(previewFile.size)} · Diubah {formatDateTime(previewFile.modifiedTime)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewFile(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 space-y-4">
              {isPreviewLoading ? (
                <div className="py-12 text-center text-xs text-slate-500">
                  <RefreshCw className="w-6 h-6 text-blue-600 animate-spin mx-auto mb-2" />
                  Memuat pratinjau berkas...
                </div>
              ) : previewBackupData ? (
                <div className="space-y-4">
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-2">
                    <div className="flex items-center gap-2 text-emerald-800 font-bold text-xs">
                      <ArchiveRestore className="w-4 h-4" />
                      Arsip Backup SIMS Nusantara Terdeteksi
                    </div>
                    <p className="text-xs text-emerald-700">
                      Sekolah: <strong>{previewBackupData.schoolProfile?.namaSekolah || '-'}</strong> · Diekspor oleh {previewBackupData.exportedBy || '-'} pada {formatDateTime(previewBackupData.exportedAt)}
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 text-xs">
                      <div className="bg-white rounded-lg p-2.5 border border-emerald-100">
                        <p className="text-[10px] text-slate-500">Siswa</p>
                        <p className="font-bold text-slate-900">{previewBackupData.counts?.students ?? 0}</p>
                      </div>
                      <div className="bg-white rounded-lg p-2.5 border border-emerald-100">
                        <p className="text-[10px] text-slate-500">Guru & Staf</p>
                        <p className="font-bold text-slate-900">{previewBackupData.counts?.teachers ?? 0}</p>
                      </div>
                      <div className="bg-white rounded-lg p-2.5 border border-emerald-100">
                        <p className="text-[10px] text-slate-500">Perangkat Ajar</p>
                        <p className="font-bold text-slate-900">{previewBackupData.counts?.curriculumDocs ?? 0}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => handleRestoreSimsBackup(previewBackupData, 'append')}
                        className="px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
                      >
                        Tambahkan Data Siswa & Guru ke SIMS
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRestoreSimsBackup(previewBackupData, 'replace')}
                        className="px-3.5 py-2 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg cursor-pointer"
                      >
                        Timpa Data Siswa & Guru Lokal
                      </button>
                    </div>
                  </div>
                </div>
              ) : previewBlobUrl ? (
                <div className="flex justify-center bg-slate-100 rounded-xl p-3">
                  <img
                    src={previewBlobUrl}
                    alt={previewFile.name}
                    className="max-h-[55vh] rounded-lg object-contain"
                  />
                </div>
              ) : previewText !== null ? (
                <pre className="bg-slate-900 text-slate-100 rounded-xl p-4 text-[11px] font-mono overflow-x-auto max-h-[50vh]">
                  {previewText}
                </pre>
              ) : (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 text-center space-y-3">
                  <p className="text-xs text-slate-600">
                    Pratinjau langsung tidak tersedia untuk tipe berkas ini ({previewFile.mimeType}). Anda dapat mengunduhnya atau membukanya langsung di Google Drive.
                  </p>
                </div>
              )}
            </div>

            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleDownloadFile(previewFile)}
                  className="px-3.5 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Unduh File
                </button>
                {previewFile.webViewLink && (
                  <a
                    href={previewFile.webViewLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Buka di Google Drive
                  </a>
                )}
              </div>
              <button
                type="button"
                onClick={() => setPreviewFile(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200 rounded-lg"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mandatory Explicit Confirmation Modal for Mutations & Deletions */}
      {pendingConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  pendingConfirm.variant === 'danger'
                    ? 'bg-rose-100 text-rose-600'
                    : pendingConfirm.variant === 'warning'
                    ? 'bg-amber-100 text-amber-600'
                    : 'bg-blue-100 text-blue-600'
                }`}
              >
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {pendingConfirm.title}
                </h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  {pendingConfirm.description}
                </p>
              </div>
            </div>

            {pendingConfirm.affectedItems && pendingConfirm.affectedItems.length > 0 && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 max-h-40 overflow-y-auto">
                <ul className="space-y-1 text-xs text-slate-700">
                  {pendingConfirm.affectedItems.map((item, idx) => (
                    <li key={idx} className="truncate font-medium">
                      • {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isBusyAction}
                onClick={() => {
                  setPendingConfirm(null);
                  if (pendingUploadFiles.length > 0) setPendingUploadFiles([]);
                }}
                className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isBusyAction}
                onClick={() => void executePendingConfirm()}
                className={`px-4 py-2 text-xs font-bold text-white rounded-lg flex items-center gap-1.5 cursor-pointer disabled:opacity-60 ${
                  pendingConfirm.variant === 'danger'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : pendingConfirm.variant === 'warning'
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                {isBusyAction && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                {pendingConfirm.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Google Apps Script (Code.gs) Connector Modal */}
      <GoogleAppsScriptModal
        isOpen={showAppsScriptModal}
        onClose={() => setShowAppsScriptModal(false)}
      />
    </div>
  );
};
