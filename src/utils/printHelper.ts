import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';

/**
 * Universal Print & PDF Export Helper for SIMS Nusantara SD
 * Ensures both direct printing and binary .pdf file downloads work cleanly
 * across modals, full-page tables, and iframe preview environments.
 */

const sanitizeFilename = (title?: string): string => {
  const base = (title || 'Dokumen-Resmi-SIMS-SD').trim();
  return base.replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, '-');
};

export const executePrint = (docTitle?: string, printTargetSelector?: string) => {
  try {
    const originalTitle = document.title;
    const cleanTitle = docTitle || 'Dokumen-Resmi-SIMS-SD';
    document.title = `${cleanTitle} - SIMS SD`;

    // Play subtle audio chime to signal printer initiation
    playActionChime();

    // Check if an active modal dialog is present in the DOM
    const activeModal = document.querySelector('[data-print-modal="true"]') ||
      document.querySelector('.fixed.inset-0.z-50') ||
      (printTargetSelector ? document.querySelector(printTargetSelector) : null);

    if (activeModal) {
      document.body.classList.add('has-print-modal');
      activeModal.classList.add('modal-print-active');
    }

    // Display instant, non-blocking print feedback HUD
    showStatusNotice(cleanTitle, 'Mesin Pencetak Dijalankan', 'print');

    if (typeof window !== 'undefined') {
      window.focus();

      // Give React 300ms to paint DOM updates
      setTimeout(() => {
        try {
          // Attempt standard browser print
          window.print();
        } catch (printErr) {
          console.warn('Direct print restriction encountered:', printErr);
          // Try fallback hidden iframe print
          triggerIframePrintFallback(cleanTitle);
        } finally {
          // Restore body classes and title after print dialog closes
          setTimeout(() => {
            document.title = originalTitle;
            document.body.classList.remove('has-print-modal');
            if (activeModal) {
              activeModal.classList.remove('modal-print-active');
            }
          }, 3000);
        }
      }, 300);
    }
  } catch (err) {
    console.error('Execute print error:', err);
    showPrintFallbackNotice(docTitle);
  }
};

