import React, { useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { 
  LayoutDashboard, 
  Users, 
  GraduationCap, 
  CalendarCheck, 
  ClipboardList, 
  Mail, 
  Calendar, 
  Camera, 
  Award, 
  Building2, 
  UserCog, 
  Sparkles,
  LogOut,
  User,
  HardDrive,
  ClipboardCheck,
  Download,
  Upload,
  AlertTriangle,
  CheckCircle2,
  X,
  History,
  ShieldAlert,
  RefreshCw
} from 'lucide-react';

import { SchoolLogo } from '../common/SchoolLogo';
import { getActiveTabStyle, getContrastingBadgeStyle, getContrastTextColor } from '../../utils/themeHelper';
import { canAccessTab, isKepalaOrSuperAdmin } from '../../utils/accessControl';
import {
  EmergencyLocalBackup,
  SimsSharedSnapshotData,
  SnapshotHistoryItem,
  fetchSnapshotHistory,
  getEmergencyLocalBackup,
  restoreSnapshotFromHistory,
} from '../../services/stateSyncService';
import { AdmUjianState } from '../../types/exam';

interface SidebarProps {
  onOpenThemeModal?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ onOpenThemeModal }) => {
  const {
    activeTab,
    setActiveTab,
    currentUser,
    schoolProfile,
    themeConfig,
    logout,
    getFullBackupSnapshot,
    restoreFullBackupSnapshot,
  } = useApp();

  const isSiswa = currentUser.role === 'siswa';
  const isOrangTua = currentUser.role === 'orang_tua';
  const canManageBackup = isKepalaOrSuperAdmin(currentUser) || currentUser.role === 'guru';

  const restoreInputRef = useRef<HTMLInputElement>(null);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);
  const [pendingRestore, setPendingRestore] = useState<{
    fileName: string;
    summary: string[];
    payload: Partial<SimsSharedSnapshotData>;
  } | null>(null);
  const [showRecoveryModal, setShowRecoveryModal] = useState(false);
  const [emergencyBackup, setEmergencyBackup] = useState<EmergencyLocalBackup | null>(null);
  const [serverHistory, setServerHistory] = useState<SnapshotHistoryItem[]>([]);
  const [loadingRecovery, setLoadingRecovery] = useState(false);
  const [restoringRecoveryId, setRestoringRecoveryId] = useState<string | null>(null);
  const [recoveryError, setRecoveryError] = useState<string | null>(null);

  const openRecoveryModal = async () => {
    setShowRecoveryModal(true);
    setRecoveryError(null);
    setEmergencyBackup(getEmergencyLocalBackup());
    setLoadingRecovery(true);
    try {
      const items = await fetchSnapshotHistory();
      setServerHistory(items);
    } catch {
      setRecoveryError('Gagal memuat riwayat snapshot server.');
    } finally {
      setLoadingRecovery(false);
    }
  };

  const handleRestoreEmergencyLocal = async () => {
    if (!emergencyBackup) return;
    setRestoringRecoveryId('emergency-local');
    setRecoveryError(null);
    try {
      await restoreFullBackupSnapshot(emergencyBackup.data);
      setShowRecoveryModal(false);
      setBackupNotice('Cadangan darurat browser berhasil dipulihkan.');
      setTimeout(() => setBackupNotice(null), 4000);
    } catch {
      setRecoveryError('Gagal memulihkan cadangan darurat browser.');
    } finally {
      setRestoringRecoveryId(null);
    }
  };

  const handleRestoreServerHistory = async (item: SnapshotHistoryItem) => {
    setRestoringRecoveryId(item.id);
    setRecoveryError(null);
    try {
      const res = await restoreSnapshotFromHistory(item.id);
      if (res?.data) {
        await restoreFullBackupSnapshot(res.data);
        setShowRecoveryModal(false);
        setBackupNotice(`Snapshot ${item.namaSekolah} berhasil dipulihkan.`);
        setTimeout(() => setBackupNotice(null), 4000);
      } else {
        setRecoveryError('Data snapshot tidak lengkap.');
      }
    } catch {
      setRecoveryError('Gagal memulihkan snapshot dari riwayat server.');
    } finally {
      setRestoringRecoveryId(null);
    }
  };

  const handleFullBackupDownload = () => {
    try {
      const snapshot = getFullBackupSnapshot();
      const backupFile = {
        appName: 'SIMS Nusantara SD - Full Backup',
        version: 1,
        exportedAt: new Date().toISOString(),
        exportedBy: currentUser.namaLengkap,
        data: snapshot,
      };
      const blob = new Blob([JSON.stringify(backupFile, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const dateStr = new Date().toISOString().split('T')[0];
      a.href = url;
      a.download = `SIMS_Nusantara_FullBackup_${schoolProfile.npsn || 'SD'}_${dateStr}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setBackupError(null);
      setBackupNotice('Cadangan seluruh data berhasil diunduh.');
      setTimeout(() => setBackupNotice(null), 3500);
    } catch {
      setBackupError('Gagal membuat file cadangan data.');
      setTimeout(() => setBackupError(null), 3500);
    }
  };

  const handleRestoreFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (restoreInputRef.current) restoreInputRef.current.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '')) as Record<string, unknown>;

        // Case 1: Full SIMS Backup wrapper { data: { ... } }
        const rawCandidate =
          parsed?.data && typeof parsed.data === 'object' && !Array.isArray(parsed.data)
            ? (parsed.data as Partial<SimsSharedSnapshotData>)
            : (parsed as Partial<SimsSharedSnapshotData>);

        // Case 2: Single ADM Ujian Backup JSON { settings, participants, rooms }
        if (
          !rawCandidate.schoolProfile &&
          !Array.isArray(rawCandidate.students) &&
          parsed?.settings &&
          Array.isArray(parsed?.participants)
        ) {
          const admData = parsed as unknown as AdmUjianState;
          setPendingRestore({
            fileName: file.name,
            summary: [
              `Backup ADM Ujian (${admData.settings.namaUjian})`,
              `Peserta Ujian: ${admData.participants.length} siswa`,
              `Ruang Ujian: ${admData.rooms?.length || 0} ruang`,
            ],
            payload: { admUjian: admData },
          });
          return;
        }

        const hasValidSimKeys = Boolean(
          rawCandidate.schoolProfile ||
            Array.isArray(rawCandidate.students) ||
            Array.isArray(rawCandidate.teachers) ||
            Array.isArray(rawCandidate.curriculumDocs) ||
            rawCandidate.admUjian
        );

        if (!hasValidSimKeys) {
          setBackupError('Format file backup JSON tidak dikenali.');
          setTimeout(() => setBackupError(null), 4000);
          return;
        }

        const summary: string[] = [];
        if (rawCandidate.schoolProfile?.namaSekolah) {
          summary.push(`Sekolah: ${rawCandidate.schoolProfile.namaSekolah}`);
        }
        if (Array.isArray(rawCandidate.students)) {
          summary.push(`Data Siswa: ${rawCandidate.students.length} siswa`);
        }
        if (Array.isArray(rawCandidate.teachers)) {
          summary.push(`Data Guru & Staf: ${rawCandidate.teachers.length} pegawai`);
        }
        if (Array.isArray(rawCandidate.curriculumDocs)) {
          summary.push(`Perangkat Ajar & Soal: ${rawCandidate.curriculumDocs.length} dokumen`);
        }
        if (Array.isArray(rawCandidate.letters)) {
          summary.push(`Agenda Persuratan: ${rawCandidate.letters.length} surat`);
        }
        if (rawCandidate.admUjian?.participants) {
          summary.push(`ADM Ujian: ${rawCandidate.admUjian.participants.length} peserta`);
        }

        setPendingRestore({
          fileName: file.name,
          summary,
          payload: rawCandidate,
        });
      } catch {
        setBackupError('Gagal membaca file backup JSON.');
        setTimeout(() => setBackupError(null), 4000);
      }
    };
    reader.readAsText(file);
  };

  interface NavItem {
    id: string;
    label: string;
    icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
    show: boolean;
    badge?: string;
  }

  interface NavGroup {
    group: string;
    items: NavItem[];
  }

  const navItems: NavGroup[] = [
    {
      group: 'Utama',
      items: [
        { id: 'dashboard', label: 'Dashboard Statistik', icon: LayoutDashboard, show: canAccessTab(currentUser, 'dashboard') },
        { 
          id: 'buku_induk', 
          label: isSiswa ? 'Buku Induk (Data Pribadi)' : isOrangTua ? 'Data Buku Induk Siswa' : 'Buku Induk Siswa (SD)', 
          icon: Users, 
          show: canAccessTab(currentUser, 'buku_induk') 
        },
        { id: 'guru', label: 'Data Guru & Staf', icon: GraduationCap, show: canAccessTab(currentUser, 'guru') }
      ]
    },
    {
      group: 'Kurikulum & Smart AI',
      items: [
        { 
          id: 'perangkat_ajar', 
          label: 'Perangkat Ajar & Soal AI', 
          icon: Sparkles, 
          show: canAccessTab(currentUser, 'perangkat_ajar'),
          badge: 'Smart AI'
        },
        {
          id: 'adm_ujian',
          label: 'ADM Ujian',
          icon: ClipboardCheck,
          show: canAccessTab(currentUser, 'adm_ujian'),
          badge: 'Cetak'
        }
      ]
    },
    {
      group: 'Operasional Harian',
      items: [
        { 
          id: 'absen', 
          label: isOrangTua ? 'Pantau Absensi Anak' : isSiswa ? 'Riwayat Absensi Saya' : 'Absen Harian Siswa (1-6)', 
          icon: CalendarCheck, 
          show: canAccessTab(currentUser, 'absen') 
        },
        { 
          id: 'piket', 
          label: 'Jurnal Piket Sekolah', 
          icon: ClipboardList, 
          show: canAccessTab(currentUser, 'piket') 
        },
        { 
          id: 'agenda', 
          label: 'Agenda Kegiatan', 
          icon: Calendar, 
          show: canAccessTab(currentUser, 'agenda') 
        }
      ]
    },
    {
      group: 'Administrasi & Publikasi',
      items: [
        { 
          id: 'surat', 
          label: isOrangTua ? 'Surat Edaran Sekolah' : 'Buku Agenda Persuratan', 
          icon: Mail, 
          show: canAccessTab(currentUser, 'surat') 
        },
        { 
          id: 'dokumentasi', 
          label: 'Dokumentasi & Medsos', 
          icon: Camera, 
          show: canAccessTab(currentUser, 'dokumentasi') 
        },
        { 
          id: 'google_drive', 
          label: 'Google Drive Sekolah', 
          icon: HardDrive, 
          show: canAccessTab(currentUser, 'google_drive'),
          badge: 'Cloud'
        }
      ]
    },
    {
      group: 'Akademik & Pengaturan',
      items: [
        { 
          id: 'akademik', 
          label: isSiswa ? 'Nilai & E-Raport Saya' : isOrangTua ? 'Progres Akademik Anak' : 'Progres Nilai & Raport', 
          icon: Award, 
          show: canAccessTab(currentUser, 'akademik') 
        },
        { 
          id: 'sekolah', 
          label: 'Profil Sekolah & Logo', 
          icon: Building2, 
          show: canAccessTab(currentUser, 'sekolah') 
        },
        { 
          id: 'pengguna', 
          label: 'Akun & Edit Super Admin', 
          icon: UserCog, 
          show: canAccessTab(currentUser, 'pengguna') 
        }
      ]
    }
  ];

  return (
    <aside className="no-print w-64 bg-slate-900 text-slate-300 flex flex-col shrink-0 min-h-[calc(100vh-65px)] border-r border-slate-800">
      <div className="p-4 border-b border-slate-800 flex items-center gap-3">
        <SchoolLogo className="w-11 h-11 shrink-0 drop-shadow-md" />
        <div className="min-w-0">
          <p className="text-xs font-bold text-white truncate leading-tight">{schoolProfile.namaSekolah}</p>
          <p className="text-[10px] text-emerald-400 font-medium leading-tight">Jenjang Sekolah Dasar (SD)</p>
          <p className="text-[10px] text-slate-400 font-mono mt-0.5">NPSN: {schoolProfile.npsn}</p>
        </div>
      </div>

      <div className="px-4 py-2 bg-slate-950/60 border-b border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400 font-mono">
        <span>TA {schoolProfile.tahunAjaranAktif}</span>
        <span className="text-emerald-400">Sem. {schoolProfile.semesterAktif}</span>
      </div>

      <div className="flex-1 overflow-y-auto py-3 px-3 space-y-5">
        {navItems.map((group, idx) => {
          const visibleItems = group.items.filter(item => item.show);
          if (visibleItems.length === 0) return null;

          return (
            <div key={idx}>
              <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                {group.group}
              </p>
              <div className="space-y-1">
                {visibleItems.map(item => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;

                  const textColor = getContrastTextColor(themeConfig.primaryColor);
                  const activeStyle = isActive ? getActiveTabStyle(themeConfig.primaryColor) : undefined;
                  const badgeStyle = isActive ? getContrastingBadgeStyle(themeConfig.primaryColor) : undefined;

                  return (
                    <button
                      key={item.id}
                      onClick={() => setActiveTab(item.id)}
                      style={activeStyle}
                      className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all text-left border ${
                        isActive
                          ? 'font-bold shadow-xs'
                          : 'border-transparent text-slate-300 hover:text-white hover:bg-slate-800/80'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <Icon 
                          className="w-4 h-4 shrink-0 transition-colors" 
                          style={isActive ? { color: textColor } : { color: '#94a3b8' }}
                        />
                        <span className="truncate">{item.label}</span>
                      </div>
                      {item.badge && (
                        <span 
                          style={badgeStyle}
                          className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase border shadow-2xs ${
                            !isActive ? 'bg-amber-400 text-slate-950 border-amber-300' : ''
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* User profile & Logout button at bottom of sidebar */}
      <div className="p-3 border-t border-slate-800 bg-slate-950/60 space-y-2">
        <div className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-900 border border-slate-800">
          <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center font-bold text-xs text-white shrink-0 overflow-hidden">
            {currentUser.avatar ? (
              <img src={currentUser.avatar} alt={currentUser.namaLengkap} className="w-full h-full object-cover" />
            ) : (
              <User className="w-4 h-4 text-slate-300" />
            )}
          </div>
          <div className="overflow-hidden flex-1 min-w-0">
            <p className="text-xs font-bold text-white truncate">{currentUser.namaLengkap}</p>
            <p className="text-[10px] text-slate-400 truncate capitalize">{currentUser.role.replace('_', ' ')}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 hover:text-rose-300 border border-rose-500/30 transition-colors shrink-0 cursor-pointer"
            title="Keluar / Logout"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Theme Customizer Quick Launcher */}
        <button
          type="button"
          onClick={onOpenThemeModal}
          className="w-full flex items-center justify-between p-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-white text-xs font-medium border border-slate-700/60 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <div 
              className="w-3.5 h-3.5 rounded-full border border-white/40 shadow-xs" 
              style={{ backgroundColor: themeConfig.primaryColor }}
            />
            <span className="text-[11px]">Tema & Warna</span>
          </div>
          <span className="text-[10px] text-slate-400 font-mono">Ubah</span>
        </button>

        {/* Menu Tombol Backup & Restore Paling Bawah */}
        {canManageBackup && (
          <div className="pt-2 border-t border-slate-800/90 space-y-1.5">
            <p className="px-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Cadangan Data Aplikasi
            </p>
            <input
              ref={restoreInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleRestoreFileSelected}
              className="hidden"
            />
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={handleFullBackupDownload}
                className="py-2 px-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-sky-300 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                title="Unduh cadangan lengkap seluruh data aplikasi (.json)"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>Backup</span>
              </button>
              <button
                type="button"
                onClick={() => restoreInputRef.current?.click()}
                className="py-2 px-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-emerald-300 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                title="Pulihkan seluruh data dari file backup (.json)"
              >
                <Upload className="w-3.5 h-3.5 shrink-0" />
                <span>Restore</span>
              </button>
            </div>
            <button
              type="button"
              onClick={openRecoveryModal}
              className="w-full py-1.5 px-2.5 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-amber-500/30 text-amber-300 text-[10px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              title="Cek cadangan darurat browser & riwayat snapshot server"
            >
              <History className="w-3 h-3 shrink-0" />
              <span>Pemulihan Darurat & Riwayat</span>
            </button>
            {backupNotice && (
              <p className="text-[10px] text-emerald-400 flex items-center gap-1 px-1">
                <CheckCircle2 className="w-3 h-3 shrink-0" />
                <span className="truncate">{backupNotice}</span>
              </p>
            )}
            {backupError && (
              <p className="text-[10px] text-rose-400 flex items-center gap-1 px-1">
                <AlertTriangle className="w-3 h-3 shrink-0" />
                <span className="truncate">{backupError}</span>
              </p>
            )}
          </div>
        )}
      </div>

      {/* Konfirmasi Restore Data Modal */}
      {pendingRestore && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Konfirmasi Restore Data
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    Data saat ini akan dipulihkan menggunakan file{' '}
                    <strong className="text-slate-900">{pendingRestore.fileName}</strong>:
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPendingRestore(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1 text-xs text-slate-700">
              {pendingRestore.summary.map((line, i) => (
                <p key={i} className="font-medium">
                  • {line}
                </p>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingRestore(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 border border-slate-200 rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={async () => {
                  const target = pendingRestore;
                  setPendingRestore(null);
                  await restoreFullBackupSnapshot(target.payload);
                  setBackupNotice('Data berhasil dipulihkan & disimpan.');
                  setTimeout(() => setBackupNotice(null), 4000);
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
              >
                Ya, Restore Data Sekarang
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Pemulihan Darurat & Riwayat Snapshot Server */}
      {showRecoveryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-xs">
          <div className="bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl max-h-[88vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Pemulihan Darurat & Riwayat Server
                  </h3>
                  <p className="text-xs text-slate-500">
                    Pulihkan data dari cadangan darurat browser lokal atau arsip riwayat server.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowRecoveryModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5">
              {recoveryError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{recoveryError}</span>
                </div>
              )}

              {/* Cadangan Darurat Browser Lokal */}
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  1. Cadangan Darurat Browser Ini
                </p>
                {emergencyBackup ? (
                  <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1 text-xs">
                      <p className="font-bold text-slate-900">
                        {emergencyBackup.data.schoolProfile?.namaSekolah || 'Data Sekolah Tersimpan'}
                      </p>
                      <p className="text-slate-600">
                        Kepala Sekolah: {emergencyBackup.data.schoolProfile?.kepalaSekolah || '-'}
                      </p>
                      <p className="text-slate-600">
                        Guru: {emergencyBackup.data.teachers?.length || 0} • Siswa:{' '}
                        {emergencyBackup.data.students?.length || 0}
                      </p>
                      <p className="text-[11px] text-amber-800">
                        Disimpan {new Date(emergencyBackup.savedAt).toLocaleString('id-ID')} (
                        {emergencyBackup.reason})
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={restoringRecoveryId !== null}
                      onClick={handleRestoreEmergencyLocal}
                      className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-xs font-bold shrink-0 cursor-pointer"
                    >
                      {restoringRecoveryId === 'emergency-local' ? 'Memulihkan...' : 'Pulihkan'}
                    </button>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-600">
                    Belum ada cadangan darurat tersimpan di browser ini. Jika data Anda dibuat di
                    perangkat/browser lain (PC atau HP), buka aplikasi di browser tersebut agar data
                    lokal otomatis terselamatkan dan terunggah ke server.
                  </div>
                )}
              </div>

              {/* Riwayat Snapshot Server */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    2. Arsip Riwayat Snapshot Server
                  </p>
                  <button
                    type="button"
                    onClick={openRecoveryModal}
                    disabled={loadingRecovery}
                    className="text-xs font-semibold text-sky-600 hover:text-sky-700 flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingRecovery ? 'animate-spin' : ''}`} />
                    <span>Muat Ulang</span>
                  </button>
                </div>

                {loadingRecovery ? (
                  <div className="p-4 rounded-xl border border-slate-200 text-xs text-slate-500 text-center">
                    Memuat riwayat snapshot dari server...
                  </div>
                ) : serverHistory.length > 0 ? (
                  <div className="space-y-2">
                    {serverHistory.map((item) => (
                      <div
                        key={item.id}
                        className="p-3.5 rounded-xl border border-slate-200 hover:border-sky-300 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-0.5 text-xs">
                          <p className="font-bold text-slate-900">{item.namaSekolah}</p>
                          <p className="text-slate-600">
                            Kepsek: {item.kepalaSekolah} • Guru: {item.teachersCount} • Siswa:{' '}
                            {item.studentsCount}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {new Date(item.updatedAt).toLocaleString('id-ID')} • Versi {item.version}{' '}
                            ({Math.max(1, Math.round(item.sizeBytes / 1024))} KB)
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={restoringRecoveryId !== null}
                          onClick={() => handleRestoreServerHistory(item)}
                          className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold shrink-0 cursor-pointer"
                        >
                          {restoringRecoveryId === item.id ? 'Memulihkan...' : 'Pulihkan Versi Ini'}
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-600">
                    Belum ada arsip riwayat perubahan khusus di server saat ini. Setiap perubahan
                    non-default ke depannya akan otomatis diarsipkan di sini (maksimal 12 versi
                    terakhir).
                  </div>
                )}
              </div>

              {/* Sumber Pemulihan Lain */}
              <div className="p-4 rounded-xl bg-sky-50 border border-sky-200 space-y-2 text-xs text-slate-700">
                <p className="font-bold text-sky-900">Sumber Pemulihan Lainnya</p>
                <ul className="list-disc pl-4 space-y-1">
                  <li>
                    <strong>File Backup (.json):</strong> Jika pernah mengunduh file backup, klik{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setShowRecoveryModal(false);
                        restoreInputRef.current?.click();
                      }}
                      className="text-sky-700 font-bold underline cursor-pointer"
                    >
                      Pilih File Restore (.json)
                    </button>
                    .
                  </li>
                  <li>
                    <strong>Google Drive Sekolah:</strong> Buka menu{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setShowRecoveryModal(false);
                        setActiveTab('google_drive');
                      }}
                      className="text-sky-700 font-bold underline cursor-pointer"
                    >
                      Google Drive Sekolah
                    </button>{' '}
                    untuk memulihkan file <code className="font-mono">SIMS_Nusantara_Backup</code>{' '}
                    atau sinkronisasi dari <strong>Google Apps Script</strong>.
                  </li>
                </ul>
              </div>
            </div>

            <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                type="button"
                onClick={() => setShowRecoveryModal(false)}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-200/70 border border-slate-200 cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
};
