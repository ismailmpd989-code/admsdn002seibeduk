import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { NotificationItem, UserRole } from '../../types';
import { 
  Bell, 
  X, 
  CheckCheck, 
  Volume2, 
  VolumeX, 
  Send, 
  Sparkles, 
  Clock, 
  CalendarCheck, 
  Mail, 
  ClipboardList, 
  Award, 
  Info 
} from 'lucide-react';

interface NotificationCenterProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({ isOpen, onClose }) => {
  const { 
    notifications, 
    unreadNotificationsCount, 
    markNotificationAsRead, 
    markAllNotificationsAsRead, 
    sendBroadcastNotification, 
    soundEnabled, 
    toggleSound, 
    triggerAudioChime, 
    currentUser,
    setActiveTab 
  } = useApp();

  const [activeFilter, setActiveFilter] = useState<'all' | 'absensi' | 'surat' | 'piket' | 'akademik'>('all');
  const [showBroadcastForm, setShowBroadcastForm] = useState(false);

  // Broadcast form state
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastMessage, setBroadcastMessage] = useState('');
  const [broadcastCategory, setBroadcastCategory] = useState<NotificationItem['kategori']>('pengumuman');
  const [broadcastTarget, setBroadcastTarget] = useState<UserRole | 'all'>('all');

  if (!isOpen) return null;

  const filteredNotifications = notifications.filter(n => {
    return activeFilter === 'all' || n.kategori === activeFilter;
  });

  const getCategoryIcon = (kat: NotificationItem['kategori']) => {
    switch(kat) {
      case 'absensi': return <CalendarCheck className="w-4 h-4 text-emerald-600" />;
      case 'surat': return <Mail className="w-4 h-4 text-indigo-600" />;
      case 'piket': return <ClipboardList className="w-4 h-4 text-amber-600" />;
      case 'akademik': return <Award className="w-4 h-4 text-rose-600" />;
      default: return <Info className="w-4 h-4 text-slate-600" />;
    }
  };

  const handleSendBroadcast = (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastTitle || !broadcastMessage) return;
    sendBroadcastNotification(broadcastTitle, broadcastMessage, broadcastCategory, broadcastTarget);
    setShowBroadcastForm(false);
    setBroadcastTitle('');
    setBroadcastMessage('');
  };

  const handleSimulateRealtimeEvent = () => {
    const randomEvents = [
      {
        judul: 'Peringatan Absensi Real-Time',
        pesan: 'Siswa Bagus Tri Handoko (X MIPA 2) belum hadir hingga jam 07.15 WIB. Sistem mengirim alert ke Guru BK.',
        kategori: 'absensi' as const
      },
      {
        judul: 'Disposisi Surat Dinas Baru',
        pesan: 'Surat Masuk dari Kemenag Perihal Bantuan Sarana Laboratorium 2026 telah masuk buku agenda.',
        kategori: 'surat' as const
      },
      {
        judul: 'Insiden Piket Harian',
        pesan: 'Pemeriksaan ketertiban gerbang selesai. Seluruh 6 rombel kelas X melaksanakan literasi pagi.',
        kategori: 'piket' as const
      },
      {
        judul: 'Evaluasi Nilai Tengah Semester',
        pesan: 'Data nilai Fisika Kelas XII telah lengkap diinput guru pengampu. Siap cetak lembar kemajuan belajar.',
        kategori: 'akademik' as const
      }
    ];

    const pick = randomEvents[Math.floor(Math.random() * randomEvents.length)];
    sendBroadcastNotification(pick.judul, pick.pesan, pick.kategori, 'all');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/40 backdrop-blur-xs">
      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white border-l border-slate-200 shadow-2xl flex flex-col">
          {/* Header */}
          <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Notifikasi Real-Time Staf</h3>
                <p className="text-[11px] text-slate-500">
                  {unreadNotificationsCount} pesan belum dibaca
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={toggleSound}
                title={soundEnabled ? 'Suara Notifikasi Aktif' : 'Suara Notifikasi Hening'}
                className="p-1.5 text-slate-500 hover:text-slate-800 rounded"
              >
                {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-600" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
              </button>
              <button
                onClick={onClose}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Quick Simulation & Mark All Bar */}
          <div className="p-3 bg-white border-b border-slate-100 flex items-center justify-between text-xs gap-2">
            <button
              onClick={handleSimulateRealtimeEvent}
              className="px-2.5 py-1 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-medium flex items-center gap-1 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" /> Simulasikan Alert Web
            </button>

            {unreadNotificationsCount > 0 && (
              <button
                onClick={markAllNotificationsAsRead}
                className="text-slate-500 hover:text-slate-800 flex items-center gap-1 font-medium"
              >
                <CheckCheck className="w-3.5 h-3.5" /> Tandai Semua Dibaca
              </button>
            )}
          </div>

          {/* Category Filter Chips */}
          <div className="px-3 py-2 bg-slate-50 border-b border-slate-100 flex items-center gap-1 text-[11px] overflow-x-auto">
            {(['all', 'absensi', 'surat', 'piket', 'akademik'] as const).map(cat => (
              <button
                key={cat}
                onClick={() => setActiveFilter(cat)}
                className={`px-2.5 py-1 rounded-md capitalize whitespace-nowrap transition-colors ${
                  activeFilter === cat 
                    ? 'bg-slate-900 text-white font-medium' 
                    : 'text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat === 'all' ? 'Semua' : cat}
              </button>
            ))}
          </div>

          {/* Notifications List */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 p-2">
            {filteredNotifications.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs">
                Tidak ada notifikasi aktif pada kategori ini.
              </div>
            ) : (
              filteredNotifications.map(n => (
                <div
                  key={n.id}
                  onClick={() => {
                    markNotificationAsRead(n.id);
                    if (n.tautanModul) {
                      setActiveTab(n.tautanModul);
                      onClose();
                    }
                  }}
                  className={`p-3.5 rounded-lg transition-colors cursor-pointer ${
                    !n.dibaca ? 'bg-emerald-50/40 border border-emerald-100' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 p-1.5 rounded-md bg-white border border-slate-200 shrink-0">
                      {getCategoryIcon(n.kategori)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <h4 className={`text-xs font-semibold truncate ${!n.dibaca ? 'text-slate-900 font-bold' : 'text-slate-700'}`}>
                          {n.judul}
                        </h4>
                        {!n.dibaca && (
                          <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0"></span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        {n.pesan}
                      </p>
                      <div className="flex items-center gap-2 mt-2 text-[10px] text-slate-400 font-mono">
                        <Clock className="w-3 h-3" />
                        <span>{n.timestamp}</span>
                        {n.targetRole && <span>· Target: {n.targetRole}</span>}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Broadcast bar for Super Admin / Guru */}
          {(currentUser.role === 'super_admin' || currentUser.role === 'guru') && (
            <div className="p-3 border-t border-slate-200 bg-slate-50">
              {!showBroadcastForm ? (
                <button
                  onClick={() => setShowBroadcastForm(true)}
                  className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 shadow-xs"
                >
                  <Send className="w-3.5 h-3.5" />
                  Kirim Broadcast Alert ke Seluruh Staf
                </button>
              ) : (
                <form onSubmit={handleSendBroadcast} className="space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">Kirim Pesan Notifikasi Real-Time</span>
                    <button type="button" onClick={() => setShowBroadcastForm(false)} className="text-slate-400">✕</button>
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="Judul pemberitahuan..."
                    value={broadcastTitle}
                    onChange={e => setBroadcastTitle(e.target.value)}
                    className="w-full px-2.5 py-1.5 border rounded-lg bg-white"
                  />
                  <textarea
                    rows={2}
                    required
                    placeholder="Isi pesan notifikasi staf..."
                    value={broadcastMessage}
                    onChange={e => setBroadcastMessage(e.target.value)}
                    className="w-full px-2.5 py-1.5 border rounded-lg bg-white"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={broadcastCategory}
                      onChange={e => setBroadcastCategory(e.target.value as NotificationItem['kategori'])}
                      className="px-2 py-1 border rounded bg-white text-[11px]"
                    >
                      <option value="pengumuman">Pengumuman Umum</option>
                      <option value="absensi">Absensi Siswa</option>
                      <option value="surat">Persuratan</option>
                      <option value="piket">Piket Harian</option>
                      <option value="akademik">Akademik</option>
                    </select>
                    <select
                      value={broadcastTarget}
                      onChange={e => setBroadcastTarget(e.target.value as UserRole | 'all')}
                      className="px-2 py-1 border rounded bg-white text-[11px]"
                    >
                      <option value="all">Semua Pengguna</option>
                      <option value="guru">Hanya Guru</option>
                      <option value="orang_tua">Hanya Orang Tua</option>
                      <option value="siswa">Hanya Siswa</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-medium"
                  >
                    Kirim & Bunyikan Chime
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
