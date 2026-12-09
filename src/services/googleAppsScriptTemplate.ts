import { SimsSharedSnapshotData } from './stateSyncService';

export const APPS_SCRIPT_URL_STORAGE_KEY = 'sims_sd_apps_script_url_v1';

export const GOOGLE_APPS_SCRIPT_CODE_GS = `/**
 * ============================================================================
 * SIMS NUSANTARA SD - GOOGLE APPS SCRIPT CONNECTOR (Code.gs)
 * ============================================================================
 * Fungsi:
 * 1. Menerima sinkronisasi data lengkap SIMS Nusantara SD (doPost) dan
 *    menyimpannya ke Google Spreadsheet + File JSON di Google Drive.
 * 2. Melayani pembacaan data terbaru dari Drive/Spreadsheet (doGet) untuk
 *    pemulihan data lintas perangkat (PC / HP).
 *
 * Cara Pasang:
 * 1. Buka https://script.google.com (atau dari Google Sheet -> Ekstensi -> Apps Script).
 * 2. Hapus kode bawaan, tempel seluruh isi file Code.gs ini, lalu Simpan (Ctrl+S).
 * 3. Klik "Terapkan" (Deploy) -> "Deployment baru" (New deployment).
 * 4. Pilih jenis: "Aplikasi Web" (Web app).
 *    - Jalankan sebagai (Execute as): Saya (Me)
 *    - Yang memiliki akses (Who has access): Siapa saja (Anyone)
 * 5. Klik Terapkan, izinkan akses Drive & Spreadsheet, lalu salin URL Web App
 *    (/exec) dan tempelkan ke menu Google Drive Sekolah -> Google Apps Script.
 * ============================================================================
 */

var SIMS_CONFIG = {
  SPREADSHEET_NAME: 'Database SIMS Nusantara SD',
  BACKUP_FOLDER_NAME: 'Backup SIMS Nusantara SD',
  LATEST_FILE_NAME: 'SIMS_Latest_Snapshot.json',
  KEEP_ARCHIVE_COPIES: true
};

/**
 * Menambahkan menu khusus jika skrip terpasang di Google Spreadsheet.
 */
function onOpen() {
  try {
    SpreadsheetApp.getUi()
      .createMenu('SIMS Nusantara')
      .addItem('Siapkan Struktur Sheet', 'initSpreadsheetStructure')
      .addItem('Cek File Backup Drive', 'checkDriveStatus')
      .addToUi();
  } catch (err) {
    // Abaikan jika dijalankan sebagai script standalone
  }
}

function initSpreadsheetStructure() {
  var ss = getOrCreateSpreadsheet_();
  var sheetNames = [
    'Profil_Sekolah',
    'Data_Siswa',
    'Data_Guru',
    'Presensi_Siswa',
    'Jurnal_Piket',
    'Agenda_Surat',
    'Agenda_Kegiatan',
    'Nilai_Akademik',
    'Peserta_Ujian',
    'Snapshot_Meta'
  ];
  sheetNames.forEach(function (name) {
    getOrCreateSheet_(ss, name);
  });
  return ss.getUrl();
}

function checkDriveStatus() {
  var folder = getOrCreateFolder_(SIMS_CONFIG.BACKUP_FOLDER_NAME);
  var files = folder.getFilesByName(SIMS_CONFIG.LATEST_FILE_NAME);
  var msg = files.hasNext()
    ? 'Backup ditemukan di folder "' + folder.getName() + '".'
    : 'Belum ada file backup JSON di folder "' + folder.getName() + '".';
  Logger.log(msg);
  return msg;
}

/**
 * Endpoint GET: ping & ambil snapshot terbaru
 * Contoh: ?action=ping atau ?action=getSnapshot
 */
function doGet(e) {
  try {
    var action = (e && e.parameter && e.parameter.action) ? String(e.parameter.action) : 'getSnapshot';

    if (action === 'ping') {
      var ssPing = getOrCreateSpreadsheet_();
      var folderPing = getOrCreateFolder_(SIMS_CONFIG.BACKUP_FOLDER_NAME);
      return jsonResponse_({
        ok: true,
        app: 'SIMS Nusantara SD Apps Script',
        timestamp: new Date().toISOString(),
        spreadsheetUrl: ssPing.getUrl(),
        folderUrl: folderPing.getUrl()
      });
    }

    var snapshot = readLatestSnapshotFromDrive_();
    if (!snapshot) {
      return jsonResponse_({
        ok: true,
        exists: false,
        message: 'Belum ada snapshot tersimpan di Google Drive.'
      });
    }

    return jsonResponse_({
      ok: true,
      exists: true,
      updatedAt: snapshot.updatedAt || Date.now(),
      exportedBy: snapshot.exportedBy || '',
      data: snapshot.data || {}
    });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: err && err.message ? err.message : String(err)
    });
  }
}

/**
 * Endpoint POST: simpan snapshot ke Google Drive & cerminkan ke Google Sheets
 */
function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var rawBody = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var payload = JSON.parse(rawBody);
    var data = payload && payload.data ? payload.data : payload;

    if (!data || typeof data !== 'object') {
      return jsonResponse_({ ok: false, error: 'Payload data SIMS tidak valid.' });
    }

    var updatedAt = Number(payload.updatedAt) || Date.now();
    var exportedBy = String(payload.exportedBy || 'Operator SIMS');

    // 1. Simpan snapshot JSON lengkap ke Google Drive
    var folder = getOrCreateFolder_(SIMS_CONFIG.BACKUP_FOLDER_NAME);
    var snapshotWrapper = {
      appName: 'SIMS Nusantara SD',
      updatedAt: updatedAt,
      syncedAtIso: new Date(updatedAt).toISOString(),
      exportedBy: exportedBy,
      data: data
    };
    var jsonString = JSON.stringify(snapshotWrapper, null, 2);
    upsertDriveTextFile_(folder, SIMS_CONFIG.LATEST_FILE_NAME, jsonString, 'application/json');

    if (SIMS_CONFIG.KEEP_ARCHIVE_COPIES) {
      var dateLabel = Utilities.formatDate(new Date(updatedAt), Session.getScriptTimeZone() || 'Asia/Jakarta', 'yyyy-MM-dd');
      var archiveName = 'SIMS_Backup_' + dateLabel + '.json';
      upsertDriveTextFile_(folder, archiveName, jsonString, 'application/json');
    }

    // 2. Sinkronkan tabel ringkas ke Google Spreadsheet
    var ss = getOrCreateSpreadsheet_();
    var counts = syncDataToSpreadsheet_(ss, data, updatedAt, exportedBy);

    return jsonResponse_({
      ok: true,
      updatedAt: updatedAt,
      spreadsheetUrl: ss.getUrl(),
      folderUrl: folder.getUrl(),
      counts: counts
    });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: err && err.message ? err.message : String(err)
    });
  } finally {
    lock.releaseLock();
  }
}

/* ========================== HELPER INTERNAL ========================== */

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getOrCreateFolder_(folderName) {
  var folders = DriveApp.getFoldersByName(folderName);
  if (folders.hasNext()) {
    return folders.next();
  }
  return DriveApp.createFolder(folderName);
}

function upsertDriveTextFile_(folder, fileName, content, mimeType) {
  var files = folder.getFilesByName(fileName);
  if (files.hasNext()) {
    var existing = files.next();
    existing.setContent(content);
    return existing;
  }
  return folder.createFile(fileName, content, mimeType || MimeType.PLAIN_TEXT);
}

function readLatestSnapshotFromDrive_() {
  var folder = getOrCreateFolder_(SIMS_CONFIG.BACKUP_FOLDER_NAME);
  var files = folder.getFilesByName(SIMS_CONFIG.LATEST_FILE_NAME);
  if (!files.hasNext()) return null;
  var file = files.next();
  var text = file.getBlob().getDataAsString('UTF-8');
  return JSON.parse(text);
}

function getOrCreateSpreadsheet_() {
  try {
    var active = SpreadsheetApp.getActiveSpreadsheet();
    if (active) return active;
  } catch (e) {}

  var folder = getOrCreateFolder_(SIMS_CONFIG.BACKUP_FOLDER_NAME);
  var files = folder.getFilesByName(SIMS_CONFIG.SPREADSHEET_NAME);
  if (files.hasNext()) {
    return SpreadsheetApp.open(files.next());
  }
  var ss = SpreadsheetApp.create(SIMS_CONFIG.SPREADSHEET_NAME);
  var ssFile = DriveApp.getFileById(ss.getId());
  folder.addFile(ssFile);
  return ss;
}

function getOrCreateSheet_(ss, name) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  return sheet;
}

function writeTableSheet_(ss, sheetName, headers, rows) {
  var sheet = getOrCreateSheet_(ss, sheetName);
  sheet.clearContents();
  var allRows = [headers].concat(rows || []);
  if (allRows.length > 0 && headers.length > 0) {
    sheet.getRange(1, 1, allRows.length, headers.length).setValues(allRows);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#ecfdf5');
    sheet.setFrozenRows(1);
  }
}

function syncDataToSpreadsheet_(ss, data, updatedAt, exportedBy) {
  var profile = data.schoolProfile || {};
  writeTableSheet_(
    ss,
    'Profil_Sekolah',
    ['Atribut', 'Nilai'],
    [
      ['Nama Sekolah', profile.namaSekolah || '-'],
      ['NPSN', profile.npsn || '-'],
      ['Jenjang', profile.jenjang || 'SD'],
      ['Kepala Sekolah', profile.kepalaSekolah || '-'],
      ['NIP Kepala Sekolah', profile.nipKepalaSekolah || '-'],
      ['Alamat', profile.alamat || '-'],
      ['Kota/Kabupaten', profile.kotaKabupaten || '-'],
      ['Provinsi', profile.provinsi || '-'],
      ['Tahun Ajaran Aktif', profile.tahunAjaranAktif || '-'],
      ['Semester Aktif', profile.semesterAktif || '-']
    ]
  );

  var students = Array.isArray(data.students) ? data.students : [];
  writeTableSheet_(
    ss,
    'Data_Siswa',
    ['NIS', 'NISN', 'Nama Lengkap', 'L/P', 'Kelas', 'Tempat/Tgl Lahir', 'Nama Orang Tua', 'Status'],
    students.map(function (s) {
      return [
        s.nis || '',
        s.nisn || '',
        s.namaLengkap || '',
        s.jenisKelamin || '',
        s.kelas || '',
        (s.tempatLahir || '') + ', ' + (s.tanggalLahir || ''),
        s.namaAyah || s.namaIbu || s.namaWali || '',
        s.status || 'Aktif'
      ];
    })
  );

  var teachers = Array.isArray(data.teachers) ? data.teachers : [];
  writeTableSheet_(
    ss,
    'Data_Guru',
    ['NIP', 'NUPTK', 'Nama Lengkap', 'Jabatan', 'Status Kepegawaian', 'Mapel / Kelas Ampu', 'No HP'],
    teachers.map(function (t) {
      return [
        t.nip || '',
        t.nuptk || '',
        t.namaLengkap || '',
        t.jabatan || '',
        t.statusKepegawaian || '',
        t.mataPelajaran || t.kelasAmpu || '',
        t.telepon || ''
      ];
    })
  );

  var attendance = Array.isArray(data.attendance) ? data.attendance : [];
  writeTableSheet_(
    ss,
    'Presensi_Siswa',
    ['Tanggal', 'Kelas', 'Nama Siswa', 'Status', 'Keterangan'],
    attendance.map(function (a) {
      return [
        a.tanggal || '',
        a.kelas || '',
        a.namaSiswa || '',
        a.status || '',
        a.keterangan || ''
      ];
    })
  );

  var letters = Array.isArray(data.letters) ? data.letters : [];
  writeTableSheet_(
    ss,
    'Agenda_Surat',
    ['Jenis', 'Nomor Surat', 'Tanggal', 'Perihal', 'Pengirim / Tujuan', 'Status'],
    letters.map(function (l) {
      return [
        l.jenis || '',
        l.nomorSurat || '',
        l.tanggalSurat || '',
        l.perihal || '',
        l.pengirimTujuan || '',
        l.status || ''
      ];
    })
  );

  var events = Array.isArray(data.events) ? data.events : [];
  writeTableSheet_(
    ss,
    'Agenda_Kegiatan',
    ['Tanggal', 'Waktu', 'Nama Kegiatan', 'Lokasi', 'Penanggung Jawab', 'Kategori'],
    events.map(function (ev) {
      return [
        ev.tanggal || '',
        ev.waktu || '',
        ev.namaKegiatan || '',
        ev.lokasi || '',
        ev.penanggungJawab || '',
        ev.kategori || ''
      ];
    })
  );

  var grades = Array.isArray(data.grades) ? data.grades : [];
  writeTableSheet_(
    ss,
    'Nilai_Akademik',
    ['Siswa', 'Kelas', 'Mata Pelajaran', 'Semester', 'Formatif', 'STS', 'SAS', 'Nilai Akhir'],
    grades.map(function (g) {
      return [
        g.namaSiswa || g.studentId || '',
        g.kelas || '',
        g.mataPelajaran || '',
        g.semester || '',
        g.nilaiFormatif != null ? g.nilaiFormatif : '',
        g.nilaiSts != null ? g.nilaiSts : '',
        g.nilaiSas != null ? g.nilaiSas : '',
        g.nilaiAkhir != null ? g.nilaiAkhir : ''
      ];
    })
  );

  var admParticipants = (data.admUjian && Array.isArray(data.admUjian.participants))
    ? data.admUjian.participants
    : [];
  writeTableSheet_(
    ss,
    'Peserta_Ujian',
    ['No Peserta', 'Nama Peserta', 'NISN', 'Kelas', 'Ruang Ujian', 'No Kursi'],
    admParticipants.map(function (p) {
      return [
        p.nomorPeserta || '',
        p.nama || '',
        p.nisn || '',
        p.kelas || '',
        p.ruang || '',
        p.nomorKursi || ''
      ];
    })
  );

  writeTableSheet_(
    ss,
    'Snapshot_Meta',
    ['Kunci', 'Nilai'],
    [
      ['Terakhir Disinkronkan', new Date(updatedAt).toISOString()],
      ['Oleh Pengguna', exportedBy],
      ['Jumlah Siswa', students.length],
      ['Jumlah Guru', teachers.length],
      ['Jumlah Presensi', attendance.length],
      ['Jumlah Surat', letters.length],
      ['Jumlah Kegiatan', events.length],
      ['Jumlah Nilai', grades.length],
      ['Jumlah Peserta Ujian', admParticipants.length]
    ]
  );

  return {
    students: students.length,
    teachers: teachers.length,
    attendance: attendance.length,
    letters: letters.length,
    events: events.length,
    grades: grades.length,
    examParticipants: admParticipants.length
  };
}
`;

