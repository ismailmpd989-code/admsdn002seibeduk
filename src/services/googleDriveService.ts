import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  User,
  Unsubscribe,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const DRIVE_SCOPES = [
  'https://www.googleapis.com/auth/drive',
  'https://www.googleapis.com/auth/drive.activity',
  'https://www.googleapis.com/auth/drive.activity.readonly',
  'https://www.googleapis.com/auth/drive.appdata',
  'https://www.googleapis.com/auth/drive.apps.readonly',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.install',
  'https://www.googleapis.com/auth/drive.meet.readonly',
  'https://www.googleapis.com/auth/drive.metadata',
  'https://www.googleapis.com/auth/drive.metadata.readonly',
  'https://www.googleapis.com/auth/drive.photos.readonly',
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/drive.scripts',
] as const;

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const createGoogleProvider = () => {
  const provider = new GoogleAuthProvider();
  DRIVE_SCOPES.forEach((scope) => provider.addScope(scope));
  provider.setCustomParameters({
    prompt: 'consent',
    include_granted_scopes: 'true',
  });
  return provider;
};

// Strictly in-memory token cache (never localStorage or sessionStorage)
let isSigningIn = false;
let cachedAccessToken: string | null = null;

export const initDriveAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: (user: User | null) => void
): Unsubscribe => {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure?.(user);
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure?.(null);
    }
  });
};

export const signInWithGoogleDrive = async (): Promise<{
  user: User;
  accessToken: string;
}> => {
  try {
    isSigningIn = true;
    const provider = createGoogleProvider();
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Gagal mendapatkan token akses Google Drive dari sesi login.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
};

export const getDriveAccessToken = (): string | null => {
  return cachedAccessToken;
};

export const clearDriveAccessToken = (): void => {
  cachedAccessToken = null;
};

export const signOutGoogleDrive = async (): Promise<void> => {
  cachedAccessToken = null;
  await auth.signOut();
};

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  createdTime?: string;
  trashed?: boolean;
  starred?: boolean;
  parents?: string[];
  webViewLink?: string;
  webContentLink?: string;
  iconLink?: string;
  thumbnailLink?: string;
  owners?: Array<{ displayName?: string; emailAddress?: string; photoLink?: string }>;
  description?: string;
}

export interface DriveStorageQuota {
  limit?: string;
  usage?: string;
  usageInDrive?: string;
  usageInDriveTrash?: string;
}

export interface DriveAboutInfo {
  user?: {
    displayName?: string;
    emailAddress?: string;
    photoLink?: string;
  };
  storageQuota?: DriveStorageQuota;
}

export interface DriveActivityItem {
  timestamp?: string;
  primaryAction: string;
  actors: string[];
  targets: string[];
}

export class DriveAuthError extends Error {
  constructor(message = 'Sesi akses Google Drive telah berakhir. Silakan masuk ulang dengan Google.') {
    super(message);
    this.name = 'DriveAuthError';
  }
}

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';

const getRequiredToken = (): string => {
  if (!cachedAccessToken) {
    throw new DriveAuthError();
  }
  return cachedAccessToken;
};

async function driveFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const token = getRequiredToken();
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(url, {
    ...init,
    headers,
  });

  if (response.status === 401) {
    cachedAccessToken = null;
    throw new DriveAuthError();
  }

  if (!response.ok) {
    let message = `Permintaan Google Drive gagal (${response.status})`;
    try {
      const errData = (await response.json()) as { error?: { message?: string } };
      if (errData?.error?.message) {
        message = errData.error.message;
      }
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(message);
  }

  return response;
}

export const getDriveAbout = async (): Promise<DriveAboutInfo> => {
  const params = new URLSearchParams({
    fields: 'user(displayName,emailAddress,photoLink),storageQuota(limit,usage,usageInDrive,usageInDriveTrash)',
  });
  const res = await driveFetch(`${DRIVE_API_BASE}/about?${params.toString()}`);
  return (await res.json()) as DriveAboutInfo;
};

export interface ListDriveFilesOptions {
  folderId?: string;
  searchQuery?: string;
  filterMode?: 'all' | 'folders' | 'documents' | 'media' | 'starred' | 'trash' | 'sims_backups';
  pageSize?: number;
  pageToken?: string;
}