export const executeDownloadPdf = async (
  docTitle?: string,
  printTargetSelector?: string
): Promise<boolean> => {
  const cleanTitle = sanitizeFilename(docTitle);

  try {
    showStatusNotice(cleanTitle, 'Menyiapkan File PDF...', 'loading');

    // Resolve target DOM container (modal inner sheet first, then explicit selector, then main body)
    const modalWrapper =
      document.querySelector('[data-print-modal="true"]') ||
      document.querySelector('.fixed.inset-0.z-50');
    const modalSheet = modalWrapper?.firstElementChild as HTMLElement | null;

    const targetElement = (
      (printTargetSelector ? document.querySelector(printTargetSelector) : null) ||
      modalSheet ||
      document.querySelector('#main-content-body') ||
      document.querySelector('main') ||
      document.body
    ) as HTMLElement | null;

    if (!targetElement) {
      throw new Error('Konten dokumen untuk PDF tidak ditemukan.');
    }

    // Allow React state/modal mount transitions to settle before snapshot
    await new Promise(resolve => setTimeout(resolve, 180));

    const canvas = await html2canvas(targetElement, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
      windowWidth: 960,
      ignoreElements: (el) => {
        if (!(el instanceof HTMLElement)) return false;
        if (el.id === 'print-running-notice' || el.id === 'print-sandbox-notice') return true;
        if (el.classList.contains('no-print') || el.classList.contains('print-hidden')) return true;
        const tag = el.tagName.toLowerCase();
        if ((tag === 'header' || tag === 'aside' || tag === 'nav' || tag === 'footer') && el.classList.contains('no-print')) {
          return true;
        }
        return false;
      },
      onclone: (clonedDoc, clonedTarget) => {
        // Remove all no-print blocks inside the cloned target
        clonedTarget.querySelectorAll('.no-print, .print-hidden, button').forEach(el => {
          // Keep non-button text inside buttons if not no-print? In print CSS buttons are hidden,
          // except clickable student names which are text buttons in tables — convert plain text buttons to spans!
          if (el.tagName.toLowerCase() === 'button' && !el.closest('.no-print') && !el.classList.contains('no-print')) {
            const span = clonedDoc.createElement('span');
            span.className = el.className;
            span.innerHTML = el.innerHTML;
            el.replaceWith(span);
          } else {
            el.remove();
          }
        });

        // Reveal print-only elements (PrintKopSurat & print-only signature blocks)
        clonedTarget.querySelectorAll('.print\\:block, .print-only').forEach(el => {
          el.classList.remove('hidden');
          (el as HTMLElement).style.display = 'block';
        });
        clonedTarget.querySelectorAll('.print\\:grid').forEach(el => {
          el.classList.remove('hidden');
          (el as HTMLElement).style.display = 'grid';
        });

        // Expand scrollable/clipped containers so full multi-page content renders
        clonedTarget.style.width = '860px';
        clonedTarget.style.maxWidth = '860px';
        clonedTarget.style.height = 'auto';
        clonedTarget.style.maxHeight = 'none';
        clonedTarget.style.overflow = 'visible';
        clonedTarget.style.background = '#ffffff';
        clonedTarget.style.padding = '24px';
        clonedTarget.style.margin = '0';
        clonedTarget.style.border = 'none';
        clonedTarget.style.boxShadow = 'none';

        clonedTarget.querySelectorAll('.overflow-y-auto, .overflow-x-auto, .overflow-hidden').forEach(el => {
          const htmlEl = el as HTMLElement;
          htmlEl.style.overflow = 'visible';
          htmlEl.style.maxHeight = 'none';
          htmlEl.style.height = 'auto';
        });

        // Remove dark/backdrop decorations inside cloned sheet
        clonedDoc.body.style.background = '#ffffff';
      }
    });

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true
    });

    const pageWidth = pdf.internal.pageSize.getWidth(); // 210mm
    const pageHeight = pdf.internal.pageSize.getHeight(); // 297mm
    const margin = 10;
    const printableWidth = pageWidth - margin * 2;
    const printableHeight = pageHeight - margin * 2;

    const imgWidth = printableWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    // Slice the canvas into A4-sized chunks so multi-page documents stay crisp without clipping
    const pxPerMm = canvas.width / imgWidth;
    const sliceHeightPx = Math.floor(printableHeight * pxPerMm);

    let yOffsetPx = 0;
    let pageIndex = 0;

    while (yOffsetPx < canvas.height) {
      const currentSlicePx = Math.min(sliceHeightPx, canvas.height - yOffsetPx);
      const pageCanvas = document.createElement('canvas');
      pageCanvas.width = canvas.width;
      pageCanvas.height = currentSlicePx;

      const ctx = pageCanvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
        ctx.drawImage(
          canvas,
          0,
          yOffsetPx,
          canvas.width,
          currentSlicePx,
          0,
          0,
          canvas.width,
          currentSlicePx
        );
      }

      const pageImgData = pageCanvas.toDataURL('image/png', 0.95);
      const sliceHeightMm = currentSlicePx / pxPerMm;

      if (pageIndex > 0) {
        pdf.addPage();
      }
      pdf.addImage(pageImgData, 'PNG', margin, margin, imgWidth, sliceHeightMm, undefined, 'FAST');

      yOffsetPx += currentSlicePx;
      pageIndex++;

      // Guard against empty trailing pixel slices
      if (imgHeight <= printableHeight) break;
    }

    pdf.save(`${cleanTitle}.pdf`);
    playActionChime();
    showStatusNotice(`${cleanTitle}.pdf`, 'File PDF Berhasil Diunduh', 'pdf');
    return true;
  } catch (err) {
    console.error('Download PDF error:', err);
    showStatusNotice(cleanTitle, 'Gagal Membuat PDF — Gunakan Cetak -> Save as PDF', 'error');
    return false;
  }
};

/**
 * Subtle audio notification chime for print/PDF action
 */
function playActionChime() {
  try {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      const audioCtx = new AudioContextClass();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, audioCtx.currentTime); // C5
      osc.frequency.exponentialRampToValueAtTime(783.99, audioCtx.currentTime + 0.18); // G5
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.22);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.22);
    }
  } catch {
    // Autoplay policy fallback
  }
}

/**
 * Active Status HUD - Confirms print or PDF export command
 */
