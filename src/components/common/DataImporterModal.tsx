import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { Student, Teacher, SchoolProfile } from '../../types';
import { normalizeStudentClass } from '../../utils/classHelpers';
import { 
  Upload, 
  FileSpreadsheet, 
  Download, 
  CheckCircle, 
  AlertCircle, 
  X, 
  Users, 
  GraduationCap, 
  Building2,
  Check,
  Eye,
  RefreshCw
} from 'lucide-react';

export type ImportType = 'siswa' | 'guru' | 'sekolah';

interface DataImporterModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultType?: ImportType;
}

/**
 * Normalizes a header key for flexible matching across Excel/CSV exports
 */
const normalizeHeaderKey = (key: string): string => {
  return key
    .replace(/^\uFEFF/, '')
    .toLowerCase()
    .replace(/\(.*?\)/g, '')
    .replace(/[._/\-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

/**
 * Retrieves the first non-empty matching value from a parsed row using flexible header aliases
 */
const getField = (row: Record<string, unknown>, aliases: string[]): string => {
  if (!row || typeof row !== 'object') return '';

  // 1. Exact key match first
  for (const alias of aliases) {
    if (row[alias] !== undefined && row[alias] !== null && String(row[alias]).trim() !== '') {
      return String(row[alias]).trim();
    }
  }

  // 2. Normalized key match (case-insensitive, ignores hints in parentheses & punctuation)
  const normalizedEntries = Object.entries(row).map(([k, v]) => ({
    normKey: normalizeHeaderKey(k),
    val: v !== undefined && v !== null ? String(v).trim() : ''
  }));

  for (const alias of aliases) {
    const normAlias = normalizeHeaderKey(alias);
    const found = normalizedEntries.find(e => e.normKey === normAlias && e.val !== '');
    if (found) return found.val;
  }

  // 3. Partial contains match as fallback
  for (const alias of aliases) {
    const normAlias = normalizeHeaderKey(alias);
    if (normAlias.length < 3) continue;
    const found = normalizedEntries.find(
      e => (e.normKey.includes(normAlias) || normAlias.includes(e.normKey)) && e.val !== ''
    );
    if (found) return found.val;
  }

  return '';
};

// Delimiter detection handled dynamically in parseDelimitedText across header sample lines

/**
 * Full RFC-4180 compliant CSV/TSV parser supporting spaces in unquoted fields,
 * empty cells, quoted commas/newlines, UTF-8 BOM, and semicolon delimiters (Excel Indonesia).
 */
const parseDelimitedText = (rawText: string): Record<string, string>[] => {
  const text = rawText.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  if (!text) return [];

  const lines = text.split('\n').filter(l => l.trim() !== '');
  const sampleLines = lines.slice(0, 10);
  const candidateDelims = [',', ';', '\t'];
  let delimiter = ',';
  let bestDelimScore = -1;

  for (const delim of candidateDelims) {
    let maxInLine = 0;
    for (const line of sampleLines) {
      let count = 0;
      let inQ = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') inQ = !inQ;
        else if (ch === delim && !inQ) count++;
      }
      if (count > maxInLine) maxInLine = count;
    }
    if (maxInLine > bestDelimScore) {
      bestDelimScore = maxInLine;
      delimiter = delim;
    }
  }

  const matrix: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const nextCh = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && nextCh === '"') {
        currentCell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentCell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === delimiter) {
        currentRow.push(currentCell.trim());
        currentCell = '';
      } else if (ch === '\n') {
        currentRow.push(currentCell.trim());
        if (currentRow.some(cell => cell !== '')) {
          matrix.push(currentRow);
        }
        currentRow = [];
        currentCell = '';
      } else {
        currentCell += ch;
      }
    }
  }

  // Flush final cell/row
  currentRow.push(currentCell.trim());
  if (currentRow.some(cell => cell !== '')) {
    matrix.push(currentRow);
  }

  if (matrix.length < 2) return [];

  // Skip optional Excel title/banner rows before the actual multi-column header row
  let headerRowIdx = 0;
  const firstRowNonEmpty = matrix[0].filter(c => c !== '').length;
  if (firstRowNonEmpty < 3) {
    let bestColCount = firstRowNonEmpty;
    const scanLimit = Math.min(matrix.length - 1, 10);
    for (let r = 1; r < scanLimit; r++) {
      const nonEmpty = matrix[r].filter(c => c !== '').length;
      if (nonEmpty > bestColCount && nonEmpty >= 3) {
        bestColCount = nonEmpty;
        headerRowIdx = r;
        break;
      }
    }
  }

  const headers = matrix[headerRowIdx].map((h, idx) => h.trim() || `Kolom_${idx + 1}`);
  const rows: Record<string, string>[] = [];

  for (let r = headerRowIdx + 1; r < matrix.length; r++) {
    const cells = matrix[r];
    if (!cells.some(c => c !== '')) continue;

    const rowObj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      rowObj[h] = cells[idx] !== undefined ? cells[idx] : '';
    });
    rows.push(rowObj);
  }

  return rows;
};

