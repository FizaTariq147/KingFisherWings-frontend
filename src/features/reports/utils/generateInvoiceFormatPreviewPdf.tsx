import { createRoot, type Root } from 'react-dom/client';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import type { InvoiceFormatPreview } from '../types/invoiceFormatPreview.types';
import { InvoiceFormatLayoutByKind } from '../components/ReportCatalog/invoiceLayouts';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';
import { shouldAppendCustomerTermsPage } from './shouldAppendCustomerTermsPage';
import { appendOfficialCustomerTermsPdf } from './appendOfficialCustomerTermsPdf';
import { resolveCustomerTermsKind } from './resolveCustomerTermsKind';
import {
  SHARED_LAYOUT_CHROME,
  type SharedLayoutChrome,
} from './applySharedLayoutChrome';
import { resolveReportOrgChrome } from './resolveReportOrgChrome';
import { sanitizeHtml2CanvasClone } from './html2canvasSafeColors';
import { resolveReportPaperGeometry } from './reportPaperGeometry';
import { resolveAnyFormatUiLayout } from '../data/resolveAnyFormatUiLayout';
import { fetchOrganizationLogoBytes } from '@/features/organization/utils/embedOrganizationPdfLogo';
import {
  resolveCommercialPdfLogoUrl,
} from '../constants/reportBranding.constants';

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Convert image bytes to a data URL so html2canvas never drops cross-origin logos. */
function bytesToImageDataUrl(bytes: ArrayBuffer): string | null {
  try {
    const u8 = new Uint8Array(bytes);
    let mime = 'image/png';
    if (u8.length >= 3 && u8[0] === 0xff && u8[1] === 0xd8 && u8[2] === 0xff) {
      mime = 'image/jpeg';
    } else if (
      u8.length >= 12 &&
      u8[0] === 0x52 &&
      u8[1] === 0x49 &&
      u8[2] === 0x46 &&
      u8[3] === 0x46
    ) {
      mime = 'image/webp';
    }
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < u8.length; i += chunk) {
      binary += String.fromCharCode(...u8.subarray(i, i + chunk));
    }
    return `data:${mime};base64,${btoa(binary)}`;
  } catch {
    return null;
  }
}

async function resolveCaptureLogoDataUrl(preferred?: string | null): Promise<string | undefined> {
  const preferredTrim = String(preferred ?? '').trim();
  if (/^data:image\//i.test(preferredTrim)) return preferredTrim;

  const orgBytes = await fetchOrganizationLogoBytes(preferredTrim || null);
  if (orgBytes) {
    const dataUrl = bytesToImageDataUrl(orgBytes);
    if (dataUrl) return dataUrl;
  }

  const bundled = resolveCommercialPdfLogoUrl();
  if (!bundled) return preferredTrim || undefined;
  if (/^data:image\//i.test(bundled)) return bundled;
  try {
    const res = await fetch(bundled, { credentials: 'same-origin', mode: 'same-origin' });
    if (!res.ok) return bundled;
    const bytes = await res.arrayBuffer();
    return bytesToImageDataUrl(bytes) || bundled;
  } catch {
    return bundled;
  }
}

async function waitForImages(root: HTMLElement): Promise<void> {
  const imgs = Array.from(root.querySelectorAll('img'));
  await Promise.all(
    imgs.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete && img.naturalWidth > 0) {
            resolve();
            return;
          }
          const done = () => resolve();
          img.addEventListener('load', done, { once: true });
          img.addEventListener('error', done, { once: true });
        }),
    ),
  );
}

export type GenerateInvoiceFormatPreviewPdfOptions = {
  /**
   * Override T&C append for this call only.
   * When omitted, BL → BL Terms PDF and airway bill → Airway Terms PDF.
   */
  appendCustomerTerms?: boolean;
  /** Optional pre-resolved chrome (avoids a second org profile fetch). */
  chrome?: SharedLayoutChrome;
  /** Registered org / tenant logo URL for header chrome. */
  logoUrl?: string;
};

/**
 * Render KingFisher report layout to PDF (page 1 = layout sheet).
 * Bill of Lading formats append `BL_Terms_and_Conditions.pdf`;
 * HAWB/MAWB/AWB formats append `Airway_Terms_and_Conditions.pdf`.
 * All other formats get layout pages only.
 */
