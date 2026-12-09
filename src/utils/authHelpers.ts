import { SchoolProfile, Teacher, UserAccount, UserRole } from '../types';
import { formatTeacherDisplayName } from './teacherHelpers';

const normalizeText = (val?: string): string =>
  (val || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();

const stripAcademicTitle = (name?: string): string => {
  const clean = (name || '').trim();
  const commaIdx = clean.indexOf(',');
  const base = commaIdx > 0 ? clean.slice(0, commaIdx) : clean;
  return normalizeText(base);
};

const stripLeadingHonorific = (name?: string): string => {
  const base = stripAcademicTitle(name);
  return base
    .replace(/^(hj\.?|h\.?|drs\.?|dr\.?|prof\.?|ustadzah|ustadz|ust\.?)\s+/i, '')
    .trim();
};

export const normalizeIdentityNumber = (val?: string): string => {
  const clean = (val || '').trim();
  if (!clean || clean === '-') return '';
  return clean.replace(/[\s-]+/g, '').toLowerCase();
};

const inferClassFromTeacher = (teacher: Teacher): string | undefined => {
  const combined = `${teacher.jabatan || ''} ${teacher.mataPelajaran || ''}`;
  const match = combined.match(/kelas\s*([1-6]\s*[a-z]?)/i);
  if (!match) return undefined;
  return `Kelas ${match[1].replace(/\s+/g, '').toUpperCase()}`;
};

const inferRoleFromTeacher = (teacher: Teacher): UserRole => {
  const text = `${teacher.jabatan || ''} ${teacher.mataPelajaran || ''}`.toLowerCase();
  if (
    text.includes('kepala sekolah') ||
    text.includes('kepsek') ||
    text.includes('kepala sd') ||
    text.includes('super admin') ||
    text.includes('administrator') ||
    text.includes('koordinator tata usaha') ||
    text.includes('kaur tu') ||
    text.includes('kepala tu')
  ) {
    return 'super_admin';
  }
  return 'guru';
};

const doesNameMatch = (inputRaw: string, candidateNames: (string | undefined)[]): boolean => {
  const queryNorm = normalizeText(inputRaw);
  const queryBase = stripAcademicTitle(inputRaw);
  const queryNoPrefix = stripLeadingHonorific(inputRaw);
  if (!queryNorm) return false;

  return candidateNames.some(candidate => {
    if (!candidate) return false;
    const candNorm = normalizeText(candidate);
    const candBase = stripAcademicTitle(candidate);
    const candNoPrefix = stripLeadingHonorific(candidate);

    if (candNorm === queryNorm) return true;
    if (queryBase && candBase && candBase === queryBase) return true;
    if (queryNoPrefix && queryNoPrefix.length >= 4 && candNoPrefix === queryNoPrefix) return true;
    return false;
  });
};

const matchesSecret = (inputPassword: string, expectedSecrets: (string | undefined)[]): boolean => {
  const passTrimmed = inputPassword.trim();
  const passNorm = normalizeIdentityNumber(inputPassword);
  if (!passTrimmed) return false;

  return expectedSecrets.some(secret => {
    if (!secret) return false;
    const secTrimmed = secret.trim();
    if (!secTrimmed || secTrimmed === '-') return false;
    if (passTrimmed === secTrimmed) return true;
    const secNorm = normalizeIdentityNumber(secTrimmed);
    return Boolean(secNorm && passNorm && secNorm === passNorm);
  });
};

export interface AuthAttemptInput {
  usernameInput: string;
  passwordInput: string;
  teachers: Teacher[];
  schoolProfile: SchoolProfile;
  users: UserAccount[];
}

export type AuthAttemptResult =
  | { success: true; user: UserAccount }
  | { success: false; error: string };

export const authenticateCredentials = ({
  usernameInput,
  passwordInput,
  teachers,
  schoolProfile,
  users
}: AuthAttemptInput): AuthAttemptResult => {
  const trimmedUser = usernameInput.trim();
  const trimmedPass = passwordInput.trim();

  if (!trimmedUser) {
    return {
      success: false,
      error: 'Silakan masukkan nama guru / staf atau username.'
    };
  }

  if (!trimmedPass) {
    return {
      success: false,
      error: 'Silakan masukkan kata sandi (NIP).'
    };
  }

  // 1. Check live Data Guru & Staf
  const matchedTeachers = teachers.filter(t => {
    const displayName = formatTeacherDisplayName(t);
    const emailMatch = t.email && normalizeText(t.email) === normalizeText(trimmedUser);
    return emailMatch || doesNameMatch(trimmedUser, [t.namaLengkap, displayName]);
  });

  if (matchedTeachers.length > 0) {
    const activeTeachers = matchedTeachers.filter(t => t.isActive !== false);
    const candidates = activeTeachers.length > 0 ? activeTeachers : matchedTeachers;

    for (const teacher of candidates) {
      const displayName = formatTeacherDisplayName(teacher);
      const teacherNipNorm = normalizeIdentityNumber(teacher.nip);
      const linkedUser = users.find(u => {
        const userNipNorm = normalizeIdentityNumber(u.nomorInduk);
        return (
          (teacherNipNorm && userNipNorm && teacherNipNorm === userNipNorm) ||
          (teacher.email && u.email && normalizeText(teacher.email) === normalizeText(u.email)) ||
          doesNameMatch(u.namaLengkap, [teacher.namaLengkap, displayName])
        );
      });

      const validSecrets: (string | undefined)[] = [];
      if (teacherNipNorm) {
        validSecrets.push(teacher.nip);
      } else if (normalizeIdentityNumber(teacher.nuptk)) {
        // Fallback for non-PNS teachers without NIP who have NUPTK
        validSecrets.push(teacher.nuptk);
      }
      if (linkedUser?.password) {
        validSecrets.push(linkedUser.password);
      }

      if (matchesSecret(trimmedPass, validSecrets)) {
        if (teacher.isActive === false) {
          return {
            success: false,
            error: `Akun guru/staf "${displayName}" sedang berstatus non-aktif pada Data Guru & Staf.`
          };
        }

        const inferredRole = inferRoleFromTeacher(teacher);
        const resolvedRole: UserRole =
          inferredRole === 'super_admin' || linkedUser?.role === 'super_admin'
            ? 'super_admin'
            : linkedUser?.role || inferredRole;

        const resolvedUser: UserAccount = linkedUser
          ? {
              ...linkedUser,
              role: resolvedRole,
              namaLengkap: displayName,
              nomorInduk: teacher.nip && teacher.nip !== '-' ? teacher.nip : linkedUser.nomorInduk,
              jabatan: teacher.jabatan || linkedUser.jabatan,
              email: teacher.email || linkedUser.email,
              telepon: teacher.telepon || linkedUser.telepon,
              kelasTerkait: inferClassFromTeacher(teacher) || linkedUser.kelasTerkait
            }
          : {
              id: `usr-tch-${teacher.id}`,
              username:
                normalizeText(teacher.namaLengkap)
                  .replace(/[^a-z0-9]+/g, '.')
                  .replace(/^\.|\.$/g, '') || teacher.id,
              namaLengkap: displayName,
              role: inferredRole,
              email: teacher.email || `${teacher.id}@sekolah.sch.id`,
              nomorInduk: teacher.nip && teacher.nip !== '-' ? teacher.nip : teacher.nuptk || '-',
              kelasTerkait: inferClassFromTeacher(teacher),
              jabatan: teacher.jabatan || teacher.mataPelajaran || 'Guru / Staf Sekolah',
              telepon: teacher.telepon || '-'
            };

        return { success: true, user: resolvedUser };
      }
    }

    const hasAnyNipOrNuptk = candidates.some(
      t => normalizeIdentityNumber(t.nip) || normalizeIdentityNumber(t.nuptk)
    );
    return {
      success: false,
      error: hasAnyNipOrNuptk
        ? 'Kata sandi salah. Gunakan NIP guru yang tertera pada Data Guru & Staf.'
        : 'NIP guru/staf tersebut belum diisi pada menu Data Guru & Staf.'
    };
  }

  // 2. Check Kepala Sekolah from schoolProfile
  if (
    schoolProfile.kepalaSekolah &&
    doesNameMatch(trimmedUser, [schoolProfile.kepalaSekolah])
  ) {
    if (matchesSecret(trimmedPass, [schoolProfile.nipKepalaSekolah])) {
      return {
        success: true,
        user: {
          id: 'usr-kepsek-profile',
          username:
            normalizeText(stripAcademicTitle(schoolProfile.kepalaSekolah))
              .replace(/[^a-z0-9]+/g, '.')
              .replace(/^\.|\.$/g, '') || 'kepala.sekolah',
          namaLengkap: schoolProfile.kepalaSekolah,
          role: 'super_admin',
          email: schoolProfile.email || 'kepala.sekolah@sekolah.sch.id',
          nomorInduk: schoolProfile.nipKepalaSekolah || '-',
          jabatan: `Kepala ${schoolProfile.namaSekolah}`,
          telepon: schoolProfile.telepon || '-'
        }
      };
    }

    return {
      success: false,
      error: 'Kata sandi (NIP) Kepala Sekolah tidak sesuai dengan data Profil Sekolah.'
    };
  }

  // 3. Fallback to registered UserAccount entries (admin, siswa, orang_tua, registered users)
  const matchedUsers = users.filter(u => {
    const uNameNorm = normalizeText(u.username);
    const uEmailNorm = normalizeText(u.email);
    const queryNorm = normalizeText(trimmedUser);
    return (
      uNameNorm === queryNorm ||
      (uEmailNorm && uEmailNorm === queryNorm) ||
      doesNameMatch(trimmedUser, [u.namaLengkap])
    );
  });

  if (matchedUsers.length > 0) {
    for (const user of matchedUsers) {
      const secrets: (string | undefined)[] = [];
      if (user.password) {
        secrets.push(user.password);
      }
      if (normalizeIdentityNumber(user.nomorInduk)) {
        secrets.push(user.nomorInduk);
      }

      if (secrets.length > 0 && matchesSecret(trimmedPass, secrets)) {
        return { success: true, user };
      }
    }

    return {
      success: false,
      error: 'Kata sandi salah. Pastikan kata sandi atau NIP/NISN sesuai dengan data aplikasi.'
    };
  }

  return {
    success: false,
    error: 'Nama guru atau username tidak ditemukan dalam data aplikasi.'
  };
};
