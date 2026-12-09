import {
  SchoolProfile,
  UserAccount,
  Student,
  Teacher,
  AttendanceRecord,
  PicketLog,
  SchoolLetter,
  SchoolEvent,
  ActivityDocumentation,
  AcademicGrade,
  NotificationItem,
  CurriculumDocument,
  ThemeConfig,
} from '../types';
import { AdmUjianState } from '../types/exam';

export const SIMS_SNAPSHOT_META_KEY = 'sims_sd_snapshot_meta_v1';
export const SIMS_EMERGENCY_BACKUP_KEY = 'sims_sd_emergency_local_backup_v1';

export interface SnapshotMeta {
  syncedUpdatedAt: number;
  localDirtyAt: number;
}

export interface SimsSharedSnapshotData {
  schoolProfile: SchoolProfile;
  users: UserAccount[];
  students: Student[];
  teachers: Teacher[];
  attendance: AttendanceRecord[];
  picketLog: PicketLog;
  picketLogsByDate: Record<string, PicketLog>;
  letters: SchoolLetter[];
  events: SchoolEvent[];
  documentations: ActivityDocumentation[];
  grades: AcademicGrade[];
  curriculumDocs: CurriculumDocument[];
  themeConfig: ThemeConfig;
  notifications: NotificationItem[];
  admUjian: AdmUjianState;
}

export interface ServerSnapshotResponse {
  exists: boolean;
  updatedAt?: number;
  version?: number;
  data?: Partial<SimsSharedSnapshotData>;
}

export interface SnapshotHistoryItem {
  id: string;
  updatedAt: number;
  version: number;
  sizeBytes: number;
  namaSekolah: string;
  kepalaSekolah: string;
  teachersCount: number;
  studentsCount: number;
}

export interface EmergencyLocalBackup {
  savedAt: number;
  reason: string;
  data: SimsSharedSnapshotData;
}

const DEFAULT_USER_IDS = new Set([
  'usr-admin-1',
  'usr-guru-1',
  'usr-siswa-1',
  'usr-ortu-1',
]);

/**
 * Detects whether a snapshot contains only untouched factory mock data
 * (no custom school profile, no extra teachers/students, no uploaded logo/photos).
 */
export const isDefaultMockSnapshot = (
  data?: Partial<SimsSharedSnapshotData> | null
): boolean => {
  if (!data || !data.schoolProfile) return true;

  const p = data.schoolProfile;
  const isDefaultSchool =
    p.namaSekolah === 'SD Negeri 002 Sei Beduk Kota Batam' &&
    p.npsn === '10404456' &&
    p.kepalaSekolah === 'Hj. Nurhayati, S.Pd., M.M.' &&
    !p.logoUrl;

  if (!isDefaultSchool) return false;

  const users = Array.isArray(data.users) ? data.users : [];
  const adminUser = users.find((u) => u.id === 'usr-admin-1');
  const hasCustomUsers =
    users.length !== 4 ||
    users.some((u) => !DEFAULT_USER_IDS.has(u.id)) ||
    !adminUser ||
    adminUser.namaLengkap !== 'Ismail, S.Pd.I., M.Pd' ||
    adminUser.username !== 'admin' ||
    adminUser.email !== 'ismailspdi37@gmail.com' ||
    (adminUser.password !== undefined && adminUser.password !== 'admin');
  if (hasCustomUsers) return false;

  const teachers = Array.isArray(data.teachers) ? data.teachers : [];
  if (
    teachers.length !== 6 ||
    teachers[0]?.namaLengkap !== 'Zuraida' ||
    teachers[1]?.namaLengkap !== 'Dedi Saputra'
  ) {
    return false;
  }

  const students = Array.isArray(data.students) ? data.students : [];
  if (
    students.length !== 14 ||
    students[0]?.namaLengkap !== 'Raffi Ahmad Pratama' ||
    students.some((s) => Boolean(s.fotoUrl))
  ) {
    return false;
  }

  const events = Array.isArray(data.events) ? data.events : [];
  if (
    events.length !== 2 ||
    events.some((ev) => Boolean(ev.fotoKegiatan && ev.fotoKegiatan.length > 0))
  ) {
    return false;
  }

  const letters = Array.isArray(data.letters) ? data.letters : [];
  if (letters.length !== 2) return false;

  const grades = Array.isArray(data.grades) ? data.grades : [];
  if (grades.length !== 4) return false;

  const documentations = Array.isArray(data.documentations) ? data.documentations : [];
  if (documentations.length !== 1) return false;

  const curriculumDocs = Array.isArray(data.curriculumDocs) ? data.curriculumDocs : [];
  if (curriculumDocs.length !== 4) return false;

  if (
    data.admUjian?.settings &&
    (data.admUjian.settings.namaSekolah !== 'SD Negeri 002 Sei Beduk Kota Batam' ||
      data.admUjian.settings.kepalaSekolah !== 'Hj. Nurhayati, S.Pd., M.M.' ||
      (data.admUjian.participants?.length ?? 14) !== 14)
  ) {
    return false;
  }

  return true;
};