function showStatusNotice(docTitle: string, heading: string, mode: 'print' | 'pdf' | 'loading' | 'error') {
  const existing = document.getElementById('print-running-notice');
  if (existing) existing.remove();

  const notice = document.createElement('div');
  notice.id = 'print-running-notice';
  const borderClass = mode === 'error' ? 'border-rose-500/60' : mode === 'pdf' ? 'border-indigo-500/60' : 'border-emerald-500/50';
  const accentTextClass = mode === 'error' ? 'text-rose-400' : mode === 'pdf' ? 'text-indigo-400' : 'text-emerald-400';
  const badgeBgClass = mode === 'error' ? 'bg-rose-500/20 text-rose-400' : mode === 'pdf' ? 'bg-indigo-500/20 text-indigo-400' : 'bg-emerald-500/20 text-emerald-400';

  notice.className = `no-print fixed top-5 right-5 z-[100] bg-slate-900/95 text-white px-4 py-3 rounded-xl shadow-2xl border ${borderClass} flex items-center gap-3 backdrop-blur-md transition-all duration-300`;
  notice.innerHTML = `
    <div class="w-8 h-8 rounded-lg ${badgeBgClass} flex items-center justify-center shrink-0">
      <svg class="w-4 h-4 ${mode === 'loading' ? 'animate-spin' : 'animate-pulse'}" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        ${mode === 'pdf' || mode === 'loading'
          ? '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>'
          : '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"></path>'
        }
      </svg>
    </div>
    <div class="min-w-0 pr-2">
      <p class="font-bold text-xs ${accentTextClass} flex items-center gap-1.5">
        <span>${heading}</span>
      </p>
      <p class="text-slate-300 text-[11px] truncate max-w-[260px]">${docTitle}</p>
    </div>
    <button type="button" class="text-slate-400 hover:text-white text-xs px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 font-bold ml-1" onclick="this.parentElement.remove()">
      ✕
    </button>
  `;
  document.body.appendChild(notice);

  if (mode !== 'loading') {
    setTimeout(() => {
      if (notice.parentElement) {
        notice.style.opacity = '0';
        setTimeout(() => notice.remove(), 400);
      }
    }, 4500);
  }
}

/**
 * Fallback via invisible iframe when top-level window.print() is restricted
 */
function triggerIframePrintFallback(docTitle: string) {
  try {
    const existingFrame = document.getElementById('print-engine-iframe');
    if (existingFrame) existingFrame.remove();

    const iframe = document.createElement('iframe');
    iframe.id = 'print-engine-iframe';
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.style.visibility = 'hidden';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      // Clone all stylesheets
      const styles = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
        .map(el => el.outerHTML)
        .join('\n');

      // Get target modal or main content
      const targetEl = document.querySelector('[data-print-modal="true"]') ||
        document.querySelector('.fixed.inset-0.z-50') ||
        document.querySelector('#main-content-body') ||
        document.querySelector('main');

      const contentHtml = targetEl ? targetEl.outerHTML : document.body.innerHTML;

      doc.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>${docTitle}</title>
            ${styles}
            <style>
              body { background: white !important; color: black !important; padding: 12mm; }
              .no-print, header, aside, nav, button { display: none !important; }
            </style>
          </head>
          <body>
            ${contentHtml}
          </body>
        </html>
      `);
      doc.close();

      setTimeout(() => {
        try {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        } catch {
          showPrintFallbackNotice(docTitle);
        }
      }, 500);
    }
  } catch {
    showPrintFallbackNotice(docTitle);
  }
}

/**
 * Non-blocking visual indicator if browser sandbox restricts window.print()
 */
function showPrintFallbackNotice(docTitle?: string) {
  const existing = document.getElementById('print-sandbox-notice');
  if (existing) existing.remove();

  const notice = document.createElement('div');
  notice.id = 'print-sandbox-notice';
  notice.className = 'no-print fixed bottom-6 right-6 z-[100] bg-slate-900 text-white px-5 py-4 rounded-xl shadow-2xl border border-slate-700 text-xs flex items-center gap-3';
  notice.innerHTML = `
    <span class="inline-block w-3 h-3 rounded-full bg-emerald-400 shrink-0"></span>
    <div>
      <p class="font-bold text-white">Panduan Mesin Cetak / Print (${docTitle || 'Dokumen'}):</p>
      <p class="text-slate-300 text-[11px] mt-0.5">
        Tekan tombol keyboard <kbd class="px-1.5 py-0.5 bg-slate-800 border border-slate-600 rounded text-emerald-400 font-mono">Ctrl + P</kbd> (Windows) atau <kbd class="px-1.5 py-0.5 bg-slate-800 border border-slate-600 rounded text-emerald-400 font-mono">Cmd + P</kbd> (Mac) untuk langsung membuka dialog cetak.
      </p>
    </div>
    <button type="button" class="ml-2 px-2 py-1 text-slate-400 hover:text-white font-bold bg-slate-800 rounded" onclick="this.parentElement.remove()">✕</button>
  `;
  document.body.appendChild(notice);

  setTimeout(() => {
    if (notice.parentElement) {
      notice.remove();
    }
  }, 8000);
}
