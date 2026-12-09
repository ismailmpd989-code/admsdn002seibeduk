import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { 
  SchoolProfile, 
  UserAccount, 
  UserRole, 
  Student, 
  Teacher, 
  AttendanceRecord, 
  PicketLog, 
  SchoolLetter, 
  SchoolEvent, 
  ActivityDocumentation, 
  AcademicGrade, 
  NotificationItem,
  AttendanceStatus,
  CurriculumDocument,
  ThemeConfig
} from '../types';
import { AdmUjianState } from '../types/exam';
import { 
  initialSchoolProfile, 
  initialUsers, 
  initialStudents, 
  initialTeachers, 
  initialAttendance, 
  initialPicketLog, 
  initialLetters, 
  initialEvents, 
  initialDocumentations, 
  initialAcademicGrades, 
  initialNotifications,
  initialCurriculumDocuments,
  initialThemeConfig
} from '../data/mockData';
import { ADM_UJIAN_STORAGE_KEY, createInitialAdmUjianState } from '../components/exam/examDefaults';
import {
  SimsSharedSnapshotData,
  fetchLatestServerSnapshot,
  getSnapshotMeta,
  hasExistingLocalStorageData,
  isDefaultMockSnapshot,
  pushServerSnapshot,
  saveEmergencyLocalBackup,
  setSnapshotMeta,
} from '../services/stateSyncService';
import { canAccessTab, getDefaultTabForUser } from '../utils/accessControl';
import { formatTeacherDisplayName } from '../utils/teacherHelpers';

