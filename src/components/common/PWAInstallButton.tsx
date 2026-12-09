import React, { useMemo, useState } from 'react';
import {
  Download,
  Monitor,
  Smartphone,
  Share,
  MoreVertical,
  PlusSquare,
  ExternalLink,
  CheckCircle2,
  X,
  AppWindow,
} from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'navbar' | 'portal';
}

type GuideTab = 'pc' | 'android' | 'ios';

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'navbar' }) => {
  const { isInstallable, isInstalled, isIOS, platform, isInIframe, install } = usePWAInstall();
  const [showModal, setShowModal] = useState(false);

  const defaultTab: GuideTab = useMemo(() => {
    if (isIOS || platform === 'ios') return 'ios';
    if (platform === 'android') return 'android';
    return 'pc';
  }, [isIOS, platform]);

  const [activeGuideTab, setActiveGuideTab] = useState<GuideTab>(defaultTab);
  const [installFeedback, setInstallFeedback] = useState<string | null>(null);

  // Hide automatically if already running as installed standalone app
  if (isInstalled) {
    return null;
  }

  const handleOpenModal = () => {
    setActiveGuideTab(defaultTab);
    setInstallFeedback(null);
    setShowModal(true);
  };

  const handleTriggerInstall = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) {
        setInstallFeedback('Aplikasi SIMS SD berhasil diinstal ke perangkat Anda.');
        setTimeout(() => setShowModal(false), 1200);
        return;
      }
    }
    handleOpenModal();
  };

  const currentUrl = typeof window !== 'undefined' ? window.location.href : '/';

  return (
    <>
      {variant === 'portal' ? (
        <button
          type="button"
          onClick={handleTriggerInstall}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold shadow-md transition-all cursor-pointer shrink-0"
          title="Instal SIMS Nusantara SD di PC atau Handphone"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">
            {isInstallable ? 'Install Aplikasi (PC & HP)' : 'Install di PC & HP'}
          </span>
          <span className="sm:hidden">Install App</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleTriggerInstall}
          className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-2xs cursor-pointer shrink-0"
          title="Instal aplikasi SIMS Nusantara SD ke perangkat PC atau Handphone"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden md:inline">
            {isInstallable ? 'Install App' : 'Install PC/HP'}
          </span>
          <span className="md:hidden">Install</span>
        </button>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-4 backdrop-blur-xs text-slate-900">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-150">
            {/* Modal Header */}
            <div className="bg-linear-to-r from-emerald-700 to-emerald-600 px-6 py-4 text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                  <AppWindow className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold leading-tight">
                    Installer SIMS Nusantara SD (PC &amp; Handphone)
                  </h3>
                  <p className="text-[11px] text-emerald-100 mt-0.5">
                    Pasang sebagai aplikasi resmi di Desktop Windows/Mac, Android, &amp; iPhone
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-lg hover:bg-white/15 text-white/80 hover:text-white transition-colors cursor-pointer"
                aria-label="Tutup modal instalasi"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              {/* Native 1-click install banner when available */}
              {isInstallable && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs text-emerald-900">
                    <p className="font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      Perangkat Siap Instal Langsung (1 Klik)
                    </p>
                    <p className="text-[11px] text-emerald-700 mt-0.5">
                      Klik tombol di samping untuk memasang ikon aplikasi ke layar utama / desktop Anda.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleTriggerInstall}
                    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm shrink-0 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Install Sekarang</span>
                  </button>
                </div>
              )}

              {installFeedback && (
                <div className="p-3 rounded-xl bg-emerald-100 border border-emerald-300 text-emerald-900 text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>{installFeedback}</span>
                </div>
              )}

              {/* Iframe notice for preview environments */}
              {isInIframe && !isInstallable && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
                  <p className="text-xs font-bold text-amber-900">
                    Anda sedang membuka tampilan pratinjau (Preview Frame)
                  </p>
                  <p className="text-[11px] text-amber-800 leading-relaxed">
                    Browser (Chrome, Edge, Safari) hanya memunculkan tombol instalasi langsung jika aplikasi dibuka di tab penuh. Buka di tab baru lalu klik <strong>Install Aplikasi</strong>.
                  </p>
                  <a
                    href={currentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Buka di Tab Penuh untuk Install</span>
                  </a>
                </div>
              )}

              {/* Platform Switcher Tabs */}
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => setActiveGuideTab('pc')}
                  className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    activeGuideTab === 'pc'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>PC / Laptop</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveGuideTab('android')}
                  className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    activeGuideTab === 'android'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Android</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveGuideTab('ios')}
                  className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    activeGuideTab === 'ios'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <span>iPhone / iPad</span>
                </button>
              </div>

              {/* PC / Desktop Guide */}
              {activeGuideTab === 'pc' && (
                <div className="space-y-3 bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-700">
                  <p className="font-bold text-slate-900 flex items-center gap-2">
                    <Monitor className="w-4 h-4 text-emerald-600" />
                    Cara Instal di PC / Laptop (Windows, macOS, Linux)
                  </p>
                  <ol className="space-y-2.5 list-decimal list-inside leading-relaxed">
                    <li>
                      Buka aplikasi menggunakan <strong>Google Chrome</strong> atau <strong>Microsoft Edge</strong>.
                    </li>
                    <li>
                      Lihat sudut kanan atas kolom alamat (URL) — klik ikon{' '}
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-white border border-slate-300 rounded font-semibold text-slate-800">
                        <Download className="w-3 h-3 text-emerald-600" /> Install SIMS Nusantara SD
                      </span>.
                    </li>
                    <li>
                      Atau klik menu titik tiga <MoreVertical className="w-3.5 h-3.5 inline text-slate-600" /> di kanan atas browser &rarr; pilih{' '}
                      <strong>Simpan dan bagikan (Cast, save, and share)</strong> &rarr;{' '}
                      <strong>Instal halaman sebagai aplikasi</strong>.
                    </li>
                    <li>
                      Aplikasi akan otomatis muncul di <strong>Desktop &amp; Start Menu</strong> (Windows) atau <strong>Applications / Launchpad</strong> (Mac) dan terbuka di jendela mandiri tanpa bilah browser.
                    </li>
                  </ol>
                </div>
              )}

              {/* Android Guide */}
              {activeGuideTab === 'android' && (
                <div className="space-y-3 bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-700">
                  <p className="font-bold text-slate-900 flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-emerald-600" />
                    Cara Instal di Handphone Android
                  </p>
                  <ol className="space-y-2.5 list-decimal list-inside leading-relaxed">
                    <li>
                      Buka tautan aplikasi ini di browser <strong>Google Chrome</strong> (atau Microsoft Edge / Samsung Internet) pada HP Android.
                    </li>
                    <li>
                      Ketuk menu titik tiga{' '}
                      <span className="inline-flex items-center px-1.5 py-0.5 bg-white border border-slate-300 rounded font-semibold">
                        <MoreVertical className="w-3 h-3" />
                      </span>{' '}
                      di pojok kanan atas Chrome.
                    </li>
                    <li>
                      Pilih <strong>Instal aplikasi (Install app)</strong> atau <strong>Tambahkan ke layar utama (Add to Home screen)</strong>.
                    </li>
                    <li>
                      Ketuk <strong>Instal</strong>. Ikon <strong>SIMS SD</strong> akan terpasang di Home Screen dan App Drawer HP seperti aplikasi Android native.
                    </li>
                  </ol>
                </div>
              )}

              {/* iOS Safari Guide */}
              {activeGuideTab === 'ios' && (
                <div className="space-y-3 bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-700">
                  <p className="font-bold text-slate-900 flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-indigo-600" />
                    Cara Instal di iPhone / iPad (iOS Safari)
                  </p>
                  <ol className="space-y-2.5 list-decimal list-inside leading-relaxed">
                    <li>
                      Pastikan Anda membuka tautan aplikasi menggunakan browser <strong>Safari</strong> bawaan iPhone/iPad.
                    </li>
                    <li>
                      Ketuk tombol{' '}
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-white border border-slate-300 rounded font-semibold text-indigo-700">
                        <Share className="w-3 h-3" /> Bagikan (Share)
                      </span>{' '}
                      pada bilah bawah/atas Safari.
                    </li>
                    <li>
                      Gulir ke bawah lalu pilih{' '}
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-white border border-slate-300 rounded font-semibold text-slate-800">
                        <PlusSquare className="w-3 h-3 text-slate-700" /> Tambah ke Layar Utama (Add to Home Screen)
                      </span>.
                    </li>
                    <li>
                      Ketuk <strong>Tambah (Add)</strong> di pojok kanan atas. Ikon <strong>SIMS SD</strong> siap dijalankan layar penuh dari Home Screen iPhone/iPad.
                    </li>
                  </ol>
                </div>
              )}

              {/* Capabilities Footer */}
              <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] text-slate-600">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Tampilan Penuh (Standalone)</span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Dukungan Cache Mode Offline</span>
                </div>
              </div>
            </div>

            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
