import React, { useState, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { UserAccount, UserRole } from '../../types';
import { ALL_SD_CLASSES } from '../../data/mockData';
import { 
  UserCog, 
  Plus, 
  Shield, 
  GraduationCap, 
  User, 
  HeartHandshake, 
  Trash2, 
  KeyRound, 
  Check, 
  X,
  LogIn,
  Edit3,
  Upload,
  Phone,
  Mail,
  Lock,
  Sparkles
} from 'lucide-react';

export const ManajemenPengguna: React.FC = () => {
  const { 
    users, 
    addUser, 
    updateUser, 
    deleteUser, 
    currentUser, 
    setCurrentUser, 
    students, 
    themeConfig 
  } = useApp();

  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editTargetUser, setEditTargetUser] = useState<UserAccount | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form data for adding a user
  const [addFormData, setAddFormData] = useState<{
    username: string;
    namaLengkap: string;
    role: UserRole;
    email: string;
    nomorInduk: string;
    kelasTerkait: string;
    jabatan: string;
    telepon: string;
    password: string;
    siswaTerkaitId: string;
  }>({
    username: '',
    namaLengkap: '',
    role: 'guru',
    email: '',
    nomorInduk: '',
    kelasTerkait: 'Kelas 4A',
    jabatan: '',
    telepon: '',
    password: '',
    siswaTerkaitId: ''
  });

  // Form data for editing user / Super Admin
  const [editFormData, setEditFormData] = useState<Partial<UserAccount>>({});

  const showToast = (msg: string) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(null), 3000);
  };

  const getRoleBadge = (role: UserRole) => {
    switch(role) {
      case 'super_admin':
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-bold bg-slate-900 text-white"><Shield className="w-3 h-3 text-amber-400" /> Super Admin (TU)</span>;
      case 'guru':
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200"><GraduationCap className="w-3 h-3" /> Guru Pengajar</span>;
      case 'siswa':
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200"><User className="w-3 h-3" /> Siswa Aktif</span>;
      case 'orang_tua':
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200"><HeartHandshake className="w-3 h-3" /> Orang Tua / Wali</span>;
    }
  };

  const superAdminUser = users.find(u => u.role === 'super_admin') || currentUser;

  const handleOpenEdit = (user: UserAccount) => {
    setEditTargetUser(user);
    setEditFormData({ ...user });
    setShowEditModal(true);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTargetUser || !editFormData.namaLengkap) return;

    updateUser(editTargetUser.id, editFormData);
    setShowEditModal(false);
    showToast(`Data akun ${editFormData.namaLengkap} berhasil diperbarui!`);
  };

  const handleSaveAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addFormData.username || !addFormData.namaLengkap) return;
    addUser(addFormData);
    setShowAddModal(false);
    setAddFormData({
      username: '',
      namaLengkap: '',
      role: 'guru',
      email: '',
      nomorInduk: '',
      kelasTerkait: 'Kelas 4A',
      jabatan: '',
      telepon: '',
      password: '',
      siswaTerkaitId: ''
    });
    showToast(`Akun ${addFormData.namaLengkap} berhasil ditambahkan!`);
  };

  // Avatar upload handler for Super Admin or edited user
  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      setEditFormData(prev => ({
        ...prev,
        avatar: dataUrl
      }));
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 mb-1">
            <UserCog className="w-4 h-4 text-emerald-600" />
            OTORITAS AKSES & MANAJEMEN AKUN SEKOLAH DASAR
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Manajemen Akun & Edit Super Admin
          </h1>
          <p className="text-xs text-slate-500">
            Kelola profil administrator utama TU, hak akses dewan guru Kelas 1 s/d 6, akun siswa, dan wali murid
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2 text-xs font-bold text-white rounded-lg flex items-center gap-2 shadow-xs hover:opacity-90 transition-opacity"
          style={{ backgroundColor: themeConfig.primaryColor || '#059669' }}
        >
          <Plus className="w-4 h-4" />
          Tambah Akun Pengguna Baru
        </button>
      </div>

      {/* Success Toast */}
      {successToast && (
        <div className="bg-emerald-800 text-white p-3 rounded-xl text-xs font-bold flex items-center justify-between shadow-md">
          <span className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-300" /> {successToast}
          </span>
        </div>
      )}

      {/* SPECIAL HIGHLIGHT: Super Admin Profile Card */}
      {superAdminUser && (
        <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 text-white rounded-2xl p-6 shadow-md border border-slate-700/60 relative overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 relative z-10">
            <div className="flex items-center gap-4">
              <div className="relative">
                {superAdminUser.avatar ? (
                  <img
                    src={superAdminUser.avatar}
                    alt={superAdminUser.namaLengkap}
                    className="w-16 h-16 rounded-2xl object-cover border-2 border-amber-400 shadow-md"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-amber-400/20 border-2 border-amber-400 flex items-center justify-center text-amber-300 font-bold text-xl shadow-md">
                    <Shield className="w-8 h-8" />
                  </div>
                )}
                <span className="absolute -bottom-1 -right-1 bg-amber-400 text-slate-950 rounded-full p-1 shadow-xs">
                  <Sparkles className="w-3 h-3" />
                </span>
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-amber-300 bg-amber-400/20 px-2 py-0.5 rounded-full border border-amber-400/30">
                    SUPER ADMIN UTAMA
                  </span>
                  <span className="text-xs text-slate-300 font-mono">@{superAdminUser.username}</span>
                </div>
                <h2 className="text-lg font-bold text-white mt-1">{superAdminUser.namaLengkap}</h2>
                <p className="text-xs text-slate-300">{superAdminUser.jabatan || 'Koordinator Tata Usaha & Operator Dapodik SD'}</p>
                <div className="flex flex-wrap items-center gap-3 mt-2 text-[11px] text-slate-400">
                  <span>NIP/NIK: <strong className="text-white font-mono">{superAdminUser.nomorInduk || '-'}</strong></span>
                  <span>·</span>
                  <span>Email: <strong className="text-white">{superAdminUser.email}</strong></span>
                  {superAdminUser.telepon && (
                    <>
                      <span>·</span>
                      <span>WA: <strong className="text-white">{superAdminUser.telepon}</strong></span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleOpenEdit(superAdminUser)}
                className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-md transition-all hover:scale-102"
              >
                <Edit3 className="w-4 h-4" />
                Edit Profil Super Admin
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Users Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
            Daftar Seluruh Akun Login ({users.length} Akun Terdaftar)
          </h2>
          <span className="text-[11px] text-slate-500 font-medium">Bisa dialihkan / login cepat sebagai simulasi peran</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="p-3.5">Nama & Pengguna</th>
                <th className="p-3.5">Peran Otoritas</th>
                <th className="p-3.5">Email / Kontak</th>
                <th className="p-3.5">NIP / NISN</th>
                <th className="p-3.5">Kelas / Jabatan</th>
                <th className="p-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((user) => {
                const isCurrentActive = currentUser.id === user.id;
                return (
                  <tr key={user.id} className={`hover:bg-slate-50/80 transition-colors ${isCurrentActive ? 'bg-emerald-50/40' : ''}`}>
                    <td className="p-3.5">
                      <div className="flex items-center gap-3">
                        {user.avatar ? (
                          <img src={user.avatar} alt={user.namaLengkap} className="w-8 h-8 rounded-full object-cover border border-slate-200" />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-slate-700 text-xs">
                            {user.namaLengkap.charAt(0)}
                          </div>
                        )}
                        <div>
                          <div className="font-bold text-slate-900 flex items-center gap-1.5">
                            {user.namaLengkap}
                            {isCurrentActive && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-600 text-white">
                                Sedang Aktif
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-500 font-mono">@{user.username}</span>
                        </div>
                      </div>
                    </td>
                    <td className="p-3.5">{getRoleBadge(user.role)}</td>
                    <td className="p-3.5 text-slate-600">
                      <div>{user.email}</div>
                      {user.telepon && <div className="text-[10px] text-slate-400 font-mono">{user.telepon}</div>}
                    </td>
                    <td className="p-3.5 font-mono text-slate-600">{user.nomorInduk || '-'}</td>
                    <td className="p-3.5 text-slate-600">
                      <div>{user.jabatan || '-'}</div>
                      {user.kelasTerkait && <div className="text-[10px] font-semibold text-emerald-700">{user.kelasTerkait}</div>}
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {!isCurrentActive && (
                          <button
                            type="button"
                            onClick={() => {
                              setCurrentUser(user);
                              showToast(`Beralih login ke: ${user.namaLengkap} (${user.role})`);
                            }}
                            className="px-2.5 py-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded border border-emerald-200 flex items-center gap-1 transition-colors"
                            title="Beralih ke akun ini"
                          >
                            <LogIn className="w-3 h-3" /> Login Cepat
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleOpenEdit(user)}
                          className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                          title="Edit Akun"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>

                        {user.role !== 'super_admin' && (
                          <button
                            type="button"
                            onClick={() => deleteUser(user.id)}
                            className="p-1.5 rounded-lg text-rose-600 hover:text-rose-800 hover:bg-rose-50"
                            title="Hapus Akun"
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
      </div>

      {/* MODAL: Edit Akun / Edit Super Admin */}
      {showEditModal && editTargetUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-amber-400" />
                <div>
                  <h3 className="font-bold text-sm">
                    {editTargetUser.role === 'super_admin' ? 'Edit Profil & Akun Super Admin' : 'Edit Data Akun Pengguna'}
                  </h3>
                  <p className="text-[11px] text-slate-400">@{editTargetUser.username}</p>
                </div>
              </div>
              <button 
                onClick={() => setShowEditModal(false)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-6 space-y-4 text-xs">
              {/* Avatar Upload */}
              <div className="flex items-center gap-4 p-3 bg-slate-50 border border-slate-200 rounded-xl">
                {editFormData.avatar ? (
                  <img 
                    src={editFormData.avatar} 
                    alt="Preview" 
                    className="w-14 h-14 rounded-full object-cover border border-slate-300"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-lg">
                    {editFormData.namaLengkap?.charAt(0) || 'U'}
                  </div>
                )}
                <div>
                  <p className="font-bold text-slate-800 text-xs">Foto Profil / Avatar</p>
                  <p className="text-[10px] text-slate-500 mb-2">Unggah foto resmi dari komputer (PNG, JPG)</p>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleAvatarUpload}
                    accept="image/*"
                    className="hidden"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-2.5 py-1 text-[11px] font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg flex items-center gap-1 shadow-2xs"
                    >
                      <Upload className="w-3 h-3" /> Unggah Foto dari PC
                    </button>
                    {editFormData.avatar && (
                      <button
                        type="button"
                        onClick={() => setEditFormData(prev => ({ ...prev, avatar: '' }))}
                        className="px-2 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-50 rounded-lg"
                      >
                        Hapus Foto
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nama Lengkap & Gelar *</label>
                  <input
                    type="text"
                    required
                    value={editFormData.namaLengkap || ''}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, namaLengkap: e.target.value }))}
                    className="w-full px-3 py-2 border rounded-lg bg-white font-medium"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Username Login *</label>
                  <input
                    type="text"
                    required
                    value={editFormData.username || ''}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, username: e.target.value }))}
                    className="w-full px-3 py-2 border rounded-lg bg-white font-mono"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Email Resmi</label>
                  <input
                    type="email"
                    value={editFormData.email || ''}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, email: e.target.value }))}
                    className="w-full px-3 py-2 border rounded-lg bg-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nomor Induk (NIP / NIK / NISN)</label>
                  <input
                    type="text"
                    value={editFormData.nomorInduk || ''}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, nomorInduk: e.target.value }))}
                    className="w-full px-3 py-2 border rounded-lg bg-white font-mono"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Jabatan / Peran di Satuan Pendidikan</label>
                  <input
                    type="text"
                    value={editFormData.jabatan || ''}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, jabatan: e.target.value }))}
                    className="w-full px-3 py-2 border rounded-lg bg-white"
                    placeholder="Contoh: Koordinator TU SD / Operator Dapodik"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">No. HP / WhatsApp</label>
                  <input
                    type="text"
                    value={editFormData.telepon || ''}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, telepon: e.target.value }))}
                    className="w-full px-3 py-2 border rounded-lg bg-white font-mono"
                    placeholder="0812-xxxx-xxxx"
                  />
                </div>

                {editTargetUser.role === 'guru' && (
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Kelas Terkait</label>
                    <select
                      value={editFormData.kelasTerkait || 'Kelas 4A'}
                      onChange={(e) => setEditFormData(prev => ({ ...prev, kelasTerkait: e.target.value }))}
                      className="w-full px-3 py-2 border rounded-lg bg-white font-medium"
                    >
                      {ALL_SD_CLASSES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Password / PIN Keamanan Baru</label>
                  <input
                    type="password"
                    value={editFormData.password || ''}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, password: e.target.value }))}
                    className="w-full px-3 py-2 border rounded-lg bg-white font-mono"
                    placeholder="Biarkan kosong jika tidak diubah"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-600 hover:bg-slate-50 font-medium"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg shadow-xs"
                >
                  Simpan Perubahan Akun
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Tambah Akun Baru */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden my-8">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserCog className="w-5 h-5 text-emerald-400" />
                <h3 className="font-bold text-sm">Tambah Akun Pengguna Baru</h3>
              </div>
              <button 
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAdd} className="p-6 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Username Login *</label>
                  <input
                    type="text"
                    required
                    value={addFormData.username}
                    onChange={(e) => setAddFormData({ ...addFormData, username: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg bg-white font-mono"
                    placeholder="nama.user"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Peran Akun *</label>
                  <select
                    value={addFormData.role}
                    onChange={(e) => setAddFormData({ ...addFormData, role: e.target.value as UserRole })}
                    className="w-full px-3 py-2 border rounded-lg bg-white font-semibold"
                  >
                    <option value="guru">Guru Pengajar SD</option>
                    <option value="siswa">Siswa Aktif</option>
                    <option value="orang_tua">Orang Tua / Wali</option>
                    <option value="super_admin">Super Admin TU</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Nama Lengkap & Gelar *</label>
                <input
                  type="text"
                  required
                  value={addFormData.namaLengkap}
                  onChange={(e) => setAddFormData({ ...addFormData, namaLengkap: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg bg-white font-medium"
                  placeholder="Contoh: Siti Rahmawati, S.Pd.SD"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={addFormData.email}
                    onChange={(e) => setAddFormData({ ...addFormData, email: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg bg-white"
                    placeholder="user@sdn002seibeduk.sch.id"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">NIP / NISN</label>
                  <input
                    type="text"
                    value={addFormData.nomorInduk}
                    onChange={(e) => setAddFormData({ ...addFormData, nomorInduk: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg bg-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Kelas Terkait (1-6)</label>
                  <select
                    value={addFormData.kelasTerkait}
                    onChange={(e) => setAddFormData({ ...addFormData, kelasTerkait: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg bg-white"
                  >
                    {ALL_SD_CLASSES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Jabatan / Keterangan</label>
                  <input
                    type="text"
                    value={addFormData.jabatan}
                    onChange={(e) => setAddFormData({ ...addFormData, jabatan: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg bg-white"
                    placeholder="Wali Kelas 1A, Pembina Pramuka, dll."
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Password / Kata Sandi Login</label>
                <input
                  type="password"
                  value={addFormData.password}
                  onChange={(e) => setAddFormData({ ...addFormData, password: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg bg-white font-mono"
                  placeholder="Minimal 4 karakter (opsional jika menggunakan NIP)"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-600 hover:bg-slate-50 font-medium"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg shadow-xs"
                >
                  Aktifkan Akun
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
