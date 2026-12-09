import React, { useState, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { UserRole, UserAccount } from '../../types';
import { ALL_SD_CLASSES } from '../../data/mockData';
import { SchoolLogo } from '../common/SchoolLogo';
import { PWAInstallButton } from '../common/PWAInstallButton';
import { authenticateCredentials } from '../../utils/authHelpers';
import { formatTeacherDisplayName } from '../../utils/teacherHelpers';
import {
  EmergencyLocalBackup,
  SimsSharedSnapshotData,
  SnapshotHistoryItem,
  fetchSnapshotHistory,
  getEmergencyLocalBackup,
  restoreSnapshotFromHistory,
} from '../../services/stateSyncService';
import { 
  LogIn, 
  UserPlus, 
  Shield, 
  GraduationCap, 
  Users, 
  User, 
  Eye, 
  EyeOff, 
  Upload, 
  Check, 
  CheckCircle,
  AlertCircle,
  BookOpen,
  Award,
  Sparkles,
  School,
  Lock,
  Mail,
  History,
  RefreshCw,
  ShieldAlert,
  X
} from 'lucide-react';

export const LoginPortal: React.FC = () => {
  const { 
    users, 
    teachers,
    login, 
    registerUser, 
    schoolProfile, 
    themeConfig,
    restoreFullBackupSnapshot,
  } = useApp();

  const [portalMode, setPortalMode] = useState<'login' | 'register'>('login');
  
  // Login form state
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Register form state
  const [regForm, setRegForm] = useState<{
    namaLengkap: string;
    username: string;
    email: string;
    password: string;
    confirmPassword: string;
    role: UserRole;
    nomorInduk: string;
    kelasTerkait: string;
    avatar: string;
    telepon: string;
  }>({
    namaLengkap: '',
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'guru',
    nomorInduk: '',
    kelasTerkait: 'Kelas 4A',
    avatar: '',
    telepon: ''
  });

  const [regError, setRegError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const restoreFileRef = useRef<HTMLInputElement>(null);

  const [showRecoveryModal, setShowRecoveryModal] = useState(false);
  const [emergencyBackup, setEmergencyBackup] = useState<EmergencyLocalBackup | null>(null);
  const [serverHistory, setServerHistory] = useState<SnapshotHistoryItem[]>([]);
  const [loadingRecovery, setLoadingRecovery] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [recoveryFeedback, setRecoveryFeedback] = useState<string | null>(null);
  const [recoveryError, setRecoveryError] = useState<string | null>(null);

  const defaultAdminAccount = users.find(
    (u) => u.role === 'super_admin' && u.username === 'admin'
  );

  const openRecoveryModal = async () => {
    setShowRecoveryModal(true);
    setRecoveryError(null);
    setRecoveryFeedback(null);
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

  const handleBackupFileRestore = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (restoreFileRef.current) restoreFileRef.current.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result || '')) as Record<string, unknown>;
        const rawCandidate =
          parsed?.data && typeof parsed.data === 'object' && !Array.isArray(parsed.data)
            ? (parsed.data as Partial<SimsSharedSnapshotData>)
            : (parsed as Partial<SimsSharedSnapshotData>);

        const hasValidSimKeys = Boolean(
          rawCandidate.schoolProfile ||
            Array.isArray(rawCandidate.students) ||
            Array.isArray(rawCandidate.teachers) ||
            Array.isArray(rawCandidate.users) ||
            rawCandidate.admUjian
        );

        if (!hasValidSimKeys) {
          setRecoveryError('Format file backup JSON tidak valid atau tidak dikenali.');
          return;
        }

        await restoreFullBackupSnapshot(rawCandidate);
        setRecoveryError(null);
        setRecoveryFeedback(
          'Data backup berhasil dipulihkan! Silakan masuk menggunakan akun Anda yang sudah dipulihkan.'
        );
      } catch {
        setRecoveryError('Gagal membaca file JSON backup.');
      }
    };
    reader.readAsText(file);
  };

  // Handle manual login submission
  const handleManualLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    const result = authenticateCredentials({
      usernameInput,
      passwordInput,
      teachers,
      schoolProfile,
      users
    });

    if (!result.success) {
      setLoginError(result.error);
      return;
    }

    login(result.user);
  };

  // Handle avatar upload from PC
  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      setRegForm(prev => ({ ...prev, avatar: dataUrl }));
    };
    reader.readAsDataURL(file);
  };

  // Handle self-registration submission
  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);

    if (!regForm.namaLengkap.trim()) {
      setRegError('Nama lengkap wajib diisi.');
      return;
    }
    if (!regForm.username.trim()) {
      setRegError('Username wajib diisi.');
      return;
    }
    if (regForm.username.length < 3) {
      setRegError('Username minimal 3 karakter.');
      return;
    }
    // Check username duplication
    if (users.some(u => u.username.toLowerCase() === regForm.username.trim().toLowerCase())) {
      setRegError('Username sudah dipakai oleh pengguna lain. Silakan pilih username lain.');
      return;
    }
    if (!regForm.password) {
      setRegError('Kata sandi wajib diisi.');
      return;
    }
    if (regForm.password.length < 4) {
      setRegError('Kata sandi minimal 4 karakter.');
      return;
    }
    if (regForm.password !== regForm.confirmPassword) {
      setRegError('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    const emailToUse = regForm.email.trim() || `${regForm.username.trim().toLowerCase()}@sd.belajar.id`;

    // Register user and automatically logs them in
    registerUser({
      namaLengkap: regForm.namaLengkap.trim(),
      username: regForm.username.trim().toLowerCase(),
      email: emailToUse,
      password: regForm.password,
      role: regForm.role,
      nomorInduk: regForm.nomorInduk.trim(),
      kelasTerkait: regForm.kelasTerkait,
      avatar: regForm.avatar || undefined,
      telepon: regForm.telepon.trim(),
      jabatan: regForm.role === 'guru' 
        ? `Guru Kelas / Mapel (${regForm.kelasTerkait})` 
        : regForm.role === 'siswa' 
        ? `Peserta Didik (${regForm.kelasTerkait})` 
        : 'Wali Murid SD'
    });
  };

  const getRoleLabel = (role: UserRole) => {
    switch (role) {
      case 'super_admin': return 'Super Admin / Kepala Sekolah';
      case 'guru': return 'Dewan Guru SD';
      case 'siswa': return 'Siswa / Murid';
      case 'orang_tua': return 'Orang Tua / Wali Murid';
    }
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-slate-900 via-slate-800 to-emerald-950 flex flex-col justify-between p-4 sm:p-6 md:p-8 text-slate-100">
      {/* Top Bar Branding */}
      <div className="max-w-6xl mx-auto w-full flex items-center justify-between pb-6 border-b border-slate-700/60">
        <div className="flex items-center gap-3">
          <SchoolLogo 
            className="w-12 h-12 bg-white rounded-xl p-1 shadow-md" 
          />
          <div>
            <h1 className="text-base sm:text-lg font-bold tracking-tight text-white flex items-center gap-2">
              SIMS SD Nusantara
              <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded font-mono">
                {schoolProfile.jenjang}
              </span>
            </h1>
            <p className="text-xs text-slate-400">
              {schoolProfile.namaSekolah} · NPSN: {schoolProfile.npsn}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-400"></span>
            <span>Tahun Ajaran {schoolProfile.tahunAjaranAktif} · Semester {schoolProfile.semesterAktif}</span>
          </div>
          <PWAInstallButton variant="portal" />
        </div>
      </div>

      {/* Main Portal Card */}
      <div className="max-w-4xl mx-auto w-full my-auto py-8">
        <div className="bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 overflow-hidden grid grid-cols-1 md:grid-cols-12">
          
          {/* Left Hero Panel */}
          <div 
            className="md:col-span-5 p-6 sm:p-8 text-white flex flex-col justify-between relative overflow-hidden"
            style={{ 
              background: `linear-gradient(135deg, ${themeConfig.primaryColor} 0%, #064e3b 100%)` 
            }}
          >
            <div className="relative z-10 space-y-4">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/15 backdrop-blur-xs rounded-full text-xs font-semibold text-emerald-100 border border-white/20">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Portal Resmi SIMS SD</span>
              </div>

              <h2 className="text-xl sm:text-2xl font-black leading-snug">
                Sistem Informasi & Pembelajaran Terpadu Sekolah Dasar
              </h2>

              <p className="text-xs text-emerald-100/90 leading-relaxed">
                Kelola buku induk siswa kelas 1-6, presensi harian, nilai formatif, STS, SAS, e-raport Kurikulum Merdeka, hingga pembuatan modul ajar pintar berbasis AI.
              </p>

              <div className="pt-4 space-y-2.5 text-xs text-emerald-50">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-300 shrink-0" />
                  <span>Buku Induk & Arsip Siswa Lengkap</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-300 shrink-0" />
                  <span>Smart AI Perangkat Ajar (RPM, ATP, CP, LKPD)</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-300 shrink-0" />
                  <span>Rekapitulasi Nilai & Cetak E-Rapor SD</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-300 shrink-0" />
                  <span>Multi-Akses: Admin, Guru, Siswa, & Ortu</span>
                </div>
              </div>
            </div>

            <div className="relative z-10 pt-6 mt-6 border-t border-white/15 text-[11px] text-emerald-200">
              <p className="font-medium">Visi Sekolah:</p>
              <p className="italic text-[10px] mt-0.5 line-clamp-2">"{schoolProfile.visi}"</p>
            </div>
          </div>

          {/* Right Content Panel (Form & Quick Select) */}
          <div className="md:col-span-7 p-6 sm:p-8 bg-slate-50 flex flex-col justify-between">
            <div>
              {/* Mode Switcher Tabs */}
              <div className="flex p-1 bg-slate-200/80 rounded-xl mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setPortalMode('login');
                    setLoginError(null);
                  }}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                    portalMode === 'login'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Masuk Akun (Login)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPortalMode('register');
                    setRegError(null);
                  }}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                    portalMode === 'register'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Daftar Mandiri</span>
                </button>
              </div>

              {/* MODE 1: LOGIN */}
              {portalMode === 'login' && (
                <div className="space-y-4">
                  <div className="mb-2">
                    <h3 className="text-sm font-bold text-slate-800">Masuk dengan Akun Guru / Staf</h3>
                    <p className="text-xs text-slate-500">
                      Gunakan <strong>Nama Guru / Kepala Sekolah</strong> (atau Username) sebagai username dan <strong>NIP</strong> yang terdaftar di aplikasi sebagai kata sandi.
                    </p>
                  </div>

                  {/* Manual Login Form */}
                  <form onSubmit={handleManualLogin} className="space-y-4">
                    {loginError && (
                      <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 text-xs flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{loginError}</span>
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Nama Guru / Username
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                        <input
                          type="text"
                          list="login-teacher-suggestions"
                          value={usernameInput}
                          onChange={(e) => setUsernameInput(e.target.value)}
                          placeholder="Contoh: Zuraida, Dedi Saputra, Hj. Nurhayati"
                          className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                        />
                        <datalist id="login-teacher-suggestions">
                          {schoolProfile.kepalaSekolah && (
                            <option
                              value={schoolProfile.kepalaSekolah}
                              label={`Kepala Sekolah (${schoolProfile.namaSekolah})`}
                            />
                          )}
                          {teachers
                            .filter(t => t.isActive !== false)
                            .map(t => (
                              <option
                                key={t.id}
                                value={t.namaLengkap}
                                label={`${formatTeacherDisplayName(t)} · ${t.jabatan}`}
                              />
                            ))}
                        </datalist>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Kata Sandi (NIP)
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={passwordInput}
                          onChange={(e) => setPasswordInput(e.target.value)}
                          placeholder="Masukkan NIP sesuai Data Guru & Staf"
                          className="w-full pl-9 pr-10 py-2 bg-white border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      <p className="mt-1.5 text-[11px] text-slate-500">
                        NIP dapat dimasukkan dengan spasi maupun tanpa spasi sesuai data di menu Data Guru &amp; Staf.
                      </p>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>Masuk ke SIMS SD</span>
                    </button>
                  </form>

                  {/* Pemulihan Data & Akses Darurat */}
                  <div className="pt-3 border-t border-slate-200 space-y-2">
                    {defaultAdminAccount && (
                      <button
                        type="button"
                        onClick={() => login(defaultAdminAccount)}
                        className="w-full py-2 px-3 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-[11px] font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <Shield className="w-3.5 h-3.5 text-amber-400" />
                        <span>Masuk Sebagai Admin Bawaan ({defaultAdminAccount.username})</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={openRecoveryModal}
                      className="w-full py-2 px-3 bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <History className="w-3.5 h-3.5 text-amber-700" />
                      <span>Akun / Data Hilang? Pulihkan Data &amp; Restore Backup</span>
                    </button>
                  </div>
                </div>
              )}

              {/* MODE 2: SELF REGISTRATION */}
              {portalMode === 'register' && (
                <form onSubmit={handleRegister} className="space-y-3.5">
                  {regError && (
                    <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 text-xs flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{regError}</span>
                    </div>
                  )}

                  {/* Role Selection */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Daftar Sebagai Peran:
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => setRegForm(prev => ({ ...prev, role: 'guru' }))}
                        className={`p-2 rounded-lg border text-center transition-all ${
                          regForm.role === 'guru'
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-800 font-bold'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        <GraduationCap className="w-4 h-4 mx-auto mb-1 text-indigo-600" />
                        <span className="text-[11px] block">Guru SD</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setRegForm(prev => ({ ...prev, role: 'siswa' }))}
                        className={`p-2 rounded-lg border text-center transition-all ${
                          regForm.role === 'siswa'
                            ? 'border-emerald-600 bg-emerald-50 text-emerald-800 font-bold'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        <User className="w-4 h-4 mx-auto mb-1 text-emerald-600" />
                        <span className="text-[11px] block">Siswa SD</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setRegForm(prev => ({ ...prev, role: 'orang_tua' }))}
                        className={`p-2 rounded-lg border text-center transition-all ${
                          regForm.role === 'orang_tua'
                            ? 'border-amber-600 bg-amber-50 text-amber-800 font-bold'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        <Users className="w-4 h-4 mx-auto mb-1 text-amber-600" />
                        <span className="text-[11px] block">Orang Tua</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Nama Lengkap *
                      </label>
                      <input
                        type="text"
                        required
                        value={regForm.namaLengkap}
                        onChange={(e) => setRegForm(prev => ({ ...prev, namaLengkap: e.target.value }))}
                        placeholder="Contoh: Ismail, S.Pd.I., M.Pd"
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Username Login *
                      </label>
                      <input
                        type="text"
                        required
                        value={regForm.username}
                        onChange={(e) => setRegForm(prev => ({ ...prev, username: e.target.value }))}
                        placeholder="Contoh: ismail.spd"
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        {regForm.role === 'guru' ? 'NIP / NUPTK' : regForm.role === 'siswa' ? 'NISN Siswa' : 'NISN Anak'}
                      </label>
                      <input
                        type="text"
                        value={regForm.nomorInduk}
                        onChange={(e) => setRegForm(prev => ({ ...prev, nomorInduk: e.target.value }))}
                        placeholder="Contoh: 0081234567"
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Kelas Terkait
                      </label>
                      <select
                        value={regForm.kelasTerkait}
                        onChange={(e) => setRegForm(prev => ({ ...prev, kelasTerkait: e.target.value }))}
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                      >
                        {ALL_SD_CLASSES.map(cls => (
                          <option key={cls} value={cls}>{cls}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Kata Sandi *
                      </label>
                      <input
                        type="password"
                        required
                        value={regForm.password}
                        onChange={(e) => setRegForm(prev => ({ ...prev, password: e.target.value }))}
                        placeholder="Minimal 4 karakter"
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Konfirmasi Kata Sandi *
                      </label>
                      <input
                        type="password"
                        required
                        value={regForm.confirmPassword}
                        onChange={(e) => setRegForm(prev => ({ ...prev, confirmPassword: e.target.value }))}
                        placeholder="Ulangi kata sandi"
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                      />
                    </div>
                  </div>

                  {/* Upload Foto Profil dari PC */}
                  <div className="flex items-center gap-3 p-2 bg-slate-100 rounded-lg border border-slate-200">
                    <div className="w-10 h-10 rounded-full bg-slate-300 flex items-center justify-center overflow-hidden shrink-0">
                      {regForm.avatar ? (
                        <img src={regForm.avatar} alt="Preview" className="w-full h-full object-cover" />
                      ) : (
                        <User className="w-5 h-5 text-slate-500" />
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="text-[11px] font-semibold text-slate-800">Foto Profil dari Komputer (Opsional)</p>
                      <p className="text-[10px] text-slate-500">Pilih berkas JPG/PNG dari PC Anda</p>
                    </div>
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleAvatarUpload}
                      accept="image/*"
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-2.5 py-1 bg-white hover:bg-slate-50 border border-slate-300 rounded text-[11px] font-semibold text-slate-700 flex items-center gap-1"
                    >
                      <Upload className="w-3 h-3 text-indigo-600" />
                      <span>Unggah</span>
                    </button>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer mt-2"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Daftar & Masuk ke Sistem</span>
                  </button>
                </form>
              )}
            </div>

            <div className="pt-4 border-t border-slate-200 mt-6 text-center text-[11px] text-slate-400">
              SIMS SD Terpadu · Sistem Administrasi & Penilaian Kurikulum Merdeka
            </div>
          </div>
        </div>
      </div>

      {/* Footer System Info */}
      <div className="max-w-6xl mx-auto w-full pt-4 border-t border-slate-800 text-center text-xs text-slate-400">
        <p>
          {schoolProfile.namaSekolah} · {schoolProfile.alamat}, {schoolProfile.kotaKabupaten}, {schoolProfile.provinsi}
        </p>
      </div>

      {/* Modal Pemulihan Data dari Halaman Login */}
      {showRecoveryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
          <div className="bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Pemulihan Akun Admin &amp; Data SIMS
                  </h3>
                  <p className="text-xs text-slate-500">
                    Restore file cadangan (.json), cek cadangan darurat browser, atau riwayat server.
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

            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              <input
                ref={restoreFileRef}
                type="file"
                accept="application/json,.json"
                onChange={handleBackupFileRestore}
                className="hidden"
              />

              {recoveryFeedback && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-medium flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 shrink-0" />
                  <span>{recoveryFeedback}</span>
                </div>
              )}

              {recoveryError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-medium flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{recoveryError}</span>
                </div>
              )}

              {/* Opsi 1: Upload Backup JSON */}
              <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/70 space-y-2">
                <p className="font-bold text-emerald-950">1. Pulihkan dari File Backup (.json)</p>
                <p className="text-slate-600">
                  Jika Anda pernah mengunduh file <code className="font-mono">SIMS_Nusantara_FullBackup_*.json</code> atau mengunduh snapshot dari versi Share/Publish, pilih filenya di sini:
                </p>
                <button
                  type="button"
                  onClick={() => restoreFileRef.current?.click()}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>Pilih File Backup (.json)</span>
                </button>
              </div>

              {/* Opsi 2: Cadangan Darurat Browser */}
              <div className="space-y-2">
                <p className="font-bold uppercase tracking-wider text-slate-500 text-[11px]">
                  2. Cadangan Darurat Browser Ini
                </p>
                {emergencyBackup ? (
                  <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/60 flex items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <p className="font-bold text-slate-900">
                        {emergencyBackup.data.schoolProfile?.namaSekolah || 'Data Sekolah'}
                      </p>
                      <p className="text-slate-600">
                        Guru: {emergencyBackup.data.teachers?.length || 0} · Siswa:{' '}
                        {emergencyBackup.data.students?.length || 0}
                      </p>
                      <p className="text-[11px] text-amber-800">
                        {new Date(emergencyBackup.savedAt).toLocaleString('id-ID')}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={restoringId !== null}
                      onClick={async () => {
                        setRestoringId('emergency');
                        try {
                          await restoreFullBackupSnapshot(emergencyBackup.data);
                          setRecoveryFeedback('Cadangan darurat browser berhasil dipulihkan!');
                        } catch {
                          setRecoveryError('Gagal memulihkan cadangan darurat.');
                        } finally {
                          setRestoringId(null);
                        }
                      }}
                      className="px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold shrink-0 cursor-pointer"
                    >
                      {restoringId === 'emergency' ? 'Memulihkan...' : 'Pulihkan'}
                    </button>
                  </div>
                ) : (
                  <p className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-600">
                    Tidak ada cadangan darurat di browser ini. Jika data pernah disimpan di perangkat/browser lain atau di link Share/Publish, buka link tersebut untuk mengunduh Backup lalu Restore di sini.
                  </p>
                )}
              </div>

              {/* Opsi 3: Riwayat Snapshot Server */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="font-bold uppercase tracking-wider text-slate-500 text-[11px]">
                    3. Riwayat Snapshot Server
                  </p>
                  <button
                    type="button"
                    onClick={openRecoveryModal}
                    disabled={loadingRecovery}
                    className="text-sky-600 hover:text-sky-700 font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingRecovery ? 'animate-spin' : ''}`} />
                    <span>Muat Ulang</span>
                  </button>
                </div>
                {loadingRecovery ? (
                  <p className="p-3 rounded-xl border border-slate-200 text-slate-500 text-center">
                    Memeriksa riwayat server...
                  </p>
                ) : serverHistory.length > 0 ? (
                  <div className="space-y-2">
                    {serverHistory.map((item) => (
                      <div
                        key={item.id}
                        className="p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-3"
                      >
                        <div>
                          <p className="font-bold text-slate-900">{item.namaSekolah}</p>
                          <p className="text-slate-600">
                            Kepsek: {item.kepalaSekolah} · Guru: {item.teachersCount} · Siswa:{' '}
                            {item.studentsCount}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {new Date(item.updatedAt).toLocaleString('id-ID')}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={restoringId !== null}
                          onClick={async () => {
                            setRestoringId(item.id);
                            try {
                              const res = await restoreSnapshotFromHistory(item.id);
                              if (res?.data) {
                                await restoreFullBackupSnapshot(res.data);
                                setRecoveryFeedback(
                                  `Data ${item.namaSekolah} berhasil dipulihkan!`
                                );
                              }
                            } catch {
                              setRecoveryError('Gagal memulihkan snapshot server.');
                            } finally {
                              setRestoringId(null);
                            }
                          }}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold shrink-0 cursor-pointer"
                        >
                          {restoringId === item.id ? 'Memulihkan...' : 'Pulihkan'}
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-600">
                    Belum ada riwayat perubahan khusus di server. Jika Anda pernah mencadangkan ke{' '}
                    <strong>Google Drive Sekolah</strong> atau <strong>Google Apps Script</strong>,
                    silakan masuk menggunakan <em>Admin Bawaan</em> lalu pulihkan dari menu{' '}
                    <strong>Google Drive Sekolah</strong>.
                  </p>
                )}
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
    </div>
  );
};