interface AppContextType {
  schoolProfile: SchoolProfile;
  updateSchoolProfile: (profile: SchoolProfile) => void;
  currentUser: UserAccount;
  setCurrentUser: (user: UserAccount) => void;
  isLoggedIn: boolean;
  setIsLoggedIn: (val: boolean) => void;
  login: (user: UserAccount) => void;
  logout: () => void;
  users: UserAccount[];
  addUser: (user: Omit<UserAccount, 'id'>) => void;
  updateUser: (id: string, user: Partial<UserAccount>) => void;
  deleteUser: (id: string) => void;
  registerUser: (userData: Omit<UserAccount, 'id'>) => UserAccount;
  students: Student[];
  addStudent: (student: Omit<Student, 'id'>) => void;
  updateStudent: (id: string, student: Partial<Student>) => void;
  deleteStudent: (id: string) => void;
  deleteManyStudents: (ids: string[]) => void;
  importStudents: (importedList: Omit<Student, 'id'>[], mode?: 'append' | 'replace') => number;
  teachers: Teacher[];
  addTeacher: (teacher: Omit<Teacher, 'id'>) => void;
  updateTeacher: (id: string, teacher: Partial<Teacher>) => void;
  deleteTeacher: (id: string) => void;
  deleteManyTeachers: (ids: string[]) => void;
  importTeachers: (importedList: Omit<Teacher, 'id'>[], mode?: 'append' | 'replace') => number;
  attendance: AttendanceRecord[];
  updateAttendance: (siswaId: string, status: AttendanceStatus, keterangan?: string, targetDate?: string) => void;
  markAllClassPresent: (kelas: string, targetDate?: string) => void;
  picketLog: PicketLog;
  picketSavedDates: string[];
  changePicketDate: (newDate: string) => void;
  updatePicketOfficers: (petugasPiket: string[]) => void;
  addLateStudent: (late: { namaSiswa: string; kelas: string; jamMasuk: string; alasan: string; tindakan: string }) => void;
  addAbsentTeacher: (item: { namaGuru: string; mapel: string; kelas: string; jamKe: string; keterangan: string; tugasDiberikan: string; guruPengganti?: string }) => void;
  addGuest: (guest: { namaTamu: string; asalInstansi: string; keperluan: string; bertemuDengan: string; jamKunjungan: string; noHp: string }) => void;
  updatePicketCondition: (status: 'Kondusif' | 'Perlu Perhatian' | 'Darurat', catatan: string) => void;
  letters: SchoolLetter[];
  addLetter: (letter: Omit<SchoolLetter, 'id'>) => void;
  updateLetter: (id: string, fields: Partial<SchoolLetter>) => void;
  updateLetterDisposition: (id: string, status: SchoolLetter['statusDisposisi'], catatan: string) => void;
  deleteLetter: (id: string) => void;
  events: SchoolEvent[];
  addEvent: (event: Omit<SchoolEvent, 'id'>) => void;
  updateEvent: (id: string, event: Partial<SchoolEvent>) => void;
  deleteEvent: (id: string) => void;
  documentations: ActivityDocumentation[];
  addDocumentation: (doc: Omit<ActivityDocumentation, 'id'>) => void;
  deleteDocumentation: (id: string) => void;
  grades: AcademicGrade[];
  addOrUpdateGrade: (grade: Omit<AcademicGrade, 'id'>, existingId?: string) => void;
  curriculumDocs: CurriculumDocument[];
  addCurriculumDoc: (doc: Omit<CurriculumDocument, 'id'>) => void;
  updateCurriculumDoc: (id: string, doc: Partial<CurriculumDocument>) => void;
  deleteCurriculumDoc: (id: string) => void;
  themeConfig: ThemeConfig;
  updateThemeConfig: (config: Partial<ThemeConfig>) => void;
  resetThemeConfig: () => void;
  notifications: NotificationItem[];
  unreadNotificationsCount: number;
  markNotificationAsRead: (id: string) => void;
  markAllNotificationsAsRead: () => void;
  sendBroadcastNotification: (judul: string, pesan: string, kategori: NotificationItem['kategori'], targetRole?: UserRole | 'all') => void;
  admUjianState: AdmUjianState;
  setAdmUjianState: React.Dispatch<React.SetStateAction<AdmUjianState>>;
  syncLatestSnapshotNow: () => Promise<boolean>;
  pullLatestSnapshotNow: () => Promise<boolean>;
  getFullBackupSnapshot: () => SimsSharedSnapshotData;
  restoreFullBackupSnapshot: (data: Partial<SimsSharedSnapshotData>) => Promise<boolean>;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  soundEnabled: boolean;
  toggleSound: () => void;
  triggerAudioChime: () => void;
  resetAllData: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const STORAGE_KEYS = {
  PROFILE: 'sims_sd_school_profile_v3',
  CURRENT_USER: 'sims_sd_current_user_v3',
  USERS: 'sims_sd_users_v3',
  STUDENTS: 'sims_sd_students_v3',
  TEACHERS: 'sims_sd_teachers_v3',
  ATTENDANCE: 'sims_sd_attendance_v3',
  PICKET: 'sims_sd_picket_v3',
  PICKET_BY_DATE: 'sims_sd_picket_by_date_v1',
  LETTERS: 'sims_sd_letters_v3',
  EVENTS: 'sims_sd_events_v3',
  DOCS: 'sims_sd_documentations_v3',
  GRADES: 'sims_sd_grades_v3',
  CURRICULUM: 'sims_sd_curriculum_v3',
  THEME: 'sims_sd_theme_v3',
  NOTIFICATIONS: 'sims_sd_notifications_v3',
  SOUND: 'sims_sd_sound_enabled_v3',
  AUTH_STATUS: 'sims_sd_auth_status_v3',
  ADM_UJIAN: ADM_UJIAN_STORAGE_KEY
};

const LEGACY_ADMIN_NAME = 'Rahmat Hidayat, S.Kom.';
const NEW_ADMIN_NAME = 'Ismail, S.Pd.I., M.Pd';

const migrateLegacyAdminUser = (u: UserAccount): UserAccount => {
  if (u.namaLengkap !== LEGACY_ADMIN_NAME) return u;
  return {
    ...u,
    namaLengkap: NEW_ADMIN_NAME,
    email: u.email === 'admin.tu@sdn002seibeduk.sch.id' ? 'ismailspdi37@gmail.com' : u.email,
  };
};

const migrateLegacyEvent = (ev: SchoolEvent): SchoolEvent =>
  ev.penanggungJawab?.includes(LEGACY_ADMIN_NAME)
    ? { ...ev, penanggungJawab: ev.penanggungJawab.replaceAll(LEGACY_ADMIN_NAME, NEW_ADMIN_NAME) }
    : ev;

const migrateLegacyNotification = (n: NotificationItem): NotificationItem =>
  n.pesan?.includes(LEGACY_ADMIN_NAME) || n.judul?.includes(LEGACY_ADMIN_NAME)
    ? {
        ...n,
        judul: n.judul.replaceAll(LEGACY_ADMIN_NAME, NEW_ADMIN_NAME),
        pesan: n.pesan.replaceAll(LEGACY_ADMIN_NAME, NEW_ADMIN_NAME),
      }
    : n;

const ensureUniqueIds = <T extends { id?: string }>(items: T[], prefix: string): T[] => {
  const seen = new Set<string>();
  return items.map((item, idx) => {
    const rawId = typeof item.id === 'string' ? item.id.trim() : '';
    const isInvalid = !rawId || rawId === 'undefined' || rawId === 'peserta-undefined' || seen.has(rawId);
    let nextId = rawId;
    if (isInvalid) {
      let seq = idx + 1;
      do {
        nextId = `${prefix}-${seq}`;
        seq += 1;
      } while (seen.has(nextId));
    }
    seen.add(nextId);
    return item.id === nextId ? item : { ...item, id: nextId };
  });
};

const normalizeAdmUjianState = (adm: AdmUjianState): AdmUjianState => ({
  ...adm,
  participants: Array.isArray(adm.participants)
    ? ensureUniqueIds(adm.participants, 'peserta')
    : [],
  rooms: Array.isArray(adm.rooms) ? ensureUniqueIds(adm.rooms, 'ruang') : [],
  committee: Array.isArray(adm.committee) ? ensureUniqueIds(adm.committee, 'pan') : [],
  schedules: Array.isArray(adm.schedules) ? ensureUniqueIds(adm.schedules, 'jdw') : [],
});

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [schoolProfile, setSchoolProfile] = useState<SchoolProfile>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.PROFILE);
    return saved ? JSON.parse(saved) : initialSchoolProfile;
  });

  const [users, setUsers] = useState<UserAccount[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.USERS);
    const parsed: UserAccount[] = saved ? JSON.parse(saved) : initialUsers;
    return Array.isArray(parsed)
      ? ensureUniqueIds(parsed.map(migrateLegacyAdminUser), 'usr')
      : initialUsers;
  });

  const [currentUser, setCurrentUser] = useState<UserAccount>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    if (saved) {
      try {
        return migrateLegacyAdminUser(JSON.parse(saved));
      } catch (e) { /* ignore */ }
    }
    return initialUsers[0]; // Super Admin by default
  });

  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.AUTH_STATUS);
    return saved !== null ? JSON.parse(saved) : true;
  });

  const [students, setStudents] = useState<Student[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.STUDENTS);
    const parsed: Student[] = saved ? JSON.parse(saved) : initialStudents;
    return Array.isArray(parsed) ? ensureUniqueIds(parsed, 'std') : initialStudents;
  });

  const [teachers, setTeachers] = useState<Teacher[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.TEACHERS);
    const parsed: Teacher[] = saved ? JSON.parse(saved) : initialTeachers;
    return Array.isArray(parsed) ? ensureUniqueIds(parsed, 'tch') : initialTeachers;
  });

  const [attendance, setAttendance] = useState<AttendanceRecord[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.ATTENDANCE);
    const parsed: AttendanceRecord[] = saved ? JSON.parse(saved) : initialAttendance;
    return Array.isArray(parsed) ? ensureUniqueIds(parsed, 'att') : initialAttendance;
  });

  const [picketLog, setPicketLog] = useState<PicketLog>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.PICKET);
    return saved ? JSON.parse(saved) : initialPicketLog;
  });

  const [picketLogsByDate, setPicketLogsByDate] = useState<Record<string, PicketLog>>(() => {
    const savedMap = localStorage.getItem(STORAGE_KEYS.PICKET_BY_DATE);
    if (savedMap) {
      try {
        const parsed = JSON.parse(savedMap) as Record<string, PicketLog>;
        if (parsed && typeof parsed === 'object') return parsed;
      } catch {
        /* ignore */
      }
    }
    const savedCurrent = localStorage.getItem(STORAGE_KEYS.PICKET);
    const baseLog: PicketLog = savedCurrent ? JSON.parse(savedCurrent) : initialPicketLog;
    return { [baseLog.tanggal]: baseLog };
  });

  const [letters, setLetters] = useState<SchoolLetter[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.LETTERS);
    const parsed: SchoolLetter[] = saved ? JSON.parse(saved) : initialLetters;
    return Array.isArray(parsed) ? ensureUniqueIds(parsed, 'ltr') : initialLetters;
  });

  const [events, setEvents] = useState<SchoolEvent[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.EVENTS);
    const parsed: SchoolEvent[] = saved ? JSON.parse(saved) : initialEvents;
    return Array.isArray(parsed) ? ensureUniqueIds(parsed.map(migrateLegacyEvent), 'ev') : initialEvents;
  });

  const [documentations, setDocumentations] = useState<ActivityDocumentation[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.DOCS);
    const parsed: ActivityDocumentation[] = saved ? JSON.parse(saved) : initialDocumentations;
    return Array.isArray(parsed) ? ensureUniqueIds(parsed, 'doc') : initialDocumentations;
  });

  const [grades, setGrades] = useState<AcademicGrade[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.GRADES);
    const parsed: AcademicGrade[] = saved ? JSON.parse(saved) : initialAcademicGrades;
    return Array.isArray(parsed) ? ensureUniqueIds(parsed, 'grd') : initialAcademicGrades;
  });

  const [curriculumDocs, setCurriculumDocs] = useState<CurriculumDocument[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.CURRICULUM);
    const parsed: CurriculumDocument[] = saved ? JSON.parse(saved) : initialCurriculumDocuments;
    return Array.isArray(parsed) ? ensureUniqueIds(parsed, 'cur') : initialCurriculumDocuments;
  });

  const [themeConfig, setThemeConfig] = useState<ThemeConfig>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    return saved ? JSON.parse(saved) : initialThemeConfig;
  });

  const [notifications, setNotifications] = useState<NotificationItem[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
    const parsed: NotificationItem[] = saved ? JSON.parse(saved) : initialNotifications;
    return Array.isArray(parsed)
      ? ensureUniqueIds(parsed.map(migrateLegacyNotification), 'notif')
      : initialNotifications;
  });

  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.SOUND);
    return saved !== null ? JSON.parse(saved) : true;
  });

  const [admUjianState, setAdmUjianState] = useState<AdmUjianState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ADM_UJIAN);
      if (saved) {
        const parsed = JSON.parse(saved) as AdmUjianState;
        if (parsed?.settings && Array.isArray(parsed?.participants)) {
          return normalizeAdmUjianState(parsed);
        }
      }
    } catch {
      /* ignore */
    }
    return createInitialAdmUjianState(initialSchoolProfile, initialStudents, initialTeachers);
  });

  const [activeTab, setActiveTabState] = useState<string>(() => getDefaultTabForUser(currentUser));

  const syncReadyRef = useRef(false);
  const suppressNextPushRef = useRef(false);
  const suppressAutoPushUntilRef = useRef<number>(0);
  const lastPushedJsonRef = useRef<string>('');
  const pushDebounceTimerRef = useRef<number | null>(null);
  const hadLocalDataOnBootRef = useRef<boolean | null>(null);
  if (hadLocalDataOnBootRef.current === null) {
    hadLocalDataOnBootRef.current = hasExistingLocalStorageData([
      STORAGE_KEYS.PROFILE,
      STORAGE_KEYS.USERS,
      STORAGE_KEYS.STUDENTS,
      STORAGE_KEYS.TEACHERS,
      STORAGE_KEYS.ATTENDANCE,
      STORAGE_KEYS.PICKET,
      STORAGE_KEYS.PICKET_BY_DATE,
      STORAGE_KEYS.LETTERS,
      STORAGE_KEYS.EVENTS,
      STORAGE_KEYS.DOCS,
      STORAGE_KEYS.GRADES,
      STORAGE_KEYS.CURRICULUM,
      STORAGE_KEYS.THEME,
      STORAGE_KEYS.NOTIFICATIONS,
      STORAGE_KEYS.ADM_UJIAN,
    ]);
  }

  const setActiveTab = (tab: string) => {
    if (canAccessTab(currentUser, tab)) {
      setActiveTabState(tab);
    } else {
      setActiveTabState(getDefaultTabForUser(currentUser));
    }
  };

  useEffect(() => {
    if (!canAccessTab(currentUser, activeTab)) {
      setActiveTabState(getDefaultTabForUser(currentUser));
    }
  }, [currentUser, activeTab]);

  // Sync to LocalStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(schoolProfile));
  }, [schoolProfile]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(currentUser));
  }, [currentUser]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.AUTH_STATUS, JSON.stringify(isLoggedIn));
  }, [isLoggedIn]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(students));
  }, [students]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.TEACHERS, JSON.stringify(teachers));
  }, [teachers]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ATTENDANCE, JSON.stringify(attendance));
  }, [attendance]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PICKET, JSON.stringify(picketLog));
    setPicketLogsByDate(prev => ({
      ...prev,
      [picketLog.tanggal]: picketLog
    }));
  }, [picketLog]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PICKET_BY_DATE, JSON.stringify(picketLogsByDate));
  }, [picketLogsByDate]);

  // Keep picket officers synced with live Data Guru & Staf
  useEffect(() => {
    if (teachers.length === 0) {
      if (picketLog.petugasPiket.length > 0) {
        setPicketLog(prev => ({ ...prev, petugasPiket: [] }));
      }
      return;
    }

    const validDisplayNames = new Set(teachers.map(t => formatTeacherDisplayName(t)));
    const validRawNames = new Set(teachers.map(t => t.namaLengkap.trim()));
    const isEveryValid =
      picketLog.petugasPiket.length > 0 &&
      picketLog.petugasPiket.every(name => validDisplayNames.has(name) || validRawNames.has(name));

    if (!isEveryValid) {
      const remaining = picketLog.petugasPiket.filter(
        name => validDisplayNames.has(name) || validRawNames.has(name)
      );
      const nextOfficers =
        remaining.length > 0
          ? remaining
          : teachers.slice(0, 2).map(t => formatTeacherDisplayName(t));

      setPicketLog(prev => ({
        ...prev,
        petugasPiket: nextOfficers
      }));
    }
  }, [teachers, picketLog.petugasPiket]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.LETTERS, JSON.stringify(letters));
  }, [letters]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(events));
    } catch (err) {
      console.warn('Gagal menyimpan sebagian foto agenda ke localStorage:', err);
    }
  }, [events]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.DOCS, JSON.stringify(documentations));
  }, [documentations]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.GRADES, JSON.stringify(grades));
  }, [grades]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CURRICULUM, JSON.stringify(curriculumDocs));
  }, [curriculumDocs]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.THEME, JSON.stringify(themeConfig));
  }, [themeConfig]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifications));
  }, [notifications]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SOUND, JSON.stringify(soundEnabled));
  }, [soundEnabled]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ADM_UJIAN, JSON.stringify(admUjianState));
    } catch {
      /* ignore */
    }
  }, [admUjianState]);

  const applyServerSnapshotData = useCallback((data: Partial<SimsSharedSnapshotData>) => {
    suppressNextPushRef.current = true;
    suppressAutoPushUntilRef.current = Date.now() + 1000;
    if (data.schoolProfile) setSchoolProfile(data.schoolProfile);
    if (Array.isArray(data.users) && data.users.length > 0) {
      const migratedUsers = ensureUniqueIds(data.users.map(migrateLegacyAdminUser), 'usr');
      setUsers(migratedUsers);
      setCurrentUser((prev) => {
        const prevMigrated = migrateLegacyAdminUser(prev);
        const matched = migratedUsers.find(
          (u) => u.id === prevMigrated.id || u.username === prevMigrated.username
        );
        return matched || migratedUsers[0];
      });
    }
    if (Array.isArray(data.students)) setStudents(ensureUniqueIds(data.students, 'std'));
    if (Array.isArray(data.teachers)) setTeachers(ensureUniqueIds(data.teachers, 'tch'));
    if (Array.isArray(data.attendance)) setAttendance(ensureUniqueIds(data.attendance, 'att'));
    if (data.picketLog) setPicketLog(data.picketLog);
    if (data.picketLogsByDate) setPicketLogsByDate(data.picketLogsByDate);
    if (Array.isArray(data.letters)) setLetters(ensureUniqueIds(data.letters, 'ltr'));
    if (Array.isArray(data.events)) {
      setEvents(ensureUniqueIds(data.events.map(migrateLegacyEvent), 'ev'));
    }
    if (Array.isArray(data.documentations)) {
      setDocumentations(ensureUniqueIds(data.documentations, 'doc'));
    }
    if (Array.isArray(data.grades)) setGrades(ensureUniqueIds(data.grades, 'grd'));
    if (Array.isArray(data.curriculumDocs)) {
      setCurriculumDocs(ensureUniqueIds(data.curriculumDocs, 'cur'));
    }
    if (data.themeConfig) setThemeConfig(data.themeConfig);
    if (Array.isArray(data.notifications)) {
      setNotifications(ensureUniqueIds(data.notifications.map(migrateLegacyNotification), 'notif'));
    }
    if (data.admUjian?.settings && Array.isArray(data.admUjian.participants)) {
      setAdmUjianState(normalizeAdmUjianState(data.admUjian));
    }
  }, []);

  const buildCurrentSnapshot = useCallback((): SimsSharedSnapshotData => ({
    schoolProfile,
    users,
    students,
    teachers,
    attendance,
    picketLog,
    picketLogsByDate,
    letters,
    events,
    documentations,
    grades,
    curriculumDocs,
    themeConfig,
    notifications,
    admUjian: admUjianState,
  }), [
    schoolProfile,
    users,
    students,
    teachers,
    attendance,
    picketLog,
    picketLogsByDate,
    letters,
    events,
    documentations,
    grades,
    curriculumDocs,
    themeConfig,
    notifications,
    admUjianState,
  ]);

  const initialSnapshotRef = useRef<SimsSharedSnapshotData | null>(null);
  initialSnapshotRef.current = buildCurrentSnapshot();

  // Initial Boot Sync: ensure Share & Publish load latest server/published data instead of resetting to mockData
  useEffect(() => {
    let active = true;
    const hadLocalData = Boolean(hadLocalDataOnBootRef.current);
    const meta = getSnapshotMeta();

    const syncOnMount = async () => {
      const server = await fetchLatestServerSnapshot();
      if (!active) return;

      const localSnapshot = initialSnapshotRef.current;
      const localIsCustom = localSnapshot ? !isDefaultMockSnapshot(localSnapshot) : false;

      if (server.exists && server.data) {
        const serverTs = server.updatedAt || 0;
        const serverIsDefault = isDefaultMockSnapshot(server.data);

        if (hadLocalData && localSnapshot && localIsCustom && serverIsDefault) {
          // RESCUE: Local browser holds real customized data (e.g. ISMAIL) while server only has default mock data.
          // Preserve local data and restore it to the server immediately.
          saveEmergencyLocalBackup(localSnapshot, 'Backup otomatis penyelamatan data lokal');
          const pushTs = Math.max(Date.now(), serverTs + 1);
          const pushed = await pushServerSnapshot(pushTs, localSnapshot, { force: true });
          if (pushed.ok) {
            lastPushedJsonRef.current = JSON.stringify(localSnapshot);
            setSnapshotMeta({
              syncedUpdatedAt: pushed.updatedAt || pushTs,
              localDirtyAt: pushed.updatedAt || pushTs,
            });
          }
        } else {
          const shouldHydrate =
            !hadLocalData ||
            (!localIsCustom && !serverIsDefault) ||
            (meta !== null &&
              serverTs > meta.syncedUpdatedAt &&
              serverTs >= meta.localDirtyAt);

          if (shouldHydrate) {
            if (hadLocalData && localSnapshot && localIsCustom) {
              saveEmergencyLocalBackup(localSnapshot, 'Sebelum pembaruan dari snapshot server');
            }
            applyServerSnapshotData(server.data);
            lastPushedJsonRef.current = JSON.stringify({
              ...localSnapshot,
              ...server.data,
            });
            setSnapshotMeta({
              syncedUpdatedAt: serverTs || Date.now(),
              localDirtyAt: serverTs || Date.now(),
            });
          } else if (localSnapshot && localIsCustom) {
            // Only push local edits back to server when local data actually has custom changes
            const pushTs = Math.max(Date.now(), serverTs + 1);
            const pushed = await pushServerSnapshot(pushTs, localSnapshot);
            if (pushed.ok && !pushed.skippedDefaultOverwrite) {
              lastPushedJsonRef.current = JSON.stringify(localSnapshot);
              setSnapshotMeta({
                syncedUpdatedAt: pushed.updatedAt || pushTs,
                localDirtyAt: pushed.updatedAt || pushTs,
              });
            }
          }
        }
      } else if (localSnapshot && localIsCustom) {
        const initialTs = Date.now();
        const pushed = await pushServerSnapshot(initialTs, localSnapshot, { force: true });
        if (pushed.ok) {
          lastPushedJsonRef.current = JSON.stringify(localSnapshot);
          setSnapshotMeta({
            syncedUpdatedAt: pushed.updatedAt || initialTs,
            localDirtyAt: pushed.updatedAt || initialTs,
          });
        }
      }

      suppressAutoPushUntilRef.current = Date.now() + 900;
      syncReadyRef.current = true;
    };

    void syncOnMount();

    return () => {
      active = false;
    };
  }, [applyServerSnapshotData]);

  // Auto-save every subsequent state mutation to server snapshot so Share & Publish carry latest data
  useEffect(() => {
    if (!syncReadyRef.current) return;
    if (suppressNextPushRef.current || Date.now() < suppressAutoPushUntilRef.current) {
      suppressNextPushRef.current = false;
      return;
    }

    const snapshotToPush = buildCurrentSnapshot();
    if (isDefaultMockSnapshot(snapshotToPush)) {
      return;
    }
    const serialized = JSON.stringify(snapshotToPush);
    if (serialized === lastPushedJsonRef.current) {
      return;
    }

    const dirtyAt = Date.now();
    const existingMeta = getSnapshotMeta();
    setSnapshotMeta({
      syncedUpdatedAt: existingMeta?.syncedUpdatedAt || 0,
      localDirtyAt: dirtyAt,
    });

    if (pushDebounceTimerRef.current) {
      window.clearTimeout(pushDebounceTimerRef.current);
    }

    pushDebounceTimerRef.current = window.setTimeout(async () => {
      const res = await pushServerSnapshot(dirtyAt, snapshotToPush);
      if (res.ok && !res.skippedDefaultOverwrite) {
        lastPushedJsonRef.current = serialized;
        setSnapshotMeta({
          syncedUpdatedAt: res.updatedAt || dirtyAt,
          localDirtyAt: dirtyAt,
        });
      }
    }, 450);

    return () => {
      if (pushDebounceTimerRef.current) {
        window.clearTimeout(pushDebounceTimerRef.current);
      }
    };
  }, [buildCurrentSnapshot]);

  const syncLatestSnapshotNow = useCallback(async (): Promise<boolean> => {
    const ts = Date.now();
    const snapshot = buildCurrentSnapshot();
    const res = await pushServerSnapshot(ts, snapshot, { force: true });
    if (res.ok) {
      lastPushedJsonRef.current = JSON.stringify(snapshot);
      setSnapshotMeta({
        syncedUpdatedAt: res.updatedAt || ts,
        localDirtyAt: ts,
      });
      return true;
    }
    return false;
  }, [buildCurrentSnapshot]);

  const pullLatestSnapshotNow = useCallback(async (): Promise<boolean> => {
    const server = await fetchLatestServerSnapshot();
    if (server.exists && server.data) {
      const current = buildCurrentSnapshot();
      if (!isDefaultMockSnapshot(current)) {
        saveEmergencyLocalBackup(current, 'Sebelum menarik data dari server');
      }
      const ts = server.updatedAt || Date.now();
      applyServerSnapshotData(server.data);
      lastPushedJsonRef.current = JSON.stringify({
        ...current,
        ...server.data,
      });
      setSnapshotMeta({ syncedUpdatedAt: ts, localDirtyAt: ts });
      return true;
    }
    return false;
  }, [applyServerSnapshotData, buildCurrentSnapshot]);

  const getFullBackupSnapshot = useCallback((): SimsSharedSnapshotData => {
    return buildCurrentSnapshot();
  }, [buildCurrentSnapshot]);

  const restoreFullBackupSnapshot = useCallback(
    async (data: Partial<SimsSharedSnapshotData>): Promise<boolean> => {
      const ts = Date.now();
      const base = buildCurrentSnapshot();
      if (!isDefaultMockSnapshot(base)) {
        saveEmergencyLocalBackup(base, 'Sebelum proses restore data');
      }
      const merged: SimsSharedSnapshotData = {
        ...base,
        ...data,
      };
      applyServerSnapshotData(merged);
      lastPushedJsonRef.current = JSON.stringify(merged);
      const res = await pushServerSnapshot(ts, merged, { force: true });
      setSnapshotMeta({
        syncedUpdatedAt: res.updatedAt || ts,
        localDirtyAt: ts,
      });
      return true;
    },
    [applyServerSnapshotData, buildCurrentSnapshot]
  );

  // Audio Chime using Web Audio API
  const triggerAudioChime = () => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(587.33, now); // D5
      gain1.gain.setValueAtTime(0.08, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.3);

      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(880, now + 0.12); // A5
      gain2.gain.setValueAtTime(0.09, now + 0.12);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.12);
      osc2.stop(now + 0.45);
    } catch {
      // Audio not permitted or supported
    }
  };

  const toggleSound = () => setSoundEnabled(prev => !prev);

  const updateSchoolProfile = (newProfile: SchoolProfile) => {
    setSchoolProfile(newProfile);
    sendBroadcastNotification(
      'Profil Sekolah Diperbarui',
      `Data profil & logo ${newProfile.namaSekolah} berhasil diperbarui.`,
      'pengumuman',
      'all'
    );
  };

  const addUser = (userData: Omit<UserAccount, 'id'>) => {
    const newUser: UserAccount = {
      ...userData,
      id: `usr-${Date.now()}`
    };
    setUsers(prev => [newUser, ...prev]);
    sendBroadcastNotification(
      'Akun Pengguna Baru Ditambahkan',
      `Akun ${newUser.namaLengkap} (${newUser.role}) telah diaktifkan ke dalam sistem.`,
      'pengumuman',
      'super_admin'
    );
  };

  const updateUser = (id: string, updatedFields: Partial<UserAccount>) => {
    setUsers(prev => prev.map(u => {
      if (u.id === id) {
        const updated = { ...u, ...updatedFields };
        if (currentUser.id === id) {
          setCurrentUser(updated);
        }
        return updated;
      }
      return u;
    }));
    sendBroadcastNotification(
      'Data Akun Diperbarui',
      `Data profil akun ${updatedFields.namaLengkap || 'pengguna'} berhasil disimpan.`,
      'pengumuman',
      'super_admin'
    );
  };

  const deleteUser = (id: string) => {
    setUsers(prev => prev.filter(u => u.id !== id));
  };

  const login = (user: UserAccount) => {
    setCurrentUser(user);
    setActiveTabState(getDefaultTabForUser(user));
    setIsLoggedIn(true);
    triggerAudioChime();
    sendBroadcastNotification(
      'Login Berhasil',
      `Selamat datang kembali, ${user.namaLengkap}! Sesi aktif Anda telah dimulai.`,
      'pengumuman',
      'all'
    );
  };

  const logout = () => {
    setIsLoggedIn(false);
    triggerAudioChime();
    sendBroadcastNotification(
      'Logout Selesai',
      `Anda telah berhasil keluar dari akun ${currentUser.namaLengkap}. Silakan masuk kembali untuk melanjutkan.`,
      'pengumuman',
      'all'
    );
  };

  const registerUser = (userData: Omit<UserAccount, 'id'>): UserAccount => {
    const newUser: UserAccount = {
      ...userData,
      id: `usr-reg-${Date.now()}`
    };
    setUsers(prev => [newUser, ...prev]);
    setCurrentUser(newUser);
    setActiveTabState(getDefaultTabForUser(newUser));
    setIsLoggedIn(true);
    triggerAudioChime();
    sendBroadcastNotification(
      `Selamat Datang, ${newUser.namaLengkap}!`,
      `Pendaftaran mandiri akun ${newUser.role.toUpperCase()} berhasil. Anda sekarang telah masuk ke dalam SIMS SD.`,
      'pengumuman',
      'all'
    );
    return newUser;
  };

  const addStudent = (studentData: Omit<Student, 'id'>) => {
    const newStudent: Student = {
      ...studentData,
      id: `std-${Date.now()}`
    };
    setStudents(prev => [newStudent, ...prev]);
    sendBroadcastNotification(
      'Buku Induk: Siswa Baru Terdaftar',
      `${newStudent.namaLengkap} (NISN: ${newStudent.nisn}) kelas ${newStudent.kelas} berhasil didaftarkan ke Buku Induk.`,
      'pengumuman',
      'guru'
    );
  };

  const updateStudent = (id: string, updatedFields: Partial<Student>) => {
    setStudents(prev => prev.map(s => (s.id === id ? { ...s, ...updatedFields } : s)));
    if (
      updatedFields.kelas !== undefined ||
      updatedFields.namaLengkap !== undefined ||
      updatedFields.nisn !== undefined
    ) {
      setAttendance(prev =>
        prev.map(rec =>
          rec.siswaId === id
            ? {
                ...rec,
                kelas: updatedFields.kelas ?? rec.kelas,
                namaSiswa: updatedFields.namaLengkap ?? rec.namaSiswa,
                nisn: updatedFields.nisn ?? rec.nisn
              }
            : rec
        )
      );
      setGrades(prev =>
        prev.map(g =>
          g.siswaId === id
            ? {
                ...g,
                kelas: updatedFields.kelas ?? g.kelas,
                namaSiswa: updatedFields.namaLengkap ?? g.namaSiswa
              }
            : g
        )
      );
    }
  };

  const deleteStudent = (id: string) => {
    setStudents(prev => prev.filter(s => s.id !== id));
    setAttendance(prev => prev.filter(a => a.siswaId !== id));
  };

  const deleteManyStudents = (ids: string[]) => {
    if (!ids || ids.length === 0) return;
    const idSet = new Set(ids);
    setStudents(prev => prev.filter(s => !idSet.has(s.id)));
    setAttendance(prev => prev.filter(a => !idSet.has(a.siswaId)));
  };

  const importStudents = (importedList: Omit<Student, 'id'>[], mode: 'append' | 'replace' = 'append'): number => {
    if (!importedList || importedList.length === 0) return 0;
    const newItems: Student[] = importedList.map((st, idx) => ({
      ...st,
      id: `std-imp-${Date.now()}-${idx}`
    }));
    setStudents(prev => (mode === 'replace' ? newItems : [...newItems, ...prev]));
    if (mode === 'replace') {
      setAttendance([]);
    }
    triggerAudioChime();
    sendBroadcastNotification(
      'Impor Data Siswa Berhasil',
      `${newItems.length} data siswa SD berhasil diunggah dari berkas PC ke Buku Induk.`,
      'pengumuman',
      'all'
    );
    return newItems.length;
  };

  const addTeacher = (teacherData: Omit<Teacher, 'id'>) => {
    const newTeacher: Teacher = {
      ...teacherData,
      id: `tch-${Date.now()}`
    };
    setTeachers(prev => [newTeacher, ...prev]);
  };

  const updateTeacher = (id: string, updatedFields: Partial<Teacher>) => {
    setTeachers(prev => prev.map(t => t.id === id ? { ...t, ...updatedFields } : t));
  };

  const deleteTeacher = (id: string) => {
    setTeachers(prev => prev.filter(t => t.id !== id));
  };

  const deleteManyTeachers = (ids: string[]) => {
    if (!ids || ids.length === 0) return;
    const idSet = new Set(ids);
    setTeachers(prev => prev.filter(t => !idSet.has(t.id)));
  };

  const importTeachers = (importedList: Omit<Teacher, 'id'>[], mode: 'append' | 'replace' = 'append'): number => {
    if (!importedList || importedList.length === 0) return 0;
    const newItems: Teacher[] = importedList.map((tc, idx) => ({
      ...tc,
      id: `tch-imp-${Date.now()}-${idx}`
    }));
    setTeachers(prev => (mode === 'replace' ? newItems : [...newItems, ...prev]));
    triggerAudioChime();
    sendBroadcastNotification(
      'Impor Data Guru Berhasil',
      `${newItems.length} data profil guru/staf berhasil diunggah dari berkas PC.`,
      'pengumuman',
      'all'
    );
    return newItems.length;
  };

  const updateAttendance = (
    siswaId: string,
    status: AttendanceStatus,
    keterangan?: string,
    targetDate?: string
  ) => {
    const targetStudent = students.find(s => s.id === siswaId);
    if (!targetStudent) return;
    const dateKey = targetDate || new Date().toISOString().split('T')[0];
    const nowTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

    setAttendance(prev => {
      const existingIndex = prev.findIndex(a => a.siswaId === siswaId && a.tanggal === dateKey);
      if (existingIndex >= 0) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          namaSiswa: targetStudent.namaLengkap,
          nisn: targetStudent.nisn,
          kelas: targetStudent.kelas,
          status,
          keterangan: keterangan !== undefined ? keterangan : updated[existingIndex].keterangan,
          waktuAbsen: nowTime
        };
        return updated;
      } else {
        const newRecord: AttendanceRecord = {
          id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          tanggal: dateKey,
          siswaId: targetStudent.id,
          nisn: targetStudent.nisn,
          namaSiswa: targetStudent.namaLengkap,
          kelas: targetStudent.kelas,
          status,
          keterangan: keterangan || (status === 'Hadir' ? 'Hadir tepat waktu' : ''),
          waktuAbsen: nowTime
        };
        return [newRecord, ...prev];
      }
    });

    if (status === 'Alpa' || status === 'Sakit') {
      sendBroadcastNotification(
        `Laporan Absensi: ${targetStudent.namaLengkap} (${status})`,
        `Siswa ${targetStudent.namaLengkap} kelas ${targetStudent.kelas} tercatat ${status} pada presensi tanggal ${dateKey}.`,
        'absensi',
        'all'
      );
    }
  };

  const markAllClassPresent = (kelas: string, targetDate?: string) => {
    const dateKey = targetDate || new Date().toISOString().split('T')[0];
    const nowTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    const classStudents = kelas === 'all' ? students : students.filter(s => s.kelas === kelas);
    const targetIds = new Set(classStudents.map(s => s.id));

    setAttendance(prev => {
      const otherRecords = prev.filter(
        r => !(r.tanggal === dateKey && (targetIds.has(r.siswaId) || (kelas !== 'all' && r.kelas === kelas)))
      );
      const newClassRecords: AttendanceRecord[] = classStudents.map(s => ({
        id: `att-${s.id}-${Date.now()}`,
        tanggal: dateKey,
        siswaId: s.id,
        nisn: s.nisn,
        namaSiswa: s.namaLengkap,
        kelas: s.kelas,
        status: 'Hadir',
        keterangan: 'Presensi massal kelas',
        waktuAbsen: nowTime
      }));
      return [...newClassRecords, ...otherRecords];
    });

    sendBroadcastNotification(
      kelas === 'all' ? 'Presensi Lengkap Semua Kelas' : `Presensi Lengkap Kelas ${kelas}`,
      `Seluruh siswa ${kelas === 'all' ? 'semua kelas' : `kelas ${kelas}`} (${classStudents.length} siswa) berhasil ditandai hadir pada ${dateKey}.`,
      'absensi',
      'guru'
    );
  };

  const getIndonesianDayName = (dateStr: string): string => {
    const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const [y, m, d] = dateStr.split('-').map(Number);
    if (!y || !m || !d) return 'Senin';
    const dt = new Date(y, m - 1, d);
    return days[dt.getDay()] || 'Senin';
  };

  const changePicketDate = (newDate: string) => {
    if (!newDate || !/^\d{4}-\d{2}-\d{2}$/.test(newDate)) return;
    const hari = getIndonesianDayName(newDate);
    const existing = picketLogsByDate[newDate];
    if (existing) {
      setPicketLog({
        ...existing,
        hari
      });
      return;
    }

    const validDisplayNames = new Set(teachers.map(t => formatTeacherDisplayName(t)));
    const validRawNames = new Set(teachers.map(t => t.namaLengkap.trim()));
    const currentValidOfficers = picketLog.petugasPiket.filter(
      name => validDisplayNames.has(name) || validRawNames.has(name)
    );
    const defaultOfficers =
      currentValidOfficers.length > 0
        ? currentValidOfficers
        : teachers.slice(0, 2).map(t => formatTeacherDisplayName(t));

    setPicketLog({
      id: `pkt-${newDate}`,
      tanggal: newDate,
      hari,
      petugasPiket: defaultOfficers,
      keterlambatan: [],
      guruBerhalangan: [],
      tamuKunjungan: [],
      catatanInsiden: '',
      statusKondisi: 'Kondusif'
    });
  };

  const updatePicketOfficers = (petugasPiket: string[]) => {
    setPicketLog(prev => ({
      ...prev,
      petugasPiket
    }));
  };

  const addLateStudent = (late: { namaSiswa: string; kelas: string; jamMasuk: string; alasan: string; tindakan: string }) => {
    const newEntry = {
      id: `kt-${Date.now()}`,
      ...late
    };
    setPicketLog(prev => ({
      ...prev,
      keterlambatan: [newEntry, ...prev.keterlambatan]
    }));
    sendBroadcastNotification(
      'Keterlambatan Siswa Masuk Piket',
      `${late.namaSiswa} (${late.kelas}) tercatat terlambat jam ${late.jamMasuk}: ${late.alasan}`,
      'piket',
      'guru'
    );
  };

  const addAbsentTeacher = (item: { namaGuru: string; mapel: string; kelas: string; jamKe: string; keterangan: string; tugasDiberikan: string; guruPengganti?: string }) => {
    const newEntry = {
      id: `gb-${Date.now()}`,
      ...item
    };
    setPicketLog(prev => ({
      ...prev,
      guruBerhalangan: [newEntry, ...prev.guruBerhalangan]
    }));
    sendBroadcastNotification(
      'Guru Berhalangan & Tugas Kelas',
      `${item.namaGuru} (${item.mapel} - ${item.kelas}) berhalangan. Tugas telah didelegasikan ke piket.`,
      'piket',
      'all'
    );
  };

  const addGuest = (guest: { namaTamu: string; asalInstansi: string; keperluan: string; bertemuDengan: string; jamKunjungan: string; noHp: string }) => {
    const newEntry = {
      id: `tm-${Date.now()}`,
      ...guest
    };
    setPicketLog(prev => ({
      ...prev,
      tamuKunjungan: [newEntry, ...prev.tamuKunjungan]
    }));
    sendBroadcastNotification(
      'Tamu Sekolah Berkunjung',
      `${guest.namaTamu} (${guest.asalInstansi}) tiba untuk keperluan: ${guest.keperluan}`,
      'piket',
      'all'
    );
  };

  const updatePicketCondition = (status: 'Kondusif' | 'Perlu Perhatian' | 'Darurat', catatan: string) => {
    setPicketLog(prev => ({
      ...prev,
      statusKondisi: status,
      catatanInsiden: catatan
    }));
  };

  const addLetter = (letterData: Omit<SchoolLetter, 'id'>) => {
    const newLetter: SchoolLetter = {
      ...letterData,
      id: `ltr-${Date.now()}`
    };
    setLetters(prev => [newLetter, ...prev]);
    sendBroadcastNotification(
      `Surat ${newLetter.tipe} Baru Terdaftar`,
      `Nomor: ${newLetter.nomorSurat} - Perihal: ${newLetter.perihal}`,
      'surat',
      'all'
    );
  };

  const updateLetter = (id: string, fields: Partial<SchoolLetter>) => {
    setLetters(prev => prev.map(l => l.id === id ? { ...l, ...fields } : l));
  };

  const updateLetterDisposition = (id: string, status: SchoolLetter['statusDisposisi'], catatan: string) => {
    setLetters(prev => prev.map(l => l.id === id ? { ...l, statusDisposisi: status, catatanDisposisi: catatan } : l));
    sendBroadcastNotification(
      'Status Disposisi Surat Diperbarui',
      `Surat resmi telah diperbarui statusnya menjadi: ${status}`,
      'surat',
      'all'
    );
  };

  const deleteLetter = (id: string) => {
    setLetters(prev => prev.filter(l => l.id !== id));
  };

  const addEvent = (eventData: Omit<SchoolEvent, 'id'>) => {
    const newEvent: SchoolEvent = {
      ...eventData,
      id: `evt-${Date.now()}`
    };
    setEvents(prev => [...prev, newEvent]);
    sendBroadcastNotification(
      'Agenda Baru Ditambahkan',
      `Kegiatan: ${newEvent.judul} pada ${newEvent.tanggalMulai}`,
      'pengumuman',
      'all'
    );
  };

  const updateEvent = (id: string, updatedFields: Partial<SchoolEvent>) => {
    setEvents(prev => prev.map(e => e.id === id ? { ...e, ...updatedFields } : e));
  };

  const deleteEvent = (id: string) => {
    setEvents(prev => prev.filter(e => e.id !== id));
  };

  const addDocumentation = (docData: Omit<ActivityDocumentation, 'id'>) => {
    const newDoc: ActivityDocumentation = {
      ...docData,
      id: `doc-${Date.now()}`
    };
    setDocumentations(prev => [newDoc, ...prev]);
    sendBroadcastNotification(
      'Dokumentasi Kegiatan Baru Siap Publikasi',
      `${newDoc.judul} telah diunggah dengan template medsos (IG, WA, FB, Twitter).`,
      'pengumuman',
      'all'
    );
  };

  const deleteDocumentation = (id: string) => {
    setDocumentations(prev => prev.filter(d => d.id !== id));
  };

  const addOrUpdateGrade = (gradeData: Omit<AcademicGrade, 'id'>, existingId?: string) => {
    if (existingId) {
      setGrades(prev => prev.map(g => g.id === existingId ? { ...g, ...gradeData } : g));
    } else {
      const newGrade: AcademicGrade = {
        ...gradeData,
        id: `grd-${Date.now()}`
      };
      setGrades(prev => [newGrade, ...prev]);
    }

    if (gradeData.status === 'Remedial') {
      sendBroadcastNotification(
        `Perhatian Remedial: ${gradeData.namaSiswa}`,
        `Nilai akhir ${gradeData.mataPelajaran} (${gradeData.nilaiAkhir}) berada di bawah KKM ${gradeData.kkm}.`,
        'akademik',
        'guru'
      );
    }
  };

  // Perangkat Ajar & Soal (Smart AI)
  const addCurriculumDoc = (docData: Omit<CurriculumDocument, 'id'>) => {
    const newDoc: CurriculumDocument = {
      ...docData,
      id: `cur-${Date.now()}`
    };
    setCurriculumDocs(prev => [newDoc, ...prev]);
    sendBroadcastNotification(
      `Perangkat Ajar Berhasil Disimpan: ${newDoc.judul}`,
      `Dokumen ${newDoc.tipe.toUpperCase()} (${newDoc.kelas} - ${newDoc.mataPelajaran}) tersimpan di perpustakaan digital.`,
      'akademik',
      'all'
    );
  };

  const updateCurriculumDoc = (id: string, updatedFields: Partial<CurriculumDocument>) => {
    setCurriculumDocs(prev => prev.map(d => d.id === id ? { ...d, ...updatedFields } : d));
  };

  const deleteCurriculumDoc = (id: string) => {
    setCurriculumDocs(prev => prev.filter(d => d.id !== id));
  };

  // Theme Config
  const updateThemeConfig = (config: Partial<ThemeConfig>) => {
    setThemeConfig(prev => ({
      ...prev,
      ...config
    }));
  };

  const resetThemeConfig = () => {
    setThemeConfig(initialThemeConfig);
  };

  const markNotificationAsRead = (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, dibaca: true } : n));
  };

  const markAllNotificationsAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, dibaca: true })));
  };

  const sendBroadcastNotification = (
    judul: string, 
    pesan: string, 
    kategori: NotificationItem['kategori'], 
    targetRole: UserRole | 'all' = 'all'
  ) => {
    const newNotif: NotificationItem = {
      id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      judul,
      pesan,
      kategori,
      targetRole,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      dibaca: false
    };
    setNotifications(prev => [newNotif, ...prev]);
    triggerAudioChime();
  };

  const resetAllData = () => {
    const currentSnap = buildCurrentSnapshot();
    if (!isDefaultMockSnapshot(currentSnap)) {
      saveEmergencyLocalBackup(currentSnap, 'Cadangan sebelum Reset ke Data Awal');
    }
    const freshAdmUjian = createInitialAdmUjianState(
      initialSchoolProfile,
      initialStudents,
      initialTeachers
    );
    suppressNextPushRef.current = true;
    setSchoolProfile(initialSchoolProfile);
    setUsers(initialUsers);
    setCurrentUser(initialUsers[0]);
    setStudents(initialStudents);
    setTeachers(initialTeachers);
    setAttendance(initialAttendance);
    setPicketLog(initialPicketLog);
    setPicketLogsByDate({ [initialPicketLog.tanggal]: initialPicketLog });
    setLetters(initialLetters);
    setEvents(initialEvents);
    setDocumentations(initialDocumentations);
    setGrades(initialAcademicGrades);
    setCurriculumDocs(initialCurriculumDocuments);
    setThemeConfig(initialThemeConfig);
    setNotifications(initialNotifications);
    setAdmUjianState(freshAdmUjian);
    Object.values(STORAGE_KEYS).forEach((k) => localStorage.removeItem(k));
    void pushServerSnapshot(
      Date.now(),
      {
        schoolProfile: initialSchoolProfile,
        users: initialUsers,
        students: initialStudents,
        teachers: initialTeachers,
        attendance: initialAttendance,
        picketLog: initialPicketLog,
        picketLogsByDate: { [initialPicketLog.tanggal]: initialPicketLog },
        letters: initialLetters,
        events: initialEvents,
        documentations: initialDocumentations,
        grades: initialAcademicGrades,
        curriculumDocs: initialCurriculumDocuments,
        themeConfig: initialThemeConfig,
        notifications: initialNotifications,
        admUjian: freshAdmUjian,
      },
      { force: true }
    );
  };

  // Filter notifications relevant to current user role
  const relevantNotifications = notifications.filter(n => {
    if (!n.targetRole || n.targetRole === 'all') return true;
    if (currentUser.role === 'super_admin') return true;
    return n.targetRole === currentUser.role;
  });

  const unreadNotificationsCount = relevantNotifications.filter(n => !n.dibaca).length;

  const picketSavedDates = Object.keys(picketLogsByDate).sort((a, b) => b.localeCompare(a));

  return (
    <AppContext.Provider
      value={{
        schoolProfile,
        updateSchoolProfile,
        currentUser,
        setCurrentUser,
        isLoggedIn,
        setIsLoggedIn,
        login,
        logout,
        users,
        addUser,
        updateUser,
        deleteUser,
        registerUser,
        students,
        addStudent,
        updateStudent,
        deleteStudent,
        deleteManyStudents,
        importStudents,
        teachers,
        addTeacher,
        updateTeacher,
        deleteTeacher,
        deleteManyTeachers,
        importTeachers,
        attendance,
        updateAttendance,
        markAllClassPresent,
        picketLog,
        picketSavedDates,
        changePicketDate,
        updatePicketOfficers,
        addLateStudent,
        addAbsentTeacher,
        addGuest,
        updatePicketCondition,
        letters,
        addLetter,
        updateLetter,
        updateLetterDisposition,
        deleteLetter,
        events,
        addEvent,
        updateEvent,
        deleteEvent,
        documentations,
        addDocumentation,
        deleteDocumentation,
        grades,
        addOrUpdateGrade,
        curriculumDocs,
        addCurriculumDoc,
        updateCurriculumDoc,
        deleteCurriculumDoc,
        themeConfig,
        updateThemeConfig,
        resetThemeConfig,
        notifications: relevantNotifications,
        unreadNotificationsCount,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        sendBroadcastNotification,
        activeTab,
        setActiveTab,
        soundEnabled,
        toggleSound,
        triggerAudioChime,
        admUjianState,
        setAdmUjianState,
        syncLatestSnapshotNow,
        pullLatestSnapshotNow,
        getFullBackupSnapshot,
        restoreFullBackupSnapshot,
        resetAllData
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