const normalizeTeacherStatus = (raw: string): Teacher['statusKepegawaian'] => {
  const upper = raw.toUpperCase().trim();
  if (!upper) return 'PNS';
  if (upper.includes('PPPK') || upper.includes('P3K')) return 'PPPK';
  if (upper.includes('HONOR') || upper.includes('GTY')) return 'Honorer';
  if (upper.includes('GTT') || upper.includes('TIDAK TETAP')) return 'GTT';
  if (upper.includes('PNS') || upper.includes('ASN')) return 'PNS';
  return 'GTT';
};

const normalizeGender = (raw: string): 'L' | 'P' => {
  const upper = raw.toUpperCase().trim();
  if (upper === 'P' || upper === 'PR' || upper.startsWith('PEREMPUAN') || upper.startsWith('WANITA')) {
    return 'P';
  }
  return 'L';
};

const mapRowToTeacher = (row: Record<string, unknown>, idx: number): Omit<Teacher, 'id'> => {
  const nipRaw = getField(row, ['NIP', 'nip', 'No NIP', 'Nomor Induk Pegawai']);
  const nuptkRaw = getField(row, ['NUPTK', 'nuptk', 'No NUPTK']);
  const namaLengkap = getField(row, [
    'Nama Lengkap',
    'namaLengkap',
    'Nama Guru',
    'Nama PTK',
    'Nama Staf',
    'Nama Pegawai',
    'Nama',
    'name'
  ]);
  const gelarRaw = getField(row, ['Gelar', 'gelar', 'Gelar Akademik', 'Gelar Belakang']);
  const genderRaw = getField(row, ['Jenis Kelamin (L/P)', 'Jenis Kelamin', 'jenisKelamin', 'JK', 'Kelamin', 'L/P']);
  const mapelRaw = getField(row, [
    'Mata Pelajaran / Tugas',
    'Mata Pelajaran',
    'mataPelajaran',
    'Mapel',
    'Bidang Studi',
    'Tugas Mengajar'
  ]);
  const jabatanRaw = getField(row, ['Jabatan', 'jabatan', 'Tugas Tambahan', 'Tugas & Jabatan', 'Posisi']);
  const statusRaw = getField(row, [
    'Status Kepegawaian (PNS/PPPK/GTT)',
    'Status Kepegawaian',
    'statusKepegawaian',
    'Status Pegawai',
    'Status PTK',
    'Status'
  ]);
  const emailRaw = getField(row, ['Email', 'email', 'Email Resmi', 'E-Mail', 'Surel']);
  const teleponRaw = getField(row, [
    'Telepon',
    'telepon',
    'No. Telepon',
    'No Telepon',
    'No. HP',
    'No HP',
    'No. WA',
    'WhatsApp',
    'HP',
    'Kontak'
  ]);
  const pendidikanRaw = getField(row, [
    'Pendidikan Terakhir',
    'pendidikanTerakhir',
    'Pendidikan',
    'Ijazah Terakhir',
    'Ijazah'
  ]);
  const jamRaw = getField(row, ['Jam Mengajar', 'jamMengajar', 'Beban Jam', 'Jumlah Jam', 'JP', 'Jam']);
  const parsedJam = jamRaw ? parseInt(jamRaw.replace(/[^\d]/g, ''), 10) : NaN;

  const resolvedMapel = mapelRaw || (jabatanRaw ? '-' : 'Guru Kelas SD');
  const resolvedJabatan =
    jabatanRaw ||
    (resolvedMapel.toLowerCase().includes('guru kelas') || resolvedMapel.toLowerCase().includes('kepala') || resolvedMapel.toLowerCase().includes('staf') || resolvedMapel.toLowerCase().includes('tu')
      ? resolvedMapel
      : 'Guru Mata Pelajaran');

  return {
    nip: nipRaw || '-',
    nuptk: nuptkRaw || '-',
    namaLengkap: namaLengkap || `Guru/Staf ${idx + 1}`,
    gelar: gelarRaw === '-' ? '' : gelarRaw,
    jenisKelamin: normalizeGender(genderRaw),
    mataPelajaran: resolvedMapel,
    jabatan: resolvedJabatan,
    statusKepegawaian: normalizeTeacherStatus(statusRaw),
    email: emailRaw || '',
    telepon: teleponRaw || '',
    pendidikanTerakhir: pendidikanRaw || '-',
    jamMengajar: !isNaN(parsedJam) && parsedJam >= 0 ? parsedJam : 24,
    isActive: true
  };
};

