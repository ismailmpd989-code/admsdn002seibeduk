import { SchoolProfile, Teacher } from '../types';

export interface ResolvedSigner {
  key: string;
  nama: string;
  jabatan: string;
  nip: string;
}

export const formatTeacherDisplayName = (teacher: Teacher): string => {
  const baseName = (teacher.namaLengkap || '').trim();
  const gelar = (teacher.gelar || '').trim();
  if (!gelar || gelar === '-' || baseName.toLowerCase().includes(gelar.toLowerCase())) {
    return baseName;
  }
  return `${baseName}, ${gelar}`;
};

export const pickDefaultStaffTeacher = (teachers: Teacher[]): Teacher | undefined => {
  if (!teachers || teachers.length === 0) return undefined;
  const staffMatch = teachers.find(t => {
    const text = `${t.jabatan || ''} ${t.mataPelajaran || ''}`.toLowerCase();
    return (
      text.includes('tata usaha') ||
      text.includes('ktu') ||
      text.includes('staf') ||
      text.includes('administrasi') ||
      text.includes('operator') ||
      text.includes('tu ') ||
      text.endsWith(' tu')
    );
  });
  return staffMatch || teachers[0];
};

export const pickDefaultClassTeacher = (teachers: Teacher[], kelas?: string): Teacher | undefined => {
  if (!teachers || teachers.length === 0) return undefined;
  if (kelas) {
    const cleanKelas = kelas.toLowerCase().trim();
    const gradeNum = cleanKelas.replace(/[^\d]/g, '');
    const exactMatch = teachers.find(t =>
      `${t.jabatan || ''} ${t.mataPelajaran || ''}`.toLowerCase().includes(cleanKelas)
    );
    if (exactMatch) return exactMatch;

    if (gradeNum) {
      const gradeMatch = teachers.find(t =>
        `${t.jabatan || ''} ${t.mataPelajaran || ''}`.toLowerCase().includes(`kelas ${gradeNum}`)
      );
      if (gradeMatch) return gradeMatch;
    }
  }
  return teachers[0];
};

export const resolveSignerFromDirectory = (
  teachers: Teacher[],
  schoolProfile: SchoolProfile,
  selectedKey?: string,
  roleFallback: 'kepala' | 'staf' | 'guru' = 'staf',
  kelasHint?: string
): ResolvedSigner => {
  if (selectedKey === '__kepala_sekolah__' || (!selectedKey && roleFallback === 'kepala')) {
    return {
      key: '__kepala_sekolah__',
      nama: schoolProfile.kepalaSekolah || '-',
      jabatan: `Kepala ${schoolProfile.namaSekolah}`,
      nip: schoolProfile.nipKepalaSekolah || '-'
    };
  }

  const matchedTeacher = selectedKey
    ? teachers.find(t => t.id === selectedKey)
    : undefined;

  const targetTeacher =
    matchedTeacher ||
    (roleFallback === 'guru'
      ? pickDefaultClassTeacher(teachers, kelasHint)
      : pickDefaultStaffTeacher(teachers));

  if (targetTeacher) {
    return {
      key: targetTeacher.id,
      nama: formatTeacherDisplayName(targetTeacher),
      jabatan: targetTeacher.jabatan || targetTeacher.mataPelajaran || 'Guru / Staf Sekolah',
      nip: targetTeacher.nip || '-'
    };
  }

  return {
    key: '',
    nama: 'Belum ada data guru/staf',
    jabatan: 'Tambahkan pada menu Data Guru & Staf',
    nip: '-'
  };
};
