import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';
import { DashboardOverview } from './components/dashboard/DashboardOverview';
import { BukuIndukSiswa } from './components/students/BukuIndukSiswa';
import { DataGuru } from './components/teachers/DataGuru';
import { AbsenHarian } from './components/attendance/AbsenHarian';
import { JurnalPiket } from './components/picket/JurnalPiket';
import { Persuratan } from './components/letters/Persuratan';
import { AgendaKegiatan } from './components/agenda/AgendaKegiatan';
import { DokumentasiMedsos } from './components/documentation/DokumentasiMedsos';
import { PemantauanAkademik } from './components/academic/PemantauanAkademik';
import { ProfilSekolah } from './components/school/ProfilSekolah';
import { ManajemenPengguna } from './components/users/ManajemenPengguna';
import { PerangkatAjar } from './components/curriculum/PerangkatAjar';
import { AdmUjian } from './components/exam/AdmUjian';
import { GoogleDriveManager } from './components/drive/GoogleDriveManager';
import { ThemeCustomizerModal } from './components/theme/ThemeCustomizerModal';
import { NotificationCenter } from './components/notifications/NotificationCenter';
import { LoginPortal } from './components/auth/LoginPortal';
import { OfflineIndicator } from './components/common/OfflineIndicator';
import { canAccessTab, getDefaultTabForUser } from './utils/accessControl';

const MainLayout: React.FC = () => {
  const { activeTab, schoolProfile, themeConfig, isLoggedIn, currentUser } = useApp();
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [isThemeModalOpen, setIsThemeModalOpen] = useState(false);

  if (!isLoggedIn) {
    return (
      <>
        <LoginPortal />
        <OfflineIndicator />
      </>
    );
  }

  const effectiveTab = canAccessTab(currentUser, activeTab)
    ? activeTab
    : getDefaultTabForUser(currentUser);

  const renderActiveModule = () => {
    switch (effectiveTab) {
      case 'dashboard':
        return <DashboardOverview />;
      case 'buku_induk':
        return <BukuIndukSiswa />;
      case 'perangkat_ajar':
        return <PerangkatAjar />;
      case 'adm_ujian':
        return <AdmUjian />;
      case 'guru':
        return <DataGuru />;
      case 'absen':
        return <AbsenHarian />;
      case 'piket':
        return <JurnalPiket />;
      case 'surat':
        return <Persuratan />;
      case 'agenda':
        return <AgendaKegiatan />;
      case 'dokumentasi':
        return <DokumentasiMedsos />;
      case 'google_drive':
        return <GoogleDriveManager />;
      case 'akademik':
        return <PemantauanAkademik />;
      case 'sekolah':
        return <ProfilSekolah />;
      case 'pengguna':
        return <ManajemenPengguna />;
      default:
        return currentUser.role === 'guru' ? <AbsenHarian /> : <DashboardOverview />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col text-slate-900 relative">
      {/* Dynamic Custom Wallpaper Uploaded from PC */}
      {themeConfig.backgroundImageUrl && (
        <div 
          className="no-print fixed inset-0 pointer-events-none z-0 bg-cover bg-center transition-all duration-500"
          style={{
            backgroundImage: `url(${themeConfig.backgroundImageUrl})`,
            opacity: themeConfig.backgroundOpacity,
            filter: themeConfig.backgroundBlur ? `blur(${themeConfig.backgroundBlur}px)` : 'none'
          }}
        />
      )}

      <div className="relative z-10 flex flex-col min-h-screen">
        <Navbar 
          onOpenNotifications={() => setIsNotificationOpen(true)} 
          onOpenThemeModal={() => setIsThemeModalOpen(true)}
        />

        <div className="flex-1 flex overflow-hidden">
          <Sidebar onOpenThemeModal={() => setIsThemeModalOpen(true)} />

          <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8" id="main-app-content">
            <div className="max-w-7xl mx-auto" id="main-content-body">
              {renderActiveModule()}
            </div>

            <footer className="no-print mt-12 pt-6 pb-4 border-t border-slate-200 text-center text-xs text-slate-500">
              <p>
                SIMS Nusantara · {schoolProfile.namaSekolah} · NPSN {schoolProfile.npsn} · Jenjang {schoolProfile.jenjang}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Sistem Administrasi Sekolah Dasar Terpadu · Buku Induk Kelas 1-6, Smart AI Perangkat Ajar (RPM, STS, SAS, US), Presensi & Persuratan
              </p>
            </footer>
          </main>
        </div>

        <NotificationCenter 
          isOpen={isNotificationOpen} 
          onClose={() => setIsNotificationOpen(false)} 
        />

        <ThemeCustomizerModal
          isOpen={isThemeModalOpen}
          onClose={() => setIsThemeModalOpen(false)}
        />
      </div>
      <OfflineIndicator />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainLayout />
    </AppProvider>
  );
}
