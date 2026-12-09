import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { CurriculumDocument, DistribusiSoalConfig, LevelKognitifType, OpsiPgType, PerangkatType, SoalItem, VisualModeType, VisualStyleType } from '../../types';
import { PrintKopSurat } from '../common/PrintKopSurat';
import { PrintPdfButtons } from '../common/PrintPdfButtons';
import { getActiveTabStyle } from '../../utils/themeHelper';
import { formatTeacherDisplayName, resolveSignerFromDirectory } from '../../utils/teacherHelpers';
import { SD_MAPEL_LIST } from '../../data/mockData';
import { 
  Sparkles, 
  FileText, 
  CheckCircle2, 
  Copy, 
  Check, 
  Search, 
  Trash2, 
  Eye, 
  BookOpen, 
  HelpCircle, 
  Clock, 
  Layers,
  FileCheck2,
  RefreshCw,
  TrendingUp,
  UserCheck,
  ClipboardList,
  KeyRound,
  Image as ImageIcon,
  Wand2
} from 'lucide-react';

export const PerangkatAjar: React.FC = () => {
  const { 
    curriculumDocs, 
    teachers,
    addCurriculumDoc, 
    deleteCurriculumDoc, 
    currentUser, 
    schoolProfile,
    themeConfig 
  } = useApp();

  const [docKepalaKey, setDocKepalaKey] = useState<string>('__kepala_sekolah__');
  const [docGuruKey, setDocGuruKey] = useState<string>('');

  const isSuperAdminOrGuru = currentUser.role === 'super_admin' || currentUser.role === 'guru';

  // Sub-navigation tabs: RPM, Pembuatan Soal (STS/SAS/US/ANBK/Harian), CP, ATP, PROTA, PROSEM, LKPD, KKTP, JURNAL, and Library
  const [activeSubTab, setActiveSubTab] = useState<
    'rpm' | 'soal' | 'cp' | 'atp' | 'prota' | 'promes' | 'lkpd' | 'kktp' | 'jurnal' | 'library'
  >('rpm');

  // Generator form state
  const [selectedSoalType, setSelectedSoalType] = useState<'sts' | 'sas' | 'us' | 'anbk' | 'harian'>('sts');
  const [selectedKelas, setSelectedKelas] = useState<'Kelas 1' | 'Kelas 2' | 'Kelas 3' | 'Kelas 4' | 'Kelas 5' | 'Kelas 6'>('Kelas 4');
  const [selectedMapel, setSelectedMapel] = useState<string>('Ilmu Pengetahuan Alam dan Sosial (IPAS)');
  const [topikBab, setTopikBab] = useState<string>('Siklus Air dan Pengaruhnya bagi Makhluk Hidup');
  const [semester, setSemester] = useState<'Ganjil' | 'Genap'>(schoolProfile.semesterAktif || 'Ganjil');
  const [alokasiWaktu, setAlokasiWaktu] = useState<string>('2 JP (2 x 35 Menit)');
  const [modelPembelajaran, setModelPembelajaran] = useState<string>('Problem Based Learning (PBL) Berdiferensiasi');
  const [catatanKhusus, setCatatanKhusus] = useState<string>('Sertakan diferensiasi proses untuk gaya belajar kinestetik dan visual anak SD.');

  // Questions Configuration State: Separated counts per form, PG option format & Cognitive Levels
  const [opsiPg, setOpsiPg] = useState<OpsiPgType>('ABCD');
  const [distribusiSoal, setDistribusiSoal] = useState<DistribusiSoalConfig>({
    pilihanGanda: 5,
    isianSingkat: 3,
    uraian: 2,
    menjodohkan: 0,
    benarSalah: 0
  });
  const [selectedLevels, setSelectedLevels] = useState<LevelKognitifType[]>(['C1', 'C2', 'C3', 'C4']);
  const [soalViewMode, setSoalViewMode] = useState<'all' | 'soal_only' | 'kisi_kisi' | 'kunci_jawaban'>('all');

  // Visual Question Generation Configuration State
  const [visualMode, setVisualMode] = useState<VisualModeType>('otomatis');
  const [visualStyle, setVisualStyle] = useState<VisualStyleType>('otomatis');
  const [visualPromptCustom, setVisualPromptCustom] = useState<string>('');
  const [visualCustomNumbers, setVisualCustomNumbers] = useState<number[]>([1, 3, 5]);

  // Inline Per-Question Visual Editor State
  const [editingVisualNomor, setEditingVisualNomor] = useState<number | null>(null);
  const [editingVisualPrompt, setEditingVisualPrompt] = useState<string>('');
  const [editingVisualStyle, setEditingVisualStyle] = useState<VisualStyleType>('otomatis');
  const [generatingVisualNomor, setGeneratingVisualNomor] = useState<number | null>(null);

  const VISUAL_STYLE_OPTIONS: { id: VisualStyleType; label: string; desc: string }[] = [
    { id: 'otomatis', label: 'Otomatis Sesuai Mapel', desc: 'Dipilih cerdas sesuai topik' },
    { id: 'ilustrasi_sd', label: 'Ilustrasi Edukatif SD', desc: 'Kartu visual konsep ramah anak' },
    { id: 'diagram_ipa', label: 'Diagram / Siklus IPA', desc: 'Siklus alam, tumbuhan & proses' },
    { id: 'grafik_data', label: 'Grafik / Data ANBK', desc: 'Grafik batang & data pengamatan' },
    { id: 'geometri_matematika', label: 'Bangun & Pecahan Math', desc: 'Sketsa bangun datar & pecahan' },
    { id: 'komik_cerita', label: 'Situasi Cerita / Komik', desc: 'Adegan tokoh & dialog belajar' },
  ];

  const toggleCustomVisualNumber = (num: number) => {
    setVisualCustomNumbers((prev) =>
      prev.includes(num) ? prev.filter((n) => n !== num) : [...prev, num].sort((a, b) => a - b)
    );
  };

  const ALL_COGNITIVE_LEVELS: { id: LevelKognitifType; name: string; tier: 'LOTS' | 'MOTS' | 'HOTS' }[] = [
    { id: 'C1', name: 'Mengingat', tier: 'LOTS' },
    { id: 'C2', name: 'Memahami', tier: 'LOTS' },
    { id: 'C3', name: 'Menerapkan', tier: 'MOTS' },
    { id: 'C4', name: 'Menganalisis', tier: 'HOTS' },
    { id: 'C5', name: 'Mengevaluasi', tier: 'HOTS' },
    { id: 'C6', name: 'Mencipta', tier: 'HOTS' },
  ];

  const toggleCognitiveLevel = (lvl: LevelKognitifType) => {
    setSelectedLevels((prev) => {
      if (prev.includes(lvl)) {
        if (prev.length <= 1) return prev; // Minimal 1 level aktif
        return prev.filter((item) => item !== lvl);
      }
      const order: LevelKognitifType[] = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'];
      return order.filter((item) => item === lvl || prev.includes(item));
    });
  };

  const totalDistribusiSoal =
    distribusiSoal.pilihanGanda +
    distribusiSoal.isianSingkat +
    distribusiSoal.uraian +
    distribusiSoal.menjodohkan +
    distribusiSoal.benarSalah;

  const buildJenisSoalSummary = (dist: DistribusiSoalConfig, pgOpt: OpsiPgType): string => {
    const parts: string[] = [];
    if (dist.pilihanGanda > 0) parts.push(`${dist.pilihanGanda} Pilihan Ganda (${pgOpt})`);
    if (dist.isianSingkat > 0) parts.push(`${dist.isianSingkat} Isian Singkat`);
    if (dist.uraian > 0) parts.push(`${dist.uraian} Uraian`);
    if (dist.menjodohkan > 0) parts.push(`${dist.menjodohkan} Menjodohkan`);
    if (dist.benarSalah > 0) parts.push(`${dist.benarSalah} Benar/Salah`);
    if (parts.length > 1) return `Kombinasi: ${parts.join(', ')}`;
    return parts[0] || `Pilihan Ganda (${pgOpt})`;
  };

  const isSoalDocumentType = (tipe: PerangkatType): boolean =>
    tipe === 'sts' || tipe === 'sas' || tipe === 'us' || tipe === 'anbk' || tipe === 'harian';

  // AI Generation state
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedDoc, setGeneratedDoc] = useState<CurriculumDocument | null>(null);
  const [copied, setCopied] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [generationNotice, setGenerationNotice] = useState<string | null>(null);

  // Library view / filter
  const [librarySearch, setLibrarySearch] = useState('');
  const [libraryTypeFilter, setLibraryTypeFilter] = useState<string>('all');
  const [libraryClassFilter, setLibraryClassFilter] = useState<string>('all');
  const [libraryJenisFilter, setLibraryJenisFilter] = useState<string>('all');
  const [viewDetailDoc, setViewDetailDoc] = useState<CurriculumDocument | null>(null);

  // Auto calculate Fase based on Kelas
  const getFase = (kelas: string): 'Fase A (Kelas 1-2)' | 'Fase B (Kelas 3-4)' | 'Fase C (Kelas 5-6)' => {
    if (kelas === 'Kelas 1' || kelas === 'Kelas 2') return 'Fase A (Kelas 1-2)';
    if (kelas === 'Kelas 3' || kelas === 'Kelas 4') return 'Fase B (Kelas 3-4)';
    return 'Fase C (Kelas 5-6)';
  };

  // Trigger Smart AI Generation via full-stack server
  const handleGenerateAI = async (typeToGenerate: PerangkatType) => {
    const isSoalType = isSoalDocumentType(typeToGenerate);
    if (isSoalType && totalDistribusiSoal <= 0) {
      setGenerationNotice('Pilih minimal 1 butir soal pada salah satu bentuk soal sebelum menyusun.');
      return;
    }

    setIsGenerating(true);
    setGeneratedDoc(null);
    setGenerationNotice('Menghubungkan ke Mesin Cerdas Kurikulum Merdeka SD...');

    const calculatedFase = getFase(selectedKelas);
    const jenisSummary = buildJenisSoalSummary(distribusiSoal, opsiPg);

    try {
      const response = await fetch('/api/gemini/generate-curriculum', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tipe: typeToGenerate,
          kelas: selectedKelas,
          fase: calculatedFase,
          mataPelajaran: selectedMapel,
          topikBab,
          semester,
          alokasiWaktu,
          modelPembelajaran,
          catatanKhusus,
          jumlahSoal: isSoalType ? totalDistribusiSoal : undefined,
          jenisSoal: isSoalType ? jenisSummary : undefined,
          opsiPg: isSoalType ? opsiPg : undefined,
          distribusiSoal: isSoalType ? distribusiSoal : undefined,
          levelKognitifList: isSoalType ? selectedLevels : undefined,
          visualMode: isSoalType ? visualMode : undefined,
          visualStyle: isSoalType ? visualStyle : undefined,
          visualPromptCustom: isSoalType ? visualPromptCustom : undefined,
          visualCustomNumbers: isSoalType && visualMode === 'kustom' ? visualCustomNumbers : undefined
        })
      });

      if (!response.ok) {
        throw new Error('Gagal menghubungi server Gemini AI.');
      }

      const data = await response.json();
      if (data.document) {
        const fullDoc: CurriculumDocument = {
          id: `cur-temp-${Date.now()}`,
          tipe: typeToGenerate,
          judul: data.document.judul || `Dokumen ${typeToGenerate.toUpperCase()} - ${selectedMapel} ${selectedKelas}`,
          kelas: selectedKelas,
          fase: calculatedFase,
          mataPelajaran: selectedMapel,
          semester,
          alokasiWaktu: data.document.alokasiWaktu || alokasiWaktu,
          topikBab,
          modelPembelajaran: data.document.modelPembelajaran || modelPembelajaran,
          jumlahSoal: isSoalType ? (data.document.jumlahSoal || data.document.soalList?.length || totalDistribusiSoal) : undefined,
          jenisSoal: isSoalType ? (data.document.jenisSoal || jenisSummary) : undefined,
          opsiPg: isSoalType ? (data.document.opsiPg || opsiPg) : undefined,
          distribusiSoal: isSoalType ? (data.document.distribusiSoal || distribusiSoal) : undefined,
          levelKognitifTarget: isSoalType ? (data.document.levelKognitifTarget || selectedLevels) : undefined,
          visualMode: isSoalType ? (data.document.visualMode || visualMode) : undefined,
          visualStyle: isSoalType ? (data.document.visualStyle || visualStyle) : undefined,
          visualPromptCustom: isSoalType ? (data.document.visualPromptCustom || visualPromptCustom || undefined) : undefined,
          deskripsiUmum: data.document.deskripsiUmum,
          komponenRpm: data.document.komponenRpm,
          kontenTeksLengkap: data.document.kontenTeksLengkap,
          soalList: data.document.soalList,
          lampiranLkpd: data.document.lampiranLkpd,
          rubrikPenilaian: data.document.rubrikPenilaian,
          penyusun: currentUser.namaLengkap,
          nipPenyusun: currentUser.nomorInduk || '19820412 200801 1 005',
          tanggalDibuat: new Date().toISOString().split('T')[0],
          isAiGenerated: true
        };

        setGeneratedDoc(fullDoc);
        setEditingVisualNomor(null);
        if (isSoalType) {
          setSoalViewMode('all');
        }
        setGenerationNotice(
          data.mode === 'gemini_smart_ai' 
            ? '✨ Berhasil disusun menggunakan Google Gemini AI (Smart Model)!' 
            : '✅ Berhasil disusun menggunakan Standar Kurikulum Merdeka SD!'
        );
      }
    } catch (err: unknown) {
      console.error('Error generating with AI:', err);
      setGenerationNotice('Terjadi kendala jaringan. Silakan coba lagi.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveToLibrary = () => {
    if (!generatedDoc) return;
    addCurriculumDoc(generatedDoc);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handleCopyText = (content: string) => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const openVisualEditor = (soal: SoalItem, doc: CurriculumDocument) => {
    setEditingVisualNomor(soal.nomor);
    setEditingVisualStyle(soal.visualStyle || doc.visualStyle || visualStyle || 'otomatis');
    setEditingVisualPrompt(soal.visualPrompt || soal.pertanyaan || doc.topikBab);
  };

  const updateQuestionVisualInDocs = (
    targetDocId: string,
    nomor: number,
    patch: Partial<Pick<SoalItem, 'visualImageUrl' | 'visualCaption' | 'visualPrompt' | 'visualStyle'>>
  ) => {
    const applyPatch = (doc: CurriculumDocument | null): CurriculumDocument | null => {
      if (!doc || doc.id !== targetDocId || !doc.soalList) return doc;
      return {
        ...doc,
        soalList: doc.soalList.map((item) => (item.nomor === nomor ? { ...item, ...patch } : item)),
      };
    };
    setGeneratedDoc((prev) => applyPatch(prev));
    setViewDetailDoc((prev) => applyPatch(prev));
  };

  const handleGenerateSingleVisual = async (doc: CurriculumDocument, soal: SoalItem) => {
    setGeneratingVisualNomor(soal.nomor);
    try {
      const response = await fetch('/api/gemini/generate-visual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nomor: soal.nomor,
          mataPelajaran: doc.mataPelajaran,
          kelas: doc.kelas,
          topikBab: doc.topikBab,
          pertanyaan: soal.pertanyaan,
          visualStyle: editingVisualStyle,
          visualPrompt: editingVisualPrompt || soal.pertanyaan,
        }),
      });
      if (!response.ok) throw new Error('Gagal membuat visual soal.');
      const data = await response.json();
      if (data.visualImageUrl) {
        updateQuestionVisualInDocs(doc.id, soal.nomor, {
          visualImageUrl: data.visualImageUrl,
          visualCaption: data.visualCaption,
          visualPrompt: data.visualPrompt,
          visualStyle: data.visualStyle,
        });
        setEditingVisualNomor(null);
      }
    } catch (err: unknown) {
      console.error('Error generating single question visual:', err);
      setGenerationNotice('Kendala saat menyusun ilustrasi soal. Silakan coba lagi.');
    } finally {
      setGeneratingVisualNomor(null);
    }
  };

  const handleRemoveSingleVisual = (doc: CurriculumDocument, nomor: number) => {
    updateQuestionVisualInDocs(doc.id, nomor, {
      visualImageUrl: undefined,
      visualCaption: undefined,
      visualPrompt: undefined,
      visualStyle: undefined,
    });
    if (editingVisualNomor === nomor) {
      setEditingVisualNomor(null);
    }
  };

  const filteredLibraryDocs = curriculumDocs.filter(doc => {
    const matchSearch = doc.judul.toLowerCase().includes(librarySearch.toLowerCase()) || 
                        doc.mataPelajaran.toLowerCase().includes(librarySearch.toLowerCase()) ||
                        doc.topikBab.toLowerCase().includes(librarySearch.toLowerCase());
    const matchType = libraryTypeFilter === 'all' || doc.tipe === libraryTypeFilter;
    const matchClass = libraryClassFilter === 'all' || doc.kelas === libraryClassFilter;
    const matchJenis = libraryJenisFilter === 'all' || 
                       (doc.jenisSoal && doc.jenisSoal.toLowerCase().includes(libraryJenisFilter.toLowerCase()));
    return matchSearch && matchType && matchClass && matchJenis;
  });

  const formatFullPackageText = (doc: CurriculumDocument): string => {
    const list = doc.soalList || [];
    const lines: string[] = [];
    lines.push(`=== BERKAS 1: NASKAH SOAL (${doc.judul}) ===`);
    lines.push(`${doc.kelas} | ${doc.mataPelajaran} | Semester ${doc.semester} | Waktu: ${doc.alokasiWaktu || '60 Menit'}`);
    lines.push('');
    list.forEach((s) => {
      lines.push(`${s.nomor}. [${s.jenis}] ${s.pertanyaan}`);
      if (s.stimulus) lines.push(`   Stimulus: ${s.stimulus}`);
      if (s.pilihan) {
        lines.push(`   A. ${s.pilihan.a}`);
        lines.push(`   B. ${s.pilihan.b}`);
        lines.push(`   C. ${s.pilihan.c}`);
        if (s.pilihan.d) lines.push(`   D. ${s.pilihan.d}`);
        if (s.pilihan.e) lines.push(`   E. ${s.pilihan.e}`);
      }
      lines.push('');
    });

    lines.push('=== BERKAS 2: KISI-KISI PENULISAN SOAL ===');
    list.forEach((s) => {
      lines.push(
        `No.${s.nomor} | Level: ${s.levelKognitif || 'C2'} | Bentuk: ${s.jenis} | Bobot: ${s.bobot} | Indikator: ${
          s.indikatorSoal || `Memahami materi ${doc.topikBab}`
        }`
      );
    });
    lines.push('');

    lines.push('=== BERKAS 3: KUNCI JAWABAN & PEMBAHASAN ===');
    list.forEach((s) => {
      lines.push(`No.${s.nomor} (${s.jenis}): Kunci = ${s.kunciJawaban} | Pembahasan: ${s.pembahasan}`);
    });
    if (doc.rubrikPenilaian) {
      lines.push('');
      lines.push(`Pedoman Penskoran: ${doc.rubrikPenilaian}`);
    }
    return lines.join('\n');
  };

  const renderSoalPackageSections = (doc: CurriculumDocument, isPrintLayout = false) => {
    const soalList = doc.soalList || [];
    const totalSkorMaks = soalList.reduce((acc, item) => acc + (Number(item.bobot) || 10), 0);
    const levelCounts = ALL_COGNITIVE_LEVELS.map((lvl) => ({
      ...lvl,
      count: soalList.filter((s) => (s.levelKognitif || 'C2') === lvl.id).length,
    })).filter((x) => x.count > 0);

    const showFile1 = soalViewMode === 'all' || soalViewMode === 'soal_only';
    const showFile2 = soalViewMode === 'all' || soalViewMode === 'kisi_kisi';
    const showFile3 = soalViewMode === 'all' || soalViewMode === 'kunci_jawaban';

    return (
      <div className="space-y-6 text-xs">
        {/* Selector Switcher: Semua Berkas Sekaligus atau Per Berkas */}
        <div className="no-print bg-slate-100/90 border border-slate-200 rounded-xl p-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'Semua Berkas (3 File Sekaligus)', icon: Layers },
                { id: 'soal_only', label: '1. Naskah Soal Siswa', icon: FileText },
                { id: 'kisi_kisi', label: '2. Kisi-Kisi Soal', icon: ClipboardList },
                { id: 'kunci_jawaban', label: '3. Kunci & Pembahasan', icon: KeyRound },
              ] as const
            ).map((mode) => {
              const Icon = mode.icon;
              const active = soalViewMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setSoalViewMode(mode.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-all border ${
                    active
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{mode.label}</span>
                </button>
              );
            })}
          </div>

          {!isPrintLayout && (
            <button
              type="button"
              onClick={() => handleCopyText(formatFullPackageText(doc))}
              className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-[11px] text-emerald-700 font-bold flex items-center gap-1 hover:bg-emerald-50"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              Salin 3 Berkas
            </button>
          )}
        </div>

        {/* BERKAS 1: NASKAH SOAL SISWA (BERSIH TANPA KUNCI JAWABAN) */}
        {showFile1 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b-2 border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-slate-900 text-white font-bold text-[10px] uppercase">
                  Berkas 1
                </span>
                <h4 className="font-bold text-slate-900 text-sm">
                  Naskah Lembar Soal Siswa ({soalList.length} Butir)
                </h4>
              </div>
              <span className="text-[10px] font-semibold text-slate-500">
                Siap dibagikan / dicetak untuk siswa (tanpa kunci jawaban)
              </span>
            </div>

            {isPrintLayout && (
              <div className="grid grid-cols-2 gap-3 p-3 border border-slate-300 rounded-lg bg-white text-[11px]">
                <div>Nama Siswa : ........................................................</div>
                <div>Kelas / No. Absen : ............................................</div>
                <div>Hari / Tanggal : .....................................................</div>
                <div>Nilai / Paraf Guru : ...........................................</div>
              </div>
            )}

            <div className="space-y-3">
              {soalList.map((soal, idx) => {
                const isEditingThisVisual = !isPrintLayout && editingVisualNomor === soal.nomor;
                const isGeneratingThisVisual = generatingVisualNomor === soal.nomor;
                return (
                  <div
                    key={`soal-${idx}`}
                    className={`p-3.5 rounded-xl border space-y-2.5 ${
                      isPrintLayout ? 'bg-white border-slate-300' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 text-xs">
                        {soal.nomor}. <span className="text-slate-600 font-semibold">({soal.jenis})</span>
                      </span>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {!isPrintLayout && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                isEditingThisVisual ? setEditingVisualNomor(null) : openVisualEditor(soal, doc)
                              }
                              className="no-print px-2 py-0.5 rounded text-[10px] font-bold bg-white text-indigo-700 border border-indigo-200 hover:bg-indigo-50 flex items-center gap-1 transition-colors"
                            >
                              <Wand2 className="w-3 h-3" />
                              {soal.visualImageUrl ? 'Ubah Visual' : '+ Tambah Visual'}
                            </button>
                            {soal.visualImageUrl && (
                              <button
                                type="button"
                                onClick={() => handleRemoveSingleVisual(doc, soal.nomor)}
                                className="no-print px-2 py-0.5 rounded text-[10px] font-semibold bg-white text-rose-600 border border-rose-200 hover:bg-rose-50"
                                title="Hapus gambar dari soal ini"
                              >
                                Hapus Gambar
                              </button>
                            )}
                          </>
                        )}
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
                          {soal.levelKognitif || 'C2'}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          Bobot: {soal.bobot}
                        </span>
                      </div>
                    </div>

                    {/* Inline Visual Customizer Studio */}
                    {isEditingThisVisual && (
                      <div className="no-print p-3 bg-indigo-50/80 border border-indigo-200 rounded-xl space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-indigo-950 text-[11px] flex items-center gap-1.5">
                            <ImageIcon className="w-3.5 h-3.5 text-indigo-700" />
                            Kustomisasi Visual Soal No. {soal.nomor}
                          </span>
                          <button
                            type="button"
                            onClick={() => setEditingVisualNomor(null)}
                            className="text-[10px] font-semibold text-slate-500 hover:text-slate-800"
                          >
                            Tutup
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-700 mb-1">Gaya Visual</label>
                            <select
                              value={editingVisualStyle}
                              onChange={(e) => setEditingVisualStyle(e.target.value as VisualStyleType)}
                              className="w-full px-2 py-1.5 rounded-lg border border-indigo-200 bg-white text-[11px] font-medium"
                            >
                              {VISUAL_STYLE_OPTIONS.map((opt) => (
                                <option key={opt.id} value={opt.id}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block text-[10px] font-bold text-slate-700 mb-1">
                              Deskripsi / Keinginan Gambar Visual
                            </label>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={editingVisualPrompt}
                                onChange={(e) => setEditingVisualPrompt(e.target.value)}
                                placeholder="Contoh: Gambar siklus air lengkap dengan panah menguap dan hujan..."
                                className="flex-1 px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-white text-[11px]"
                              />
                              <button
                                type="button"
                                disabled={isGeneratingThisVisual}
                                onClick={() => handleGenerateSingleVisual(doc, soal)}
                                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] flex items-center gap-1 shrink-0 disabled:opacity-50"
                              >
                                {isGeneratingThisVisual ? (
                                  <RefreshCw className="w-3 h-3 animate-spin" />
                                ) : (
                                  <Sparkles className="w-3 h-3" />
                                )}
                                {isGeneratingThisVisual ? 'Menyusun...' : 'Generate Visual'}
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Rendered Visual Illustration (Preview & Cetak/PDF) */}
                    {soal.visualImageUrl && (
                      <div className="p-2.5 bg-white border border-slate-200 rounded-xl flex flex-col items-center gap-1.5">
                        <img
                          src={soal.visualImageUrl}
                          alt={soal.visualCaption || `Ilustrasi visual soal nomor ${soal.nomor}`}
                          referrerPolicy="no-referrer"
                          className="w-full max-w-[440px] h-auto rounded-lg object-contain"
                        />
                        {soal.visualCaption && (
                          <p className="text-[10px] font-semibold text-slate-600 text-center">
                            Gambar {soal.nomor}: {soal.visualCaption}
                          </p>
                        )}
                      </div>
                    )}

                    {soal.stimulus && (
                      <p className="p-2.5 bg-amber-50/80 border border-amber-200 rounded text-slate-700 text-[11px] italic">
                        <strong>Stimulus / Bacaan:</strong> {soal.stimulus}
                      </p>
                    )}

                    <p className="font-medium text-slate-900 text-xs leading-relaxed">{soal.pertanyaan}</p>

                    {soal.pilihan ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[11px]">
                        <div className="p-2 bg-white rounded border border-slate-200">
                          <strong>A.</strong> {soal.pilihan.a}
                        </div>
                        <div className="p-2 bg-white rounded border border-slate-200">
                          <strong>B.</strong> {soal.pilihan.b}
                        </div>
                        <div className="p-2 bg-white rounded border border-slate-200">
                          <strong>C.</strong> {soal.pilihan.c}
                        </div>
                        {soal.pilihan.d && (
                          <div className="p-2 bg-white rounded border border-slate-200">
                            <strong>D.</strong> {soal.pilihan.d}
                          </div>
                        )}
                        {soal.pilihan.e && (
                          <div className="p-2 bg-white rounded border border-slate-200 sm:col-span-2">
                            <strong>E.</strong> {soal.pilihan.e}
                          </div>
                        )}
                      </div>
                    ) : soal.jenis === 'Benar/Salah' ? (
                      <div className="flex items-center gap-4 pt-1 text-[11px] font-semibold text-slate-700">
                        <span>[ &nbsp; ] BENAR</span>
                        <span>[ &nbsp; ] SALAH</span>
                      </div>
                    ) : (
                      <div className="pt-1 text-[11px] text-slate-400">
                        {soal.jenis === 'Uraian'
                          ? 'Jawaban: ........................................................................................................................................'
                          : 'Jawaban singkat: ...............................................................................'}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* BERKAS 2: KISI-KISI PENULISAN SOAL */}
        {showFile2 && (
          <div className={`space-y-3 ${showFile1 && isPrintLayout ? 'print:break-before-page pt-4' : ''}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-indigo-700 pb-2">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-indigo-700 text-white font-bold text-[10px] uppercase">
                  Berkas 2
                </span>
                <h4 className="font-bold text-slate-900 text-sm">
                  Kisi-Kisi Penulisan Soal ({doc.mataPelajaran} · {doc.kelas})
                </h4>
              </div>
              <div className="flex flex-wrap items-center gap-1">
                {levelCounts.map((lc) => (
                  <span
                    key={lc.id}
                    className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200 text-[10px] font-bold"
                  >
                    {lc.id} ({lc.name}): {lc.count}
                  </span>
                ))}
              </div>
            </div>

            <div className="border border-slate-300 rounded-xl overflow-x-auto bg-white">
              <table className="w-full text-left text-[11px] text-slate-800 border-collapse">
                <thead className="bg-indigo-50/90 border-b border-slate-300 text-slate-900 font-bold text-[10px] uppercase">
                  <tr>
                    <th className="p-2.5 border-r border-slate-200 w-10 text-center">No</th>
                    <th className="p-2.5 border-r border-slate-200">Materi Pokok</th>
                    <th className="p-2.5 border-r border-slate-200">Indikator Soal</th>
                    <th className="p-2.5 border-r border-slate-200 text-center w-28">Level Kognitif</th>
                    <th className="p-2.5 border-r border-slate-200 w-28">Bentuk Soal</th>
                    <th className="p-2.5 border-r border-slate-200 text-center w-16">No. Soal</th>
                    <th className="p-2.5 text-center w-16">Bobot</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {soalList.map((soal, idx) => {
                    const lvlMeta = ALL_COGNITIVE_LEVELS.find((l) => l.id === (soal.levelKognitif || 'C2'));
                    return (
                      <tr key={`kisi-${idx}`} className="hover:bg-slate-50/70">
                        <td className="p-2.5 border-r border-slate-200 text-center font-bold">{idx + 1}</td>
                        <td className="p-2.5 border-r border-slate-200 font-medium">{doc.topikBab}</td>
                        <td className="p-2.5 border-r border-slate-200">
                          {soal.indikatorSoal ||
                            `Peserta didik mampu menyelesaikan soal ${soal.jenis.toLowerCase()} tentang ${doc.topikBab} pada level ${
                              soal.levelKognitif || 'C2'
                            }.`}
                        </td>
                        <td className="p-2.5 border-r border-slate-200 text-center">
                          <span className="inline-block px-2 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200 font-bold text-[10px]">
                            {soal.levelKognitif || 'C2'} · {lvlMeta?.name || 'Memahami'}
                          </span>
                        </td>
                        <td className="p-2.5 border-r border-slate-200">{soal.jenis}</td>
                        <td className="p-2.5 border-r border-slate-200 text-center font-bold">{soal.nomor}</td>
                        <td className="p-2.5 text-center font-mono font-semibold">{soal.bobot}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* BERKAS 3: KUNCI JAWABAN, PEMBAHASAN & PEDOMAN PENSKORAN */}
        {showFile3 && (
          <div className={`space-y-3 ${(showFile1 || showFile2) && isPrintLayout ? 'print:break-before-page pt-4' : ''}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-emerald-700 pb-2">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-emerald-700 text-white font-bold text-[10px] uppercase">
                  Berkas 3
                </span>
                <h4 className="font-bold text-slate-900 text-sm">
                  Kunci Jawaban, Pembahasan & Pedoman Penskoran
                </h4>
              </div>
              <span className="px-2.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-900 font-bold text-[10px]">
                Total Skor Maksimal: {totalSkorMaks} Poin
              </span>
            </div>

            <div className="border border-slate-300 rounded-xl overflow-x-auto bg-white">
              <table className="w-full text-left text-[11px] text-slate-800 border-collapse">
                <thead className="bg-emerald-50/90 border-b border-slate-300 text-slate-900 font-bold text-[10px] uppercase">
                  <tr>
                    <th className="p-2.5 border-r border-slate-200 text-center w-16">No. Soal</th>
                    <th className="p-2.5 border-r border-slate-200 w-28">Bentuk</th>
                    <th className="p-2.5 border-r border-slate-200 text-center w-16">Level</th>
                    <th className="p-2.5 border-r border-slate-200 w-44">Kunci Jawaban</th>
                    <th className="p-2.5 border-r border-slate-200">Pembahasan / Rubrik</th>
                    <th className="p-2.5 text-center w-16">Skor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {soalList.map((soal, idx) => (
                    <tr key={`kunci-${idx}`} className="hover:bg-slate-50/70">
                      <td className="p-2.5 border-r border-slate-200 text-center font-bold">{soal.nomor}</td>
                      <td className="p-2.5 border-r border-slate-200">{soal.jenis}</td>
                      <td className="p-2.5 border-r border-slate-200 text-center font-bold text-indigo-700">
                        {soal.levelKognitif || 'C2'}
                      </td>
                      <td className="p-2.5 border-r border-slate-200 font-bold text-emerald-900 bg-emerald-50/30">
                        {soal.kunciJawaban}
                      </td>
                      <td className="p-2.5 border-r border-slate-200 text-slate-700">{soal.pembahasan}</td>
                      <td className="p-2.5 text-center font-mono font-bold">{soal.bobot}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-3 bg-emerald-50/80 border border-emerald-200 rounded-lg text-[11px] text-emerald-950 space-y-1">
              <div>
                <strong>Rumus Nilai Akhir:</strong> Nilai Akhir = (Total Skor Perolehan / {totalSkorMaks}) × 100
              </div>
              {doc.rubrikPenilaian && (
                <div className="text-emerald-900 leading-relaxed">{doc.rubrikPenilaian}</div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  // Render generator form based on active sub tab
  const renderGeneratorForm = (type: PerangkatType, title: string, subtitle: string, isUnifiedSoal = false) => {
    const soalCategoryOptions: { id: 'sts' | 'sas' | 'us' | 'anbk' | 'harian'; label: string; desc: string }[] = [
      { id: 'sts', label: 'Soal STS', desc: 'Sumatif Tengah Semester (Kelas 1 - 6)' },
      { id: 'sas', label: 'Soal SAS', desc: 'Sumatif Akhir Semester (Kelas 1 - 6)' },
      { id: 'us', label: 'Soal US', desc: 'Ujian Sekolah / Asesmen Kelulusan (Kelas 6)' },
      { id: 'anbk', label: 'Soal ANBK', desc: 'Asesmen Nasional Literasi & Numerasi AKM SD' },
      { id: 'harian', label: 'Soal Harian', desc: 'Penilaian Formatif / Ulangan Harian Bab' },
    ];

    const questionShapes: {
      key: keyof DistribusiSoalConfig;
      label: string;
      desc: string;
    }[] = [
      { key: 'pilihanGanda', label: 'Pilihan Ganda (PG)', desc: `Menggunakan opsi ${opsiPg}` },
      { key: 'isianSingkat', label: 'Isian Singkat', desc: 'Jawaban singkat terarah' },
      { key: 'uraian', label: 'Uraian / Esai', desc: 'Penalaran HOTS terbuka' },
      { key: 'menjodohkan', label: 'Menjodohkan', desc: 'Pasangan konsep & gambar/teks' },
      { key: 'benarSalah', label: 'Benar / Salah', desc: 'Pernyataan kritis & reflektif' },
    ];

    const updateDistribusiCount = (key: keyof DistribusiSoalConfig, nextVal: number) => {
      const clamped = Math.max(0, Math.min(50, Math.floor(nextVal) || 0));
      setDistribusiSoal((prev) => ({ ...prev, [key]: clamped }));
    };

    const activeButtonLabel = isUnifiedSoal
      ? `Soal ${selectedSoalType.toUpperCase()}`
      : title;

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Form Inputs (Left) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                KURIKULUM MERDEKA SD
              </span>
              <h2 className="text-base font-bold text-slate-900 mt-1">{title}</h2>
              <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
            </div>

            <div className="space-y-3 text-xs">
              {/* Kelas Selector */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Jenjang Kelas (Pilihan Kelas 1 - 6) *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Kelas 1', 'Kelas 2', 'Kelas 3', 'Kelas 4', 'Kelas 5', 'Kelas 6'] as const).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setSelectedKelas(k)}
                      className={`py-2 px-2.5 rounded-lg border text-center font-bold transition-all ${
                        selectedKelas === k
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-600/10'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {k}
                      <span className="block text-[9px] font-normal text-slate-500 mt-0.5">
                        {k === 'Kelas 1' || k === 'Kelas 2' ? 'Fase A' : k === 'Kelas 3' || k === 'Kelas 4' ? 'Fase B' : 'Fase C'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Mata Pelajaran SD */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Mata Pelajaran SD *</label>
                <select
                  value={selectedMapel}
                  onChange={(e) => setSelectedMapel(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-medium text-slate-800"
                >
                  {SD_MAPEL_LIST.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>

              {/* Semester */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Semester</label>
                  <select
                    value={semester}
                    onChange={(e) => setSemester(e.target.value as 'Ganjil' | 'Genap')}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Ganjil">Semester Ganjil</option>
                    <option value="Genap">Semester Genap</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Alokasi Waktu</label>
                  <input
                    type="text"
                    value={alokasiWaktu}
                    onChange={(e) => setAlokasiWaktu(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                    placeholder="2 JP (2 x 35 Menit)"
                  />
                </div>
              </div>

              {/* Topik / Bab Materi */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Topik / Bab Materi Utama *</label>
                <textarea
                  rows={2}
                  value={topikBab}
                  onChange={(e) => setTopikBab(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  placeholder="Contoh: Operasi Hitung Perkalian Pecahan Campuran, Bagian Tumbuhan, dll."
                />
              </div>

              {type === 'rpm' && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Model & Pendekatan Pembelajaran</label>
                  <select
                    value={modelPembelajaran}
                    onChange={(e) => setModelPembelajaran(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Problem Based Learning (PBL) Berdiferensiasi">Problem Based Learning (PBL) Berdiferensiasi</option>
                    <option value="Project Based Learning (PjBL) Tematik">Project Based Learning (PjBL) Tematik</option>
                    <option value="Discovery / Inkuiri Terbimbing">Discovery / Inkuiri Terbimbing</option>
                    <option value="Games Based Learning (Pembelajaran Bermain & Belajar)">Games Based Learning (Bermain & Belajar)</option>
                    <option value="Pendekatan Kontekstual Berbasis Lingkungan SD">Pendekatan Kontekstual Berbasis Lingkungan SD</option>
                  </select>
                </div>
              )}

              {/* Konfigurasi Khusus Soal Terpadu: Klik List Jenis Soal Ujian, Opsi PG (ABC/ABCD/ABCDE) & Jumlah Terpisah per Bentuk Soal */}
              {(isUnifiedSoal || isSoalDocumentType(type)) && (
                <div className="space-y-4 p-3.5 bg-emerald-50/50 border border-emerald-200/80 rounded-xl">
                  <div className="flex items-center justify-between border-b border-emerald-200/60 pb-2">
                    <span className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                      <HelpCircle className="w-4 h-4 text-emerald-700" />
                      Pengaturan Jenis Ujian & Bentuk Soal SD
                    </span>
                    <span className="text-[10px] font-extrabold text-emerald-800 bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded">
                      {selectedSoalType.toUpperCase()} · {totalDistribusiSoal} Butir
                    </span>
                  </div>

                  {/* 1. Klik List Jenis Soal Ujian */}
                  <div>
                    <label className="block font-bold text-slate-700 mb-1.5 text-xs">
                      1. Jenis Soal Ujian (Klik Pilihan) *
                    </label>
                    <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
                      {soalCategoryOptions.map((opt) => {
                        const isSelected = selectedSoalType === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setSelectedSoalType(opt.id)}
                            className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 transition-colors ${
                              isSelected
                                ? 'bg-emerald-50/90 text-emerald-950'
                                : 'bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                                  isSelected
                                    ? 'border-emerald-600 bg-emerald-600 text-white'
                                    : 'border-slate-300 bg-white'
                                }`}
                              >
                                {isSelected && <Check className="w-2.5 h-2.5" />}
                              </span>
                              <div className="min-w-0">
                                <div className="font-bold text-xs">{opt.label}</div>
                                <div className="text-[10px] text-slate-500 truncate">{opt.desc}</div>
                              </div>
                            </div>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase shrink-0 ${
                                isSelected
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {opt.id}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 2. Pilihan Opsi Pilihan Ganda: ABC / ABCD / ABCDE */}
                  <div>
                    <label className="block font-bold text-slate-700 mb-1.5 text-xs">
                      2. Format Opsi Pilihan Ganda *
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'ABC', label: 'A, B, C', sub: '3 Opsi (Kelas 1-3)' },
                          { id: 'ABCD', label: 'A, B, C, D', sub: '4 Opsi (Kelas 4-6)' },
                          { id: 'ABCDE', label: 'A, B, C, D, E', sub: '5 Opsi (Lengkap)' },
                        ] as const
                      ).map((opt) => {
                        const isSelected = opsiPg === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setOpsiPg(opt.id)}
                            className={`p-2 rounded-lg border text-center transition-all ${
                              isSelected
                                ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs ring-2 ring-emerald-600/20'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            <div className="font-extrabold text-xs tracking-wide">{opt.id}</div>
                            <div className={`text-[9px] mt-0.5 ${isSelected ? 'text-emerald-50' : 'text-slate-500'}`}>
                              {opt.sub}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 3. Jumlah Terpisah per Bentuk Soal */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="font-bold text-slate-700 text-xs">
                        3. Jumlah per Bentuk Soal (Sesuaikan Keinginan) *
                      </label>
                      <span className="text-[10px] font-bold text-emerald-700">
                        Total: {totalDistribusiSoal} Soal
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {questionShapes.map((shape) => {
                        const val = distribusiSoal[shape.key];
                        const isActive = val > 0;
                        return (
                          <div
                            key={shape.key}
                            className={`flex items-center justify-between gap-2 p-2.5 rounded-lg border transition-colors ${
                              isActive
                                ? 'bg-white border-emerald-300 shadow-2xs'
                                : 'bg-slate-50/70 border-slate-200 text-slate-500'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className={`font-bold text-xs ${isActive ? 'text-slate-900' : 'text-slate-600'}`}>
                                {shape.label}
                              </div>
                              <div className="text-[10px] text-slate-500">{shape.desc}</div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => updateDistribusiCount(shape.key, val - 1)}
                                disabled={val <= 0}
                                className="w-7 h-7 rounded-lg border border-slate-300 bg-white text-slate-700 font-bold hover:bg-slate-100 disabled:opacity-40 flex items-center justify-center"
                                title="Kurangi jumlah"
                              >
                                -
                              </button>
                              <input
                                type="number"
                                min={0}
                                max={50}
                                value={val}
                                onChange={(e) => updateDistribusiCount(shape.key, Number(e.target.value))}
                                className={`w-14 px-1.5 py-1 text-xs border rounded-lg text-center font-bold ${
                                  isActive
                                    ? 'border-emerald-400 bg-emerald-50/60 text-emerald-900'
                                    : 'border-slate-300 bg-white text-slate-600'
                                }`}
                              />
                              <button
                                type="button"
                                onClick={() => updateDistribusiCount(shape.key, val + 1)}
                                disabled={val >= 50}
                                className="w-7 h-7 rounded-lg border border-slate-300 bg-white text-slate-700 font-bold hover:bg-slate-100 disabled:opacity-40 flex items-center justify-center"
                                title="Tambah jumlah"
                              >
                                +
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {totalDistribusiSoal <= 0 ? (
                      <p className="text-[10px] text-rose-600 font-semibold mt-1.5">
                        ⚠️ Tentukan minimal 1 butir soal pada salah satu bentuk soal di atas.
                      </p>
                    ) : (
                      <p className="text-[10px] text-slate-600 mt-1.5">
                        💡 Ringkasan: <span className="font-semibold text-slate-800">{buildJenisSoalSummary(distribusiSoal, opsiPg)}</span>
                      </p>
                    )}
                  </div>

                  {/* 4. Pengaturan Level Kognitif (Taksonomi Bloom C1 - C6) */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="font-bold text-slate-700 text-xs">
                        4. Level Kognitif Soal (C1 - C6) *
                      </label>
                      <span className="text-[10px] font-bold text-indigo-700">
                        Dipilih: {selectedLevels.join(', ')}
                      </span>
                    </div>

                    {/* Preset Cepat Level Kognitif */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 mb-2">
                      {(
                        [
                          { label: 'LOTS (C1-C2)', levels: ['C1', 'C2'] as LevelKognitifType[] },
                          { label: 'Seimbang (C1-C4)', levels: ['C1', 'C2', 'C3', 'C4'] as LevelKognitifType[] },
                          { label: 'HOTS (C4-C6)', levels: ['C4', 'C5', 'C6'] as LevelKognitifType[] },
                          { label: 'Semua (C1-C6)', levels: ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'] as LevelKognitifType[] },
                        ] as const
                      ).map((preset) => {
                        const isPresetActive =
                          preset.levels.length === selectedLevels.length &&
                          preset.levels.every((l) => selectedLevels.includes(l));
                        return (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => setSelectedLevels([...preset.levels])}
                            className={`py-1.5 px-2 rounded-lg text-[10px] font-bold border transition-all ${
                              isPresetActive
                                ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>

                    {/* Pilih Manual Individual C1 - C6 */}
                    <div className="grid grid-cols-3 gap-1.5">
                      {ALL_COGNITIVE_LEVELS.map((lvl) => {
                        const isChecked = selectedLevels.includes(lvl.id);
                        return (
                          <button
                            key={lvl.id}
                            type="button"
                            onClick={() => toggleCognitiveLevel(lvl.id)}
                            className={`p-2 rounded-lg border text-left transition-all flex items-center justify-between gap-1 ${
                              isChecked
                                ? 'bg-indigo-50 border-indigo-400 text-indigo-950 shadow-2xs'
                                : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="font-bold text-xs flex items-center gap-1">
                                <span>{lvl.id}</span>
                                <span className="text-[9px] font-semibold px-1 py-0.2 rounded bg-white/80 border border-current/20">
                                  {lvl.tier}
                                </span>
                              </div>
                              <div className="text-[10px] truncate">{lvl.name}</div>
                            </div>
                            <span
                              className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                                isChecked
                                  ? 'bg-indigo-600 border-indigo-600 text-white'
                                  : 'border-slate-300 bg-white'
                              }`}
                            >
                              {isChecked && <Check className="w-2.5 h-2.5" />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 5. Pengaturan Generate Visual / Ilustrasi Gambar Soal */}
                  <div className="pt-2 border-t border-emerald-200/70 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-slate-700 text-xs flex items-center gap-1.5">
                        <ImageIcon className="w-3.5 h-3.5 text-emerald-700" />
                        5. Generate Visual / Ilustrasi Soal *
                      </label>
                      <span className="text-[10px] font-bold text-emerald-800 bg-white px-2 py-0.5 rounded border border-emerald-200">
                        {visualMode === 'tanpa'
                          ? 'Nonaktif'
                          : visualMode === 'semua'
                          ? 'Semua Soal'
                          : visualMode === 'kustom'
                          ? `${visualCustomNumbers.filter((n) => n <= totalDistribusiSoal).length} Nomor Dipilih`
                          : 'Otomatis Cerdas'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {(
                        [
                          { id: 'tanpa', label: 'Tanpa Gambar' },
                          { id: 'otomatis', label: 'Otomatis Cerdas' },
                          { id: 'semua', label: 'Semua Soal' },
                          { id: 'kustom', label: 'Pilih Nomor' },
                        ] as const
                      ).map((modeOpt) => {
                        const active = visualMode === modeOpt.id;
                        return (
                          <button
                            key={modeOpt.id}
                            type="button"
                            onClick={() => setVisualMode(modeOpt.id)}
                            className={`py-1.5 px-2 rounded-lg text-[10px] font-bold border transition-all ${
                              active
                                ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            {modeOpt.label}
                          </button>
                        );
                      })}
                    </div>

                    {visualMode === 'kustom' && totalDistribusiSoal > 0 && (
                      <div className="p-2.5 bg-white border border-slate-200 rounded-lg space-y-1.5">
                        <div className="text-[10px] font-bold text-slate-600">
                          Klik nomor soal yang ingin diberi ilustrasi gambar:
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {Array.from({ length: totalDistribusiSoal }, (_, idx) => idx + 1).map((num) => {
                            const selected = visualCustomNumbers.includes(num);
                            return (
                              <button
                                key={num}
                                type="button"
                                onClick={() => toggleCustomVisualNumber(num)}
                                className={`w-7 h-7 rounded-lg text-[11px] font-bold border transition-all ${
                                  selected
                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                                }`}
                              >
                                {num}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {visualMode !== 'tanpa' && (
                      <div className="space-y-2">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-600 mb-1">
                            Pilih Gaya Visual Ilustrasi:
                          </label>
                          <div className="grid grid-cols-2 gap-1.5">
                            {VISUAL_STYLE_OPTIONS.map((styleOpt) => {
                              const active = visualStyle === styleOpt.id;
                              return (
                                <button
                                  key={styleOpt.id}
                                  type="button"
                                  onClick={() => setVisualStyle(styleOpt.id)}
                                  className={`p-2 rounded-lg border text-left transition-all ${
                                    active
                                      ? 'bg-indigo-50 border-indigo-400 text-indigo-950 shadow-2xs'
                                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                  }`}
                                >
                                  <div className="font-bold text-[10.5px]">{styleOpt.label}</div>
                                  <div className="text-[9px] text-slate-500 truncate">{styleOpt.desc}</div>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-600 mb-1">
                            Keinginan / Tema Visual Khusus (Opsional):
                          </label>
                          <input
                            type="text"
                            value={visualPromptCustom}
                            onChange={(e) => setVisualPromptCustom(e.target.value)}
                            className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-[11px]"
                            placeholder="Contoh: Sertakan diagram siklus air, bangun datar segitiga, atau grafik panen..."
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Catatan Diferensiasi */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Catatan Tambahan / Fokus Diferensiasi</label>
                <input
                  type="text"
                  value={catatanKhusus}
                  onChange={(e) => setCatatanKhusus(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  placeholder="Sertakan stimulus ramah anak SD, rubrik LKPD..."
                />
              </div>

              {/* Generate Button with AI */}
              <div className="pt-2">
                <button
                  type="button"
                  disabled={isGenerating || !topikBab || ((isUnifiedSoal || isSoalDocumentType(type)) && totalDistribusiSoal <= 0)}
                  onClick={() => handleGenerateAI(isUnifiedSoal ? selectedSoalType : type)}
                  className="w-full py-3 px-4 rounded-xl text-white font-bold text-xs shadow-md flex items-center justify-center gap-2 transition-all hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ backgroundColor: themeConfig.primaryColor || '#059669' }}
                >
                  {isGenerating ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Sedang Menyusun dengan Smart AI...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      Susun {activeButtonLabel} dengan Smart AI
                    </>
                  )}
                </button>
              </div>

              {generationNotice && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-[11px] text-emerald-800 font-medium flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{generationNotice}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Live Preview & Result (Right) */}
        <div className="lg:col-span-7">
          {generatedDoc ? (
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <span className="text-[10px] font-bold text-emerald-700 uppercase bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    Hasil Generasi Smart AI
                  </span>
                  <h3 className="text-base font-bold text-slate-900 mt-1">{generatedDoc.judul}</h3>
                  <p className="text-xs text-slate-500">
                    {generatedDoc.kelas} · {generatedDoc.fase} · {generatedDoc.mataPelajaran} · Semester {generatedDoc.semester}
                  </p>
                  {isSoalDocumentType(generatedDoc.tipe) && (
                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center gap-1">
                        <HelpCircle className="w-3 h-3" />
                        Jumlah Soal: {generatedDoc.jumlahSoal || generatedDoc.soalList?.length || 10} Butir
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                        Bentuk: {generatedDoc.jenisSoal || 'Kombinasi'}
                      </span>
                      {generatedDoc.opsiPg && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                          Opsi PG: {generatedDoc.opsiPg}
                        </span>
                      )}
                      {generatedDoc.levelKognitifTarget && generatedDoc.levelKognitifTarget.length > 0 && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-50 text-sky-800 border border-sky-200">
                          Level: {generatedDoc.levelKognitifTarget.join(', ')}
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Durasi: {generatedDoc.alokasiWaktu || '60 Menit'}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSaveToLibrary}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg flex items-center gap-1.5 shadow-2xs transition-colors"
                  >
                    {saveSuccess ? <Check className="w-3.5 h-3.5" /> : <FileCheck2 className="w-3.5 h-3.5" />}
                    {saveSuccess ? 'Tersimpan!' : 'Simpan Dokumen'}
                  </button>

                  <PrintPdfButtons
                    docTitle={generatedDoc.judul}
                    printLabel="Cetak Naskah"
                    pdfLabel="Unduh PDF"
                    onPrepare={() => setViewDetailDoc(generatedDoc)}
                  />
                </div>
              </div>

              {/* Render Preview RPM Content */}
              {generatedDoc.tipe === 'rpm' && generatedDoc.komponenRpm && (
                <div className="space-y-4 text-xs text-slate-800">
                  {/* Identitas Card */}
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-1.5">
                    <h4 className="font-bold text-slate-900 text-xs border-b border-slate-200 pb-1">I. IDENTITAS MODUL AJAR (RPM)</h4>
                    <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                      <div>Satuan Pendidikan: <strong>{generatedDoc.komponenRpm.identitas.satuanPendidikan}</strong></div>
                      <div>Mata Pelajaran: <strong>{generatedDoc.komponenRpm.identitas.mataPelajaran}</strong></div>
                      <div>Fase / Kelas: <strong>{generatedDoc.komponenRpm.identitas.faseKelas}</strong></div>
                      <div>Alokasi Waktu: <strong>{generatedDoc.komponenRpm.identitas.alokasiWaktu}</strong></div>
                      <div>Tahun Ajaran: <strong>{generatedDoc.komponenRpm.identitas.tahunAjaran}</strong></div>
                      <div>Model: <strong>{generatedDoc.modelPembelajaran}</strong></div>
                    </div>
                  </div>

                  {/* CP & TP */}
                  <div className="space-y-2">
                    <h4 className="font-bold text-slate-900 text-xs">II. KOMPETENSI INTI & CAPAIAN PEMBELAJARAN (CP)</h4>
                    <p className="bg-emerald-50/70 p-3 rounded-lg border border-emerald-100 text-slate-700 leading-relaxed text-[11px]">
                      {generatedDoc.komponenRpm.capaianPembelajaran}
                    </p>
                    <div className="space-y-1">
                      <strong className="text-[11px] text-slate-900 block">Tujuan Pembelajaran (TP):</strong>
                      <ul className="list-disc pl-5 space-y-1 text-slate-700 text-[11px]">
                        {generatedDoc.komponenRpm.tujuanPembelajaran.map((tp, idx) => (
                          <li key={idx}>{tp}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Profil Pelajar Pancasila */}
                  <div className="space-y-1.5">
                    <strong className="text-[11px] text-slate-900 block">Profil Pelajar Pancasila:</strong>
                    <div className="flex flex-wrap gap-1.5">
                      {generatedDoc.komponenRpm.profilPelajarPancasila.map((dim, idx) => (
                        <span key={idx} className="bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded text-[10px] font-semibold">
                          ⭐ {dim}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Langkah Pembelajaran */}
                  <div className="space-y-3">
                    <h4 className="font-bold text-slate-900 text-xs">III. KEGIATAN PEMBELAJARAN BERDIFERENSIASI</h4>
                    <div className="border border-slate-200 rounded-lg overflow-hidden">
                      <div className="bg-slate-100 p-2.5 font-bold text-slate-900 border-b border-slate-200">
                        A. Kegiatan Pendahuluan (15 Menit)
                      </div>
                      <ul className="p-3 list-disc pl-6 space-y-1 bg-white text-[11px]">
                        {generatedDoc.komponenRpm.kegiatanPembelajaran.pendahuluan.map((act, idx) => (
                          <li key={idx}>{act}</li>
                        ))}
                      </ul>

                      <div className="bg-slate-100 p-2.5 font-bold text-slate-900 border-t border-b border-slate-200">
                        B. Kegiatan Inti Berdiferensiasi (45 Menit)
                      </div>
                      <ul className="p-3 list-disc pl-6 space-y-1 bg-white text-[11px]">
                        {generatedDoc.komponenRpm.kegiatanPembelajaran.inti.map((act, idx) => (
                          <li key={idx}>{act}</li>
                        ))}
                      </ul>

                      <div className="bg-slate-100 p-2.5 font-bold text-slate-900 border-t border-b border-slate-200">
                        C. Kegiatan Penutup & Refleksi (10 Menit)
                      </div>
                      <ul className="p-3 list-disc pl-6 space-y-1 bg-white text-[11px]">
                        {generatedDoc.komponenRpm.kegiatanPembelajaran.penutup.map((act, idx) => (
                          <li key={idx}>{act}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Asesmen */}
                  <div className="space-y-2">
                    <h4 className="font-bold text-slate-900 text-xs">IV. RANCANGAN ASESMEN & REFLEKSI</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11px]">
                      <div className="p-2.5 bg-blue-50 border border-blue-200 rounded-lg">
                        <strong className="block text-blue-900 font-bold mb-1">Diagnostik Awal:</strong>
                        <p className="text-blue-800">{generatedDoc.komponenRpm.asesmen.diagnostik}</p>
                      </div>
                      <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg">
                        <strong className="block text-emerald-900 font-bold mb-1">Formatif Proses:</strong>
                        <p className="text-emerald-800">{generatedDoc.komponenRpm.asesmen.formatif}</p>
                      </div>
                      <div className="p-2.5 bg-purple-50 border border-purple-200 rounded-lg">
                        <strong className="block text-purple-900 font-bold mb-1">Sumatif Akhir:</strong>
                        <p className="text-purple-800">{generatedDoc.komponenRpm.asesmen.sumatif}</p>
                      </div>
                    </div>
                  </div>

                  {/* LKPD Attachment */}
                  {generatedDoc.lampiranLkpd && (
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                      <div className="flex items-center justify-between mb-1">
                        <strong className="text-[11px] text-slate-900 font-bold">V. LAMPIRAN LEMBAR KERJA PESERTA DIDIK (LKPD)</strong>
                        <button
                          type="button"
                          onClick={() => handleCopyText(generatedDoc.lampiranLkpd || '')}
                          className="text-[10px] text-emerald-700 font-bold flex items-center gap-1 hover:underline"
                        >
                          {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                          Salin Teks LKPD
                        </button>
                      </div>
                      <pre className="text-[10px] font-sans whitespace-pre-wrap text-slate-600 bg-white p-2.5 rounded border border-slate-200">
                        {generatedDoc.lampiranLkpd}
                      </pre>
                    </div>
                  )}
                </div>
              )}

              {/* Render Preview STS / SAS / US / ANBK / HARIAN (Soal, Kisi-Kisi & Kunci Jawaban) */}
              {isSoalDocumentType(generatedDoc.tipe) && generatedDoc.soalList && (
                renderSoalPackageSections(generatedDoc, false)
              )}

              {/* Render Preview Structured Text (CP, ATP, PROTA, PROSEM, LKPD, KKTP, JURNAL) */}
              {(generatedDoc.tipe === 'cp' || 
                generatedDoc.tipe === 'atp' || 
                generatedDoc.tipe === 'prota' || 
                generatedDoc.tipe === 'promes' || 
                generatedDoc.tipe === 'lkpd' || 
                generatedDoc.tipe === 'kktp' || 
                generatedDoc.tipe === 'jurnal') && (
                <div className="space-y-4 text-xs text-slate-800">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-slate-900 text-xs">
                      Struktur Naskah Resmi: {generatedDoc.judul}
                    </h4>
                    <button
                      type="button"
                      onClick={() => handleCopyText(generatedDoc.kontenTeksLengkap || generatedDoc.lampiranLkpd || '')}
                      className="text-[10px] text-emerald-700 font-bold flex items-center gap-1 hover:underline"
                    >
                      {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      Salin Teks Naskah
                    </button>
                  </div>

                  {generatedDoc.kontenTeksLengkap && (
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                      <pre className="text-xs font-sans whitespace-pre-wrap text-slate-800 leading-relaxed">
                        {generatedDoc.kontenTeksLengkap}
                      </pre>
                    </div>
                  )}

                  {generatedDoc.lampiranLkpd && (
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                      <strong className="block text-slate-900 font-bold">Lembar Kerja Peserta Didik (LKPD):</strong>
                      <pre className="text-xs font-sans whitespace-pre-wrap text-slate-800 leading-relaxed">
                        {generatedDoc.lampiranLkpd}
                      </pre>
                    </div>
                  )}

                  {generatedDoc.rubrikPenilaian && (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-[11px] text-emerald-900">
                      <strong className="block font-bold mb-1">Pedoman Penskoran & Tindak Lanjut:</strong>
                      <p>{generatedDoc.rubrikPenilaian}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center shadow-xs flex flex-col items-center justify-center min-h-[420px]">
              <div 
                className="w-16 h-16 rounded-2xl flex items-center justify-center text-white mb-4 shadow-md"
                style={{ backgroundColor: themeConfig.primaryColor || '#059669' }}
              >
                <Sparkles className="w-8 h-8" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Asisten Pintar Kurikulum Merdeka SD</h3>
              <p className="text-xs text-slate-500 max-w-md mt-1 leading-relaxed">
                Pilih jenjang Kelas 1 s/d Kelas 6, mata pelajaran, dan topik materi di formulir samping.
                Sistem Artificial Intelligence (Smart AI) akan menyusun Rencana Pembelajaran Modul (RPM), kisi-kisi soal, kunci jawaban, dan rubrik penilaian otomatis!
              </p>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 mb-1">
            <Sparkles className="w-4 h-4 text-emerald-600" />
            TERINTEGRASI ARTIFICIAL INTELLIGENCE (SMART AI) KURIKULUM MERDEKA SD
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Penyusunan RPM, Pembuatan Soal (STS/SAS/US/ANBK/Harian), CP, ATP, PROTA, PROSEM, LKPD, KKTP & Jurnal Mengajar
          </h1>
          <p className="text-xs text-slate-500">
            Generator lengkap perangkat pembelajaran Sekolah Dasar (Fase A, B, C Kelas 1-6) standar Kemendikbudristek
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveSubTab('library')}
            style={activeSubTab === 'library' ? getActiveTabStyle(themeConfig.primaryColor) : undefined}
            className={`px-3.5 py-2 text-xs font-bold rounded-lg border flex items-center gap-1.5 transition-all ${
              activeSubTab === 'library'
                ? 'shadow-xs'
                : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-100'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Bank Soal & Arsip Dokumen ({curriculumDocs.length})
          </button>
        </div>
      </div>

      {/* Navigation Sub-Tabs: Unified Soal + Other Document Types + Library */}
      <div className="no-print flex items-center gap-1.5 border-b border-slate-200 pb-2 overflow-x-auto text-xs font-semibold">
        {[
          { id: 'rpm', label: 'RPM / Modul Ajar', icon: BookOpen },
          { id: 'soal', label: 'Pembuatan Soal', icon: HelpCircle },
          { id: 'cp', label: 'CP (Capaian)', icon: FileText },
          { id: 'atp', label: 'ATP (Alur Tujuan)', icon: TrendingUp },
          { id: 'prota', label: 'PROTA', icon: Clock },
          { id: 'promes', label: 'PROSEM', icon: Clock },
          { id: 'lkpd', label: 'LKPD Siswa', icon: FileText },
          { id: 'kktp', label: 'KKTP Rubrik', icon: CheckCircle2 },
          { id: 'jurnal', label: 'Jurnal Mengajar', icon: BookOpen },
          { id: 'library', label: `Bank Soal (${curriculumDocs.length})`, icon: Layers }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.id;
          const tabStyle = isActive ? getActiveTabStyle(themeConfig.primaryColor) : undefined;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSubTab(tab.id as any)}
              style={tabStyle}
              className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all flex items-center gap-1.5 text-xs border ${
                isActive
                  ? 'font-bold shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:text-slate-950 hover:bg-slate-200 border-slate-200/90 font-semibold'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main SubTab Contents */}
      {activeSubTab === 'rpm' && renderGeneratorForm(
        'rpm', 
        'Penyusunan RPM / Modul Ajar Kurikulum Merdeka', 
        'Pilih jenjang Kelas 1 sampai 6, mata pelajaran, dan topik. AI akan menghasilkan modul berdiferensiasi lengkap.'
      )}

      {activeSubTab === 'soal' && renderGeneratorForm(
        selectedSoalType,
        'Pembuatan Soal & Asesmen Kurikulum Merdeka SD',
        'Pilih jenis ujian (STS, SAS, US, ANBK, atau Harian), format opsi pilihan ganda (ABC/ABCD/ABCDE), dan jumlah butir terpisah untuk setiap bentuk soal.',
        true
      )}

      {activeSubTab === 'cp' && renderGeneratorForm(
        'cp', 
        'Penyusunan Capaian Pembelajaran (CP) Resmi SD', 
        'Rancangan capaian pembelajaran per elemen (Fase A, B, atau C) sesuai Kepmendikbudristek.'
      )}

      {activeSubTab === 'atp' && renderGeneratorForm(
        'atp', 
        'Penyusunan Alur Tujuan Pembelajaran (ATP) SD', 
        'Urutan tujuan pembelajaran logis, estimasi jam pelajaran (JP), dan keterkaitan profil Pancasila.'
      )}

      {activeSubTab === 'prota' && renderGeneratorForm(
        'prota', 
        'Penyusunan Program Tahunan (PROTA) SD', 
        'Alokasi jam pelajaran tahunan per lingkup materi dan asesmen untuk 1 tahun ajaran penuh.'
      )}

      {activeSubTab === 'promes' && renderGeneratorForm(
        'promes', 
        'Penyusunan Program Semester (PROSEM) SD', 
        'Distribusi jam mengajar per minggu efektif pada semester aktif jenjang Kelas 1-6 SD.'
      )}

      {activeSubTab === 'lkpd' && renderGeneratorForm(
        'lkpd', 
        'Penyusunan Lembar Kerja Peserta Didik (LKPD) SD', 
        'Lembar kerja interaktif bergambar, aktivitas observasi kelompok, teka-teki, dan lembar refleksi emosi anak SD.'
      )}

      {activeSubTab === 'kktp' && renderGeneratorForm(
        'kktp', 
        'Penyusunan Kriteria Ketercapaian TP (KKTP) SD', 
        'Pedoman interval capaian nilai (perlu bimbingan, cukup, baik, sangat baik) dan intervensi remedial.'
      )}

      {activeSubTab === 'jurnal' && renderGeneratorForm(
        'jurnal', 
        'Penyusunan Jurnal Mengajar Harian Guru SD', 
        'Format jurnal harian mencatat TP diajarkan, kegiatan terlaksana, rekap presensi, dan evaluasi reflektif guru.'
      )}

      {/* Library SubTab */}
      {activeSubTab === 'library' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Perpustakaan Digital Perangkat Ajar & Bank Soal</h2>
              <p className="text-xs text-slate-500">Semua dokumen RPM, naskah soal STS, SAS, US, CP, ATP, PROTA, PROSEM, LKPD, KKTP, dan Jurnal Mengajar</p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari mapel atau topik..."
                  value={librarySearch}
                  onChange={(e) => setLibrarySearch(e.target.value)}
                  className="pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs"
                />
              </div>

              <select
                value={libraryTypeFilter}
                onChange={(e) => setLibraryTypeFilter(e.target.value)}
                className="px-2.5 py-1.5 border border-slate-300 rounded-lg font-medium"
              >
                <option value="all">Semua Tipe Dokumen</option>
                <option value="rpm">RPM / Modul Ajar</option>
                <option value="sts">Soal STS</option>
                <option value="sas">Soal SAS</option>
                <option value="us">Soal Ujian Sekolah (US)</option>
                <option value="anbk">Soal ANBK</option>
                <option value="harian">Soal Harian</option>
                <option value="cp">CP (Capaian)</option>
                <option value="atp">ATP (Alur Tujuan)</option>
                <option value="prota">PROTA (Tahunan)</option>
                <option value="promes">PROSEM (Semester)</option>
                <option value="lkpd">LKPD Siswa</option>
                <option value="kktp">KKTP Rubrik</option>
                <option value="jurnal">Jurnal Mengajar</option>
              </select>

              <select
                value={libraryClassFilter}
                onChange={(e) => setLibraryClassFilter(e.target.value)}
                className="px-2.5 py-1.5 border border-slate-300 rounded-lg font-medium"
              >
                <option value="all">Semua Kelas (1-6)</option>
                <option value="Kelas 1">Kelas 1</option>
                <option value="Kelas 2">Kelas 2</option>
                <option value="Kelas 3">Kelas 3</option>
                <option value="Kelas 4">Kelas 4</option>
                <option value="Kelas 5">Kelas 5</option>
                <option value="Kelas 6">Kelas 6</option>
              </select>

              <select
                value={libraryJenisFilter}
                onChange={(e) => setLibraryJenisFilter(e.target.value)}
                className="px-2.5 py-1.5 border border-slate-300 rounded-lg font-medium"
              >
                <option value="all">Semua Bentuk / Jenis Soal</option>
                <option value="Kombinasi">Kombinasi (PG + Isian + Uraian)</option>
                <option value="Pilihan Ganda">Pilihan Ganda (PG)</option>
                <option value="Isian">Isian Singkat</option>
                <option value="Uraian">Uraian / Esai</option>
                <option value="Menjodohkan">Menjodohkan</option>
                <option value="Benar">Benar / Salah</option>
              </select>
            </div>
          </div>

          {/* Documents Table */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="p-3">Tipe</th>
                  <th className="p-3">Judul Dokumen</th>
                  <th className="p-3">Kelas & Fase</th>
                  <th className="p-3">Mata Pelajaran</th>
                  <th className="p-3">Jumlah & Bentuk Soal</th>
                  <th className="p-3">Penyusun</th>
                  <th className="p-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLibraryDocs.map((doc) => (
                  <tr key={doc.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        doc.tipe === 'rpm' 
                          ? 'bg-emerald-100 text-emerald-800' 
                          : doc.tipe === 'sts' 
                          ? 'bg-blue-100 text-blue-800'
                          : doc.tipe === 'sas'
                          ? 'bg-purple-100 text-purple-800'
                          : doc.tipe === 'anbk'
                          ? 'bg-cyan-100 text-cyan-800'
                          : doc.tipe === 'harian'
                          ? 'bg-indigo-100 text-indigo-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}>
                        {doc.tipe.toUpperCase()}
                      </span>
                    </td>
                    <td className="p-3">
                      <p className="font-bold text-slate-900 text-xs">{doc.judul}</p>
                      <p className="text-[10px] text-slate-500 mt-0.5">{doc.topikBab}</p>
                    </td>
                    <td className="p-3 font-semibold text-slate-800">
                      {doc.kelas}
                      <span className="block text-[10px] text-slate-500 font-normal">{doc.fase}</span>
                    </td>
                    <td className="p-3">{doc.mataPelajaran}</td>
                    <td className="p-3">
                      {(isSoalDocumentType(doc.tipe) || doc.jumlahSoal || doc.soalList) ? (
                        <div className="space-y-0.5">
                          <span className="font-bold font-mono text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded text-[10px] border border-emerald-200 inline-block">
                            {doc.jumlahSoal || doc.soalList?.length || 10} Butir Soal
                          </span>
                          <p className="text-[10px] text-slate-500 truncate max-w-[160px]" title={doc.jenisSoal}>
                            {doc.jenisSoal || 'Pilihan Ganda & Isian'}
                          </p>
                        </div>
                      ) : (
                        <span className="text-slate-400 text-[11px]">-</span>
                      )}
                    </td>
                    <td className="p-3 text-[11px] text-slate-600">
                      {doc.penyusun}
                      <span className="block text-[10px] text-slate-400">{doc.tanggalDibuat}</span>
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewDetailDoc(doc)}
                          className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                          title="Lihat Detail & Cetak"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <PrintPdfButtons
                          docTitle={doc.judul}
                          variant="icon"
                          onPrepare={() => setViewDetailDoc(doc)}
                        />
                        {isSuperAdminOrGuru && (
                          <button
                            type="button"
                            onClick={() => deleteCurriculumDoc(doc.id)}
                            className="p-1.5 rounded-lg text-rose-600 hover:text-rose-800 hover:bg-rose-50"
                            title="Hapus Dokumen"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredLibraryDocs.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400 text-xs">
                      Tidak ada dokumen perangkat ajar yang cocok dengan filter pencarian.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal / Print Viewer for Document */}
      {viewDetailDoc && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto"
          data-print-modal="true"
        >
          <div className="bg-white rounded-2xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8">
            <div className="no-print p-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-emerald-400" />
                <div>
                  <h3 className="font-bold text-sm">{viewDetailDoc.judul}</h3>
                  <div className="flex items-center gap-2 text-[11px] text-slate-300">
                    <span>{viewDetailDoc.kelas} · {viewDetailDoc.mataPelajaran}</span>
                    {(isSoalDocumentType(viewDetailDoc.tipe) || viewDetailDoc.jumlahSoal) && (
                      <>
                        <span>•</span>
                        <span className="text-emerald-400 font-bold font-mono">
                          {viewDetailDoc.jumlahSoal || viewDetailDoc.soalList?.length || 10} Butir Soal
                        </span>
                        <span>•</span>
                        <span className="text-purple-300">
                          {viewDetailDoc.jenisSoal || 'Kombinasi'}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <PrintPdfButtons
                  docTitle={viewDetailDoc.judul}
                  printLabel="Cetak Naskah"
                  pdfLabel="Unduh PDF"
                  variant="primary"
                />
                <button
                  type="button"
                  onClick={() => setViewDetailDoc(null)}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Official Print Layout with Kop Surat */}
            <div className="p-6 md:p-8 max-h-[80vh] overflow-y-auto text-xs text-slate-800 space-y-6">
              {isSuperAdminOrGuru && (() => {
                const resolvedDocKepala = resolveSignerFromDirectory(teachers, schoolProfile, docKepalaKey || '__kepala_sekolah__', 'kepala');
                const matchedPenyusun = teachers.find(t =>
                  formatTeacherDisplayName(t).toLowerCase() === (viewDetailDoc.penyusun || '').toLowerCase() ||
                  (viewDetailDoc.penyusun || '').toLowerCase().includes(t.namaLengkap.toLowerCase())
                );
                const resolvedDocGuru = resolveSignerFromDirectory(
                  teachers,
                  schoolProfile,
                  docGuruKey || matchedPenyusun?.id,
                  'guru',
                  viewDetailDoc.kelas
                );
                return (
                  <div className="no-print p-3 bg-indigo-50/70 border border-indigo-200 rounded-xl flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5 font-semibold text-indigo-950 text-xs">
                      <UserCheck className="w-4 h-4 text-indigo-700 shrink-0" />
                      <span>Penandatangan Cetak (Data Guru & Staf):</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <select
                        value={resolvedDocKepala.key}
                        onChange={e => setDocKepalaKey(e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-white text-xs font-medium text-slate-800 max-w-[220px]"
                        title="Pilih pejabat mengetahui"
                      >
                        <option value="__kepala_sekolah__">
                          {schoolProfile.kepalaSekolah} — Kepala Sekolah
                        </option>
                        {teachers.map(t => (
                          <option key={t.id} value={t.id}>
                            {formatTeacherDisplayName(t)} — {t.jabatan || t.mataPelajaran}
                          </option>
                        ))}
                      </select>
                      <select
                        value={resolvedDocGuru.key}
                        onChange={e => setDocGuruKey(e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-white text-xs font-medium text-slate-800 max-w-[220px]"
                        title="Pilih guru pengampu / penyusun"
                      >
                        {teachers.length === 0 ? (
                          <option value="">Belum ada data guru/staf</option>
                        ) : (
                          teachers.map(t => (
                            <option key={t.id} value={t.id}>
                              {formatTeacherDisplayName(t)} — {t.jabatan || t.mataPelajaran}
                            </option>
                          ))
                        )}
                      </select>
                    </div>
                  </div>
                );
              })()}

              <PrintKopSurat 
                judulDokumen={
                  viewDetailDoc.tipe === 'rpm'
                    ? 'RENCANA PELAKSANAAN PEMBELAJARAN (MODUL AJAR)'
                    : isSoalDocumentType(viewDetailDoc.tipe)
                    ? `NASKAH SOAL ${viewDetailDoc.tipe.toUpperCase()}`
                    : `PERANGKAT AJAR ${viewDetailDoc.tipe.toUpperCase()} KURIKULUM MERDEKA`
                }
                nomorDokumen={`421.2/KUR-SD/${viewDetailDoc.tipe.toUpperCase()}/${viewDetailDoc.id}`}
              />

              <div className="border border-slate-200 rounded-lg p-4 bg-slate-50 space-y-1">
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>Satuan Pendidikan: <strong>{schoolProfile.namaSekolah}</strong></div>
                  <div>Mata Pelajaran: <strong>{viewDetailDoc.mataPelajaran}</strong></div>
                  <div>Jenjang / Kelas: <strong>{viewDetailDoc.kelas} ({viewDetailDoc.fase})</strong></div>
                  <div>Tahun Ajaran / Sem: <strong>{schoolProfile.tahunAjaranAktif} ({viewDetailDoc.semester})</strong></div>
                  <div>Materi / Topik: <strong>{viewDetailDoc.topikBab}</strong></div>
                  <div>Alokasi Waktu: <strong>{viewDetailDoc.alokasiWaktu || '2 x 35 Menit'}</strong></div>
                  {(isSoalDocumentType(viewDetailDoc.tipe) || viewDetailDoc.jumlahSoal) && (
                    <>
                      <div>Jumlah Butir Soal: <strong className="text-emerald-700 font-mono">{viewDetailDoc.jumlahSoal || viewDetailDoc.soalList?.length || 10} Butir Soal</strong></div>
                      <div>Bentuk / Jenis Soal: <strong className="text-slate-900">{viewDetailDoc.jenisSoal || 'Pilihan Ganda & Campuran'}</strong></div>
                      {viewDetailDoc.levelKognitifTarget && viewDetailDoc.levelKognitifTarget.length > 0 && (
                        <div>Level Kognitif: <strong className="text-indigo-800">{viewDetailDoc.levelKognitifTarget.join(', ')}</strong></div>
                      )}
                      {viewDetailDoc.opsiPg && (
                        <div>Format Opsi PG: <strong className="text-slate-900">{viewDetailDoc.opsiPg}</strong></div>
                      )}
                    </>
                  )}
                </div>
              </div>

              {/* Detail Content */}
              {viewDetailDoc.tipe === 'rpm' && viewDetailDoc.komponenRpm && (
                <div className="space-y-4 text-xs leading-relaxed">
                  <div>
                    <h4 className="font-bold text-slate-900 border-b pb-1 mb-2">A. Capaian Pembelajaran & Tujuan Pembelajaran</h4>
                    <p className="italic text-slate-700 mb-2">{viewDetailDoc.komponenRpm.capaianPembelajaran}</p>
                    <ul className="list-disc pl-5 space-y-1">
                      {viewDetailDoc.komponenRpm.tujuanPembelajaran.map((tp, idx) => (
                        <li key={idx}>{tp}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h4 className="font-bold text-slate-900 border-b pb-1 mb-2">B. Kegiatan Pembelajaran Berdiferensiasi</h4>
                    <div className="space-y-2">
                      <p><strong>1. Pendahuluan:</strong></p>
                      <ul className="list-disc pl-5 space-y-0.5">
                        {viewDetailDoc.komponenRpm.kegiatanPembelajaran.pendahuluan.map((a, i) => <li key={i}>{a}</li>)}
                      </ul>
                      <p><strong>2. Kegiatan Inti:</strong></p>
                      <ul className="list-disc pl-5 space-y-0.5">
                        {viewDetailDoc.komponenRpm.kegiatanPembelajaran.inti.map((a, i) => <li key={i}>{a}</li>)}
                      </ul>
                      <p><strong>3. Penutup:</strong></p>
                      <ul className="list-disc pl-5 space-y-0.5">
                        {viewDetailDoc.komponenRpm.kegiatanPembelajaran.penutup.map((a, i) => <li key={i}>{a}</li>)}
                      </ul>
                    </div>
                  </div>

                  <div>
                    <h4 className="font-bold text-slate-900 border-b pb-1 mb-2">C. Asesmen & Penilaian</h4>
                    <p>• Diagnostik: {viewDetailDoc.komponenRpm.asesmen.diagnostik}</p>
                    <p>• Formatif: {viewDetailDoc.komponenRpm.asesmen.formatif}</p>
                    <p>• Sumatif: {viewDetailDoc.komponenRpm.asesmen.sumatif}</p>
                  </div>

                  {viewDetailDoc.lampiranLkpd && (
                    <div>
                      <h4 className="font-bold text-slate-900 border-b pb-1 mb-2">D. Lembar Kerja Peserta Didik (LKPD)</h4>
                      <pre className="text-xs font-sans whitespace-pre-wrap bg-slate-50 p-3 rounded border">
                        {viewDetailDoc.lampiranLkpd}
                      </pre>
                    </div>
                  )}
                </div>
              )}

              {/* Detail Soal (Naskah Soal, Kisi-Kisi & Kunci Jawaban Sekaligus) */}
              {isSoalDocumentType(viewDetailDoc.tipe) && viewDetailDoc.soalList && (
                renderSoalPackageSections(viewDetailDoc, true)
              )}

              {/* Detail Naskah Terstruktur (CP, ATP, PROTA, PROSEM, LKPD, KKTP, JURNAL) */}
              {viewDetailDoc.kontenTeksLengkap && (
                <div className="space-y-4 text-xs">
                  <h4 className="font-bold text-slate-900 border-b pb-1">
                    Isi Naskah {viewDetailDoc.tipe.toUpperCase()} - {viewDetailDoc.mataPelajaran}
                  </h4>
                  <pre className="text-xs font-sans whitespace-pre-wrap bg-slate-50 p-4 rounded-xl border border-slate-200 text-slate-800 leading-relaxed">
                    {viewDetailDoc.kontenTeksLengkap}
                  </pre>
                  {viewDetailDoc.rubrikPenilaian && (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-900">
                      <strong>Pedoman Penskoran / Rubrik:</strong> {viewDetailDoc.rubrikPenilaian}
                    </div>
                  )}
                </div>
              )}

              {/* Tanda Tangan Resmi Pengesahan Kepala Sekolah & Guru */}
              {(() => {
                const resolvedDocKepala = resolveSignerFromDirectory(teachers, schoolProfile, docKepalaKey || '__kepala_sekolah__', 'kepala');
                const matchedPenyusun = teachers.find(t =>
                  formatTeacherDisplayName(t).toLowerCase() === (viewDetailDoc.penyusun || '').toLowerCase() ||
                  (viewDetailDoc.penyusun || '').toLowerCase().includes(t.namaLengkap.toLowerCase())
                );
                const resolvedDocGuru = resolveSignerFromDirectory(
                  teachers,
                  schoolProfile,
                  docGuruKey || matchedPenyusun?.id,
                  'guru',
                  viewDetailDoc.kelas
                );
                return (
                  <div className="pt-8 border-t border-slate-300 grid grid-cols-2 text-center text-xs text-slate-800">
                    <div>
                      <p>Mengetahui,</p>
                      <p className="font-semibold">{resolvedDocKepala.jabatan}</p>
                      <div className="h-20"></div>
                      <p className="font-bold underline">{resolvedDocKepala.nama}</p>
                      <p className="text-[10px] text-slate-500 font-mono">NIP. {resolvedDocKepala.nip}</p>
                    </div>

                    <div>
                      <p>{schoolProfile.kotaKabupaten}, {viewDetailDoc.tanggalDibuat}</p>
                      <p className="font-semibold">Guru Pengampu / Penyusun ({resolvedDocGuru.jabatan})</p>
                      <div className="h-20"></div>
                      <p className="font-bold underline">{resolvedDocGuru.nama}</p>
                      <p className="text-[10px] text-slate-500 font-mono">NIP. {resolvedDocGuru.nip}</p>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