export async function generateInvoiceFormatPreviewPdf(
  preview: InvoiceFormatPreview,
  data: InvoiceFormatPdfData = {},
  options: GenerateInvoiceFormatPreviewPdfOptions = {},
): Promise<Blob> {
  const layout = resolveAnyFormatUiLayout(preview.code);
  const orientation =
    preview.orientation ||
    layout?.orientation ||
    (preview.layoutKind === 'usa' || preview.formatNumber === 9 ? 'portrait' : undefined);
  const paper =
    preview.paper ||
    layout?.paper ||
    (preview.layoutKind === 'usa' || preview.formatNumber === 9 ? 'Letter' : 'A4');
  const geom = resolveReportPaperGeometry(paper, orientation);

  const appendTerms = shouldAppendCustomerTermsPage(preview.code, {
    override: options.appendCustomerTerms,
  });

  const host = document.createElement('div');
  host.setAttribute('data-invoice-format-pdf-capture', 'true');
  host.style.cssText = [
    'position:fixed',
    'left:-12000px',
    'top:0',
    `width:${geom.cssWidth}px`,
    'background:#ffffff',
    'z-index:-1',
    'pointer-events:none',
  ].join(';');

  const mount = document.createElement('div');
  mount.style.cssText = 'width:100%;background:#ffffff;';
  host.appendChild(mount);
  document.body.appendChild(host);

  let root: Root | null = null;
  try {
    // Shared header/footer chrome from org profile (same for every format).
    let chrome: SharedLayoutChrome = options.chrome ?? SHARED_LAYOUT_CHROME;
    if (!options.chrome) {
      try {
        const orgChrome = await resolveReportOrgChrome();
        chrome = orgChrome;
      } catch {
        /* keep default chrome */
      }
    }
    if (options.logoUrl?.trim()) {
      chrome = { ...chrome, logoUrl: options.logoUrl.trim() };
    }
    // Embed logo as data URL before capture — remote /files URLs often paint blank in html2canvas.
    const logoDataUrl = await resolveCaptureLogoDataUrl(
      options.logoUrl || data.logoUrl || chrome.logoUrl,
    );
    if (logoDataUrl) {
      chrome = { ...chrome, logoUrl: logoDataUrl };
    }
    const liveData = {
      ...data,
      companyName: data.companyName || chrome.company,
      companyAddress: data.companyAddress || chrome.address,
      companyWeb: data.companyWeb || chrome.web,
      companyPhone: data.companyPhone || chrome.phone,
      companyEmail: data.companyEmail || chrome.email,
      logoUrl: logoDataUrl || data.logoUrl || chrome.logoUrl,
    };

    // Ensure layout orientation/paper reach the renderer even when preview omits them.
    const capturePreview: InvoiceFormatPreview = {
      ...preview,
      paper: geom.paper,
      orientation: geom.orientation,
      appendCustomerTerms:
        typeof options.appendCustomerTerms === 'boolean'
          ? options.appendCustomerTerms
          : preview.appendCustomerTerms ?? layout?.appendCustomerTerms,
    };

    root = createRoot(mount);
    root.render(
      <InvoiceFormatLayoutByKind preview={capturePreview} data={liveData} chrome={chrome} />,
    );

    await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
    await waitForImages(mount);
    await wait(80);

    const sheet = (mount.querySelector('[data-invoice-sheet]') as HTMLElement) || mount;
    if (!sheet || sheet.offsetWidth < 1 || sheet.offsetHeight < 1) {
      throw new Error(
        `Layout preview did not render for ${preview.code}. Check that the format JSON layout exists.`,
      );
    }

    // Capture body and footer as SEPARATE canvases, then compose in jsPDF.
    // html2canvas 1.x frequently paints the flex-pinned colorful footer over the
    // last body lines when both are in one capture — dual capture avoids that.
    const footerEl = sheet.querySelector('[data-invoice-footer="sample"]') as HTMLElement | null;
    const spacerEl = sheet.querySelector(
      '[data-invoice-footer-spacer="true"]',
    ) as HTMLElement | null;
    const bodyEl = (sheet.querySelector('[data-invoice-body="true"]') as HTMLElement) || sheet;

    const prevFooterDisplay = footerEl?.style.display ?? '';
    const prevSpacerDisplay = spacerEl?.style.display ?? '';
    const prevSheetMinH = sheet.style.minHeight;
    const prevSheetH = sheet.style.height;
    const prevSheetDisplay = sheet.style.display;
    const prevBodyDisplay = bodyEl.style.display;

    // Lock capture geometry to paper CSS width so body/footer share one pt scale.
    // Using canvas.width alone caused bodyScale ≠ footerScale → footer overlap.
    const CAPTURE_SCALE = 2;
    const h2cOpts = {
      scale: CAPTURE_SCALE,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff' as string,
      logging: false,
      foreignObjectRendering: false,
      onclone: (clonedDoc: Document, clonedElement: HTMLElement) => {
        sanitizeHtml2CanvasClone(clonedDoc, clonedElement);
        clonedElement.style.width = `${geom.cssWidth}px`;
        clonedElement.style.maxWidth = `${geom.cssWidth}px`;
        clonedElement.style.boxSizing = 'border-box';
        // Kill letter-spacing / exotic fonts that shred small white footer glyphs.
        const walk = (node: Element) => {
          if (node instanceof HTMLElement) {
            node.style.letterSpacing = '0';
            node.style.fontFamily = 'Arial, Helvetica, sans-serif';
          }
          for (let i = 0; i < node.children.length; i += 1) walk(node.children[i]!);
        };
        walk(clonedElement);
      },
    };

    // 1) Body-only capture (hide footer + spacer).
    if (footerEl) footerEl.style.display = 'none';
    if (spacerEl) spacerEl.style.display = 'none';
    sheet.style.display = 'block';
    sheet.style.minHeight = '0';
    sheet.style.height = 'auto';
    sheet.style.borderWidth = '0';
    bodyEl.style.display = 'block';
    bodyEl.style.width = `${geom.cssWidth}px`;
    bodyEl.style.maxWidth = `${geom.cssWidth}px`;
    bodyEl.style.boxSizing = 'border-box';
    await wait(16);
    sanitizeHtml2CanvasClone(document, bodyEl);
    const bodyCanvas = await html2canvas(bodyEl, {
      ...h2cOpts,
      width: geom.cssWidth,
      windowWidth: geom.cssWidth,
      x: 0,
      y: 0,
    });

    // 2) Footer-only capture in an isolated host so flex/minHeight on the sheet
    // cannot inflate or clip the measured footer band.
    let footerCanvas: HTMLCanvasElement | null = null;
    let footerDomCssH = 0;
    let footerIsolate: HTMLDivElement | null = null;
    let footerHome: { parent: Node; next: ChildNode | null } | null = null;
    if (footerEl) {
      footerHome = { parent: footerEl.parentNode!, next: footerEl.nextSibling };
      footerIsolate = document.createElement('div');
      footerIsolate.setAttribute('data-invoice-footer-isolate', 'true');
      footerIsolate.style.cssText = [
        'position:fixed',
        'left:-14000px',
        'top:0',
        `width:${geom.cssWidth}px`,
        'background:#ffffff',
        'z-index:-1',
        'pointer-events:none',
      ].join(';');
      footerEl.style.display = 'block';
      footerEl.style.position = 'static';
      footerEl.style.flex = 'none';
      footerEl.style.width = `${geom.cssWidth}px`;
      footerEl.style.maxWidth = `${geom.cssWidth}px`;
      footerEl.style.boxSizing = 'border-box';
      footerEl.style.minHeight = '0';
      footerEl.style.height = 'auto';
      footerIsolate.appendChild(footerEl);
      document.body.appendChild(footerIsolate);
      await wait(16);
      // Pad capture height — exact offsetHeight clips anti-aliased 9pt white glyphs.
      footerDomCssH = Math.max(footerEl.offsetHeight, footerEl.scrollHeight, 1) + 4;
      footerEl.style.paddingBottom = '2px';
      sanitizeHtml2CanvasClone(document, footerEl);
      footerCanvas = await html2canvas(footerEl, {
        ...h2cOpts,
        width: geom.cssWidth,
        windowWidth: geom.cssWidth,
        height: footerDomCssH,
        windowHeight: footerDomCssH,
        x: 0,
        y: 0,
        backgroundColor: '#ffffff',
      });
    }

    // Restore preview layout styles.
    if (footerEl && footerHome) {
      footerHome.parent.insertBefore(footerEl, footerHome.next);
    }
    footerIsolate?.remove();
    sheet.style.display = prevSheetDisplay;
    sheet.style.minHeight = prevSheetMinH;
    sheet.style.height = prevSheetH;
    sheet.style.borderWidth = '';
    bodyEl.style.display = prevBodyDisplay;
    bodyEl.style.width = '';
    bodyEl.style.maxWidth = '';
    bodyEl.style.boxSizing = '';
    if (footerEl) footerEl.style.display = prevFooterDisplay;
    if (spacerEl) spacerEl.style.display = prevSpacerDisplay;

    const pdf = new jsPDF({
      orientation: geom.jsPdfOrientation,
      unit: 'pt',
      format: geom.jsPdfFormat,
      compress: true,
    });
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();

    const bodyImgH = bodyCanvas.height;
    if (!Number.isFinite(bodyImgH) || bodyCanvas.width < 1 || bodyImgH < 1) {
      throw new Error(`PDF capture produced an empty body canvas for ${preview.code}.`);
    }

    // Outer frame. Arrival Confirmation: no extra L/R inner pad (content meets border).
    // Other formats keep a small content inset so ink clears the stroked rule.
    const isArrivalConfirmation = /ARRIVAL_CONFIRMATION|ARRIVAL_INFORMATION/i.test(
      preview.code,
    );
    const FRAME_INSET = 10;
    const INNER_PAD_X = isArrivalConfirmation ? 0 : 14;
    const INNER_PAD_Y = isArrivalConfirmation ? 8 : 14;
    const contentInsetX = FRAME_INSET + INNER_PAD_X;
    const contentInsetY = FRAME_INSET + INNER_PAD_Y;
    const drawW = Math.max(8, pageW - contentInsetX * 2);
    const drawX = contentInsetX;
    // One shared scale: content width → page points (ignore canvas width drift).
    const canvasPxToPt = drawW / (geom.cssWidth * CAPTURE_SCALE);
    if (!Number.isFinite(canvasPxToPt) || canvasPxToPt <= 0) {
      throw new Error(`Invalid PDF scale for ${preview.code}.`);
    }
    const jpegQuality = 0.93;
    const ptPerCssPx = drawW / geom.cssWidth;
    const footerImgH = footerCanvas?.height ?? 0;
    const footerImageDrawH = footerImgH > 0 ? footerImgH * canvasPxToPt : 0;
    const footerDomDrawH = footerDomCssH > 0 ? footerDomCssH * ptPerCssPx : 0;
    // Never reserve less than a real bar (~30pt) or last lines sit flush on the footer.
    const footerDrawH =
      footerImageDrawH > 0 || footerDomDrawH > 0
        ? Math.max(footerImageDrawH, footerDomDrawH, 30)
        : 0;
    // Clearance between last body ink and the footer band (pt).
    const gapPt = footerDrawH > 0 ? 14 : 0;
    const footerBandPt = footerDrawH + gapPt + contentInsetY;
    const contentPageH = Math.max(8, pageH - footerBandPt - contentInsetY);
    const contentPageSrcH = Math.max(1, Math.floor(contentPageH / canvasPxToPt));
    // Search up to ~1.5 lines for a clean (near-white) break so we don't bisect
    // text flush against the footer — that reads as "footer overlap".
    const breakSearchPx = Math.max(24, Math.round(18 / canvasPxToPt));

    const rowInkRatio = (src: HTMLCanvasElement, y: number): number => {
      const ctx = src.getContext('2d');
      if (!ctx || y < 0 || y >= src.height) return 0;
      const row = ctx.getImageData(0, y, src.width, 1).data;
      let ink = 0;
      const step = 16; // sample every 4px (RGBA)
      for (let i = 0; i < row.length; i += step) {
        if ((row[i]! + row[i + 1]! + row[i + 2]!) / 3 < 245) ink += 1;
      }
      return ink / (row.length / step);
    };

    const findCleanSliceHeight = (fromY: number, maxH: number): number => {
      if (fromY + maxH >= bodyImgH) return Math.min(maxH, bodyImgH - fromY);
      const idealEnd = fromY + maxH;
      const searchStart = Math.max(fromY + Math.floor(maxH * 0.7), idealEnd - breakSearchPx);
      let best = maxH;
      let bestScore = Number.POSITIVE_INFINITY;
      for (let end = idealEnd; end >= searchStart; end -= 1) {
        const ink = rowInkRatio(bodyCanvas, end - 1);
        if (ink < 0.01) return end - fromY;
        if (ink < bestScore) {
          bestScore = ink;
          best = end - fromY;
        }
      }
      return best;
    };

    const drawCanvas = (
      src: HTMLCanvasElement,
      srcY: number,
      srcH: number,
      destY: number,
      destH: number,
      format: 'JPEG' | 'PNG' = 'JPEG',
    ) => {
      const sliceCanvas = document.createElement('canvas');
      sliceCanvas.width = Math.max(1, Math.round(geom.cssWidth * CAPTURE_SCALE));
      sliceCanvas.height = Math.max(1, Math.ceil(srcH));
      const ctx = sliceCanvas.getContext('2d');
      if (!ctx) throw new Error(`PDF page slice failed for ${preview.code}.`);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
      // Fit source into locked paper width so body/footer stay aligned.
      ctx.drawImage(
        src,
        0,
        srcY,
        src.width,
        srcH,
        0,
        0,
        sliceCanvas.width,
        srcH,
      );
      if (format === 'PNG') {
        pdf.addImage(sliceCanvas.toDataURL('image/png'), 'PNG', drawX, destY, drawW, destH);
      } else {
        pdf.addImage(
          sliceCanvas.toDataURL('image/jpeg', jpegQuality),
          'JPEG',
          drawX,
          destY,
          drawW,
          destH,
        );
      }
    };

    const stampFooter = () => {
      if (!footerCanvas || footerImgH < 1 || footerDrawH < 1) return;
      // Erase the reserved band so body ink never shows through the footer.
      const bandTop = Math.max(0, pageH - footerBandPt);
      pdf.setFillColor(255, 255, 255);
      pdf.rect(0, bandTop, pageW, footerBandPt + 1, 'F');
      // Bottom-align inside the frame pad; PNG keeps navy/orange/red crisp.
      const destY = Math.max(contentInsetY, pageH - contentInsetY - footerImageDrawH);
      drawCanvas(footerCanvas, 0, footerImgH, destY, footerImageDrawH, 'PNG');
    };

    // Outer page rule. Body/footer capture strips sheet CSS border — stroke here.
    // Arrival Confirmation uses KingFisher sidebar navy (#0A2942).
    const stampPageBorder = () => {
      const frameW = Math.max(1, pageW - FRAME_INSET * 2);
      const frameH = Math.max(1, pageH - FRAME_INSET * 2);
      if (isArrivalConfirmation) {
        pdf.setDrawColor(10, 41, 66); // #0A2942
      } else {
        pdf.setDrawColor(16, 16, 16);
      }
      pdf.setLineWidth(1.15);
      pdf.rect(FRAME_INSET, FRAME_INSET, frameW, frameH, 'S');
      // Inner hairline — matches the double-frame CSS (border + inset shadow).
      pdf.setLineWidth(0.6);
      pdf.rect(FRAME_INSET + 1.5, FRAME_INSET + 1.5, frameW - 3, frameH - 3, 'S');
    };

    // Always clip body to the content band — never paint into the footer zone.
    let srcY = 0;
    let pageIndex = 0;
    while (srcY < bodyImgH) {
      const maxSlice = Math.min(contentPageSrcH, bodyImgH - srcY);
      const sliceH = findCleanSliceHeight(srcY, maxSlice);
      if (pageIndex > 0) pdf.addPage();
      const destH = Math.min(sliceH * canvasPxToPt, contentPageH);
      const destY = pageIndex === 0 ? contentInsetY : FRAME_INSET + 2;
      drawCanvas(bodyCanvas, srcY, sliceH, destY, destH, 'JPEG');
      stampFooter();
      stampPageBorder();
      srcY += sliceH;
      pageIndex += 1;
      if (sliceH < 1) break;
    }

    const layoutBlob = pdf.output('blob');
    if (!appendTerms) return layoutBlob;

    const termsKind = resolveCustomerTermsKind(preview.code);
    if (!termsKind) return layoutBlob;

    return appendOfficialCustomerTermsPdf(layoutBlob, {
      kind: termsKind,
      formatCode: preview.code,
    });
  } finally {
    try {
      root?.unmount();
    } catch {
      /* ignore */
    }
    host.remove();
  }
}