export interface AppsScriptPingResult {
  ok: boolean;
  app?: string;
  timestamp?: string;
  spreadsheetUrl?: string;
  folderUrl?: string;
  error?: string;
}

export interface AppsScriptPushResult {
  ok: boolean;
  updatedAt?: number;
  spreadsheetUrl?: string;
  folderUrl?: string;
  counts?: Record<string, number>;
  error?: string;
}

export interface AppsScriptPullResult {
  ok: boolean;
  exists?: boolean;
  updatedAt?: number;
  exportedBy?: string;
  data?: Partial<SimsSharedSnapshotData>;
  error?: string;
}

export function getSavedAppsScriptUrl(): string {
  try {
    return localStorage.getItem(APPS_SCRIPT_URL_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function saveAppsScriptUrl(url: string): void {
  try {
    const trimmed = url.trim();
    if (trimmed) {
      localStorage.setItem(APPS_SCRIPT_URL_STORAGE_KEY, trimmed);
    } else {
      localStorage.removeItem(APPS_SCRIPT_URL_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function validateAppsScriptWebAppUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new Error('Masukkan URL Web App Google Apps Script terlebih dahulu.');
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('Format URL tidak valid. Pastikan diawali dengan https://script.google.com/...');
  }
  if (parsed.protocol !== 'https:') {
    throw new Error('URL Google Apps Script harus menggunakan HTTPS.');
  }
  return parsed.toString();
}

export async function pingAppsScriptWebApp(rawUrl: string): Promise<AppsScriptPingResult> {
  const url = validateAppsScriptWebAppUrl(rawUrl);
  const target = new URL(url);
  target.searchParams.set('action', 'ping');

  const res = await fetch(target.toString(), {
    method: 'GET',
    redirect: 'follow',
  });
  if (!res.ok) {
    throw new Error(`Server Apps Script merespons dengan status ${res.status}.`);
  }
  const json = (await res.json()) as AppsScriptPingResult;
  if (!json.ok) {
    throw new Error(json.error || 'Gagal memeriksa koneksi Google Apps Script.');
  }
  return json;
}

export async function pushSimsDataToAppsScript(
  rawUrl: string,
  snapshot: SimsSharedSnapshotData,
  exportedBy: string
): Promise<AppsScriptPushResult> {
  const url = validateAppsScriptWebAppUrl(rawUrl);
  const res = await fetch(url, {
    method: 'POST',
    redirect: 'follow',
    // Use text/plain to prevent CORS OPTIONS preflight failure on Google Apps Script
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({
      action: 'syncSnapshot',
      updatedAt: Date.now(),
      exportedBy,
      data: snapshot,
    }),
  });

  if (!res.ok) {
    throw new Error(`Sinkronisasi gagal (${res.status}). Pastikan akses Web App disetel ke "Anyone / Siapa saja".`);
  }

  const json = (await res.json()) as AppsScriptPushResult;
  if (!json.ok) {
    throw new Error(json.error || 'Apps Script mengembalikan error saat menyimpan data.');
  }
  return json;
}

export async function pullSimsDataFromAppsScript(rawUrl: string): Promise<AppsScriptPullResult> {
  const url = validateAppsScriptWebAppUrl(rawUrl);
  const target = new URL(url);
  target.searchParams.set('action', 'getSnapshot');

  const res = await fetch(target.toString(), {
    method: 'GET',
    redirect: 'follow',
  });

  if (!res.ok) {
    throw new Error(`Gagal mengambil data dari Apps Script (${res.status}).`);
  }

  const json = (await res.json()) as AppsScriptPullResult;
  if (!json.ok) {
    throw new Error(json.error || 'Gagal membaca snapshot dari Google Apps Script.');
  }
  return json;
}
