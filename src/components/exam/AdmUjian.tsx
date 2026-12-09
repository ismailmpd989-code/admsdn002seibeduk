import React, { useMemo, useRef, useState } from 'react';
import {
  Wand2,
  Building2,
  Users,
  Landmark,
  CreditCard,
  BadgeCheck,
  ClipboardCheck,
  FileSpreadsheet,
  LayoutGrid,
  Tag,
  CalendarDays,
  MailOpen,
  Crown,
  Download,
  Upload,
  ChevronsLeft,
  ChevronsRight,
  Plus,
  Trash2,
  Edit3,
  Search,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  X,
  Shuffle,
  UserPlus,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  AdmUjianSection,
  AdmUjianState,
  ExamCommitteeMember,
  ExamParticipant,
  ExamRoom,
} from '../../types/exam';
import {
  buildDemoAdmUjianState,
  normalizeRombelName,
  syncAdmUjianWithMasterData,
} from './examDefaults';
import { AdmUjianPrintDocs } from './AdmUjianPrintDocs';
import { formatTeacherDisplayName } from '../../utils/teacherHelpers';

interface ConfirmActionState {
  title: string;
  message: string;
  confirmLabel: string;
  variant: 'danger' | 'primary';
  onConfirm: () => void;
}

export const AdmUjian: React.FC = () => {
  const {
    schoolProfile,
    students,
    teachers,
    currentUser,
    admUjianState: state,
    setAdmUjianState: setState,
  } = useApp();

  const [activeSection, setActiveSection] = useState<AdmUjianSection>('pengaturan_kop');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmActionState | null>(null);

  // Peserta Ujian state
  const [pesertaSearch, setPesertaSearch] = useState('');
  const [pesertaRoomFilter, setPesertaRoomFilter] = useState('all');
  const [showPesertaModal, setShowPesertaModal] = useState(false);
  const [editingPeserta, setEditingPeserta] = useState<ExamParticipant | null>(null);
  const [pesertaForm, setPesertaForm] = useState<Omit<ExamParticipant, 'id'>>({
    nomorPeserta: '',
    nisn: '',
    namaLengkap: '',
    kelas: 'Kelas 6A',
    jenisKelamin: 'L',
    tempatTanggalLahir: '',
    ruangId: state.rooms[0]?.id || 'ruang-01',
    nomorMeja: 1,
  });

  // Sync from Buku Induk modal
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [syncKelasFilter, setSyncKelasFilter] = useState<string>('all');

  // Ruang & Panitia forms
  const [showRoomModal, setShowRoomModal] = useState(false);
  const [editingRoom, setEditingRoom] = useState<ExamRoom | null>(null);
  const [roomForm, setRoomForm] = useState<Omit<ExamRoom, 'id'>>({
    kodeRuang: '',
    namaRuang: '',
    lokasi: '',
    kapasitas: 16,
    kolomMeja: 4,
    pengawas1: '',
    nipPengawas1: '',
    pengawas2: '',
    nipPengawas2: '',
  });

  const [showCommitteeModal, setShowCommitteeModal] = useState(false);
  const [committeeForm, setCommitteeForm] = useState<Omit<ExamCommitteeMember, 'id'>>({
    namaLengkap: '',
    nip: '',
    jabatanPanitia: 'Pengawas Ruang',
    tugas: 'Pengawas Ruang Ujian',
    ruangTugas: state.rooms[0]?.namaRuang || 'Ruang Ujian 01',
    noKartu: '',
  });

  const restoreInputRef = useRef<HTMLInputElement>(null);

  const showToast = (msg: string) => {
    setStatusNotice(msg);
    setTimeout(() => {
      setStatusNotice((prev) => (prev === msg ? null : prev));
    }, 4000);
  };

  const updateState = (updater: (prev: AdmUjianState) => AdmUjianState) => {
    setState((prev) => ({
      ...updater(prev),
      lastSavedAt: new Date().toISOString(),
    }));
  };

  // Demo Data trigger
  const handleLoadDemoData = () => {
    setConfirmAction({
      title: 'Isi Data Contoh (Demo) ADM Ujian?',
      message:
        'Tindakan ini akan memuat 24 peserta contoh di 2 ruang ujian beserta jadwal, panitia, dan format dokumen siap cetak.',
      confirmLabel: 'Muat Data Contoh',
      variant: 'primary',
      onConfirm: () => {
        const demo = buildDemoAdmUjianState(schoolProfile, teachers);
        setState(demo);
        setConfirmAction(null);
        showToast('Data contoh ADM Ujian (24 peserta, 2 ruang) berhasil dimuat.');
      },
    });
  };

  // Sync Kop Surat from Profil Sekolah
  const handleSyncSchoolProfile = () => {
    const activeTeachers = teachers.filter((t) => t.isActive);
    const ketua = activeTeachers[1] || activeTeachers[0];
    updateState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        namaSekolah: schoolProfile.namaSekolah,
        npsn: schoolProfile.npsn,
        tahunAjaran: schoolProfile.tahunAjaranAktif,
        semester: schoolProfile.semesterAktif,
        kopBaris1: `PEMERINTAH ${schoolProfile.kotaKabupaten.toUpperCase()} - DINAS PENDIDIKAN`,
        kopBaris2: schoolProfile.namaSekolah.toUpperCase(),
        kopBaris3: `${schoolProfile.alamat}, ${schoolProfile.kotaKabupaten} ${schoolProfile.kodePos} | Telp. ${schoolProfile.telepon} | Email: ${schoolProfile.email}`,
        kopBaris4: `NPSN: ${schoolProfile.npsn} · Akreditasi: ${schoolProfile.akreditasi} · Website: ${schoolProfile.website}`,
        kepalaSekolah: schoolProfile.kepalaSekolah,
        nipKepalaSekolah: schoolProfile.nipKepalaSekolah,
        ketuaPanitia: ketua ? formatTeacherDisplayName(ketua) : prev.settings.ketuaPanitia,
        nipKetuaPanitia: ketua?.nip || prev.settings.nipKetuaPanitia,
      },
    }));
    showToast('Kop surat dan identitas sekolah disinkronkan dengan Profil Sekolah.');
  };

  // Sync Participants & Rooms per Rombel from Data Induk SIMS
  const availableKelas = useMemo(() => {
    const set = new Set<string>();
    students.forEach((s) => set.add(normalizeRombelName(s.kelas)));
    return Array.from(set).sort((a, b) =>
      a.localeCompare(b, 'id', { numeric: true, sensitivity: 'base' })
    );
  }, [students]);

  const handleFullMasterSync = () => {
    setState((prev) =>
      syncAdmUjianWithMasterData({
        prev,
        schoolProfile,
        students,
        teachers,
      })
    );
    showToast(
      'ADM Ujian disinkronkan penuh dengan Data Induk SIMS (Profil, Guru, Siswa, dan Ruang per Rombel).'
    );
  };

  const handleSyncFromStudents = () => {
    const activeStudents = students.filter(
      (s) =>
        s.status === 'Aktif' &&
        (syncKelasFilter === 'all' || normalizeRombelName(s.kelas) === syncKelasFilter)
    );
    if (activeStudents.length === 0) {
      setErrorNotice('Tidak ada siswa aktif pada pilihan kelas tersebut.');
      return;
    }

    setState((prev) =>
      syncAdmUjianWithMasterData({
        prev,
        schoolProfile,
        students,
        teachers,
        filterKelas: syncKelasFilter,
      })
    );
    setShowSyncModal(false);
    showToast(
      `${activeStudents.length} peserta & ruang ujian per rombel berhasil disinkronkan dengan Data Induk SIMS.`
    );
  };

  // Samakan kelas dengan ruangnya sesuai rombel & rapikan nomor meja/peserta
  const handleAutoDistributeRooms = () => {
    if (state.participants.length === 0) return;

    const isDemoMode = state.participants.some((p) => p.id.startsWith('demo-peserta-'));
    if (!isDemoMode && students.some((s) => s.status === 'Aktif')) {
      setState((prev) =>
        syncAdmUjianWithMasterData({
          prev,
          schoolProfile,
          students,
          teachers,
        })
      );
      showToast('Kelas, ruang ujian per rombel, nomor peserta, dan nomor meja berhasil disamakan.');
      return;
    }

    // Mode data manual/demo: kelompokkan peserta sesuai kelas -> ruang yang namanya cocok
    const rombelOrder = Array.from(
      new Set(state.participants.map((p) => normalizeRombelName(p.kelas)))
    ).sort((a, b) => a.localeCompare(b, 'id', { numeric: true, sensitivity: 'base' }));

    const nextRooms: ExamRoom[] = rombelOrder.map((rombel, idx) => {
      const existing = state.rooms.find((r) =>
        r.namaRuang.toLowerCase().includes(rombel.toLowerCase())
      );
      if (existing) return existing;
      const slug = rombel.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
      const shortCode = rombel.replace(/^kelas\s+/i, '').replace(/[^a-zA-Z0-9]+/g, '').toUpperCase();
      return {
        id: `ruang-${slug || idx + 1}`,
        kodeRuang: shortCode ? `R-${shortCode}` : `R-${String(idx + 1).padStart(2, '0')}`,
        namaRuang: /^ruang\s/i.test(rombel) ? rombel : `Ruang ${rombel}`,
        lokasi: `Ruang Belajar ${rombel}`,
        kapasitas: 16,
        kolomMeja: 4,
        pengawas1: state.rooms[idx]?.pengawas1 || 'Guru Pengawas 1',
        nipPengawas1: state.rooms[idx]?.nipPengawas1 || '-',
        pengawas2: state.rooms[idx]?.pengawas2 || 'Guru Pengawas 2',
        nipPengawas2: state.rooms[idx]?.nipPengawas2 || '-',
      };
    });

    const updated: ExamParticipant[] = [];
    rombelOrder.forEach((rombel, rIdx) => {
      const targetRoom = nextRooms[rIdx];
      const inRombel = state.participants
        .filter((p) => normalizeRombelName(p.kelas) === rombel)
        .sort((a, b) => a.namaLengkap.localeCompare(b.namaLengkap, 'id', { sensitivity: 'base' }));
      inRombel.forEach((p, seatIdx) => {
        updated.push({
          ...p,
          kelas: rombel,
          ruangId: targetRoom.id,
          nomorMeja: seatIdx + 1,
          nomorPeserta: `26-${String(rIdx + 1).padStart(2, '0')}-${String(seatIdx + 1).padStart(3, '0')}`,
        });
      });
    });

    updateState((prev) => ({
      ...prev,
      rooms: nextRooms,
      participants: updated,
    }));
    showToast('Setiap kelas telah disamakan dengan ruang ujian sesuai rombelnya.');
  };

  // Backup & Restore JSON
  const handleDownloadBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ADM_Ujian_${state.settings.singkatanUjian}_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('File cadangan (Backup JSON) ADM Ujian berhasil diunduh.');
  };

  const handleRestoreFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (restoreInputRef.current) restoreInputRef.current.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '')) as AdmUjianState;
        if (!parsed?.settings || !Array.isArray(parsed?.participants) || !Array.isArray(parsed?.rooms)) {
          setErrorNotice('Format file backup ADM Ujian tidak valid.');
          return;
        }
        setConfirmAction({
          title: 'Pulihkan Cadangan Data ADM Ujian?',
          message: `Data saat ini akan diganti dengan file "${file.name}" (${parsed.participants.length} peserta, ${parsed.rooms.length} ruang).`,
          confirmLabel: 'Ya, Pulihkan Data',
          variant: 'danger',
          onConfirm: () => {
            setState({
              ...parsed,
              lastSavedAt: new Date().toISOString(),
            });
            setConfirmAction(null);
            showToast(`Data ADM Ujian berhasil dipulihkan dari "${file.name}".`);
          },
        });
      } catch {
        setErrorNotice('Gagal membaca file JSON backup.');
      }
    };
    reader.readAsText(file);
  };

  // Filtered participants
  const filteredParticipants = useMemo(() => {
    const q = pesertaSearch.trim().toLowerCase();
    return state.participants
      .filter((p) => {
        if (pesertaRoomFilter !== 'all' && p.ruangId !== pesertaRoomFilter) return false;
        if (!q) return true;
        return (
          p.namaLengkap.toLowerCase().includes(q) ||
          p.nomorPeserta.toLowerCase().includes(q) ||
          p.nisn.toLowerCase().includes(q) ||
          p.kelas.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.nomorPeserta.localeCompare(b.nomorPeserta));
  }, [state.participants, pesertaSearch, pesertaRoomFilter]);

  // Open add/edit participant modal
  const openAddPeserta = () => {
    setEditingPeserta(null);
    const nextIdx = state.participants.length + 1;
    const defaultRoomId = state.rooms[0]?.id || 'ruang-01';
    const roomCount = state.participants.filter((p) => p.ruangId === defaultRoomId).length;
    setPesertaForm({
      nomorPeserta: `26-01-${String(nextIdx).padStart(3, '0')}`,
      nisn: '',
      namaLengkap: '',
      kelas: 'Kelas 6A',
      jenisKelamin: 'L',
      tempatTanggalLahir: '',
      ruangId: defaultRoomId,
      nomorMeja: roomCount + 1,
    });
    setShowPesertaModal(true);
  };

  const openEditPeserta = (item: ExamParticipant) => {
    setEditingPeserta(item);
    setPesertaForm({
      nomorPeserta: item.nomorPeserta,
      nisn: item.nisn,
      namaLengkap: item.namaLengkap,
      kelas: item.kelas,
      jenisKelamin: item.jenisKelamin,
      tempatTanggalLahir: item.tempatTanggalLahir,
      ruangId: item.ruangId,
      nomorMeja: item.nomorMeja,
      asalSiswaId: item.asalSiswaId,
    });
    setShowPesertaModal(true);
  };

  const handleSavePeserta = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pesertaForm.namaLengkap.trim() || !pesertaForm.nomorPeserta.trim()) return;
    if (editingPeserta) {
      updateState((prev) => ({
        ...prev,
        participants: prev.participants.map((p) =>
          p.id === editingPeserta.id ? { ...editingPeserta, ...pesertaForm } : p
        ),
      }));
      showToast(`Data peserta "${pesertaForm.namaLengkap}" diperbarui.`);
    } else {
      const created: ExamParticipant = {
        id: `peserta-${Date.now()}`,
        ...pesertaForm,
      };
      updateState((prev) => ({
        ...prev,
        participants: [...prev.participants, created],
      }));
      showToast(`Peserta "${pesertaForm.namaLengkap}" ditambahkan.`);
    }
    setShowPesertaModal(false);
  };

  const handleDeletePeserta = (item: ExamParticipant) => {
    setConfirmAction({
      title: 'Hapus Peserta Ujian?',
      message: `Hapus "${item.namaLengkap}" (${item.nomorPeserta}) dari daftar peserta ujian?`,
      confirmLabel: 'Hapus Peserta',
      variant: 'danger',
      onConfirm: () => {
        updateState((prev) => ({
          ...prev,
          participants: prev.participants.filter((p) => p.id !== item.id),
        }));
        setConfirmAction(null);
        showToast(`Peserta "${item.namaLengkap}" dihapus.`);
      },
    });
  };

  // Room CRUD
  const openAddRoom = () => {
    setEditingRoom(null);
    const nextNum = state.rooms.length + 1;
    setRoomForm({
      kodeRuang: `R-${String(nextNum).padStart(2, '0')}`,
      namaRuang: `Ruang Ujian ${String(nextNum).padStart(2, '0')}`,
      lokasi: 'Gedung Sekolah',
      kapasitas: 16,
      kolomMeja: 4,
      pengawas1: '',
      nipPengawas1: '',
      pengawas2: '',
      nipPengawas2: '',
    });
    setShowRoomModal(true);
  };

  const openEditRoom = (room: ExamRoom) => {
    setEditingRoom(room);
    setRoomForm({
      kodeRuang: room.kodeRuang,
      namaRuang: room.namaRuang,
      lokasi: room.lokasi,
      kapasitas: room.kapasitas,
      kolomMeja: room.kolomMeja,
      pengawas1: room.pengawas1,
      nipPengawas1: room.nipPengawas1,
      pengawas2: room.pengawas2,
      nipPengawas2: room.nipPengawas2,
    });
    setShowRoomModal(true);
  };

  const handleSaveRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomForm.kodeRuang.trim() || !roomForm.namaRuang.trim()) return;
    if (editingRoom) {
      updateState((prev) => ({
        ...prev,
        rooms: prev.rooms.map((r) =>
          r.id === editingRoom.id ? { ...editingRoom, ...roomForm } : r
        ),
      }));
      showToast(`${roomForm.namaRuang} diperbarui.`);
    } else {
      const created: ExamRoom = {
        id: `ruang-${Date.now()}`,
        ...roomForm,
      };
      updateState((prev) => ({
        ...prev,
        rooms: [...prev.rooms, created],
      }));
      showToast(`${roomForm.namaRuang} ditambahkan.`);
    }
    setShowRoomModal(false);
  };

  const handleDeleteRoom = (room: ExamRoom) => {
    if (state.rooms.length <= 1) {
      setErrorNotice('Minimal harus tersedia 1 ruang ujian aktif.');
      return;
    }
    setConfirmAction({
      title: 'Hapus Ruang Ujian?',
      message: `Hapus ${room.kodeRuang} (${room.namaRuang})? Peserta di ruang ini akan dipindahkan ke ruang pertama.`,
      confirmLabel: 'Hapus Ruang',
      variant: 'danger',
      onConfirm: () => {
        const remaining = state.rooms.filter((r) => r.id !== room.id);
        const fallbackId = remaining[0].id;
        updateState((prev) => ({
          ...prev,
          rooms: remaining,
          participants: prev.participants.map((p) =>
            p.ruangId === room.id ? { ...p, ruangId: fallbackId } : p
          ),
        }));
        setConfirmAction(null);
        showToast(`${room.namaRuang} dihapus.`);
      },
    });
  };

  // Committee CRUD
  const handleAddCommittee = (e: React.FormEvent) => {
    e.preventDefault();
    if (!committeeForm.namaLengkap.trim()) return;
    const created: ExamCommitteeMember = {
      id: `pan-${Date.now()}`,
      ...committeeForm,
      noKartu:
        committeeForm.noKartu.trim() ||
        `PAN-${String(state.committee.length + 1).padStart(3, '0')}`,
    };
    updateState((prev) => ({
      ...prev,
      committee: [...prev.committee, created],
    }));
    setShowCommitteeModal(false);
    setCommitteeForm({
      namaLengkap: '',
      nip: '',
      jabatanPanitia: 'Pengawas Ruang',
      tugas: 'Pengawas Ruang Ujian',
      ruangTugas: state.rooms[0]?.namaRuang || 'Ruang Ujian 01',
      noKartu: '',
    });
    showToast(`Anggota panitia "${created.namaLengkap}" ditambahkan.`);
  };

  const dataMasterNav: Array<{
    id: AdmUjianSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }> = [
    { id: 'pengaturan_kop', label: 'Pengaturan & Kop', icon: Building2 },
    {
      id: 'peserta_ujian',
      label: 'Data Peserta Ujian',
      icon: Users,
      count: state.participants.length,
    },
    { id: 'ruang_panitia', label: 'Ruang & Panitia', icon: Landmark },
  ];

  const dokumenCetakNav: Array<{
    id: AdmUjianSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    iconColor: string;
  }> = [
    { id: 'kartu_peserta', label: 'Kartu Ujian Peserta', icon: CreditCard, iconColor: 'text-sky-400' },
    { id: 'kartu_panitia', label: 'Kartu Panitia / Pengawas', icon: BadgeCheck, iconColor: 'text-indigo-400' },
    { id: 'daftar_hadir', label: 'Daftar Hadir Peserta', icon: ClipboardCheck, iconColor: 'text-emerald-400' },
    { id: 'berita_acara', label: 'Berita Acara Ujian', icon: FileSpreadsheet, iconColor: 'text-amber-400' },
    { id: 'denah_ruang', label: 'Denah Ruang Ujian', icon: LayoutGrid, iconColor: 'text-rose-400' },
    { id: 'label_meja', label: 'Label Nomor Meja', icon: Tag, iconColor: 'text-cyan-400' },
    { id: 'jadwal_tata_tertib', label: 'Jadwal & Tata Tertib', icon: CalendarDays, iconColor: 'text-violet-400' },
    { id: 'sampul_amplop', label: 'Sampul Amplop Soal', icon: MailOpen, iconColor: 'text-orange-400' },
  ];

  const isPrintSection =
    activeSection !== 'pengaturan_kop' &&
    activeSection !== 'peserta_ujian' &&
    activeSection !== 'ruang_panitia';

  return (
    <div className="space-y-4">
      {/* Main Split Workspace: ADM UJIAN Sub-Sidebar + Content */}
      <div className="flex flex-col lg:flex-row gap-5 items-start">
        {/* Left Sub-Sidebar (Matching Screenshot Structure) */}
        <aside
          className={`no-print bg-[#0f172a] text-slate-200 rounded-2xl border border-slate-800 shadow-sm shrink-0 transition-all duration-200 overflow-hidden ${
            sidebarCollapsed ? 'w-full lg:w-16' : 'w-full lg:w-72'
          }`}
        >
          <div className="p-3.5 border-b border-slate-800 flex items-center justify-between gap-2">
            {!sidebarCollapsed && (
              <button
                type="button"
                onClick={handleLoadDemoData}
                className="flex-1 py-2 px-3 rounded-lg bg-emerald-950/70 hover:bg-emerald-900/80 border border-emerald-700/60 text-emerald-300 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Wand2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Isi Data Contoh (Demo)</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setSidebarCollapsed((v) => !v)}
              className="p-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer shrink-0"
              title={sidebarCollapsed ? 'Tampilkan Menu ADM Ujian' : 'Ciutkan Menu ADM Ujian'}
            >
              {sidebarCollapsed ? (
                <ChevronsRight className="w-4 h-4" />
              ) : (
                <ChevronsLeft className="w-4 h-4" />
              )}
            </button>
          </div>

          {!sidebarCollapsed ? (
            <div className="p-3.5 space-y-5">
              {/* Group 1: DATA MASTER */}
              <div>
                <p className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  DATA MASTER
                </p>
                <div className="space-y-1">
                  {dataMasterNav.map((item) => {
                    const Icon = item.icon;
                    const active = activeSection === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveSection(item.id)}
                        className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-blue-600 text-white shadow-xs'
                            : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 truncate">
                          <Icon className="w-4 h-4 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {typeof item.count === 'number' && (
                          <span
                            className={`font-mono tabular-nums text-[11px] px-2 py-0.5 rounded-md ${
                              active
                                ? 'bg-blue-500 text-white'
                                : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            {item.count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Group 2: DOKUMEN SIAP CETAK */}
              <div>
                <p className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  DOKUMEN SIAP CETAK
                </p>
                <div className="space-y-1">
                  {dokumenCetakNav.map((item) => {
                    const Icon = item.icon;
                    const active = activeSection === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveSection(item.id)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-blue-600 text-white font-semibold shadow-xs'
                            : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                        }`}
                      >
                        <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : item.iconColor}`} />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Access Mode Card */}
              <div className="rounded-xl bg-slate-900 border border-slate-800 p-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                    <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="truncate">Pengguna Penuh</span>
                  </p>
                  <p className="text-[11px] text-slate-400 truncate mt-0.5">
                    Cetak & Ekspor Aktif
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSyncModal(true)}
                  className="px-2.5 py-1 text-[11px] font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-lg shrink-0 cursor-pointer"
                  title="Sinkronkan peserta dari Buku Induk Siswa"
                >
                  Sinkron
                </button>
              </div>

              {/* Group 3: ARSIP & CADANGAN DATA */}
              <div>
                <p className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  ARSIP & CADANGAN DATA
                </p>
                <input
                  ref={restoreInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleRestoreFileChange}
                  className="hidden"
                />
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadBackup}
                    className="py-2 px-3 rounded-xl bg-slate-800/90 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-sky-300 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Backup</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => restoreInputRef.current?.click()}
                    className="py-2 px-3 rounded-xl bg-slate-800/90 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-emerald-300 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Restore</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-2 flex flex-col items-center gap-1.5">
              {[...dataMasterNav, ...dokumenCetakNav].map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveSection(item.id)}
                    title={item.label}
                    className={`p-2.5 rounded-xl transition-colors cursor-pointer ${
                      active
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* Right Workspace Content */}
        <section className="flex-1 min-w-0 w-full space-y-4">
          {statusNotice && (
            <div className="no-print bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl px-4 py-3 text-xs font-medium flex items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                {statusNotice}
              </span>
              <button
                type="button"
                onClick={() => setStatusNotice(null)}
                className="text-emerald-600 hover:text-emerald-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {errorNotice && (
            <div className="no-print bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-3 text-xs font-medium flex items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                {errorNotice}
              </span>
              <button
                type="button"
                onClick={() => setErrorNotice(null)}
                className="text-rose-600 hover:text-rose-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* SECTION 1: PENGATURAN & KOP */}
          {activeSection === 'pengaturan_kop' && (
            <div className="space-y-5">
              <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                    Pengaturan & Data Kop Surat Ujian
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Atur identitas ujian, kop surat resmi 4 baris, penandatangan Kepala Sekolah, dan Ketua Panitia untuk seluruh dokumen cetak.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs">
                    <span className="text-slate-600 block text-[10px]">Sinkronisasi Data Induk</span>
                    <span className="font-bold text-emerald-700">Otomatis · Ruang = Rombel</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleFullMasterSync}
                    className="px-3.5 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Sinkron Penuh Data Induk
                  </button>
                  <button
                    type="button"
                    onClick={handleSyncSchoolProfile}
                    className="px-3.5 py-2 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Sinkron Profil Sekolah
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                {/* Identitas Ujian & Penandatangan */}
                <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                  <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2.5">
                    Identitas Kegiatan Ujian
                  </h2>
                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Nama Kegiatan Ujian
                      </label>
                      <input
                        type="text"
                        value={state.settings.namaUjian}
                        onChange={(e) =>
                          updateState((prev) => ({
                            ...prev,
                            settings: { ...prev.settings, namaUjian: e.target.value },
                          }))
                        }
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-2.5">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Singkatan
                        </label>
                        <input
                          type="text"
                          value={state.settings.singkatanUjian}
                          onChange={(e) =>
                            updateState((prev) => ({
                              ...prev,
                              settings: { ...prev.settings, singkatanUjian: e.target.value },
                            }))
                          }
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono uppercase"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Tahun Ajaran
                        </label>
                        <input
                          type="text"
                          value={state.settings.tahunAjaran}
                          onChange={(e) =>
                            updateState((prev) => ({
                              ...prev,
                              settings: { ...prev.settings, tahunAjaran: e.target.value },
                            }))
                          }
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Semester
                        </label>
                        <select
                          value={state.settings.semester}
                          onChange={(e) =>
                            updateState((prev) => ({
                              ...prev,
                              settings: {
                                ...prev.settings,
                                semester: e.target.value as 'Ganjil' | 'Genap',
                              },
                            }))
                          }
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                        >
                          <option value="Ganjil">Ganjil</option>
                          <option value="Genap">Genap</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Tempat & Tanggal TTD Dokumen
                      </label>
                      <input
                        type="text"
                        value={state.settings.kotaTanggal}
                        onChange={(e) =>
                          updateState((prev) => ({
                            ...prev,
                            settings: { ...prev.settings, kotaTanggal: e.target.value },
                          }))
                        }
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                      />
                    </div>

                    <div className="pt-2 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Nama Kepala Sekolah
                        </label>
                        <input
                          type="text"
                          value={state.settings.kepalaSekolah}
                          onChange={(e) =>
                            updateState((prev) => ({
                              ...prev,
                              settings: { ...prev.settings, kepalaSekolah: e.target.value },
                            }))
                          }
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          NIP Kepala Sekolah
                        </label>
                        <input
                          type="text"
                          value={state.settings.nipKepalaSekolah}
                          onChange={(e) =>
                            updateState((prev) => ({
                              ...prev,
                              settings: { ...prev.settings, nipKepalaSekolah: e.target.value },
                            }))
                          }
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Nama Ketua Panitia
                        </label>
                        <input
                          type="text"
                          value={state.settings.ketuaPanitia}
                          onChange={(e) =>
                            updateState((prev) => ({
                              ...prev,
                              settings: { ...prev.settings, ketuaPanitia: e.target.value },
                            }))
                          }
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          NIP Ketua Panitia
                        </label>
                        <input
                          type="text"
                          value={state.settings.nipKetuaPanitia}
                          onChange={(e) =>
                            updateState((prev) => ({
                              ...prev,
                              settings: { ...prev.settings, nipKetuaPanitia: e.target.value },
                            }))
                          }
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Form Kop Surat */}
                <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                  <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2.5">
                    Pengaturan Kop Surat Resmi
                  </h2>
                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Instansi / Pemerintah Daerah (Baris 1 Kop)
                      </label>
                      <input
                        type="text"
                        value={state.settings.kopBaris1}
                        onChange={(e) =>
                          updateState((prev) => ({
                            ...prev,
                            settings: { ...prev.settings, kopBaris1: e.target.value },
                          }))
                        }
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Nama Satuan Pendidikan (Baris 2 Kop)
                      </label>
                      <input
                        type="text"
                        value={state.settings.kopBaris2}
                        onChange={(e) =>
                          updateState((prev) => ({
                            ...prev,
                            settings: {
                              ...prev.settings,
                              kopBaris2: e.target.value,
                              namaSekolah: e.target.value,
                            },
                          }))
                        }
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg font-bold"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Alamat, Telepon & Email (Baris 3 Kop)
                      </label>
                      <input
                        type="text"
                        value={state.settings.kopBaris3}
                        onChange={(e) =>
                          updateState((prev) => ({
                            ...prev,
                            settings: { ...prev.settings, kopBaris3: e.target.value },
                          }))
                        }
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        NPSN / Akreditasi / Website (Baris 4 Kop)
                      </label>
                      <input
                        type="text"
                        value={state.settings.kopBaris4}
                        onChange={(e) =>
                          updateState((prev) => ({
                            ...prev,
                            settings: { ...prev.settings, kopBaris4: e.target.value },
                          }))
                        }
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>

                  {/* Live Kop Preview */}
                  <div className="pt-3">
                    <p className="text-[11px] font-semibold text-slate-500 mb-2">
                      Pratinjau Kop Surat Dokumen Ujian
                    </p>
                    <div className="border border-slate-300 rounded-lg p-4 bg-slate-50 text-center">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-slate-700">
                        {state.settings.kopBaris1}
                      </p>
                      <p className="text-base font-extrabold uppercase text-slate-900 mt-0.5">
                        {state.settings.kopBaris2}
                      </p>
                      <p className="text-[11px] text-slate-600 mt-0.5">{state.settings.kopBaris3}</p>
                      {state.settings.kopBaris4 && (
                        <p className="text-[10px] text-slate-500">{state.settings.kopBaris4}</p>
                      )}
                      <div className="border-b-2 border-slate-900 mt-3" />
                      <div className="border-b border-slate-900 mt-0.5" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 2: DATA PESERTA UJIAN */}
          {activeSection === 'peserta_ujian' && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                    Data Peserta Ujian ({state.participants.length} Siswa)
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Kelola nomor peserta, NISN, pembagian ruang ujian, dan nomor meja. Anda dapat menyinkronkan langsung dari Buku Induk Siswa.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowSyncModal(true)}
                    className="px-3.5 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Sinkron Buku Induk
                  </button>
                  <button
                    type="button"
                    onClick={handleAutoDistributeRooms}
                    className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg flex items-center gap-1.5 cursor-pointer"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    Samakan Ruang per Rombel
                  </button>
                  <button
                    type="button"
                    onClick={openAddPeserta}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Tambah Peserta
                  </button>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-sm">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={pesertaSearch}
                      onChange={(e) => setPesertaSearch(e.target.value)}
                      placeholder="Cari nama, nomor peserta, NISN, atau kelas..."
                      className="w-full pl-8 pr-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <select
                    value={pesertaRoomFilter}
                    onChange={(e) => setPesertaRoomFilter(e.target.value)}
                    aria-label="Filter Ruang Peserta"
                    className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-slate-50"
                  >
                    <option value="all">Semua Ruang ({state.participants.length})</option>
                    {state.rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.kodeRuang} - {r.namaRuang}
                      </option>
                    ))}
                  </select>
                </div>

                {filteredParticipants.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-500 space-y-3">
                    <p>Tidak ada data peserta ujian yang cocok.</p>
                    <button
                      type="button"
                      onClick={openAddPeserta}
                      className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
                    >
                      Tambah Peserta Pertama
                    </button>
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                          <th className="p-3">No. Peserta</th>
                          <th className="p-3">NISN</th>
                          <th className="p-3">Nama Lengkap</th>
                          <th className="p-3">Kelas</th>
                          <th className="p-3">Ruang & Meja</th>
                          <th className="p-3 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredParticipants.map((p, idx) => {
                          const room = state.rooms.find((r) => r.id === p.ruangId);
                          return (
                            <tr key={p.id && p.id !== 'peserta-undefined' ? p.id : `peserta-row-${idx}`} className="hover:bg-slate-50">
                              <td className="p-3 font-mono tabular-nums font-bold text-slate-900">
                                {p.nomorPeserta}
                              </td>
                              <td className="p-3 font-mono tabular-nums text-slate-600">
                                {p.nisn}
                              </td>
                              <td className="p-3 font-semibold text-slate-900">
                                {p.namaLengkap}
                              </td>
                              <td className="p-3 text-slate-600">{p.kelas}</td>
                              <td className="p-3 font-mono tabular-nums text-slate-700">
                                {room?.kodeRuang || '-'} · Meja {String(p.nomorMeja).padStart(2, '0')}
                              </td>
                              <td className="p-3">
                                <div className="flex items-center justify-end gap-1">
                                  <button
                                    type="button"
                                    onClick={() => openEditPeserta(p)}
                                    className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-md cursor-pointer"
                                    title="Edit Peserta"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeletePeserta(p)}
                                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md cursor-pointer"
                                    title="Hapus Peserta"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SECTION 3: RUANG & PANITIA */}
          {activeSection === 'ruang_panitia' && (
            <div className="space-y-5">
              {/* Ruang Ujian */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      Ruang Ujian & Pengawas Ruang ({state.rooms.length} Ruang)
                    </h2>
                    <p className="text-xs text-slate-500">
                      Ruang ujian disamakan otomatis dengan kelas/rombel siswa di Buku Induk dan pengawas diambil dari Data Guru SIMS.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 self-start">
                    <button
                      type="button"
                      onClick={handleFullMasterSync}
                      className="px-3.5 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Samakan Ruang & Panitia Rombel
                    </button>
                    <button
                      type="button"
                      onClick={openAddRoom}
                      className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Tambah Ruang Ujian
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {state.rooms.map((r) => {
                    const countInRoom = state.participants.filter((p) => p.ruangId === r.id).length;
                    return (
                      <div
                        key={r.id}
                        className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/50"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-slate-900">
                              {r.kodeRuang} · {r.namaRuang}
                            </p>
                            <p className="text-xs text-slate-500">{r.lokasi}</p>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditRoom(r)}
                              className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-md cursor-pointer"
                              title="Edit Ruang"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteRoom(r)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md cursor-pointer"
                              title="Hapus Ruang"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="text-xs text-slate-700 grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/80">
                          <div>
                            <span className="text-slate-500 block text-[10px]">Terisi / Kapasitas</span>
                            <span className="font-mono tabular-nums font-bold">
                              {countInRoom} / {r.kapasitas} kursi ({r.kolomMeja} kolom)
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-500 block text-[10px]">Pengawas Ruang</span>
                            <span className="font-medium block truncate">1. {r.pengawas1}</span>
                            <span className="font-medium block truncate">2. {r.pengawas2}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Panitia & Pengawas Ujian */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      Susunan Panitia & Kartu Pengawas ({state.committee.length} Orang)
                    </h2>
                    <p className="text-xs text-slate-500">
                      Data ini digunakan langsung pada dokumen siap cetak Kartu Panitia / Pengawas.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowCommitteeModal(true)}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg flex items-center gap-1.5 cursor-pointer self-start"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    Tambah Panitia / Pengawas
                  </button>
                </div>

                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                        <th className="p-3">No. Kartu</th>
                        <th className="p-3">Nama Lengkap & NIP</th>
                        <th className="p-3">Jabatan Panitia</th>
                        <th className="p-3">Ruang Tugas</th>
                        <th className="p-3 text-right">Hapus</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {state.committee.map((m) => (
                        <tr key={m.id} className="hover:bg-slate-50">
                          <td className="p-3 font-mono tabular-nums font-bold">{m.noKartu}</td>
                          <td className="p-3">
                            <p className="font-semibold text-slate-900">{m.namaLengkap}</p>
                            <p className="text-[11px] text-slate-500 font-mono">NIP. {m.nip}</p>
                          </td>
                          <td className="p-3 font-medium text-slate-800">{m.jabatanPanitia}</td>
                          <td className="p-3 text-slate-600">{m.ruangTugas}</td>
                          <td className="p-3 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                updateState((prev) => ({
                                  ...prev,
                                  committee: prev.committee.filter((item) => item.id !== m.id),
                                }))
                              }
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md cursor-pointer"
                              title="Hapus Anggota Panitia"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 4-11: DOKUMEN SIAP CETAK */}
          {isPrintSection && (
            <AdmUjianPrintDocs
              section={activeSection}
              state={state}
              onUpdateBeritaAcara={(patch) =>
                updateState((prev) => ({
                  ...prev,
                  beritaAcara: { ...prev.beritaAcara, ...patch },
                }))
              }
              onUpdateAmplop={(patch) =>
                updateState((prev) => ({
                  ...prev,
                  amplopSoal: { ...prev.amplopSoal, ...patch },
                }))
              }
              onUpdateSchedules={(next) =>
                updateState((prev) => ({ ...prev, schedules: next }))
              }
              onUpdateTataTertibPeserta={(next) =>
                updateState((prev) => ({ ...prev, tataTertibPeserta: next }))
              }
              onUpdateTataTertibPengawas={(next) =>
                updateState((prev) => ({ ...prev, tataTertibPengawas: next }))
              }
            />
          )}
        </section>
      </div>

      {/* Modal: Tambah / Edit Peserta Ujian */}
      {showPesertaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSavePeserta}
            className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {editingPeserta ? 'Edit Data Peserta Ujian' : 'Tambah Peserta Ujian'}
              </h3>
              <button
                type="button"
                onClick={() => setShowPesertaModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nomor Peserta</label>
                <input
                  type="text"
                  required
                  value={pesertaForm.nomorPeserta}
                  onChange={(e) =>
                    setPesertaForm((p) => ({ ...p, nomorPeserta: e.target.value }))
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">NISN</label>
                <input
                  type="text"
                  value={pesertaForm.nisn}
                  onChange={(e) => setPesertaForm((p) => ({ ...p, nisn: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Nama Lengkap</label>
                <input
                  type="text"
                  required
                  value={pesertaForm.namaLengkap}
                  onChange={(e) =>
                    setPesertaForm((p) => ({ ...p, namaLengkap: e.target.value }))
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Kelas</label>
                <input
                  type="text"
                  value={pesertaForm.kelas}
                  onChange={(e) => setPesertaForm((p) => ({ ...p, kelas: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Jenis Kelamin</label>
                <select
                  value={pesertaForm.jenisKelamin}
                  onChange={(e) =>
                    setPesertaForm((p) => ({
                      ...p,
                      jenisKelamin: e.target.value as 'L' | 'P',
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="L">Laki-laki (L)</option>
                  <option value="P">Perempuan (P)</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Ruang Ujian</label>
                <select
                  value={pesertaForm.ruangId}
                  onChange={(e) => setPesertaForm((p) => ({ ...p, ruangId: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  {state.rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.kodeRuang} - {r.namaRuang}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nomor Meja</label>
                <input
                  type="number"
                  min={1}
                  value={pesertaForm.nomorMeja}
                  onChange={(e) =>
                    setPesertaForm((p) => ({ ...p, nomorMeja: Number(e.target.value) || 1 }))
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono tabular-nums"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowPesertaModal(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
              >
                Simpan Peserta
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Sinkron Buku Induk Siswa */}
      {showSyncModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Sinkron Peserta dari Buku Induk Siswa
              </h3>
              <button
                type="button"
                onClick={() => setShowSyncModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Pilih kelas dari data siswa aktif SIMS Nusantara ({currentUser.namaLengkap}) untuk otomatis mengisi daftar peserta, nomor peserta, dan nomor meja.
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Filter Kelas Buku Induk
              </label>
              <select
                value={syncKelasFilter}
                onChange={(e) => setSyncKelasFilter(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              >
                <option value="all">
                  Semua Siswa Aktif ({students.filter((s) => s.status === 'Aktif').length} Siswa)
                </option>
                {availableKelas.map((kls) => (
                  <option key={kls} value={kls}>
                    {kls} ({students.filter((s) => s.status === 'Aktif' && s.kelas === kls).length} Siswa)
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowSyncModal(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSyncFromStudents}
                className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
              >
                Sinkron Sekarang
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Tambah / Edit Ruang */}
      {showRoomModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSaveRoom}
            className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {editingRoom ? 'Edit Ruang Ujian' : 'Tambah Ruang Ujian'}
              </h3>
              <button
                type="button"
                onClick={() => setShowRoomModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Kode Ruang</label>
                <input
                  type="text"
                  required
                  value={roomForm.kodeRuang}
                  onChange={(e) => setRoomForm((p) => ({ ...p, kodeRuang: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nama Ruang</label>
                <input
                  type="text"
                  required
                  value={roomForm.namaRuang}
                  onChange={(e) => setRoomForm((p) => ({ ...p, namaRuang: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Lokasi Ruangan</label>
                <input
                  type="text"
                  value={roomForm.lokasi}
                  onChange={(e) => setRoomForm((p) => ({ ...p, lokasi: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Kapasitas Meja</label>
                <input
                  type="number"
                  min={1}
                  value={roomForm.kapasitas}
                  onChange={(e) =>
                    setRoomForm((p) => ({ ...p, kapasitas: Number(e.target.value) || 16 }))
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Kolom Denah</label>
                <select
                  value={roomForm.kolomMeja}
                  onChange={(e) =>
                    setRoomForm((p) => ({ ...p, kolomMeja: Number(e.target.value) || 4 }))
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  <option value={2}>2 Kolom</option>
                  <option value={3}>3 Kolom</option>
                  <option value={4}>4 Kolom</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Pengawas 1</label>
                <input
                  type="text"
                  value={roomForm.pengawas1}
                  onChange={(e) => setRoomForm((p) => ({ ...p, pengawas1: e.target.value }))}
                  placeholder="Nama Pengawas 1"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">NIP Pengawas 1</label>
                <input
                  type="text"
                  value={roomForm.nipPengawas1}
                  onChange={(e) => setRoomForm((p) => ({ ...p, nipPengawas1: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Pengawas 2</label>
                <input
                  type="text"
                  value={roomForm.pengawas2}
                  onChange={(e) => setRoomForm((p) => ({ ...p, pengawas2: e.target.value }))}
                  placeholder="Nama Pengawas 2"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">NIP Pengawas 2</label>
                <input
                  type="text"
                  value={roomForm.nipPengawas2}
                  onChange={(e) => setRoomForm((p) => ({ ...p, nipPengawas2: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowRoomModal(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
              >
                Simpan Ruang
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Tambah Panitia / Pengawas */}
      {showCommitteeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleAddCommittee}
            className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Tambah Anggota Panitia / Pengawas
              </h3>
              <button
                type="button"
                onClick={() => setShowCommitteeModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Ambil Cepat dari Data Guru SIMS
                </label>
                <select
                  defaultValue=""
                  onChange={(e) => {
                    const selected = teachers.find((t) => t.id === e.target.value);
                    if (selected) {
                      setCommitteeForm((p) => ({
                        ...p,
                        namaLengkap: formatTeacherDisplayName(selected),
                        nip: selected.nip,
                      }));
                    }
                  }}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50"
                >
                  <option value="">-- Pilih Guru dari Aplikasi (Opsional) --</option>
                  {teachers
                    .filter((t) => t.isActive)
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {formatTeacherDisplayName(t)} · {t.jabatan}
                      </option>
                    ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Nama Lengkap</label>
                  <input
                    type="text"
                    required
                    value={committeeForm.namaLengkap}
                    onChange={(e) =>
                      setCommitteeForm((p) => ({ ...p, namaLengkap: e.target.value }))
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">NIP</label>
                  <input
                    type="text"
                    value={committeeForm.nip}
                    onChange={(e) => setCommitteeForm((p) => ({ ...p, nip: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Jabatan Kepanitiaan
                  </label>
                  <input
                    type="text"
                    value={committeeForm.jabatanPanitia}
                    onChange={(e) =>
                      setCommitteeForm((p) => ({ ...p, jabatanPanitia: e.target.value }))
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Ruang Tugas</label>
                  <input
                    type="text"
                    value={committeeForm.ruangTugas}
                    onChange={(e) =>
                      setCommitteeForm((p) => ({ ...p, ruangTugas: e.target.value }))
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Uraian Tugas</label>
                <input
                  type="text"
                  value={committeeForm.tugas}
                  onChange={(e) => setCommitteeForm((p) => ({ ...p, tugas: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCommitteeModal(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
              >
                Simpan Anggota
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  confirmAction.variant === 'danger'
                    ? 'bg-rose-100 text-rose-600'
                    : 'bg-blue-100 text-blue-600'
                }`}
              >
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">{confirmAction.title}</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  {confirmAction.message}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 border border-slate-200 rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={confirmAction.onConfirm}
                className={`px-4 py-2 text-xs font-bold text-white rounded-lg cursor-pointer ${
                  confirmAction.variant === 'danger'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                {confirmAction.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
