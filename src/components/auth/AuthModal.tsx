import React, { useState, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { UserRole, UserAccount } from '../../types';
import { ALL_SD_CLASSES } from '../../data/mockData';
import { SchoolLogo } from '../common/SchoolLogo';
import { authenticateCredentials } from '../../utils/authHelpers';
import { isKepalaOrSuperAdmin } from '../../utils/accessControl';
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
  X, 
  CheckCircle,
  AlertCircle,
  Sparkles
} from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultMode?: 'login' | 'register';
}

export const AuthModal: React.FC<AuthModalProps> = ({ 
  isOpen, 
  onClose, 
  defaultMode = 'login' 
}) => {
  const { 
    currentUser, 
    setCurrentUser, 
    users, 
    teachers,
    registerUser, 
    schoolProfile, 
    themeConfig 
  } = useApp();

  const [mode, setMode] = useState<'login' | 'register'>(defaultMode);

  // Login form state
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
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

  if (!isOpen) return null;

  // Handle manual login
  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    const result = authenticateCredentials({
      usernameInput: loginUsername,
      passwordInput: loginPassword,
      teachers,
      schoolProfile,
      users
    });

    if (!result.success) {
      setLoginError(result.error);
      return;
    }

    setCurrentUser(result.user);
    onClose();
  };

  // Handle Quick Select Account
  const handleQuickLogin = (user: UserAccount) => {
    setCurrentUser(user);
    onClose();
  };

  // Handle avatar upload from PC
  const handleAvatarFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      setRegForm(prev => ({ ...prev, avatar: dataUrl }));
    };
    reader.readAsDataURL(file);
  };

  // Handle self-registration
  const handleRegisterSubmit = (e: React.FormEvent) => {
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

    if (users.some(u => u.username.toLowerCase() === regForm.username.trim().toLowerCase())) {
      setRegError('Username sudah digunakan, silakan pilih username lain.');
      return;
    }

    if (!regForm.password || regForm.password.length < 4) {
      setRegError('Kata sandi minimal 4 karakter.');
      return;
    }

    if (regForm.password !== regForm.confirmPassword) {
      setRegError('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    // Register and automatically login
    registerUser({
      namaLengkap: regForm.namaLengkap.trim(),
      username: regForm.username.trim().toLowerCase(),
      email: regForm.email.trim() || `${regForm.username.toLowerCase()}@sdn002seibeduk.sch.id`,
      role: regForm.role,
      password: regForm.password,
      nomorInduk: regForm.nomorInduk.trim(),
      kelasTerkait: regForm.kelasTerkait,
      avatar: regForm.avatar || undefined,
      telepon: regForm.telepon.trim(),
      jabatan: regForm.role === 'guru' ? 'Guru Pengajar SD' : regForm.role === 'siswa' ? 'Peserta Didik' : 'Wali Murid'
    });

    onClose();
  };

  const getRoleLabel = (r: UserRole) => {
    switch (r) {
      case 'super_admin': return 'Super Admin (TU)';
      case 'guru': return 'Guru Pengajar';
      case 'siswa': return 'Siswa SD';
      case 'orang_tua': return 'Orang Tua Murid';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in duration-150">
        
        {/* Top Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <SchoolLogo className="w-9 h-9 shrink-0 drop-shadow-sm" />
            <div>
              <h3 className="text-sm font-bold text-white tracking-tight">
                {schoolProfile.namaSekolah}
              </h3>
              <p className="text-[10px] text-slate-300">
                Gerbang Masuk Aplikasi & Pendaftaran Mandiri SIMS SD
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Toggle: Masuk vs Daftar Mandiri */}
        <div className="flex border-b border-slate-200 bg-slate-50 p-2 gap-2">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`flex-1 py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all ${
              mode === 'login'
                ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <LogIn className="w-3.5 h-3.5 text-emerald-600" />
            Masuk ke Aplikasi
          </button>

          <button
            type="button"
            onClick={() => setMode('register')}
            className={`flex-1 py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all ${
              mode === 'register'
                ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5 text-indigo-600" />
            Pendaftaran Mandiri (Akun Baru)
          </button>
        </div>

        {/* Body Container */}
        <div className="p-6 overflow-y-auto space-y-6">

          {/* ===================== MODE: LOGIN ===================== */}
          {mode === 'login' && (
            <div className="space-y-6">
              {loginError && (
                <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-rose-800 text-xs">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <p>{loginError}</p>
                </div>
              )}

              {/* Manual Login Form */}
              <form onSubmit={handleLoginSubmit} className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Nama Guru / Username
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Zuraida, Dedi Saputra, atau admin"
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 font-medium"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Kata Sandi (NIP)
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder="Masukkan NIP sesuai Data Guru & Staf..."
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      className="w-full px-3 py-2 pr-9 border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 font-medium"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-lg text-white font-bold text-xs shadow-xs flex items-center justify-center gap-1.5 transition-all hover:opacity-95"
                  style={{ backgroundColor: themeConfig.primaryColor || '#059669' }}
                >
                  <LogIn className="w-4 h-4" />
                  Masuk Sekarang
                </button>
              </form>

              {/* Quick Login Role Selector - Hanya untuk Super Admin / Kepala Sekolah */}
              {isKepalaOrSuperAdmin(currentUser) && (
                <div className="border-t border-slate-200 pt-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                      Atau Masuk Cepat Sebagai:
                    </span>
                    <span className="text-[10px] text-slate-400">Pilih akun simulasi</span>
                  </div>

                  <div className="space-y-1.5">
                    {users.slice(0, 4).map((u) => {
                      const isCurrent = u.id === currentUser.id;
                      return (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => handleQuickLogin(u)}
                          className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between transition-all ${
                            isCurrent 
                              ? 'border-emerald-600 bg-emerald-50/50 ring-1 ring-emerald-500' 
                              : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold ${
                              u.role === 'super_admin' ? 'bg-slate-900 text-white' :
                              u.role === 'guru' ? 'bg-indigo-600 text-white' :
                              u.role === 'siswa' ? 'bg-emerald-600 text-white' : 'bg-amber-600 text-white'
                            }`}>
                              {u.role.substring(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <p className="font-bold text-slate-900 text-xs leading-tight">{u.namaLengkap}</p>
                              <p className="text-[10px] text-slate-500">{getRoleLabel(u.role)} · @{u.username}</p>
                            </div>
                          </div>

                          {isCurrent ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1">
                              <Check className="w-3 h-3" /> Aktif
                            </span>
                          ) : (
                            <span className="text-[10px] text-slate-400 font-semibold hover:text-slate-700">
                              Masuk &rarr;
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ===================== MODE: REGISTER MANDIRI ===================== */}
          {mode === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="space-y-4 text-xs">
              <div className="p-3.5 bg-indigo-50 border border-indigo-200 rounded-xl flex items-start gap-2.5 text-indigo-900">
                <Sparkles className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <p className="text-[11px] leading-relaxed">
                  <strong>Pendaftaran Mandiri:</strong> Daftarkan diri Anda sebagai Dewan Guru, Peserta Didik, atau Wali Murid SD Negeri 002 Sei Beduk. Akun Anda langsung aktif seketika setelah formulir dikirim.
                </p>
              </div>

              {regError && (
                <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-rose-800">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <p>{regError}</p>
                </div>
              )}

              {/* Role Selector */}
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  Mendaftar Sebagai (Pilihan Peran) *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setRegForm({ ...regForm, role: 'guru' })}
                    className={`p-2.5 rounded-xl border text-center transition-all ${
                      regForm.role === 'guru'
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-900 font-bold ring-2 ring-indigo-600/10'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <GraduationCap className="w-4 h-4 mx-auto mb-1 text-indigo-600" />
                    Guru SD
                  </button>

                  <button
                    type="button"
                    onClick={() => setRegForm({ ...regForm, role: 'siswa' })}
                    className={`p-2.5 rounded-xl border text-center transition-all ${
                      regForm.role === 'siswa'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-900 font-bold ring-2 ring-emerald-600/10'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Users className="w-4 h-4 mx-auto mb-1 text-emerald-600" />
                    Siswa SD
                  </button>

                  <button
                    type="button"
                    onClick={() => setRegForm({ ...regForm, role: 'orang_tua' })}
                    className={`p-2.5 rounded-xl border text-center transition-all ${
                      regForm.role === 'orang_tua'
                        ? 'border-amber-600 bg-amber-50 text-amber-900 font-bold ring-2 ring-amber-600/10'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <User className="w-4 h-4 mx-auto mb-1 text-amber-600" />
                    Orang Tua
                  </button>
                </div>
              </div>

              {/* Nama Lengkap & Username */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nama Lengkap *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Rian Hidayat, S.Pd."
                    value={regForm.namaLengkap}
                    onChange={(e) => setRegForm({ ...regForm, namaLengkap: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Username Unik *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: rian_guru, siti99"
                    value={regForm.username}
                    onChange={(e) => setRegForm({ ...regForm, username: e.target.value.toLowerCase().replace(/\s+/g, '') })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600 font-mono"
                  />
                </div>
              </div>

              {/* Nomor Induk & Pilihan Kelas */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {regForm.role === 'guru' ? 'NIP / NUPTK Guru' : regForm.role === 'siswa' ? 'NISN Siswa (10 Digit)' : 'Nama Siswa Terkait'}
                  </label>
                  <input
                    type="text"
                    placeholder={regForm.role === 'guru' ? '19850312 ...' : '0159123845'}
                    value={regForm.nomorInduk}
                    onChange={(e) => setRegForm({ ...regForm, nomorInduk: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Kelas Terkait (SD) *</label>
                  <select
                    value={regForm.kelasTerkait}
                    onChange={(e) => setRegForm({ ...regForm, kelasTerkait: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600 bg-white"
                  >
                    {ALL_SD_CLASSES.map((k) => (
                      <option key={k} value={k}>{k}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Password & Confirm Password */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Kata Sandi Baru *</label>
                  <input
                    type="password"
                    required
                    placeholder="Minimal 4 karakter"
                    value={regForm.password}
                    onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Ulangi Kata Sandi *</label>
                  <input
                    type="password"
                    required
                    placeholder="Ketik ulang kata sandi"
                    value={regForm.confirmPassword}
                    onChange={(e) => setRegForm({ ...regForm, confirmPassword: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                  />
                </div>
              </div>

              {/* Email & Telepon */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Email (Opsional)</label>
                  <input
                    type="email"
                    placeholder="email@sekolah.id"
                    value={regForm.email}
                    onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nomor WhatsApp / HP</label>
                  <input
                    type="tel"
                    placeholder="0812-xxxx-xxxx"
                    value={regForm.telepon}
                    onChange={(e) => setRegForm({ ...regForm, telepon: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                  />
                </div>
              </div>

              {/* Upload Foto Profil Avatar dari PC */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Foto Profil / Avatar Pengguna (Upload dari Komputer)
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarFile}
                  className="hidden"
                />
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full border border-slate-300 bg-slate-100 flex items-center justify-center overflow-hidden shrink-0">
                    {regForm.avatar ? (
                      <img src={regForm.avatar} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-5 h-5 text-slate-400" />
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1.5 border border-slate-300 hover:bg-slate-100 rounded-lg font-semibold text-slate-700 flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5 text-indigo-600" />
                    Pilih Foto dari PC
                  </button>
                  {regForm.avatar && (
                    <button
                      type="button"
                      onClick={() => setRegForm({ ...regForm, avatar: '' })}
                      className="text-rose-600 hover:underline text-[11px]"
                    >
                      Hapus Foto
                    </button>
                  )}
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-lg text-white font-bold text-xs shadow-xs flex items-center justify-center gap-1.5 transition-all hover:opacity-95 bg-indigo-600 hover:bg-indigo-700"
                >
                  <CheckCircle className="w-4 h-4" />
                  Daftarkan Akun Baru & Langsung Masuk
                </button>
              </div>
            </form>
          )}

        </div>
      </div>
    </div>
  );
};