export const saveEmergencyLocalBackup = (
  data: SimsSharedSnapshotData,
  reason: string
): void => {
  try {
    if (isDefaultMockSnapshot(data)) return;
    const payload: EmergencyLocalBackup = {
      savedAt: Date.now(),
      reason,
      data,
    };
    localStorage.setItem(SIMS_EMERGENCY_BACKUP_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota errors
  }
};

export const getEmergencyLocalBackup = (): EmergencyLocalBackup | null => {
  try {
    const raw = localStorage.getItem(SIMS_EMERGENCY_BACKUP_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<EmergencyLocalBackup>;
    if (parsed?.data && typeof parsed.savedAt === 'number') {
      return parsed as EmergencyLocalBackup;
    }
    return null;
  } catch {
    return null;
  }
};

export const getSnapshotMeta = (): SnapshotMeta | null => {
  try {
    const raw = localStorage.getItem(SIMS_SNAPSHOT_META_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SnapshotMeta>;
    if (
      typeof parsed?.syncedUpdatedAt === 'number' &&
      typeof parsed?.localDirtyAt === 'number'
    ) {
      return {
        syncedUpdatedAt: parsed.syncedUpdatedAt,
        localDirtyAt: parsed.localDirtyAt,
      };
    }
    return null;
  } catch {
    return null;
  }
};

export const setSnapshotMeta = (meta: SnapshotMeta): void => {
  try {
    localStorage.setItem(SIMS_SNAPSHOT_META_KEY, JSON.stringify(meta));
  } catch {
    // ignore storage quota errors
  }
};

export const hasExistingLocalStorageData = (keys: string[]): boolean => {
  try {
    return keys.some((k) => localStorage.getItem(k) !== null);
  } catch {
    return false;
  }
};

export const fetchLatestServerSnapshot = async (): Promise<ServerSnapshotResponse> => {
  try {
    const apiRes = await fetch('/api/sims-state', { cache: 'no-store' });
    if (apiRes.ok) {
      const parsed = (await apiRes.json()) as ServerSnapshotResponse;
      if (parsed && typeof parsed.exists === 'boolean') {
        if (parsed.exists) return parsed;
      }
    }
  } catch {
    // Fallback to static snapshot bundled in /public
  }

  try {
    const staticRes = await fetch('/sims-latest-snapshot.json', { cache: 'no-store' });
    if (staticRes.ok) {
      const parsed = (await staticRes.json()) as {
        updatedAt?: number;
        version?: number;
        data?: Partial<SimsSharedSnapshotData>;
      };
      if (parsed?.data && typeof parsed.updatedAt === 'number') {
        return {
          exists: true,
          updatedAt: parsed.updatedAt,
          version: parsed.version || 1,
          data: parsed.data,
        };
      }
    }
  } catch {
    // No static snapshot available
  }

  return { exists: false };
};

export const pushServerSnapshot = async (
  updatedAt: number,
  data: SimsSharedSnapshotData,
  options?: { force?: boolean }
): Promise<{
  ok: boolean;
  updatedAt?: number;
  version?: number;
  skippedDefaultOverwrite?: boolean;
}> => {
  try {
    const res = await fetch('/api/sims-state', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        updatedAt,
        data,
        force: Boolean(options?.force),
      }),
    });
    if (!res.ok) return { ok: false };
    const json = (await res.json()) as {
      ok?: boolean;
      updatedAt?: number;
      version?: number;
      skippedDefaultOverwrite?: boolean;
    };
    return {
      ok: Boolean(json?.ok),
      updatedAt: json?.updatedAt ?? updatedAt,
      version: json?.version,
      skippedDefaultOverwrite: Boolean(json?.skippedDefaultOverwrite),
    };
  } catch {
    return { ok: false };
  }
};

export const fetchSnapshotHistory = async (): Promise<SnapshotHistoryItem[]> => {
  try {
    const res = await fetch('/api/sims-state/history', { cache: 'no-store' });
    if (!res.ok) return [];
    const json = (await res.json()) as { items?: SnapshotHistoryItem[] };
    return Array.isArray(json.items) ? json.items : [];
  } catch {
    return [];
  }
};

export const restoreSnapshotFromHistory = async (
  id: string
): Promise<ServerSnapshotResponse> => {
  const res = await fetch('/api/sims-state/restore-history', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id }),
  });
  if (!res.ok) {
    throw new Error('Gagal memulihkan snapshot dari riwayat server.');
  }
  return (await res.json()) as ServerSnapshotResponse;
};
