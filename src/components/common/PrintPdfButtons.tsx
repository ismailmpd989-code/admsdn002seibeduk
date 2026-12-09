import React, { useState } from 'react';
import { Printer, FileDown, Loader2 } from 'lucide-react';
import { executePrint, executeDownloadPdf } from '../../utils/printHelper';

interface PrintPdfButtonsProps {
  docTitle: string;
  printLabel?: string;
  pdfLabel?: string;
  printTargetSelector?: string;
  variant?: 'default' | 'primary' | 'icon';
  onPrepare?: () => void;
  prepareDelayMs?: number;
}

export const PrintPdfButtons: React.FC<PrintPdfButtonsProps> = ({
  docTitle,
  printLabel = 'Cetak',
  pdfLabel = 'Unduh PDF',
  printTargetSelector,
  variant = 'default',
  onPrepare,
  prepareDelayMs = 120
}) => {
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  const handlePrintClick = () => {
    if (onPrepare) {
      onPrepare();
      setTimeout(() => {
        executePrint(docTitle, printTargetSelector);
      }, prepareDelayMs);
    } else {
      executePrint(docTitle, printTargetSelector);
    }
  };

  const handlePdfClick = async () => {
    if (isGeneratingPdf) return;
    setIsGeneratingPdf(true);
    try {
      if (onPrepare) {
        onPrepare();
        await new Promise(resolve => setTimeout(resolve, prepareDelayMs));
      }
      await executeDownloadPdf(docTitle, printTargetSelector);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  if (variant === 'icon') {
    return (
      <div className="no-print inline-flex items-center gap-1">
        <button
          type="button"
          onClick={handlePrintClick}
          className="p-1.5 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
          title={`Cetak ${docTitle}`}
        >
          <Printer className="w-3.5 h-3.5 text-emerald-600" />
        </button>
        <button
          type="button"
          onClick={handlePdfClick}
          disabled={isGeneratingPdf}
          className="p-1.5 text-slate-600 hover:text-indigo-700 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
          title={`Unduh PDF ${docTitle}`}
        >
          {isGeneratingPdf ? (
            <Loader2 className="w-3.5 h-3.5 text-indigo-600 animate-spin" />
          ) : (
            <FileDown className="w-3.5 h-3.5 text-indigo-600" />
          )}
        </button>
      </div>
    );
  }

  const printBtnClass =
    variant === 'primary'
      ? 'px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg flex items-center gap-1.5 transition-all shadow-2xs hover:shadow-xs active:scale-95 cursor-pointer'
      : 'px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center gap-1.5 transition-all shadow-2xs hover:shadow-xs active:scale-95 cursor-pointer';

  const pdfBtnClass =
    variant === 'primary'
      ? 'px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg flex items-center gap-1.5 transition-all shadow-2xs hover:shadow-xs active:scale-95 cursor-pointer disabled:opacity-60'
      : 'px-3.5 py-2 text-xs font-semibold text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg flex items-center gap-1.5 transition-all shadow-2xs hover:shadow-xs active:scale-95 cursor-pointer disabled:opacity-60';

  return (
    <div className="no-print inline-flex items-center gap-1.5 flex-wrap">
      <button
        type="button"
        onClick={handlePrintClick}
        className={printBtnClass}
        title="Jalankan mesin pencetak / print dokumen"
      >
        <Printer className={`w-3.5 h-3.5 ${variant === 'primary' ? 'text-white' : 'text-emerald-600'}`} />
        <span>{printLabel}</span>
      </button>

      <button
        type="button"
        onClick={handlePdfClick}
        disabled={isGeneratingPdf}
        className={pdfBtnClass}
        title="Unduh dokumen langsung dalam format file PDF (.pdf)"
      >
        {isGeneratingPdf ? (
          <>
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>Menyiapkan PDF...</span>
          </>
        ) : (
          <>
            <FileDown className="w-3.5 h-3.5" />
            <span>{pdfLabel}</span>
          </>
        )}
      </button>
    </div>
  );
};
