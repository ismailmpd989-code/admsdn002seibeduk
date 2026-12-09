import React, { useState, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { ThemeConfig } from '../../types';
import { 
  Palette, 
  Upload, 
  Image as ImageIcon, 
  Download, 
  RotateCcw, 
  Check, 
  X, 
  Sliders, 
  Sparkles,
  Layers
} from 'lucide-react';

interface ThemeCustomizerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const PRESET_THEMES = [
  {
    id: 'emerald',
    name: 'Hijau Zamrud Edukasi (Kemendikbud)',
    color: '#059669',
    description: 'Warna resmi ramah anak jenjang Sekolah Dasar Kurikulum Merdeka'
  },
  {
    id: 'blue',
    name: 'Biru Bahari Kedinasan',
    color: '#2563eb',
    description: 'Klasik, resmi, tegas, dan berwibawa khas administrasi sekolah'
  },
  {
    id: 'purple',
    name: 'Ungu Royal Kreatif',
    color: '#7c3aed',
    description: 'Inspiratif dan modern untuk menumbuhkan kreativitas'
  },
  {
    id: 'crimson',
    name: 'Merah Putih Semangat',
    color: '#dc2626',
    description: 'Nasionalis, energik, dan mencerminkan semangat tunas bangsa'
  },
  {
    id: 'amber',
    name: 'Kuning Keemasan Cerdas',
    color: '#d97706',
    description: 'Hangat, optimis, dan memotivasi prestasi akademik'
  },
  {
    id: 'teal',
    name: 'Teal Pesisir & Maritim',
    color: '#0d9488',
    description: 'Segar dan mencerminkan identitas kepulauan nusantara'
  },
  {
    id: 'slate',
    name: 'Slate Elegan Minimalis',
    color: '#334155',
    description: 'Netral, monokromatik modern, dan fokus pada data statistik'
  }
];

export const ThemeCustomizerModal: React.FC<ThemeCustomizerModalProps> = ({ isOpen, onClose }) => {
  const { themeConfig, updateThemeConfig, resetThemeConfig } = useApp();

  const [activePreset, setActivePreset] = useState<string>(themeConfig.themePreset || 'emerald');
  const [customColor, setCustomColor] = useState<string>(themeConfig.primaryColor || '#059669');
  const [bgOpacity, setBgOpacity] = useState<number>(themeConfig.backgroundOpacity || 0.08);
  const [bgBlur, setBgBlur] = useState<number>(themeConfig.backgroundBlur || 0);
  const [previewBg, setPreviewBg] = useState<string>(themeConfig.backgroundImageUrl || '');
  const [cardStyle, setCardStyle] = useState<'clean' | 'soft' | 'elevated'>(themeConfig.cardStyle || 'clean');
  const [notification, setNotification] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const showToast = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3000);
  };

  const handleSelectPreset = (preset: typeof PRESET_THEMES[0]) => {
    setActivePreset(preset.id);
    setCustomColor(preset.color);
    updateThemeConfig({
      primaryColor: preset.color,
      themeName: preset.name,
      themePreset: preset.id as ThemeConfig['themePreset']
    });
    showToast(`Tema diterapkan: ${preset.name}`);
  };

  const handleCustomColorChange = (newColor: string) => {
    setCustomColor(newColor);
    setActivePreset('custom');
    updateThemeConfig({
      primaryColor: newColor,
      themeName: `Kustom (${newColor})`,
      themePreset: 'custom'
    });
  };

  // Upload Background Image from PC
  const handleBgImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Harap pilih file gambar (PNG, JPG, WebP).');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showToast('Ukuran gambar maksimal 5 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      setPreviewBg(result);
      updateThemeConfig({
        backgroundImageUrl: result
      });
      showToast('Background kustom dari PC berhasil dipasang!');
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveBg = () => {
    setPreviewBg('');
    updateThemeConfig({
      backgroundImageUrl: ''
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
    showToast('Background kustom telah dihapus.');
  };

  // Export Theme JSON to PC
  const handleExportTheme = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(themeConfig, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `tema_sims_sd_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showToast('File tema berhasil diunduh ke PC.');
  };

  // Import Theme JSON from PC
  const handleImportTheme = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed.primaryColor) {
          updateThemeConfig(parsed);
          setCustomColor(parsed.primaryColor);
          setActivePreset(parsed.themePreset || 'custom');
          setPreviewBg(parsed.backgroundImageUrl || '');
          setBgOpacity(parsed.backgroundOpacity ?? 0.08);
          setBgBlur(parsed.backgroundBlur ?? 0);
          showToast('Tema berhasil diimpor dari file JSON!');
        } else {
          showToast('Format file JSON tema tidak sesuai.');
        }
      } catch {
        showToast('Gagal membaca file JSON tema.');
      }
    };
    reader.readAsText(file);
  };

  const handleReset = () => {
    resetThemeConfig();
    setActivePreset('emerald');
    setCustomColor('#059669');
    setPreviewBg('');
    setBgOpacity(0.08);
    setBgBlur(0);
    setCardStyle('clean');
    showToast('Tema telah direset ke setelan standar.');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150 my-8">
        {/* Header */}
        <div 
          className="p-5 text-white flex items-center justify-between transition-colors duration-300"
          style={{ backgroundColor: customColor }}
        >
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-white/20 rounded-xl backdrop-blur-xs">
              <Palette className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Kustomisasi Warna & Tema Dashboard</h2>
              <p className="text-xs text-white/80">Pilih palet warna resmi atau upload tema & background dari PC</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-lg bg-black/10 hover:bg-black/20 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Toast Alert */}
        {notification && (
          <div className="bg-slate-900 text-white px-4 py-2 text-xs font-medium flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-emerald-400" /> {notification}
            </span>
          </div>
        )}

        {/* Content Body */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto text-xs text-slate-700">
          
          {/* Section 1: Preset Palettes */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <label className="font-bold text-slate-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" style={{ color: customColor }} />
                Pilihan Palet Warna Dashboard
              </label>
              <span className="text-[11px] text-slate-500 font-medium">Klik untuk terapkan langsung</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {PRESET_THEMES.map((theme) => {
                const isSelected = activePreset === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => handleSelectPreset(theme)}
                    className={`flex items-start gap-3 p-3 rounded-xl border text-left transition-all ${
                      isSelected 
                        ? 'border-slate-900 bg-slate-50 ring-2 ring-slate-900/10 shadow-xs' 
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/50'
                    }`}
                  >
                    <div 
                      className="w-8 h-8 rounded-lg shrink-0 shadow-xs flex items-center justify-center text-white"
                      style={{ backgroundColor: theme.color }}
                    >
                      {isSelected && <Check className="w-4 h-4 stroke-[3]" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-slate-900 text-xs truncate">{theme.name}</p>
                      <p className="text-[10px] text-slate-500 line-clamp-1 mt-0.5">{theme.description}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 2: Custom Hex Color Picker */}
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="font-bold text-slate-900 text-xs">Pilihan Warna Kustom (Hex / Color Picker)</p>
              <p className="text-[11px] text-slate-500">Pilih warna primer apa saja sesuai identitas atau branding sekolah</p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={customColor}
                onChange={(e) => handleCustomColorChange(e.target.value)}
                className="w-10 h-10 rounded-lg cursor-pointer border border-slate-300 p-0.5 bg-white"
              />
              <input
                type="text"
                value={customColor}
                onChange={(e) => handleCustomColorChange(e.target.value)}
                className="w-24 px-2.5 py-1.5 border border-slate-300 rounded-lg font-mono text-xs uppercase bg-white text-slate-800 font-bold"
                placeholder="#059669"
              />
            </div>
          </div>

          {/* Section 3: Upload Wallpaper Background from PC */}
          <div className="border border-slate-200 rounded-xl p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <label className="font-bold text-slate-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5" style={{ color: customColor }} />
                  Upload Tema Background dari Komputer / PC
                </label>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Unggah foto pemandangan sekolah, gedung kampus SD, ornamen batik, atau wallpaper pilihan
                </p>
              </div>

              {previewBg && (
                <button
                  type="button"
                  onClick={handleRemoveBg}
                  className="px-2.5 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-50 rounded-lg border border-rose-200 transition-colors"
                >
                  Hapus Wallpaper
                </button>
              )}
            </div>

            {/* Hidden file input */}
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleBgImageUpload} 
              accept="image/*" 
              className="hidden" 
            />

            {previewBg ? (
              <div className="space-y-3">
                <div className="relative h-28 rounded-xl overflow-hidden border border-slate-200 shadow-inner group">
                  <img 
                    src={previewBg} 
                    alt="Background Preview" 
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-1.5 bg-white text-slate-900 rounded-lg font-bold text-xs shadow-md hover:bg-slate-100"
                    >
                      Ganti Foto
                    </button>
                    <button
                      type="button"
                      onClick={handleRemoveBg}
                      className="px-3 py-1.5 bg-rose-600 text-white rounded-lg font-bold text-xs shadow-md hover:bg-rose-700"
                    >
                      Hapus
                    </button>
                  </div>
                </div>

                {/* Opacity and Blur Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <div>
                    <div className="flex justify-between font-medium text-[11px] text-slate-700 mb-1">
                      <span>Transparansi Background:</span>
                      <strong className="font-mono">{Math.round(bgOpacity * 100)}%</strong>
                    </div>
                    <input
                      type="range"
                      min="0.02"
                      max="0.30"
                      step="0.01"
                      value={bgOpacity}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        setBgOpacity(val);
                        updateThemeConfig({ backgroundOpacity: val });
                      }}
                      className="w-full accent-emerald-600"
                    />
                    <span className="text-[10px] text-slate-400 block mt-0.5">Disarankan 5% - 15% agar teks tetap jelas</span>
                  </div>

                  <div>
                    <div className="flex justify-between font-medium text-[11px] text-slate-700 mb-1">
                      <span>Efek Blur Background:</span>
                      <strong className="font-mono">{bgBlur}px</strong>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="8"
                      step="1"
                      value={bgBlur}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        setBgBlur(val);
                        updateThemeConfig({ backgroundBlur: val });
                      }}
                      className="w-full accent-emerald-600"
                    />
                    <span className="text-[10px] text-slate-400 block mt-0.5">Efek lembut pada latar dashboard</span>
                  </div>
                </div>
              </div>
            ) : (
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-300 hover:border-slate-400 rounded-xl p-6 text-center cursor-pointer bg-slate-50/50 hover:bg-slate-50 transition-colors"
              >
                <div className="w-10 h-10 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center mx-auto mb-2">
                  <Upload className="w-5 h-5" />
                </div>
                <p className="font-bold text-slate-800 text-xs">Pilih File Foto Wallpaper dari Komputer</p>
                <p className="text-[11px] text-slate-500 mt-1">Mendukung format PNG, JPG, WebP (Maksimal 5MB)</p>
              </div>
            )}
          </div>

          {/* Section 4: Export & Import Theme JSON File */}
          <div className="border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-slate-600" />
                  Bagikan & Simpan Konfigurasi Tema (.json)
                </p>
                <p className="text-[11px] text-slate-500">
                  Unduh tema pilihan Anda ke komputer atau upload tema yang dibagikan oleh staf lain
                </p>
              </div>
            </div>

            <input 
              type="file" 
              ref={jsonInputRef} 
              onChange={handleImportTheme} 
              accept=".json" 
              className="hidden" 
            />

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleExportTheme}
                className="px-3 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-1.5 shadow-2xs transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Download File Tema (.json) ke PC
              </button>

              <button
                type="button"
                onClick={() => jsonInputRef.current?.click()}
                className="px-3 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-1.5 shadow-2xs transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                Upload / Impor Tema (.json) dari PC
              </button>
            </div>
          </div>

        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleReset}
            className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 rounded-lg flex items-center gap-1.5 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Tema Standar
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-bold text-white rounded-lg shadow-xs hover:opacity-90 transition-opacity"
            style={{ backgroundColor: customColor }}
          >
            Selesai & Tutup
          </button>
        </div>

      </div>
    </div>
  );
};