export const listDriveFiles = async (
  options: ListDriveFilesOptions = {}
): Promise<{ files: DriveFileItem[]; nextPageToken?: string }> => {
  const {
    folderId = 'root',
    searchQuery = '',
    filterMode = 'all',
    pageSize = 50,
    pageToken,
  } = options;

  const queryParts: string[] = [];
  const trimmedSearch = searchQuery.trim().replace(/'/g, "\\'");

  if (filterMode === 'trash') {
    queryParts.push('trashed = true');
  } else {
    queryParts.push('trashed = false');
  }

  if (trimmedSearch) {
    queryParts.push(`name contains '${trimmedSearch}'`);
  } else if (
    filterMode !== 'trash' &&
    filterMode !== 'starred' &&
    filterMode !== 'sims_backups'
  ) {
    queryParts.push(`'${folderId}' in parents`);
  }

  if (filterMode === 'folders') {
    queryParts.push("mimeType = 'application/vnd.google-apps.folder'");
  } else if (filterMode === 'documents') {
    queryParts.push(
      "(mimeType contains 'document' or mimeType contains 'spreadsheet' or mimeType contains 'presentation' or mimeType = 'application/pdf' or mimeType contains 'text/' or mimeType = 'application/json')"
    );
  } else if (filterMode === 'media') {
    queryParts.push("(mimeType contains 'image/' or mimeType contains 'video/')");
  } else if (filterMode === 'starred') {
    queryParts.push('starred = true');
  } else if (filterMode === 'sims_backups') {
    queryParts.push("name contains 'SIMS_Nusantara_Backup'");
  }

  const params = new URLSearchParams({
    q: queryParts.join(' and '),
    pageSize: String(pageSize),
    orderBy: 'folder,modifiedTime desc',
    fields:
      'nextPageToken,files(id,name,mimeType,size,modifiedTime,createdTime,trashed,starred,parents,webViewLink,webContentLink,iconLink,thumbnailLink,owners(displayName,emailAddress,photoLink),description)',
  });

  if (pageToken) {
    params.set('pageToken', pageToken);
  }

  const res = await driveFetch(`${DRIVE_API_BASE}/files?${params.toString()}`);
  const data = (await res.json()) as { files?: DriveFileItem[]; nextPageToken?: string };
  return {
    files: data.files ?? [],
    nextPageToken: data.nextPageToken,
  };
};

export const createDriveFolder = async (
  folderName: string,
  parentId = 'root'
): Promise<DriveFileItem> => {
  const res = await driveFetch(
    `${DRIVE_API_BASE}/files?fields=id,name,mimeType,modifiedTime,parents,webViewLink`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: folderName.trim(),
        mimeType: 'application/vnd.google-apps.folder',
        parents: [parentId],
      }),
    }
  );
  return (await res.json()) as DriveFileItem;
};

export const ensureDriveFolder = async (
  folderName: string,
  parentId = 'root'
): Promise<DriveFileItem> => {
  const escaped = folderName.trim().replace(/'/g, "\\'");
  const params = new URLSearchParams({
    q: `name = '${escaped}' and mimeType = 'application/vnd.google-apps.folder' and '${parentId}' in parents and trashed = false`,
    pageSize: '1',
    fields: 'files(id,name,mimeType,modifiedTime,parents,webViewLink)',
  });
  const searchRes = await driveFetch(`${DRIVE_API_BASE}/files?${params.toString()}`);
  const found = (await searchRes.json()) as { files?: DriveFileItem[] };
  if (found.files && found.files.length > 0) {
    return found.files[0];
  }
  return createDriveFolder(folderName, parentId);
};

export const uploadFileToDrive = async (
  file: Blob,
  fileName: string,
  mimeType: string,
  parentId = 'root',
  description?: string
): Promise<DriveFileItem> => {
  const metadata = {
    name: fileName,
    mimeType,
    parents: [parentId],
    ...(description ? { description } : {}),
  };

  const formData = new FormData();
  formData.append(
    'metadata',
    new Blob([JSON.stringify(metadata)], { type: 'application/json' })
  );
  formData.append('file', file, fileName);

  const res = await driveFetch(
    `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id,name,mimeType,size,modifiedTime,parents,webViewLink,webContentLink,description`,
    {
      method: 'POST',
      body: formData,
    }
  );
  return (await res.json()) as DriveFileItem;
};

export const updateDriveFileMetadata = async (
  fileId: string,
  updates: { name?: string; starred?: boolean; trashed?: boolean; description?: string }
): Promise<DriveFileItem> => {
  const res = await driveFetch(
    `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}?fields=id,name,mimeType,size,modifiedTime,trashed,starred,parents,webViewLink,description`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    }
  );
  return (await res.json()) as DriveFileItem;
};