const normalizeStudentStatus = (raw: string): Student['status'] => {
  const upper = raw.toUpperCase().trim();
  if (upper.includes('LULUS')) return 'Lulus';
  if (upper.includes('PINDAH')) return 'Pindah';
  if (upper.includes('MUTASI')) return 'Mutasi';
  return 'Aktif';
};

const mapRowToStudent = (row: Record<string, unknown>, idx: number): Omit<Student, 'id'> => {
  const rawClass = getField(row, [
    'Kelas (Kelas 1A - 6B)',
    'Kelas Saat Ini',
    'Kelas / Rombel',
    'Rombongan Belajar',
    'Rombel',
    'Tingkat Kelas',
    'Kelas',
    'kelas',
    'Tingkat'
  ]);
  const rawGender = getField(row, ['Jenis Kelamin (L/P)', 'Jenis Kelamin', 'jenisKelamin', 'JK', 'Kelamin', 'L/P']);
  const namaLengkap =
    getField(row, ['Nama Lengkap', 'namaLengkap', 'Nama Siswa', 'Nama Peserta Didik', 'Nama', 'name']) ||
    `Siswa Baru ${idx + 1}`;
  const namaPanggilan = getField(row, ['Nama Panggilan', 'namaPanggilan', 'Panggilan']) || namaLengkap.split(' ')[0];
  const telOrtu =
    getField(row, ['Telepon Ortu', 'teleponOrtu', 'No HP Ortu', 'Telepon', 'No Telepon', 'No HP', 'HP', 'Kontak']) ||
    '-';
  const tahunRaw = getField(row, ['Tahun Masuk', 'tahunMasuk', 'Angkatan']);
  const parsedTahun = tahunRaw ? parseInt(tahunRaw.replace(/[^\d]/g, ''), 10) : NaN;
  const statusRaw = getField(row, ['Status', 'status', 'Status Siswa']);

  return {
    nis: getField(row, ['NIS', 'nis', 'No Induk']) || `100${String(idx + 1).padStart(2, '0')}`,
    nisn: getField(row, ['NISN', 'nisn', 'No NISN']) || `016${String(1000001 + idx)}`,
    namaLengkap,
    namaPanggilan,
    jenisKelamin: normalizeGender(rawGender),
    kelas: normalizeStudentClass(rawClass),
    jurusan: getField(row, ['Jurusan', 'jurusan', 'Kurikulum']) || 'Kurikulum Merdeka SD',
    tempatLahir: getField(row, ['Tempat Lahir', 'tempatLahir', 'Tmp Lahir']) || 'Batam',
    tanggalLahir: getField(row, ['Tanggal Lahir (YYYY-MM-DD)', 'Tanggal Lahir', 'tanggalLahir', 'Tgl Lahir']) || '2019-01-01',
    agama: (getField(row, ['Agama', 'agama']) || 'Islam') as Student['agama'],
    alamat: getField(row, ['Alamat', 'alamat', 'Alamat Tinggal']) || 'Kota Batam, Kepulauan Riau',
    teleponSiswa: getField(row, ['Telepon Siswa', 'teleponSiswa']) || telOrtu,
    namaAyah: getField(row, ['Nama Ayah', 'namaAyah', 'Ayah']) || 'Ayah Siswa',
    pekerjaanAyah: getField(row, ['Pekerjaan Ayah', 'pekerjaanAyah']) || 'Karyawan Swasta',
    namaIbu: getField(row, ['Nama Ibu', 'namaIbu', 'Ibu']) || 'Ibu Siswa',
    pekerjaanIbu: getField(row, ['Pekerjaan Ibu', 'pekerjaanIbu']) || 'Ibu Rumah Tangga',
    teleponOrtu: telOrtu,
    tahunMasuk: !isNaN(parsedTahun) && parsedTahun > 2000 ? parsedTahun : 2026,
    asalSekolah: getField(row, ['Asal Sekolah', 'asalSekolah']) || 'TK / PAUD Terpadu',
    status: normalizeStudentStatus(statusRaw)
  };
};

