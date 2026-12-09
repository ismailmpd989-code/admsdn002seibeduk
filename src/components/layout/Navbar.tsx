import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { 
  Bell, 
  Volume2, 
  VolumeX, 
  Shield, 
  User, 
  RefreshCw, 
  LogIn, 
  Check, 
  Palette, 
  Sparkles, 
  Edit3,
  UserPlus,
  Upload,
  LogOut
} from 'lucide-react';
import { UserRole } from '../../types';

import { SchoolLogo } from '../common/SchoolLogo';
import { PWAInstallButton } from '../common/PWAInstallButton';
import { AuthModal } from '../auth/AuthModal';
import { DataImporterModal } from '../common/DataImporterModal';
import { canAccessTab, getDefaultTabForUser, isKepalaOrSuperAdmin } from '../../utils/accessControl';

interface NavbarProps {
  onOpenNotifications: () => void;
  onOpenThemeModal?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenNotifications, onOpenThemeModal }) => {
  const { 
    currentUser, 
    setCurrentUser, 
    users, 
    unreadNotificationsCount, 
    soundEnabled, 
    toggleSound, 
    resetAllData,
    activeTab,
    setActiveTab,
    schoolProfile,
    themeConfig,
    logout
  } = useApp();

  const [showRoleModal, setShowRoleModal] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [showImporterModal, setShowImporterModal] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const getRoleBadge = (role: UserRole) => {
    switch(role) {
      case 'super_admin': return 'Super Admin (TU)';
      case 'guru': return 'Guru Pengajar';
      case 'siswa': return 'Siswa';
      case 'orang_tua': return 'Orang Tua / Wali';
    }
  };

  const isPrivileged = isKepalaOrSuperAdmin(currentUser);
  const topNavLinks = isPrivileged
    ? [
        { id: 'dashboard', label: 'Dashboard' },
        { id: 'buku_induk', label: 'Buku Induk (1-6)' },
        { id: 'perangkat_ajar', label: 'Perangkat Ajar (AI)', isAi: true },
        { id: 'adm_ujian', label: 'ADM Ujian' },
        { id: 'absen', label: 'Absen Harian' },
        { id: 'piket', label: 'Jurnal Piket' },
        { id: 'surat', label: 'Persuratan' }
      ]
    : currentUser.role === 'guru'
    ? [
        { id: 'perangkat_ajar', label: 'Perangkat Ajar (AI)', isAi: true },
        { id: 'adm_ujian', label: 'ADM Ujian' },
        { id: 'absen', label: 'Absensi' },
        { id: 'piket', label: 'Jurnal Piket' },
        { id: 'agenda', label: 'Agenda Harian' },
        { id: 'surat', label: 'Persuratan' },
        { id: 'akademik', label: 'Nilai & Raport' }
      ]
    : [
        { id: 'dashboard', label: 'Dashboard' },
        { id: 'buku_induk', label: 'Buku Induk' },
        { id: 'absen', label: 'Absensi' },
        { id: 'agenda', label: 'Agenda' },
        { id: 'surat', label: 'Persuratan' },
        { id: 'akademik', label: 'Nilai & Raport' }
      ];

  return (
    <>
      <header className="no-print sticky top-0 z-40 bg-white border-b border-slate-200">
        <div className="flex items-center justify-between gap-8 px-6 py-3.5">
          {/* Zone 1: Wordmark with Uploaded Official School Logo */}
          <div className="flex items-center gap-3 shrink-0">
            <button 
              onClick={() => setActiveTab(getDefaultTabForUser(currentUser))}
              className="flex items-center gap-2.5 text-left group focus:outline-none"
            >
              <SchoolLogo className="w-10 h-10 shrink-0 drop-shadow-xs group-hover:scale-105 transition-transform" />
              <div>
                <span className="text-sm font-bold tracking-tight text-slate-900 whitespace-nowrap block">
                  {schoolProfile.namaSekolah}
                </span>
                <span className="text-[10px] font-semibold whitespace-nowrap block" style={{ color: themeConfig.primaryColor }}>
                  {schoolProfile.kotaKabupaten} · Jenjang {schoolProfile.jenjang} (Sekolah Dasar)
                </span>
              </div>
            </button>
          </div>

          {/* Zone 2: Clean single-line text links scoped by role */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600">
            {topNavLinks
              .filter(link => canAccessTab(currentUser, link.id))
              .map(link => (
                <button
                  key={link.id}
                  onClick={() => setActiveTab(link.id)}
                  className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 flex items-center gap-1 ${
                    activeTab === link.id ? 'text-slate-900 font-semibold' : 'border-transparent'
                  }`}
                  style={{ borderColor: activeTab === link.id ? themeConfig.primaryColor : 'transparent' }}
                >
                  {link.isAi && <Sparkles className="w-3.5 h-3.5 text-amber-500" />}
                  {link.label}
                </button>
              ))}
          </nav>

          {/* Zone 3: Actions, Installer, Theme, Sound chime toggle, and User Switcher */}
          <div className="flex items-center gap-2.5 shrink-0">
            <PWAInstallButton variant="navbar" />
            {/* Theme & Color Picker Launcher */}
            {onOpenThemeModal && (
              <button
                type="button"
                onClick={onOpenThemeModal}
                className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-semibold"
                title="Pilihan Warna & Tema Dashboard"
              >
                <div 
                  className="w-4 h-4 rounded-full border border-slate-300 shadow-2xs" 
                  style={{ backgroundColor: themeConfig.primaryColor }}
                />
                <span className="hidden sm:inline">Tema</span>
              </button>
            )}

            {/* Chime sound toggle */}
            <button
              onClick={toggleSound}
              title={soundEnabled ? 'Notifikasi Suara: Aktif' : 'Notifikasi Suara: Hening'}
              className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-600" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
            </button>

            {/* Notification Bell */}
            <button
              onClick={onOpenNotifications}
              className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
              title="Pusat Notifikasi Real-Time"
            >
              <Bell className="w-4 h-4" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full ring-2 ring-white"></span>
              )}
            </button>

            {/* Impor Data dari Berkas Komputer (PC) - Khusus Super Admin / Kepala Sekolah */}
            {isPrivileged && (
              <button
                type="button"
                onClick={() => setShowImporterModal(true)}
                className="hidden md:flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors"
                title="Unggah data siswa, guru, atau sekolah dari komputer"
              >
                <Upload className="w-3.5 h-3.5 text-emerald-600" />
                <span>Impor PC</span>
              </button>
            )}

            {/* Pendaftaran Mandiri Akun Baru */}
            <button
              type="button"
              onClick={() => {
                setAuthMode('register');
                setShowAuthModal(true);
              }}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-bold transition-colors"
              title="Daftar akun mandiri sebagai Guru, Siswa, atau Orang Tua"
            >
              <UserPlus className="w-3.5 h-3.5 text-indigo-600" />
              <span>Daftar Mandiri</span>
            </button>

            {/* User Account / Switch Role */}
            <button
              onClick={() => {
                if (isPrivileged) {
                  setShowRoleModal(true);
                } else {
                  setAuthMode('login');
                  setShowAuthModal(true);
                }
              }}
              className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-slate-300 bg-slate-50 hover:bg-slate-100 transition-colors text-left"
            >
              <div className="w-7 h-7 rounded-full bg-slate-800 text-white flex items-center justify-center text-xs font-semibold overflow-hidden">
                {currentUser.avatar ? (
                  <img src={currentUser.avatar} alt={currentUser.namaLengkap} className="w-full h-full object-cover" />
                ) : currentUser.role === 'super_admin' ? (
                  <Shield className="w-3.5 h-3.5 text-amber-400" />
                ) : (
                  <User className="w-3.5 h-3.5" />
                )}
              </div>
              <div className="hidden sm:block text-xs">
                <p className="font-semibold text-slate-900 leading-tight max-w-[130px] truncate">{currentUser.namaLengkap}</p>
                <p className="text-[10px] text-slate-500 leading-tight">{getRoleBadge(currentUser.role)}</p>
              </div>
              <span className="text-[11px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-medium ml-1">
                {isPrivileged ? 'Peran' : 'Ganti Akun'}
              </span>
            </button>

            {/* Tombol Logout Langsung */}
            <button
              type="button"
              onClick={() => setShowLogoutConfirm(true)}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition-all shadow-2xs hover:shadow-xs active:scale-95 cursor-pointer"
              title="Keluar / Logout dari Akun SIMS SD"
            >
              <LogOut className="w-3.5 h-3.5 text-rose-600" />
              <span className="hidden md:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Switch Role & User Switcher Modal */}
      {showRoleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-lg p-6 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <LogIn className="w-5 h-5 text-emerald-600" />
                <h3 className="text-base font-semibold text-slate-900">Pilih Akun / Ganti Peran Akses</h3>
              </div>
              <button 
                onClick={() => setShowRoleModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-medium"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-500 mb-4 leading-relaxed">
              SIMS SD mendukung otentikasi multi-peran (Super Admin, Dewan Guru, Siswa, dan Orang Tua). Pilih akun di bawah untuk simulasi login cepat:
            </p>

            <div className="space-y-2 mb-6">
              {users.map(u => {
                const isSelected = u.id === currentUser.id;
                return (
                  <button
                    key={u.id}
                    onClick={() => {
                      setCurrentUser(u);
                      setShowRoleModal(false);
                    }}
                    className={`w-full text-left p-3.5 rounded-lg border transition-all flex items-center justify-between ${
                      isSelected 
                        ? 'border-emerald-600 bg-emerald-50/50 ring-1 ring-emerald-500' 
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center font-bold text-xs ${
                        u.role === 'super_admin' ? 'bg-slate-900 text-white' :
                        u.role === 'guru' ? 'bg-indigo-600 text-white' :
                        u.role === 'siswa' ? 'bg-emerald-600 text-white' : 'bg-amber-600 text-white'
                      }`}>
                        {u.role.substring(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-slate-900 flex items-center gap-2">
                          {u.namaLengkap}
                          {isSelected && <Check className="w-3.5 h-3.5 text-emerald-600 inline" />}
                        </div>
                        <p className="text-[11px] text-slate-500">
                          {getRoleBadge(u.role)} · <span className="font-mono">@{u.username}</span>
                        </p>
                      </div>
                    </div>

                    <span className="text-[10px] font-medium text-slate-400">
                      {isSelected ? 'Sedang Digunakan' : 'Klik untuk Masuk'}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Quick actions for Login, Register, Super Admin edit & reset */}
            <div className="pt-4 border-t border-slate-100 flex flex-col gap-2.5 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowRoleModal(false);
                    setAuthMode('register');
                    setShowAuthModal(true);
                  }}
                  className="px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <UserPlus className="w-3.5 h-3.5 text-indigo-600" />
                  Daftar Akun Baru
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowRoleModal(false);
                    setAuthMode('login');
                    setShowAuthModal(true);
                  }}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <LogIn className="w-3.5 h-3.5 text-emerald-600" />
                  Masuk Manual (Login)
                </button>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowRoleModal(false);
                    setActiveTab('pengguna');
                  }}
                  className="w-full sm:w-auto px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-bold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Edit3 className="w-3.5 h-3.5 text-amber-400" />
                  Edit Akun & Profil Super Admin
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowRoleModal(false);
                    setShowResetConfirm(true);
                  }}
                  className="text-slate-400 hover:text-rose-600 flex items-center gap-1 text-[11px]"
                >
                  <RefreshCw className="w-3 h-3" />
                  Reset Data SIMS
                </button>
              </div>

              {/* Tombol Logout di Dalam Modal Akun */}
              <div className="pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowRoleModal(false);
                    setShowLogoutConfirm(true);
                  }}
                  className="w-full py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5 text-rose-600" />
                  <span>Keluar dari Akun (Logout)</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Reset Data Modal */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-sm p-6 text-center animate-in fade-in zoom-in duration-150">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-3">
              <RefreshCw className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-1">Reset ke Data Awal SD?</h3>
            <p className="text-xs text-slate-500 mb-6 leading-relaxed">
              Tindakan ini akan mengembalikan seluruh data profil sekolah, buku induk siswa Kelas 1-6, jurnal piket, dan perangkat ajar ke setelan bawaan.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors flex-1"
              >
                Batal
              </button>
              <button
                onClick={() => {
                  resetAllData();
                  setShowResetConfirm(false);
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors flex-1 shadow-xs"
              >
                Ya, Reset Sekarang
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Logout Confirmation Modal */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-sm p-6 text-center animate-in fade-in zoom-in duration-150">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-3">
              <LogOut className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-1">Konfirmasi Logout</h3>
            <p className="text-xs text-slate-500 mb-6 leading-relaxed">
              Apakah Anda yakin ingin keluar dari akun <strong className="text-slate-800">{currentUser.namaLengkap}</strong>? Anda harus masuk kembali untuk mengakses fitur SIMS SD.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowLogoutConfirm(false);
                  logout();
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Ya, Keluar</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Auth & Registration Modal */}
      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        defaultMode={authMode}
      />

      {/* Data Importer Modal */}
      <DataImporterModal
        isOpen={showImporterModal}
        onClose={() => setShowImporterModal(false)}
        defaultType="siswa"
      />
    </>
  );
};