export const overwriteDriveFileContent = async (
  fileId: string,
  content: Blob,
  mimeType: string
): Promise<DriveFileItem> => {
  const res = await driveFetch(
    `${DRIVE_UPLOAD_BASE}/files/${encodeURIComponent(fileId)}?uploadType=media&fields=id,name,mimeType,size,modifiedTime,webViewLink`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': mimeType },
      body: content,
    }
  );
  return (await res.json()) as DriveFileItem;
};

export const deleteDriveFilePermanently = async (fileId: string): Promise<void> => {
  await driveFetch(`${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}`, {
    method: 'DELETE',
  });
};

export const downloadDriveFileBlob = async (file: DriveFileItem): Promise<Blob> => {
  const isGoogleWorkspaceDoc = file.mimeType.startsWith('application/vnd.google-apps.');
  if (isGoogleWorkspaceDoc) {
    let exportMime = 'application/pdf';
    if (file.mimeType === 'application/vnd.google-apps.spreadsheet') {
      exportMime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    } else if (file.mimeType === 'application/vnd.google-apps.document') {
      exportMime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    } else if (file.mimeType === 'application/vnd.google-apps.presentation') {
      exportMime = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
    }
    const res = await driveFetch(
      `${DRIVE_API_BASE}/files/${encodeURIComponent(file.id)}/export?mimeType=${encodeURIComponent(exportMime)}`
    );
    return res.blob();
  }

  const res = await driveFetch(
    `${DRIVE_API_BASE}/files/${encodeURIComponent(file.id)}?alt=media`
  );
  return res.blob();
};

export const fetchDriveFileText = async (fileId: string): Promise<string> => {
  const res = await driveFetch(
    `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}?alt=media`
  );
  return res.text();
};

export const listRecentDriveActivity = async (): Promise<DriveActivityItem[]> => {
  const token = getRequiredToken();
  try {
    const res = await fetch('https://driveactivity.googleapis.com/v2/activity:query', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        pageSize: 15,
      }),
    });

    if (res.status === 401) {
      cachedAccessToken = null;
      throw new DriveAuthError();
    }

    if (!res.ok) {
      return [];
    }

    interface RawActivity {
      timestamp?: string;
      timeRange?: { endTime?: string };
      primaryActionDetail?: Record<string, unknown>;
      actors?: Array<{ user?: { knownUser?: { personName?: string; isCurrentUser?: boolean } } }>;
      targets?: Array<{ driveItem?: { title?: string; name?: string } }>;
    }

    const data = (await res.json()) as { activities?: RawActivity[] };
    const actionLabels: Record<string, string> = {
      create: 'Membuat file/folder',
      edit: 'Mengubah isi',
      move: 'Memindahkan item',
      rename: 'Mengganti nama',
      delete: 'Menghapus item',
      restore: 'Memulihkan dari sampah',
      permissionChange: 'Mengubah izin berbagi',
      comment: 'Memberi komentar',
    };

    return (data.activities ?? []).map((act) => {
      const detailKey = act.primaryActionDetail
        ? Object.keys(act.primaryActionDetail)[0]
        : 'edit';
      const actors = (act.actors ?? []).map((a) =>
        a.user?.knownUser?.isCurrentUser
          ? 'Anda'
          : a.user?.knownUser?.personName || 'Pengguna Drive'
      );
      const targets = (act.targets ?? [])
        .map((t) => t.driveItem?.title || t.driveItem?.name || '')
        .filter(Boolean);

      return {
        timestamp: act.timestamp || act.timeRange?.endTime,
        primaryAction: actionLabels[detailKey] || `Aktivitas (${detailKey})`,
        actors: actors.length > 0 ? actors : ['Anda'],
        targets: targets.length > 0 ? targets : ['Item Google Drive'],
      };
    });
  } catch (err) {
    if (err instanceof DriveAuthError) throw err;
    return [];
  }
};