export const DataImporterModal: React.FC<DataImporterModalProps> = ({ 
  isOpen, 
  onClose, 
  defaultType = 'siswa' 
}) => {
  const { 
    importStudents, 
    importTeachers, 
    schoolProfile, 
    updateSchoolProfile, 
    themeConfig 
  } = useApp();

  const [importType, setImportType] = useState<ImportType>(defaultType);
  const [importMode, setImportMode] = useState<'append' | 'replace'>('append');
  const [fileName, setFileName] = useState<string | null>(null);
  const [parsedRows, setParsedRows] = useState<Record<string, unknown>[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successCount, setSuccessCount] = useState<number | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setImportType(defaultType);
      setImportMode('append');
      setParsedRows([]);
      setFileName(null);
      setErrorMsg(null);
      setSuccessCount(null);
    }
  }, [isOpen, defaultType]);

  const previewTeachers = useMemo(() => {
    if (importType !== 'guru') return [];
    return parsedRows.map((row, idx) => mapRowToTeacher(row, idx));
  }, [importType, parsedRows]);

  const previewStudents = useMemo(() => {
    if (importType !== 'siswa') return [];
    return parsedRows.map((row, idx) => mapRowToStudent(row, idx));
  }, [importType, parsedRows]);

  if (!isOpen) return null;

  // Generate downloadable CSV templates
  const handleDownloadTemplate = (type: ImportType) => {
    let csvContent = '';
    let filename = '';

    if (type === 'siswa') {
      filename = 'template_data_siswa_sd.csv';
      csvContent = 'NIS,NISN,Nama Lengkap,Nama Panggilan,Jenis Kelamin (L/P),Kelas (Kelas 1A - 6B),Tempat Lahir,Tanggal Lahir (YYYY-MM-DD),Agama,Nama Ayah,Nama Ibu,Telepon Ortu,Alamat\n' +
        '10021,0159981234,Ahmad Zaki Mubarak,Zaki,L,Kelas 1A,Batam,2019-05-12,Islam,Budi Santoso,Siti Aminah,0812-1111-2222,Batu Aji Permai Blok B No. 12 Batam\n' +
        '10022,0159981235,Siti Fatimah Azzahra,Fatimah,P,Kelas 1A,Batam,2019-08-20,Islam,M. Ridwan,Nurul Hidayah,0813-3333-4444,Sei Beduk Indah RT 02 RW 03 Batam\n' +
        '10023,0149981236,Kevin Christian Sitompul,Kevin,L,Kelas 4A,Medan,2016-02-14,Kristen,J. Sitompul,Maria Nainggolan,0821-5555-6666,Piayu Asri Blok C4 Batam';
    } else if (type === 'guru') {
      filename = 'template_data_guru_sd.csv';
      csvContent = 'NIP,NUPTK,Nama Lengkap,Gelar,Jenis Kelamin (L/P),Mata Pelajaran,Jabatan,Status Kepegawaian (PNS/PPPK/GTT/Honorer),Email,Telepon,Pendidikan Terakhir,Jam Mengajar\n' +
        '19850312 201001 1 008,4438765432100098,Bambang Pamungkas,S.Pd.SD,L,Tematik Kelas 3,Wali Kelas 3A,PNS,bambang.sdn002@sekolah.id,0812-4455-6677,S1 PGSD Universitas Negeri Padang,24\n' +
        '19920815 201903 2 015,7765123490812345,Dewi Sartika,S.Pd.,P,Pendidikan Agama Islam,Guru Mapel PAI,PPPK,dewi.sartika@sekolah.id,0813-7788-9900,S1 PAI UIN Suska Riau,24\n' +
        '-,8891234567890123,Rian Hidayat,S.Pd.,L,Pendidikan Jasmani Olahraga & Kesehatan,Guru PJOK,GTT,rian.penjas@sekolah.id,0852-1122-3344,S1 Penjaskesrek Unrika Batam,24\n' +
        '-,-,Siti Nurhaliza,S.Kom.,P,Administrasi Sekolah,Staf Tata Usaha,Honorer,tu.sdn002@sekolah.id,0812-9900-1122,S1 Sistem Informasi,40';
    } else {
      filename = 'template_data_sekolah_sd.json';
      const sampleProfile: SchoolProfile = {
        ...schoolProfile,
        namaSekolah: 'SD NEGERI 002 SEI BEDUK KOTA BATAM',
        akreditasi: 'A (Unggul)',
        kepalaSekolah: 'Hj. Nurhayati, M.Pd.',
        nipKepalaSekolah: '19710314 199412 2 001'
      };
      csvContent = JSON.stringify(sampleProfile, null, 2);
    }

    const bom = type === 'sekolah' ? '' : '\uFEFF';
    const blob = new Blob([bom + csvContent], { type: type === 'sekolah' ? 'application/json' : 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Handle file select from PC
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Reset input so re-selecting the same file triggers onChange cleanly
    e.target.value = '';
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    if (lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls')) {
      setFileName(file.name);
      setParsedRows([]);
      setSuccessCount(null);
      setErrorMsg('Format biner Excel (.xlsx / .xls) tidak dapat dibaca langsung. Di Microsoft Excel, pilih File → Save As → CSV UTF-8 (.csv), lalu unggah file .csv tersebut.');
      return;
    }

    setFileName(file.name);
    setErrorMsg(null);
    setSuccessCount(null);
    setIsProcessing(true);

    const reader = new FileReader();

    if (lowerName.endsWith('.json')) {
      reader.onload = (event) => {
        try {
          const content = event.target?.result as string;
          const parsed = JSON.parse(content);
          const candidateArray = Array.isArray(parsed)
            ? parsed
            : parsed && typeof parsed === 'object'
              ? (parsed.teachers || parsed.guru || parsed.students || parsed.siswa || parsed.data)
              : null;

          if (Array.isArray(candidateArray)) {
            if (candidateArray.length === 0) {
              setErrorMsg('Berkas JSON kosong (daftar data tidak memiliki baris).');
              setParsedRows([]);
            } else {
              setParsedRows(candidateArray);
            }
          } else if (parsed && typeof parsed === 'object') {
            setParsedRows([parsed]);
          } else {
            setErrorMsg('Struktur JSON harus berupa objek atau daftar (array) data.');
            setParsedRows([]);
          }
        } catch {
          setErrorMsg('Format file JSON tidak valid atau rusak.');
          setParsedRows([]);
        } finally {
          setIsProcessing(false);
        }
      };
      reader.readAsText(file);
    } else {
      // CSV, TSV, or plain delimited text
      reader.onload = (event) => {
        try {
          const content = event.target?.result as string;
          const rows = parseDelimitedText(content);
          if (rows.length === 0) {
            setErrorMsg('Berkas CSV kosong atau hanya berisi header tanpa baris data.');
            setParsedRows([]);
          } else {
            setParsedRows(rows);
          }
        } catch {
          setErrorMsg('Gagal membaca isi berkas CSV. Pastikan berkas menggunakan format CSV standar.');
          setParsedRows([]);
        } finally {
          setIsProcessing(false);
        }
      };
      reader.readAsText(file, 'UTF-8');
    }
  };

  // Execute Batch Import into AppContext
  const handleCommitImport = () => {
    if (parsedRows.length === 0) return;

    if (importType === 'siswa') {
      const count = importStudents(previewStudents, importMode);
      setSuccessCount(count);
      setParsedRows([]);
      setFileName(null);
    } else if (importType === 'guru') {
      const count = importTeachers(previewTeachers, importMode);
      setSuccessCount(count);
      setParsedRows([]);
      setFileName(null);
    } else if (importType === 'sekolah') {
      const firstRow = parsedRows[0];
      if (firstRow) {
        updateSchoolProfile({
          ...schoolProfile,
          namaSekolah: getField(firstRow, ['namaSekolah', 'Nama Sekolah']) || schoolProfile.namaSekolah,
          npsn: getField(firstRow, ['npsn', 'NPSN']) || schoolProfile.npsn,
          akreditasi: getField(firstRow, ['akreditasi', 'Akreditasi']) || schoolProfile.akreditasi,
          kepalaSekolah: getField(firstRow, ['kepalaSekolah', 'Kepala Sekolah']) || schoolProfile.kepalaSekolah,
          nipKepalaSekolah: getField(firstRow, ['nipKepalaSekolah', 'NIP Kepala Sekolah']) || schoolProfile.nipKepalaSekolah,
          alamat: getField(firstRow, ['alamat', 'Alamat']) || schoolProfile.alamat,
          telepon: getField(firstRow, ['telepon', 'Telepon']) || schoolProfile.telepon,
          email: getField(firstRow, ['email', 'Email']) || schoolProfile.email
        });
        setSuccessCount(1);
        setParsedRows([]);
        setFileName(null);
      }
    }
  };

  const resetSelection = (nextType: ImportType) => {
    setImportType(nextType);
    setImportMode('append');
    setParsedRows([]);
    setFileName(null);
    setErrorMsg(null);
    setSuccessCount(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Modal Top Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div 
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-xs"
              style={{ backgroundColor: themeConfig.primaryColor || '#059669' }}
            >
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Pusat Impor Data dari Berkas Komputer (PC)
              </h3>
              <p className="text-xs text-slate-500">
                Otomatis mengambil data Siswa (Buku Induk Kelas 1-6), Dewan Guru & Staf, dan Profil Sekolah via CSV / JSON
              </p>
            </div>
          </div>
          <button 
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          
          {/* Category Selector Tabs */}
          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => resetSelection('siswa')}
              className={`p-3 rounded-xl border text-left transition-all flex items-center gap-3 cursor-pointer ${
                importType === 'siswa'
                  ? 'border-emerald-600 bg-emerald-50/60 ring-2 ring-emerald-600/10'
                  : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <p className="font-bold text-xs text-slate-900">Data Siswa SD</p>
                <p className="text-[10px] text-slate-500">Buku Induk (Kelas 1-6)</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => resetSelection('guru')}
              className={`p-3 rounded-xl border text-left transition-all flex items-center gap-3 cursor-pointer ${
                importType === 'guru'
                  ? 'border-indigo-600 bg-indigo-50/60 ring-2 ring-indigo-600/10'
                  : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
                <GraduationCap className="w-4 h-4" />
              </div>
              <div>
                <p className="font-bold text-xs text-slate-900">Data Guru & Staf</p>
                <p className="text-[10px] text-slate-500">NIP, Mapel, Jabatan & Kontak</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => resetSelection('sekolah')}
              className={`p-3 rounded-xl border text-left transition-all flex items-center gap-3 cursor-pointer ${
                importType === 'sekolah'
                  ? 'border-amber-600 bg-amber-50/60 ring-2 ring-amber-600/10'
                  : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <div className="w-8 h-8 rounded-lg bg-amber-600 text-white flex items-center justify-center shrink-0">
                <Building2 className="w-4 h-4" />
              </div>
              <div>
                <p className="font-bold text-xs text-slate-900">Profil Sekolah</p>
                <p className="text-[10px] text-slate-500">NPSN, Legalitas & Kop</p>
              </div>
            </button>
          </div>

          {/* Success Banner */}
          {successCount !== null && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-3 text-emerald-800 text-xs">
              <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
              <div>
                <p className="font-bold">Impor Berhasil!</p>
                <p className="text-[11px] text-emerald-700">
                  Sebanyak {successCount} data {importType} telah otomatis dimasukkan sesuai data berkas ke dalam sistem dan disimpan.
                </p>
              </div>
            </div>
          )}

          {/* Error Banner */}
          {errorMsg && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-3 text-rose-800 text-xs">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              <p>{errorMsg}</p>
            </div>
          )}

          {/* Step 1 & 2 Instructions */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="font-bold text-slate-900 text-xs">Langkah 1: Unduh Format Template Standar</h4>
                <p className="text-[11px] text-slate-500">
                  Gunakan format kolom standar atau ekspor CSV dari Excel (pemisah koma <code>,</code> maupun titik koma <code>;</code> didukung otomatis).
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleDownloadTemplate(importType)}
                className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-lg flex items-center gap-1.5 shadow-2xs whitespace-nowrap self-start sm:self-auto cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-emerald-600" />
                Unduh Template {importType.toUpperCase()}
              </button>
            </div>

            <div className="border-t border-slate-200 pt-3">
              <h4 className="font-bold text-slate-900 text-xs mb-1">Langkah 2: Pilih Berkas dari Komputer / Laptop</h4>
              <p className="text-[11px] text-slate-500 mb-3">
                Mendukung berkas format .CSV (Microsoft Excel / Google Sheets), .TSV, atau .JSON.
              </p>

              {/* Upload Dropzone */}
              <input 
                ref={fileInputRef}
                type="file" 
                accept=".csv,.tsv,.txt,.json,text/csv,application/json" 
                onChange={handleFileChange}
                className="hidden" 
              />

              <div 
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-xl p-6 text-center cursor-pointer transition-colors bg-white hover:bg-emerald-50/20 group"
              >
                <div className="w-12 h-12 mx-auto rounded-full bg-slate-100 group-hover:bg-emerald-100 flex items-center justify-center text-slate-500 group-hover:text-emerald-700 transition-colors mb-2">
                  <FileSpreadsheet className="w-6 h-6" />
                </div>
                {fileName ? (
                  <div>
                    <p className="font-bold text-emerald-700 text-xs flex items-center justify-center gap-1.5">
                      <Check className="w-4 h-4" /> Berkas Terpilih: {fileName}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-1">Klik untuk mengganti dengan berkas lain</p>
                  </div>
                ) : (
                  <div>
                    <p className="font-bold text-slate-800 text-xs group-hover:text-emerald-700">
                      Klik di sini untuk memilih berkas dari Komputer / PC
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      Format: .CSV (Excel Koma/Titik Koma) atau .JSON
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Step 3: Preview Data Parsed */}
          {parsedRows.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                    <Eye className="w-4 h-4 text-emerald-600" />
                    Pratinjau Data Hasil Pemetaan ({parsedRows.length} Baris Data)
                  </h4>
                  <span className="text-[11px] text-slate-500 font-medium">
                    Sesuai dengan hasil yang akan disimpan ke sistem
                  </span>
                </div>

                {(importType === 'guru' || importType === 'siswa') && (
                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={() => setImportMode('append')}
                      className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                        importMode === 'append'
                          ? 'bg-white text-emerald-700 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Tambahkan ke Daftar
                    </button>
                    <button
                      type="button"
                      onClick={() => setImportMode('replace')}
                      className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                        importMode === 'replace'
                          ? 'bg-rose-600 text-white shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Ganti Semua Data
                    </button>
                  </div>
                )}
              </div>

              {(importType === 'guru' || importType === 'siswa') && importMode === 'replace' && (
                <div className="px-3 py-2 bg-amber-50 border border-amber-200 rounded-lg text-[11px] text-amber-800 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    Mode <strong>Ganti Semua Data</strong> aktif: seluruh daftar {importType} yang ada saat ini akan diganti dengan {parsedRows.length} baris dari berkas ini.
                  </span>
                </div>
              )}

              <div className="border border-slate-200 rounded-xl overflow-hidden max-h-64 overflow-y-auto">
                {importType === 'guru' ? (
                  <table className="w-full text-left text-[11px] text-slate-700">
                    <thead className="bg-slate-100 text-slate-800 font-bold uppercase tracking-wider text-[10px] sticky top-0">
                      <tr>
                        <th className="p-2.5">No</th>
                        <th className="p-2.5">Nama & Gelar</th>
                        <th className="p-2.5">NIP / NUPTK</th>
                        <th className="p-2.5">Mapel & Jabatan</th>
                        <th className="p-2.5">Status & Jam</th>
                        <th className="p-2.5">Kontak</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-[11px]">
                      {previewTeachers.slice(0, 15).map((t, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="p-2.5 font-mono text-slate-400">{idx + 1}</td>
                          <td className="p-2.5">
                            <span className="font-bold text-slate-900 block">
                              {t.gelar ? `${t.namaLengkap}, ${t.gelar}` : t.namaLengkap}
                            </span>
                            <span className="text-[10px] text-slate-500">{t.jenisKelamin === 'P' ? 'Perempuan' : 'Laki-laki'} · {t.pendidikanTerakhir}</span>
                          </td>
                          <td className="p-2.5 font-mono text-[10px]">
                            <div className="text-slate-800">NIP: {t.nip}</div>
                            <div className="text-slate-500">NUPTK: {t.nuptk}</div>
                          </td>
                          <td className="p-2.5">
                            <div className="font-semibold text-slate-800">{t.mataPelajaran}</div>
                            <div className="text-[10px] text-indigo-700 font-medium">{t.jabatan}</div>
                          </td>
                          <td className="p-2.5 font-mono">
                            <span className="font-bold text-slate-800">{t.statusKepegawaian}</span>
                            <span className="block text-[10px] text-slate-500">{t.jamMengajar} JP</span>
                          </td>
                          <td className="p-2.5 text-[10px] text-slate-600 max-w-[160px] truncate">
                            <div>{t.email || '-'}</div>
                            <div className="font-mono">{t.telepon || '-'}</div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : importType === 'siswa' ? (
                  <table className="w-full text-left text-[11px] text-slate-700">
                    <thead className="bg-slate-100 text-slate-800 font-bold uppercase tracking-wider text-[10px] sticky top-0">
                      <tr>
                        <th className="p-2.5">No</th>
                        <th className="p-2.5">Nama Lengkap</th>
                        <th className="p-2.5">Kelas</th>
                        <th className="p-2.5">NISN / NIS</th>
                        <th className="p-2.5">Orang Tua / Kontak</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-[11px]">
                      {previewStudents.slice(0, 15).map((s, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="p-2.5 font-mono text-slate-400">{idx + 1}</td>
                          <td className="p-2.5 font-bold text-slate-900">{s.namaLengkap}</td>
                          <td className="p-2.5">{s.kelas}</td>
                          <td className="p-2.5 font-mono">{s.nisn} / {s.nis}</td>
                          <td className="p-2.5 text-slate-500 truncate max-w-[180px]">{s.namaAyah} · {s.teleponOrtu}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <table className="w-full text-left text-[11px] text-slate-700">
                    <thead className="bg-slate-100 text-slate-800 font-bold uppercase tracking-wider text-[10px] sticky top-0">
                      <tr>
                        <th className="p-2.5">Nama Sekolah</th>
                        <th className="p-2.5">NPSN</th>
                        <th className="p-2.5">Kepala Sekolah</th>
                        <th className="p-2.5">Akreditasi</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="p-2.5 font-bold text-slate-900">{getField(parsedRows[0], ['namaSekolah', 'Nama Sekolah']) || '-'}</td>
                        <td className="p-2.5 font-mono">{getField(parsedRows[0], ['npsn', 'NPSN']) || '-'}</td>
                        <td className="p-2.5">{getField(parsedRows[0], ['kepalaSekolah', 'Kepala Sekolah']) || '-'}</td>
                        <td className="p-2.5">{getField(parsedRows[0], ['akreditasi', 'Akreditasi']) || '-'}</td>
                      </tr>
                    </tbody>
                  </table>
                )}
              </div>

              {parsedRows.length > 15 && (
                <p className="text-[10px] text-slate-400 italic">
                  * Menampilkan 15 baris pertama dari total {parsedRows.length} baris data yang akan diimpor.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Tutup
          </button>

          <button
            type="button"
            disabled={parsedRows.length === 0 || isProcessing}
            onClick={handleCommitImport}
            className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg shadow-sm flex items-center gap-1.5 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            {isProcessing ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Membaca Berkas...
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />{' '}
                {importType !== 'sekolah' && importMode === 'replace'
                  ? `Ganti Semua Data di SIMS (${parsedRows.length} Baris)`
                  : `Masukkan Data ke SIMS (${parsedRows.length} Baris)`}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
