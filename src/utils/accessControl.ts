import { UserAccount } from '../types';

export const GURU_ALLOWED_TABS = [
  'perangkat_ajar',
  'adm_ujian',
  'absen',
  'piket',
  'agenda',
  'surat',
  'dokumentasi',
  'google_drive',
  'akademik'
] as const;

export const NON_ADMIN_STUDENT_PARENT_TABS = [
  'dashboard',
  'buku_induk',
  'absen',
  'agenda',
  'surat',
  'dokumentasi',
  'akademik'
] as const;

export const ALL_APP_TABS = [
  'dashboard',
  'buku_induk',
  'perangkat_ajar',
  'adm_ujian',
  'guru',
  'absen',
  'piket',
  'agenda',
  'surat',
  'dokumentasi',
  'google_drive',
  'akademik',
  'sekolah',
  'pengguna'
] as const;

export const isKepalaOrSuperAdmin = (user?: UserAccount | null): boolean => {
  if (!user) return false;
  if (user.role === 'super_admin') return true;
  const jab = (user.jabatan || '').toLowerCase();
  return jab.includes('kepala sekolah') || jab.includes('kepsek');
};

export const canAccessTab = (user: UserAccount | null | undefined, tabId: string): boolean => {
  if (!user) return false;
  if (isKepalaOrSuperAdmin(user)) {
    return (ALL_APP_TABS as readonly string[]).includes(tabId);
  }
  if (user.role === 'guru') {
    return (GURU_ALLOWED_TABS as readonly string[]).includes(tabId);
  }
  return (NON_ADMIN_STUDENT_PARENT_TABS as readonly string[]).includes(tabId);
};

export const getDefaultTabForUser = (user?: UserAccount | null): string => {
  if (!user) return 'dashboard';
  if (isKepalaOrSuperAdmin(user)) return 'dashboard';
  if (user.role === 'guru') return 'absen';
  return 'dashboard';
};
