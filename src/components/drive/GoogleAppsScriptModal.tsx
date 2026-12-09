import React, { useState } from 'react';
import {
  FileCode2,
  Copy,
  Check,
  Download,
  CloudUpload,
  CloudDownload,
  Link2,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  RefreshCw,
  X,
  FileSpreadsheet,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  GOOGLE_APPS_SCRIPT_CODE_GS,
  getSavedAppsScriptUrl,
  saveAppsScriptUrl,
  pingAppsScriptWebApp,
  pushSimsDataToAppsScript,
  pullSimsDataFromAppsScript,
} from '../../services/googleAppsScriptTemplate';
import { SimsSharedSnapshotData } from '../../services/stateSyncService';

interface GoogleAppsScriptModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GoogleAppsScriptModal: React.FC<GoogleAppsScriptModalProps> = ({
  isOpen,
  onClose,
}) => {
  const {
    currentUser,
    schoolProfile,
    getFullBackupSnapshot,
    restoreFullBackupSnapshot,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'code' | 'sync'>('code');
  const [copied, setCopied] = useState(false);
  const [webAppUrl, setWebAppUrl] = useState<string>(() => getSavedAppsScriptUrl());
  const [isBusy, setIsBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [linkedSheetUrl, setLinkedSheetUrl] = useState<string | null>(null);
  const [linkedFolderUrl, setLinkedFolderUrl] = useState<string | null>(null);
  const [pendingPullData, setPendingPullData] = useState<{
    updatedAt?: number;
    exportedBy?: string;
    data: Partial<SimsSharedSnapshotData>;
  } | null>(null);

  if (!isOpen) return null;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(GOOGLE_APPS_SCRIPT_CODE_GS);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setErrorMsg('Gagal menyalin otomatis. Silakan gunakan tombol Unduh Code.gs.');
    }
  };

  const handleDownloadCodeGs = () => {
    const blob = new Blob([GOOGLE_APPS_SCRIPT_CODE_GS], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Code.gs';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleUrlChange = (val: string) => {
    setWebAppUrl(val);
    saveAppsScriptUrl(val);
    setErrorMsg(null);
  };

  const handleTestConnection = async () => {
    setIsBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await pingAppsScriptWebApp(webAppUrl);
      if (res.spreadsheetUrl) setLinkedSheetUrl(res.spreadsheetUrl);
      if (res.folderUrl) setLinkedFolderUrl(res.folderUrl);
      setStatusMsg('Koneksi ke Web App Google Apps Script berhasil dan siap digunakan.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menghubungi Web App Apps Script.');
    } finally {
      setIsBusy(false);
    }
  };

  const handlePushToAppsScript = async () => {
    setIsBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const snapshot = getFullBackupSnapshot();
      const res = await pushSimsDataToAppsScript(
        webAppUrl,
        snapshot,
        currentUser.namaLengkap
      );
      if (res.spreadsheetUrl) setLinkedSheetUrl(res.spreadsheetUrl);
      if (res.folderUrl) setLinkedFolderUrl(res.folderUrl);
      setStatusMsg(
        `Data ${schoolProfile.namaSekolah} berhasil dikirim ke Google Sheets & Google Drive via Apps Script.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengirim data ke Apps Script.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleFetchFromAppsScript = async () => {
    setIsBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await pullSimsDataFromAppsScript(webAppUrl);
      if (!res.exists || !res.data) {
        setErrorMsg('Belum ada data backup SIMS tersimpan di Google Apps Script tersebut.');
        return;
      }
      setPendingPullData({
        updatedAt: res.updatedAt,
        exportedBy: res.exportedBy,
        data: res.data,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengambil data dari Apps Script.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleConfirmRestorePull = async () => {
    if (!pendingPullData) return;
    setIsBusy(true);
    try {
      await restoreFullBackupSnapshot(pendingPullData.data);
      setPendingPullData(null);
      setStatusMsg('Seluruh data aplikasi berhasil dipulihkan dari Google Apps Script.');
    } catch {
      setErrorMsg('Gagal memulihkan data dari snapshot Apps Script.');
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-4 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center shrink-0">
              <FileCode2 className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold">
                Google Apps Script (Code.gs) &amp; Google Sheets Sync
              </h3>
              <p className="text-[11px] text-slate-300">
                Konektor resmi untuk menyimpan seluruh data SIMS ke Google Sheet &amp; Google Drive via Apps Script
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 pt-3 pb-2 bg-slate-50 border-b border-slate-200 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('code')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
              activeTab === 'code'
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            <FileCode2 className="w-3.5 h-3.5" />
            <span>Kode Code.gs Siap Pakai</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('sync')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
              activeTab === 'sync'
                ? 'bg-emerald-600 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Hubungkan &amp; Sinkronkan Web App</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {statusMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{statusMsg}</span>
              </div>
              <button type="button" onClick={() => setStatusMsg(null)} className="text-emerald-700">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{errorMsg}</span>
              </div>
              <button type="button" onClick={() => setErrorMsg(null)} className="text-rose-700">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {activeTab === 'code' ? (
            <div className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-xs text-blue-900 space-y-2">
                <p className="font-bold">Cara Memasang Code.gs di Google Apps Script:</p>
                <ol className="list-decimal list-inside space-y-1 text-[11px] leading-relaxed">
                  <li>
                    Buka{' '}
                    <a
                      href="https://script.google.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline font-bold inline-flex items-center gap-0.5"
                    >
                      script.google.com <ExternalLink className="w-3 h-3" />
                    </a>{' '}
                    lalu klik <strong>Project baru (New project)</strong> (atau buka Google Sheet &rarr; <strong>Ekstensi &rarr; Apps Script</strong>).
                  </li>
                  <li>
                    Klik <strong>Salin Code.gs</strong> di bawah ini dan tempelkan menggantikan seluruh isi file <code>Code.gs</code>, lalu simpan (<strong>Ctrl+S</strong>).
                  </li>
                  <li>
                    Klik <strong>Terapkan (Deploy) &rarr; Deployment baru &rarr; Web app</strong>. Atur <em>Execute as</em>: <strong>Me</strong> dan <em>Who has access</em>: <strong>Anyone</strong>.
                  </li>
                  <li>
                    Salin URL Web App (berakhiran <code>/exec</code>), lalu buka tab <strong>Hubungkan &amp; Sinkronkan Web App</strong> di atas.
                  </li>
                </ol>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-700 font-mono">
                  File: Code.gs ({GOOGLE_APPS_SCRIPT_CODE_GS.split('\n').length} baris)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Tersalin!' : 'Salin Code.gs'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadCodeGs}
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Unduh Code.gs</span>
                  </button>
                </div>
              </div>

              <pre className="bg-slate-950 text-emerald-100 rounded-xl p-4 text-[11px] font-mono overflow-x-auto max-h-[44vh] leading-relaxed border border-slate-800">
                {GOOGLE_APPS_SCRIPT_CODE_GS}
              </pre>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                <label className="block text-xs font-bold text-slate-800">
                  URL Web App Google Apps Script (/exec)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    value={webAppUrl}
                    onChange={(e) => handleUrlChange(e.target.value)}
                    placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                    className="flex-1 px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleTestConnection()}
                    className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    {isBusy ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Link2 className="w-3.5 h-3.5" />}
                    <span>Tes Koneksi</span>
                  </button>
                </div>
                <p className="text-[11px] text-slate-500">
                  Skrip akan otomatis membuat/memperbarui Google Spreadsheet <strong>Database SIMS Nusantara SD</strong> (tab Profil, Siswa, Guru, Presensi, Surat, Kegiatan, Nilai, &amp; Peserta Ujian) serta cadangan JSON di Google Drive.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handlePushToAppsScript()}
                  className="p-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-left transition-colors cursor-pointer disabled:opacity-50 space-y-1 shadow-xs"
                >
                  <div className="flex items-center gap-2 text-xs font-bold">
                    <CloudUpload className="w-4 h-4 shrink-0" />
                    <span>Kirim Data SIMS ke Google Sheet &amp; Drive</span>
                  </div>
                  <p className="text-[11px] text-emerald-100">
                    Menyinkronkan seluruh data terbaru ke Spreadsheet dan folder Backup Drive Anda.
                  </p>
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleFetchFromAppsScript()}
                  className="p-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-left transition-colors cursor-pointer disabled:opacity-50 space-y-1 shadow-xs"
                >
                  <div className="flex items-center gap-2 text-xs font-bold">
                    <CloudDownload className="w-4 h-4 shrink-0" />
                    <span>Pulihkan Data dari Apps Script</span>
                  </div>
                  <p className="text-[11px] text-blue-100">
                    Mengambil snapshot terbaru dari Google Drive melalui Web App Apps Script.
                  </p>
                </button>
              </div>

              {(linkedSheetUrl || linkedFolderUrl) && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center gap-3">
                  {linkedSheetUrl && (
                    <a
                      href={linkedSheetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-emerald-300 text-emerald-800 text-xs font-bold hover:bg-emerald-100"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Buka Google Spreadsheet</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {linkedFolderUrl && (
                    <a
                      href={linkedFolderUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-blue-300 text-blue-800 text-xs font-bold hover:bg-blue-50"
                    >
                      <span>Buka Folder Backup Drive</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              )}

              {pendingPullData && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div className="text-xs text-amber-900">
                      <p className="font-bold">Konfirmasi Pemulihan Data dari Apps Script</p>
                      <p className="mt-1">
                        Ditemukan snapshot oleh <strong>{pendingPullData.exportedBy || 'Operator'}</strong>
                        {pendingPullData.updatedAt
                          ? ` (${new Date(pendingPullData.updatedAt).toLocaleString('id-ID')})`
                          : ''}. Pulihkan data aplikasi sekarang?
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setPendingPullData(null)}
                      className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 text-xs font-semibold cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleConfirmRestorePull()}
                      className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                    >
                      Ya, Pulihkan Data
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
