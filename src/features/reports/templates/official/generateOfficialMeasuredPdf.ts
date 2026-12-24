import { withoutHblSampleValue } from './hblSampleLeftovers';
import { PDFDocument, StandardFonts, degrees, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { formatPdfFilename } from '@/features/files/utils/pdfFilename';
import { resolveCommercialPdfLogoUrl } from '../../constants/reportBranding.constants';
import {
  defaultFresaLogoSlot,
  ensureReportBrandingChrome,
  getReportBrandingSlots,
  isFgRpmMeasuredInvoiceCode,
  isRpmInvoiceMeasuredCode,
} from './brandingSlots';
import {
  assertNoFresaIdentity,
  isFresaIdentityText,
  isSampleCompanyPlaceholder,
  officialCompanyName,
  replaceSampleCompanyPlaceholder,
} from './officialBranding';
import { getOfficialMeasuredFace } from './officialFaceRegistry';
import { isMawbDraftMeasuredCode, stampMawbDraftFace } from './mawb/mawbDraftStamp';
import { stampHblDraftFormat6BoundChrome } from './hblDraftFormat6/stampHblDraftFormat6BoundChrome';
import {
  HBL_DRAFT_FORMAT_6_OUTER_FRAME,
  HBL_DRAFT_FORMAT_6_PLACE_DATE_RULE,
  isHblDraftFormat6Code,
} from './hblDraftFormat6/hblDraftFormat6.types';
import {
  stampHblDraftFormat29BoundChrome,
  strokeHblDraftFormat29IssuerGrid,
  strokeHblDraftFormat29PlaceDatePagesGrid,
  strokeHblDraftFormat29RoutingGrid,
} from './hblDraftFormat29/stampHblDraftFormat29BoundChrome';
import { stampHblLabeledRoutingCargo } from './hblShared/stampHblLabeledRoutingCargo';
import {
  stampFgHblHkgBoundChrome,
  strokeFgHblHkgSectionGrid,
} from './fgHblHkg/stampFgHblHkgBoundChrome';
import {
  stampFgHblFormat1BoundChrome,
  strokeFgHblFormat1SectionGrid,
} from './fgHblFormat1/stampFgHblFormat1BoundChrome';
import { strokeFgHblFormat20SectionGrid } from './fgHblFormat20/stampFgHblFormat20Chrome';
import { strokeFgHblFormat16SectionGrid } from './fgHblFormat16/stampFgHblFormat16Chrome';
import { strokeHblDraftFormat23SectionGrid } from './hblDraftFormat23/stampHblDraftFormat23Chrome';
import {
  stampHblDraftFormat25BoundChrome,
  strokeHblDraftFormat25SectionGrid,
} from './hblDraftFormat25';
import {
  stampHblDraftFormat26BoundChrome,
  strokeHblDraftFormat26SectionGrid,
} from './hblDraftFormat26';
import {
  stampHblDraftFormat27BoundChrome,
  strokeHblDraftFormat27SectionGrid,
} from './hblDraftFormat27';
import {
  stampHblDraftFormat36BoundChrome,
  strokeHblDraftFormat36SectionGrid,
} from './hblDraftFormat36';
import {
  isFormat40LegalGlyph,
  stampHblDraftFormat40BoundChrome,
  stampHblDraftFormat40LegalClause,
  strokeHblDraftFormat40SectionGrid,
} from './hblDraftFormat40';
import {
  isFormat41LegalGlyph,
  stampHblDraftFormat41BoundChrome,
  stampHblDraftFormat41LegalClause,
  strokeHblDraftFormat41SectionGrid,
} from './hblDraftFormat41';
import {
  isFormat42BlSequenceGlyph,
  isFormat42LegalGlyph,
  isFormat42TitleGlyph,
  stampHblDraftFormat42BoundChrome,
  stampHblDraftFormat42LegalClause,
  strokeHblDraftFormat42SectionGrid,
} from './hblDraftFormat42';
import {
  isFormat43LawNoteGlyph,
  isFormat43LegalGlyph,
  stampHblDraftFormat43BoundChrome,
  stampHblDraftFormat43LegalClause,
  strokeHblDraftFormat43SectionGrid,
} from './hblDraftFormat43';
import {
  stampHblDraftFormat44BoundChrome,
  strokeHblDraftFormat44SectionGrid,
} from './hblDraftFormat44';
import {
  isFormat45LegalGlyph,
  stampHblDraftFormat45BoundChrome,
  stampHblDraftFormat45LegalClause,
  strokeHblDraftFormat45SectionGrid,
} from './hblDraftFormat45';
import {
  isFormat46LegalGlyph,
  stampHblDraftFormat46BoundChrome,
  stampHblDraftFormat46LegalClause,
  strokeHblDraftFormat46SectionGrid,
} from './hblDraftFormat46';
import {
  isFormat47LegalGlyph,
  stampHblDraftFormat47BoundChrome,
  stampHblDraftFormat47LegalClause,
  strokeHblDraftFormat47SectionGrid,
} from './hblDraftFormat47';
import {
  isFormat48BottomLegalGlyph,
  isFormat48ReceivedGlyph,
  isFormat48TariffGlyph,
  stampHblDraftFormat48BoundChrome,
  stampHblDraftFormat48LegalClause,
  strokeHblDraftFormat48SectionGrid,
} from './hblDraftFormat48';
import {
  isFormat49LegalGlyph,
  stampHblDraftFormat49BoundChrome,
  stampHblDraftFormat49LegalClause,
  strokeHblDraftFormat49SectionGrid,
} from './hblDraftFormat49';
import {
  isFormat50LegalGlyph,
  stampHblDraftFormat50BoundChrome,
  stampHblDraftFormat50LegalClause,
  strokeHblDraftFormat50SectionGrid,
} from './hblDraftFormat50';
import {
  isFormat51DeliveryAgentLabelGlyph,
  isFormat51LegalGlyph,
  stampHblDraftFormat51BoundChrome,
  stampHblDraftFormat51DeliveryAgentLabel,
  stampHblDraftFormat51LegalClause,
  strokeHblDraftFormat51SectionGrid,
} from './hblDraftFormat51';
import {
  isFormat52DestinationAgentLabelGlyph,
  isFormat52LegalGlyph,
  stampHblDraftFormat52BoundChrome,
  stampHblDraftFormat52DestinationAgentLabel,
  stampHblDraftFormat52LegalClause,
  strokeHblDraftFormat52SectionGrid,
} from './hblDraftFormat52';
import {
  stampHblDraftFormat53BoundChrome,
  strokeHblDraftFormat53SectionGrid,
} from './hblDraftFormat53';
import {
  isFormat54LegalGlyph,
  stampHblDraftFormat54BoundChrome,
  stampHblDraftFormat54LegalClause,
  strokeHblDraftFormat54SectionGrid,
} from './hblDraftFormat54';
import {
  stampHblDraftFormat55BoundChrome,
  strokeHblDraftFormat55SectionGrid,
} from './hblDraftFormat55';
import {
  isFormat56LawGlyph,
  isFormat56ReceivedGlyph,
  isFormat56WitnessGlyph,
  stampHblDraftFormat56BoundChrome,
  stampHblDraftFormat56LegalClause,
  strokeHblDraftFormat56SectionGrid,
} from './hblDraftFormat56';
import {
  isFormat59LegalGlyph,
  stampHblDraftFormat59BoundChrome,
  stampHblDraftFormat59LegalClause,
  strokeHblDraftFormat59SectionGrid,
} from './hblDraftFormat59';
import {
  isFormat60LegalGlyph,
  stampHblDraftFormat60BoundChrome,
  stampHblDraftFormat60LegalClause,
  strokeHblDraftFormat60SectionGrid,
} from './hblDraftFormat60';
import {
  isFormat61LawGlyph,
  stampHblDraftFormat61BoundChrome,
  stampHblDraftFormat61LegalClause,
  strokeHblDraftFormat61SectionGrid,
} from './hblDraftFormat61';
import {
  isFormat63LegalGlyph,
  isFormat63TitleGlyph,
  stampHblDraftFormat63BoundChrome,
  stampHblDraftFormat63LegalClause,
  strokeHblDraftFormat63SectionGrid,
} from './hblDraftFormat63';
import {
  isFormat64LegalGlyph,
  stampHblDraftFormat64BoundChrome,
  stampHblDraftFormat64LegalClause,
  strokeHblDraftFormat64SectionGrid,
} from './hblDraftFormat64';
import {
  isFormat65LegalGlyph,
  stampHblDraftFormat65BoundChrome,
  stampHblDraftFormat65LegalClause,
  strokeHblDraftFormat65SectionGrid,
} from './hblDraftFormat65';
import {
  isFormat66LegalGlyph,
  stampHblDraftFormat66BoundChrome,
  stampHblDraftFormat66LegalClause,
  strokeHblDraftFormat66SectionGrid,
} from './hblDraftFormat66';
import {
  isFormat67LegalGlyph,
  stampHblDraftFormat67BoundChrome,
  stampHblDraftFormat67LegalClause,
  strokeHblDraftFormat67SectionGrid,
} from './hblDraftFormat67';
import {
  stampHblDraftFormat69BoundChrome,
  strokeHblDraftFormat69SectionGrid,
} from './hblDraftFormat69';
import {
  isFormat70LegalGlyph,
  stampHblDraftFormat70BoundChrome,
  stampHblDraftFormat70LegalClause,
  strokeHblDraftFormat70SectionGrid,
} from './hblDraftFormat70';
import {
  isFormat72LegalGlyph,
  stampHblDraftFormat72BoundChrome,
  stampHblDraftFormat72LegalClause,
  strokeHblDraftFormat72SectionGrid,
} from './hblDraftFormat72';
import {
  isFormat75LegalGlyph,
  stampHblDraftFormat75BoundChrome,
  stampHblDraftFormat75LegalClause,
  strokeHblDraftFormat75SectionGrid,
} from './hblDraftFormat75';
import {
  isFormat77LegalGlyph,
  stampHblDraftFormat77BoundChrome,
  stampHblDraftFormat77LegalClause,
  strokeHblDraftFormat77SectionGrid,
} from './hblDraftFormat77';
import {
  isFormat83LegalGlyph,
  stampHblDraftFormat83BoundChrome,
  stampHblDraftFormat83LegalClause,
  strokeHblDraftFormat83SectionGrid,
} from './hblDraftFormat83';
import {
  isFormat84LegalGlyph,
  stampHblDraftFormat84BoundChrome,
  stampHblDraftFormat84LegalClause,
  strokeHblDraftFormat84SectionGrid,
} from './hblDraftFormat84';
import {
  isFormat85LegalGlyph,
  stampHblDraftFormat85BoundChrome,
  stampHblDraftFormat85LegalClause,
  strokeHblDraftFormat85SectionGrid,
} from './hblDraftFormat85';
import {
  isFormat86LegalGlyph,
  stampHblDraftFormat86BlValue,
  stampHblDraftFormat86BoundChrome,
  stampHblDraftFormat86LegalClause,
  strokeHblDraftFormat86SectionGrid,
} from './hblDraftFormat86';
import {
  isFormat87LegalGlyph,
  stampHblDraftFormat87BoundChrome,
  stampHblDraftFormat87LegalClause,
  strokeHblDraftFormat87SectionGrid,
} from './hblDraftFormat87';
import {
  isFormat88LegalGlyph,
  stampHblDraftFormat88BlValue,
  stampHblDraftFormat88BoundChrome,
  stampHblDraftFormat88LegalClause,
  strokeHblDraftFormat88SectionGrid,
} from './hblDraftFormat88';
import {
  isFormat89LegalGlyph,
  stampHblDraftFormat89BlValue,
  stampHblDraftFormat89BoundChrome,
  stampHblDraftFormat89LegalClause,
  strokeHblDraftFormat89SectionGrid,
} from './hblDraftFormat89';
import {
  isFormat90LegalGlyph,
  stampHblDraftFormat90BlValue,
  stampHblDraftFormat90BoundChrome,
  stampHblDraftFormat90LegalClause,
  strokeHblDraftFormat90SectionGrid,
} from './hblDraftFormat90';
import {
  isFormat92LegalGlyph,
  stampHblDraftFormat92BlValue,
  stampHblDraftFormat92BoundChrome,
  stampHblDraftFormat92LegalClause,
  strokeHblDraftFormat92SectionGrid,
} from './hblDraftFormat92';
import {
  isFormat95LegalGlyph,
  stampHblDraftFormat95BlValue,
  stampHblDraftFormat95BoundChrome,
  stampHblDraftFormat95LegalClause,
  strokeHblDraftFormat95SectionGrid,
} from './hblDraftFormat95';
import {
  isFormat96LegalGlyph,
  stampHblDraftFormat96BlValue,
  stampHblDraftFormat96BoundChrome,
  stampHblDraftFormat96LegalClause,
  strokeHblDraftFormat96SectionGrid,
} from './hblDraftFormat96';
import {
  isFormat97LegalGlyph,
  stampHblDraftFormat97BlValue,
  stampHblDraftFormat97BoundChrome,
  stampHblDraftFormat97LegalClause,
  strokeHblDraftFormat97SectionGrid,
} from './hblDraftFormat97';
import {
  isFormat99LegalGlyph,
  stampHblDraftFormat99BlValue,
  stampHblDraftFormat99BoundChrome,
  stampHblDraftFormat99LegalClause,
  strokeHblDraftFormat99SectionGrid,
} from './hblDraftFormat99';
import {
  isFormat100LegalGlyph,
  stampHblDraftFormat100BlValue,
  stampHblDraftFormat100BoundChrome,
  stampHblDraftFormat100LegalClause,
  stampHblDraftFormat100PortCombinedTitle,
  strokeHblDraftFormat100SectionGrid,
} from './hblDraftFormat100';
import {
  isFormat120LegalGlyph,
  stampHblDraftFormat120BlValue,
  stampHblDraftFormat120BoundChrome,
  stampHblDraftFormat120LegalClause,
  strokeHblDraftFormat120SectionGrid,
} from './hblDraftFormat120';
import {
  isFormat101LegalGlyph,
  stampHblDraftFormat101BlValue,
  stampHblDraftFormat101BoundChrome,
  stampHblDraftFormat101LegalClause,
  strokeHblDraftFormat101SectionGrid,
} from './hblDraftFormat101';
import {
  isFormat102LegalGlyph,
  stampHblDraftFormat102BlValue,
  stampHblDraftFormat102BoundChrome,
  stampHblDraftFormat102LegalClause,
  strokeHblDraftFormat102SectionGrid,
} from './hblDraftFormat102';
import {
  isFormat107LegalGlyph,
  stampHblDraftFormat107BlValue,
  stampHblDraftFormat107BoundChrome,
  stampHblDraftFormat107LegalClause,
  strokeHblDraftFormat107SectionGrid,
} from './hblDraftFormat107';
import {
  isFormat109LegalGlyph,
  stampHblDraftFormat109BlValue,
  stampHblDraftFormat109BoundChrome,
  stampHblDraftFormat109LegalClause,
  strokeHblDraftFormat109SectionGrid,
} from './hblDraftFormat109';
import {
  isFormat114LegalGlyph,
  stampHblDraftFormat114BlValue,
  stampHblDraftFormat114BoundChrome,
  stampHblDraftFormat114LegalClause,
  strokeHblDraftFormat114SectionGrid,
} from './hblDraftFormat114';
import {
  isFormat116LegalGlyph,
  stampHblDraftFormat116BlValue,
  stampHblDraftFormat116BoundChrome,
  stampHblDraftFormat116LegalClause,
  strokeHblDraftFormat116SectionGrid,
} from './hblDraftFormat116';
import {
  isFormat117LegalGlyph,
  stampHblDraftFormat117BlValue,
  stampHblDraftFormat117BoundChrome,
  stampHblDraftFormat117LegalClause,
  strokeHblDraftFormat117SectionGrid,
} from './hblDraftFormat117';
import {
  FORMAT_118_FOR_WIPE,
  FORMAT_118_LETTERHEAD_WIPE,
  paintHblDraftFormat118FormUnderlay,
  stampHblDraftFormat118BlValue,
  stampHblDraftFormat118BoundChrome,
  stampHblDraftFormat118LegalClause,
  strokeHblDraftFormat118SectionGrid,
} from './hblDraftFormat118';
import {
  paintHblDraftFormat122AgentDetailsBar,
  stampHblDraftFormat122Annexure,
  stampHblDraftFormat122BlValue,
  stampHblDraftFormat122BoundChrome,
  stampHblDraftFormat122LegalClause,
  stampHblDraftFormat122StaticLabels,
  strokeHblDraftFormat122SectionGrid,
} from './hblDraftFormat122';
import {
  FORMAT_127_FOR_WIPE,
  FORMAT_127_LETTERHEAD_WIPE,
  paintHblDraftFormat127FormUnderlay,
  stampHblDraftFormat127BlValue,
  stampHblDraftFormat127BoundChrome,
  strokeHblDraftFormat127SectionGrid,
} from './hblDraftFormat127';
import {
  stampHblDraftFormat128BlValue,
  stampHblDraftFormat128BoundChrome,
  strokeHblDraftFormat128SectionGrid,
} from './hblDraftFormat128';
import {
  isFormat129LegalGlyph,
  isFormat129PinDemoGlyph,
  paintHblDraftFormat129DraftWatermark,
  stampHblDraftFormat129BlValue,
  stampHblDraftFormat129BoundChrome,
  stampHblDraftFormat129LegalClause,
  strokeHblDraftFormat129SectionGrid,
} from './hblDraftFormat129';
import {
  FORMAT_130_FOR_WIPE,
  FORMAT_130_LETTERHEAD_WIPE,
  FORMAT_130_LETTERHEAD_WIPE_RIGHT,
  FORMAT_130_OUTER,
  paintHblDraftFormat130FormUnderlay,
  stampHblDraftFormat130BlValue,
  stampHblDraftFormat130BoundChrome,
  strokeHblDraftFormat130SectionGrid,
} from './hblDraftFormat130';
import {
  FORMAT_132_FOR_WIPE,
  FORMAT_132_LETTERHEAD_WIPE,
  FORMAT_132_OUTER,
  FORMAT_132_REGISTRATION_WIPE,
  FORMAT_132_SEAWAY_WIPE,
  paintHblDraftFormat132FormUnderlay,
  stampHblDraftFormat132BlValue,
  stampHblDraftFormat132BoundChrome,
} from './hblDraftFormat132';
import {
  FORMAT_134_TITLE_RGB,
  isFormat134LegalGlyph,
  isFormat134PinDemoGlyph,
  isFormat134TitleGlyph,
  stampHblDraftFormat134BlValue,
  stampHblDraftFormat134BoundChrome,
  strokeHblDraftFormat134SectionGrid,
} from './hblDraftFormat134';
import {
  isFormat135LegalGlyph,
  isFormat135PinDemoGlyph,
  stampHblDraftFormat135BlValue,
  stampHblDraftFormat135BoundChrome,
  strokeHblDraftFormat135SectionGrid,
} from './hblDraftFormat135';
import {
  isFormat136PinDemoGlyph,
  stampHblDraftFormat136BlValue,
  stampHblDraftFormat136BoundChrome,
  strokeHblDraftFormat136SectionGrid,
} from './hblDraftFormat136';
import {
  FORMAT_137_NOTICE_RGB,
  isFormat137ByLabelGlyph,
  isFormat137FreightCollectHeader,
  isFormat137LegalGlyph,
  isFormat137NoticeGlyph,
  isFormat137ReceivedLegalGlyph,
  isFormat137PinDemoGlyph,
  stampHblDraftFormat137BlValue,
  stampHblDraftFormat137BoundChrome,
  strokeHblDraftFormat137SectionGrid,
} from './hblDraftFormat137';
import {
  isFormat138AgentLabelGlyph,
  isFormat138PinDemoGlyph,
  stampHblDraftFormat138AgentLabel,
  stampHblDraftFormat138BlValue,
  stampHblDraftFormat138BoundChrome,
  strokeHblDraftFormat138SectionGrid,
} from './hblDraftFormat138';
import {
  isFormat139PinDemoGlyph,
  stampHblDraftFormat139BlValue,
  stampHblDraftFormat139BoundChrome,
  strokeHblDraftFormat139SectionGrid,
} from './hblDraftFormat139';
import {
  isFormat140PinDemoGlyph,
  stampHblDraftFormat140BlValue,
  stampHblDraftFormat140BoundChrome,
  strokeHblDraftFormat140SectionGrid,
} from './hblDraftFormat140';
import {
  isFormat141PinDemoGlyph,
  stampHblDraftFormat141BlValue,
  stampHblDraftFormat141BoundChrome,
  strokeHblDraftFormat141SectionGrid,
} from './hblDraftFormat141';
import {
  isFormat142LegalGlyph,
  isFormat142PinDemoGlyph,
  paintHblDraftFormat142Page2Underlay,
  stampHblDraftFormat142BlValue,
  stampHblDraftFormat142BoundChrome,
  strokeHblDraftFormat142SectionGrid,
  strokeHblDraftFormat142Page2Outer,
} from './hblDraftFormat142';
import {
  isFormat143FreightCollectHeader,
  isFormat143PinDemoGlyph,
  stampHblDraftFormat143BlValue,
  stampHblDraftFormat143BoundChrome,
  strokeHblDraftFormat143SectionGrid,
} from './hblDraftFormat143';
import {
  isFormat144PinDemoGlyph,
  stampHblDraftFormat144BlValue,
  stampHblDraftFormat144BoundChrome,
  strokeHblDraftFormat144SectionGrid,
} from './hblDraftFormat144';
import {
  isFormat145PinDemoGlyph,
  stampHblDraftFormat145BlValue,
  stampHblDraftFormat145BoundChrome,
  strokeHblDraftFormat145SectionGrid,
} from './hblDraftFormat145';
import {
  isFormat146PinDemoGlyph,
  stampHblDraftFormat146BlValue,
  stampHblDraftFormat146BoundChrome,
  strokeHblDraftFormat146SectionGrid,
} from './hblDraftFormat146';
import {
  isFormat147PinDemoGlyph,
  stampHblDraftFormat147BlValue,
  stampHblDraftFormat147BoundChrome,
  strokeHblDraftFormat147SectionGrid,
} from './hblDraftFormat147';
import {
  isFormat148LegalGlyph,
  isFormat148PinDemoGlyph,
  stampHblDraftFormat148BlValue,
  stampHblDraftFormat148BoundChrome,
  strokeHblDraftFormat148SectionGrid,
} from './hblDraftFormat148';
import {
  isFormat149LegalGlyph,
  isFormat149PinDemoGlyph,
  stampHblDraftFormat149BlValue,
  stampHblDraftFormat149BoundChrome,
  strokeHblDraftFormat149SectionGrid,
} from './hblDraftFormat149';
import {
  stampFgHblMagiclogisysBoundChrome,
  strokeFgHblMagiclogisysSectionGrid,
} from './fgHblMagiclogisys/stampFgHblMagiclogisysBoundChrome';
import { stampFgHblFormat14BoundChrome } from './fgHblFormat14/stampFgHblFormat14BoundChrome';
import { stampFgHblFormat16BoundChrome } from './fgHblFormat16/stampFgHblFormat16BoundChrome';
import { stampFgHblFormat20BoundChrome } from './fgHblFormat20/stampFgHblFormat20BoundChrome';
import { stampHblDraftFormat23BoundChrome } from './hblDraftFormat23/stampHblDraftFormat23BoundChrome';
import type {
  OfficialFaceData,
  OfficialMeasuredFace,
  ReportBrandingBox,
  ReportBrandingSlots,
} from './officialFace.types';
import { code128BitString } from '../referenceAccurate/code128Vector';

function defaultLogoFallback(
  face: OfficialMeasuredFace,
  rotateDeg: number,
): { x: number; y: number; width: number; height: number } {
  const slot = defaultFresaLogoSlot(face.widthPt, face.heightPt, rotateDeg);
  return {
    x: slot.x,
    y: slot.y,
    width: slot.width,
    height: slot.height,
  };
}

function ink(r = 20, g = 20, b = 24) {
  return rgb(Math.min(1, r / 255), Math.min(1, g / 255), Math.min(1, b / 255));
}

function colorFromHex(hex: string | undefined, fallback = rgb(0.06, 0.3, 0.59)) {
  if (!hex || !/^#?[0-9a-fA-F]{6}$/.test(hex)) return fallback;
  const raw = hex.startsWith('#') ? hex.slice(1) : hex;
  const r = Number.parseInt(raw.slice(0, 2), 16);
  const g = Number.parseInt(raw.slice(2, 4), 16);
  const b = Number.parseInt(raw.slice(4, 6), 16);
  return ink(r, g, b);
}

/** Jasper sometimes stores labels as HTML fragments. Draw the visible words only. */
function plainLabel(text: string): string {
  return text
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Sample checkbox ticks extracted as a radical. Helvetica has no U+221A. */
const CHECK_MARK = /[\u221a\u2713\u2714]/;
const CHECK_ONLY = /^[\s\u221a\u2713\u2714]+$/;
const HAS_ARABIC = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
/** Vietnamese / Central European letters — Arimo embeds these; Helvetica cannot. */
const HAS_LATIN_EXTENDED = /[\u00C0-\u024F\u1E00-\u1EFF]/;

/** Map curly/smart quotes to WinAnsi so SHIPPER'S does not become "SHIPPER S". */
function normalizeTypographyMarks(text: string): string {
  return text
    .replace(/[\u2018\u2019\u201A\u201B\u2032]/g, "'")
    .replace(/[\u201C\u201D\u201E\u2033]/g, '"')
    .replace(/\u2013|\u2014/g, '-');
}

/** Standard fonts encode WinAnsi only. Other characters are dropped, not thrown. */
function winAnsiLabel(text: string): string {
  return normalizeTypographyMarks(text)
    .replace(new RegExp(CHECK_MARK.source, 'g'), '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Keep Latin Extended when drawing with embedded Arimo (Format-19 Vietnamese). */
function latinExtendedLabel(text: string): string {
  return normalizeTypographyMarks(text)
    .replace(new RegExp(CHECK_MARK.source, 'g'), '')
    .replace(/[^\x20-\x7E\u00A0-\u024F\u1E00-\u1EFF]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function fontIsStandardHelvetica(font: PDFFont): boolean {
  return /^Helvetica/i.test(String(font.name || ''));
}

async function loadFontBytes(url: string): Promise<Uint8Array | null> {
  try {
    const response = await fetch(url);
    if (response.ok) return new Uint8Array(await response.arrayBuffer());
  } catch {
    /* fall through — Node/vitest has no Vite public server for /reports-fonts */
  }
  if (url.startsWith('/reports-fonts/')) {
    try {
      const { readFileSync } = await import('node:fs');
      const { resolve } = await import('node:path');
      return new Uint8Array(readFileSync(resolve(process.cwd(), `public${url}`)));
    } catch {
      return null;
    }
  }
  return null;
}

type FaceFonts = {
  latin: PDFFont;
  latinBold: PDFFont;
  arabic: PDFFont | null;
};

function pickFont(fonts: FaceFonts, text: string, bold: boolean): PDFFont {
  if (HAS_ARABIC.test(text) && fonts.arabic) return fonts.arabic;
  return bold ? fonts.latinBold : fonts.latin;
}

/**
 * Word-wrap for letterhead company names. Keeps each drawn run short enough that
 * pdfjs text extraction (≈100 glyph cap per item) still sees the overflow suffix
 * (e.g. "Trading Division") on a second line without a global engine change.
 */
function fitLineToWidth(font: PDFFont, text: string, size: number, maxWidth: number): string {
  const cleaned = String(text || '').trim();
  if (!cleaned) return '';
  // Keep the full string. Callers that have a column must wrap or shrink;
  // dropping the tail or clipping glyphs hides live invoice values.
  void font;
  void size;
  void maxWidth;
  return cleaned;
}

/** Break one token that is wider than the cell. Every character is kept. */
function splitTokenToWidth(font: PDFFont, token: string, size: number, maxWidth: number): string[] {
  if (!token) return [];
  if (font.widthOfTextAtSize(token, size) <= maxWidth) return [token];
  const parts: string[] = [];
  let current = '';
  for (const ch of token) {
    const next = current + ch;
    if (current && font.widthOfTextAtSize(next, size) > maxWidth) {
      parts.push(current);
      current = ch;
    } else {
      current = next;
    }
  }
  if (current) parts.push(current);
  return parts;
}

function wrapTextToWidth(
  font: PDFFont,
  text: string,
  size: number,
  maxWidth: number,
  maxLines: number,
): string[] {
  // Split on hard breaks BEFORE WinAnsi/plain collapse (\s+ → space), otherwise
  // Bill To name/address rows merge into one run (Format-1 party clutter).
  const rawParagraphs = String(text || '')
    .split(/\n/)
    .map((p) => winAnsiLabel(p) || plainLabel(p))
    .map((p) => p.trim())
    .filter(Boolean);
  if (!rawParagraphs.length) return [];
  const width = Math.max(8, maxWidth);
  const lines: string[] = [];
  for (const paragraph of rawParagraphs) {
    if (font.widthOfTextAtSize(paragraph, size) <= width) {
      lines.push(paragraph);
      continue;
    }
    const words = paragraph.split(/\s+/).filter(Boolean);
    let current = '';
    const flush = () => {
      if (current) lines.push(current);
      current = '';
    };
    for (const word of words) {
      const pieces =
        font.widthOfTextAtSize(word, size) > width
          ? splitTokenToWidth(font, word, size, width)
          : [word];
      for (const piece of pieces) {
        const next = current ? `${current} ${piece}` : piece;
        if (current && font.widthOfTextAtSize(next, size) > width) {
          flush();
          current = piece;
        } else {
          current = next;
        }
      }
    }
    flush();
  }
  // maxLines is a layout hint for the caller. Returning every wrapped line
  // keeps the live value intact; the caller shrinks or opens rows to fit.
  void maxLines;
  return lines;
}

/** Set while an invoice measured face is drawing, so overflow wraps at the pin size. */
let invoiceReferenceTextPass = false;

function invoiceFaceUsesReferenceText(code: string): boolean {
  return (
    /^(INVOICE_REPORT_FORMAT_|PURCHASE_INVOICE_|PROFORMA_INVOICE_|LEFTOVER_INVOICE_|LEFTOVER_PROFORMA_INVOICE_|LEFTOVER_SIMPLE_INVOICE|LEFTOVER_STANDARD_|LEFTOVER_TAX_INVOICE|LEFTOVER_WAREHOUSE_|LEFTOVER_LAND_FREIGHT_|LEFTOVER_OVERSEAS_DEBIT_|LEFTOVER_SAUDI_TAX_|OUTSTANDING_LETTER_REPORT_FORMAT_5)/i.test(
      code,
    ) || isRpmInvoiceMeasuredCode(code)
  );
}

function drawSafeText(
  page: PDFPage,
  fonts: FaceFonts,
  text: string,
  x: number,
  y: number,
  size: number,
  bold = false,
  color = rgb(0.05, 0.05, 0.08),
  align: 'left' | 'right' = 'left',
  boxWidth?: number,
  /** Content-stream text angle. Rotated Fresa samples advance along +Y (90°). */
  textRotateDeg = 0,
): void {
  const cleaned = plainLabel(text).replace(new RegExp(CHECK_MARK.source, 'g'), '').trim();
  if (!cleaned) return;
  const font = pickFont(fonts, cleaned, bold);
  const keepLatinExt =
    font !== fonts.arabic &&
    HAS_LATIN_EXTENDED.test(cleaned) &&
    !fontIsStandardHelvetica(font);
  let printable =
    font === fonts.arabic
      ? cleaned
      : keepLatinExt
        ? latinExtendedLabel(cleaned)
        : winAnsiLabel(cleaned);
  if (!printable) return;
  // HAWB Draft-1 pin uses 4–5pt legal/micro labels — do not clamp those up to 6.
  let fontSize = Math.max(4, Math.min(size || 8, 18));
  // Long live values wrap at the reference size. Short table headers stay on
  // one line and shrink only when the pin column is narrower than the label.
  // Rotated Format-2 text stays on one run.
  const invoiceOverflow =
    Boolean(boxWidth && boxWidth > 0) &&
    font.widthOfTextAtSize(printable, fontSize) > (boxWidth || 0) + 0.4;
  const invoiceLongValue =
    printable.length > 22 || printable.trim().split(/\s+/).length > 3;
  if (
    invoiceReferenceTextPass &&
    textRotateDeg === 0 &&
    invoiceOverflow &&
    invoiceLongValue
  ) {
    const lines = wrapTextToWidth(font, printable, fontSize, boxWidth, 8);
    const leading = fontSize + 1.35;
    lines.forEach((line, index) => {
      const lineWidth = font.widthOfTextAtSize(line, fontSize);
      let lineX = x;
      if (align === 'right') {
        lineX = Math.max(8, x + boxWidth - lineWidth);
      }
      page.drawText(line, {
        x: lineX,
        y: y - index * leading,
        size: fontSize,
        font,
        color,
      });
    });
    return;
  }
  // boxWidth keeps both alignments inside the column. Shrink the full string
  // so labels and live values stay inside the cell and are not clipped.
  if (boxWidth && boxWidth > 0) {
    while (fontSize > 3.2 && font.widthOfTextAtSize(printable, fontSize) > boxWidth) {
      fontSize -= 0.15;
    }
  }
  let drawX = x;
  let drawY = y;
  if (align === 'right') {
    const textWidth = font.widthOfTextAtSize(printable, fontSize);
    if (textRotateDeg === 90) {
      // Advance is +Y: "right" = toward higher Y (visual right after /Rotate 90).
      const end = y + (boxWidth && boxWidth > 0 ? boxWidth : textWidth);
      drawY = Math.max(8, end - textWidth);
    } else if (textRotateDeg === 270) {
      const end = y - (boxWidth && boxWidth > 0 ? boxWidth : textWidth);
      drawY = end + textWidth;
    } else {
      const rightEdge = x + (boxWidth && boxWidth > 0 ? boxWidth : textWidth);
      drawX = Math.max(8, rightEdge - textWidth);
    }
  }
  page.drawText(printable, {
    x: drawX,
    y: drawY,
    size: fontSize,
    font,
    color,
    ...(textRotateDeg ? { rotate: degrees(textRotateDeg) } : {}),
  });
}

function drawCheckMark(
  page: PDFPage,
  x: number,
  y: number,
  size: number,
  textRotateDeg = 0,
): void {
  const s = Math.max(6, Math.min(size || 8, 14));
  const color = rgb(0.05, 0.05, 0.08);
  // Keep tick geometry in the text advance frame for rotated faces.
  const rot = textRotateDeg === 90;
  page.drawLine({
    start: rot ? { x: x + s * 0.28, y } : { x, y: y + s * 0.28 },
    end: rot ? { x: x + s * 0.05, y: y + s * 0.32 } : { x: x + s * 0.32, y: y + s * 0.05 },
    thickness: 0.9,
    color,
  });
  page.drawLine({
    start: rot ? { x: x + s * 0.05, y: y + s * 0.32 } : { x: x + s * 0.32, y: y + s * 0.05 },
    end: rot ? { x: x + s * 0.72, y: y + s * 0.85 } : { x: x + s * 0.85, y: y + s * 0.72 },
    thickness: 0.9,
    color,
  });
}

type PageFrame = { left: number; right: number; top: number; bottom: number };

/** Infer the outer content box from long near-edge measured lines. */
function inferOuterFrame(
  facePage: OfficialMeasuredFace['pages'][number],
  widthPt: number,
  heightPt: number,
): PageFrame | null {
  const lines = facePage.lines || [];
  const longH = lines
    .filter((l) => Math.abs(l[1] - l[3]) < 0.75 && Math.abs(l[2] - l[0]) > widthPt * 0.55)
    .map((l) => ({ y: (l[1] + l[3]) / 2, x1: Math.min(l[0], l[2]), x2: Math.max(l[0], l[2]) }));
  const longV = lines
    .filter((l) => Math.abs(l[0] - l[2]) < 0.75 && Math.abs(l[3] - l[1]) > heightPt * 0.45)
    .map((l) => ({ x: (l[0] + l[2]) / 2, y1: Math.min(l[1], l[3]), y2: Math.max(l[1], l[3]) }));
  if (longV.length < 2) return null;
  const left = longV.reduce((best, col) => (col.x < best.x ? col : best), longV[0]);
  const right = longV.reduce((best, col) => (col.x > best.x ? col : best), longV[0]);
  if (right.x - left.x < widthPt * 0.4) return null;
  // Format-2 and peers sometimes omit one outer horizontal (top wiped from the
  // pin extract). Synthesize top/bottom from the longest vertical extents.
  let topY: number;
  let bottomY: number;
  if (longH.length >= 2) {
    const top = longH.reduce((best, row) => (row.y > best.y ? row : best), longH[0]);
    const bottom = longH.reduce((best, row) => (row.y < best.y ? row : best), longH[0]);
    topY = top.y;
    bottomY = bottom.y;
  } else {
    topY = Math.max(left.y2, right.y2);
    bottomY = Math.min(left.y1, right.y1);
    if (longH.length === 1) {
      const only = longH[0].y;
      if (Math.abs(only - bottomY) <= 2) bottomY = only;
      if (Math.abs(only - topY) <= 2) topY = only;
    }
  }
  if (topY - bottomY < heightPt * 0.4) return null;
  return { left: left.x, right: right.x, top: topY, bottom: bottomY };
}

function isInvoiceMeasuredFaceCode(code: string): boolean {
  return (
    /^INVOICE_REPORT_FORMAT_|^PURCHASE_INVOICE_REPORT_FORMAT_|^PROFORMA_INVOICE_|^LEFTOVER_INVOICE_|^LEFTOVER_PROFORMA_INVOICE_/i.test(
      code,
    ) || isRpmInvoiceMeasuredCode(code)
  );
}

/** RPM invoices often paint the page box as tall gray rails, not long vector rules. */
function inferInvoicePageRailFrame(
  facePage: OfficialMeasuredFace['pages'][number],
  widthPt: number,
  heightPt: number,
): PageFrame | null {
  const rails = (facePage.rects || []).filter((rect) => {
    const w = Number(rect[2] || 0);
    const h = Number(rect[3] || 0);
    return Number(rect[7] || 0) === 1 && w > 0.4 && w <= 3.2 && h >= heightPt * 0.45;
  });
  if (rails.length < 2) return null;
  const leftRail = rails.reduce((best, rect) =>
    Number(rect[0] || 0) < Number(best[0] || 0) ? rect : best,
  );
  const rightRail = rails.reduce((best, rect) =>
    Number(rect[0] || 0) > Number(best[0] || 0) ? rect : best,
  );
  const left = Number(leftRail[0] || 0);
  const right = Number(rightRail[0] || 0) + Number(rightRail[2] || 0);
  if (right - left < widthPt * 0.4) return null;
  const top = Math.max(
    Number(leftRail[1] || 0) + Number(leftRail[3] || 0),
    Number(rightRail[1] || 0) + Number(rightRail[3] || 0),
  );
  const bottom = Math.min(Number(leftRail[1] || 0), Number(rightRail[1] || 0));
  if (top - bottom < heightPt * 0.4) return null;
  return { left, right, top, bottom };
}

/** Re-stroke the outer frame so branding wipes cannot leave a broken box. */
function strokeOuterFrame(page: PDFPage, frame: PageFrame, thickness = 0.6): void {
  const color = ink(0, 0, 0);
  const { left, right, top, bottom } = frame;
  page.drawLine({ start: { x: left, y: top }, end: { x: right, y: top }, thickness, color });
  page.drawLine({ start: { x: left, y: bottom }, end: { x: right, y: bottom }, thickness, color });
  page.drawLine({ start: { x: left, y: bottom }, end: { x: left, y: top }, thickness, color });
  page.drawLine({ start: { x: right, y: bottom }, end: { x: right, y: top }, thickness, color });
}

/**
 * Format-29 pin (`draft_hbl_html_format29_rpm_ref_660`) has a continuous outer
 * page box, but the measured extract only has inner grid segments — restroke
 * from pin raster bounds (15.5→583, y≈21→827 on 594×842).
 */
const HBL_DRAFT_FORMAT_29_OUTER_FRAME: PageFrame = {
  left: 15.5,
  right: 583,
  top: 827,
  bottom: 21,
};

/**
 * Format-6 pin chrome: top content rule + place/date underline only.
 * Do not invent a full-width bottom outer stroke — it cuts through Printed By.
 */
function strokeHblDraftFormat6PinChrome(page: PDFPage, frame: PageFrame): void {
  const color = ink(0, 0, 0);
  const th = 0.5;
  page.drawLine({
    start: { x: frame.left, y: frame.top },
    end: { x: frame.right, y: frame.top },
    thickness: th,
    color,
  });
  const rule = HBL_DRAFT_FORMAT_6_PLACE_DATE_RULE;
  page.drawLine({
    start: { x: rule.x1, y: rule.y },
    end: { x: rule.x2, y: rule.y },
    thickness: rule.thickness,
    color,
  });
}

/** Re-stroke letterhead band edges after logo/company wipes nick the box. */
function strokeHeaderBandBox(
  page: PDFPage,
  band: ReportBrandingBox | null | undefined,
  thickness = 0.55,
): void {
  if (!band || (band.width || 0) < 40 || (band.height || 0) < 20) return;
  if (isRotatedTallHeader(band)) return;
  const color = ink(0, 0, 0);
  const x = band.x;
  const y = band.y;
  const w = band.width;
  const h = band.height;
  page.drawRectangle({
    x,
    y,
    width: w,
    height: h,
    borderWidth: thickness,
    borderColor: color,
  });
}

/**
 * Format-1 Tax Invoice India: measured pin only has a partial letterhead rule
 * (x≈180→578 @ y≈780.4), leaving a gap under the logo. Restroke full-width.
 */
function strokeInvoiceFormat1LetterheadBottom(
  page: PDFPage,
  frame: PageFrame | null,
  thickness = 0.55,
): void {
  const color = ink(0, 0, 0);
  const y = 780.4;
  const left = frame?.left ?? 16;
  const right = frame?.right ?? 578;
  page.drawLine({
    start: { x: left, y },
    end: { x: right, y },
    thickness,
    color,
  });
}

/**
 * Format-18/19: pin letterhead is a closed band — outer top @827, sides
 * @14.9/579.1, bottom rule @780.4 (two segments under logo + address).
 * Branding wipes nick the bottom rule / top edge — restroke the full header box.
 */
function strokeInvoiceFormat18HeaderBox(
  page: PDFPage,
  frame: PageFrame | null,
  thickness = 0.55,
): void {
  const color = ink(0, 0, 0);
  const left = frame?.left ?? 14.9;
  const right = frame?.right ?? 579.1;
  const top = 827;
  const bottom = 780.4;
  page.drawLine({
    start: { x: left, y: top },
    end: { x: right, y: top },
    thickness: Math.max(thickness, 1.1),
    color,
  });
  page.drawLine({
    start: { x: left, y: bottom },
    end: { x: right, y: bottom },
    thickness,
    color,
  });
  page.drawLine({
    start: { x: left, y: bottom },
    end: { x: left, y: top },
    thickness: Math.max(thickness, 1.1),
    color,
  });
  page.drawLine({
    start: { x: right, y: bottom },
    end: { x: right, y: top },
    thickness: Math.max(thickness, 1.1),
    color,
  });
}

/**
 * Format-3 Summary Invoice: pin letterhead rule is two segments @ y≈762.3
 * (16→163.6 under logo + 163.6→578 under address). Contiguous address wipe
 * nicks the right span so the header box looks open — restroke full width.
 */
function strokeInvoiceFormat3LetterheadBottom(
  page: PDFPage,
  frame: PageFrame | null,
  thickness = 0.55,
): void {
  const color = ink(0, 0, 0);
  const y = 762.3;
  const left = frame?.left ?? 16;
  const right = frame?.right ?? 578;
  page.drawLine({
    start: { x: left, y },
    end: { x: right, y },
    thickness,
    color,
  });
}

/**
 * Fit-only headerBand faces (Format-9 USA and peers): logo wipe nicks the pin
 * header top rule near the logo. Restroke a single top hairline — never a full
 * band box (that doubles the outer top and looks truncated).
 */
function strokeInvoiceFitOnlyHeaderTopHairline(
  page: PDFPage,
  frame: PageFrame | null,
  headerBand?: { x: number; y: number; width: number; height: number } | null,
  thickness = 0.55,
): void {
  const color = ink(0, 0, 0);
  // Format-9 pin: headerBand y=742.9 + height=77.1 → top ≈ 820.
  const y =
    headerBand && headerBand.height > 0
      ? headerBand.y + headerBand.height
      : 820;
  const left = headerBand?.x ?? frame?.left ?? 22;
  const right =
    headerBand != null
      ? headerBand.x + headerBand.width
      : (frame?.right ?? 573);
  page.drawLine({
    start: { x: left, y },
    end: { x: right, y },
    thickness,
    color,
  });
}

/** True when a glyph sits inside a branding chrome box (sample would double-print). */
function overlapsBrandingChromeBox(
  x: number,
  y: number,
  size: number,
  box: ReportBrandingBox | null | undefined,
  pad = 3,
  textRotateDeg = 0,
): boolean {
  if (!box) return false;
  // /Rotate 90: slot.width advances along +Y; height/size is the glyph band along X.
  // Treating width as an X extent (portrait assumption) makes Format-2 company
  // width≈716 swallow Bank Details values at y≈102.
  if (textRotateDeg === 90) {
    const band = Math.max(box.height || 0, box.size || size || 8, 8);
    const advance = Math.max(box.width || 40, 12);
    return (
      x >= box.x - pad &&
      x <= box.x + band + pad &&
      y >= box.y - pad &&
      y <= box.y + advance + pad
    );
  }
  if (textRotateDeg === 270) {
    const band = Math.max(box.height || 0, box.size || size || 8, 8);
    const advance = Math.max(box.width || 40, 12);
    return (
      x >= box.x - pad &&
      x <= box.x + band + pad &&
      y <= box.y + pad &&
      y >= box.y - advance - pad
    );
  }
  const bw = Math.max(box.width || 40, 24);
  const bh = Math.max(box.height || box.size || size || 8, size || 8);
  return x >= box.x - pad && x <= box.x + bw + pad && y >= box.y - pad && y <= box.y + bh + pad;
}

function shouldSkipSampleBrandingGlyph(
  x: number,
  y: number,
  size: number,
  text: string,
  face: OfficialMeasuredFace,
  slots: ReportBrandingSlots | undefined,
  textRotateDeg: number,
): boolean {
  if (!slots?.company && !slots?.logo) return false;
  // FORMAT_138: CARTA PORTE title / AGENTE DESPACHANTE / DATOS DEL TRANPORTISTA are static pin
  // labels in the logo/letterhead band — never sample letterhead glyphs.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_138$/i.test(face.code) &&
    /^(CARTA PORTE|AGENTE DESPACHANTE|DATOS DEL TRANPORTISTA)$/i.test(String(text || '').trim())
  ) {
    return false;
  }
  const companyInTopRight =
    Boolean(slots.company) &&
    slots.company!.y > face.heightPt * 0.78 &&
    slots.company!.x > face.widthPt * 0.42;
  // Keep form titles / section labels — except Format-1's stray letterhead
  // "TAX INVOICE" (@ y≈820) which collides with the org company name. The real
  // title lives in the blue bar (@ y≈759).
  // FORMAT_40: Destination Agent @622.7 sits just above agent value wipes
  // (@609.5) — overlap pad must not treat the section label as letterhead.
  if (
    /^(tax\s*invoice|invoice|quotation|bill of lading|multimodal|shipper|consignee|notify|client|bill\s*to|destination\s*agent|delivery\s*agent|agent at destination)$/i.test(
      text,
    )
  ) {
    if (
      /^tax\s*invoice$/i.test(text) &&
      companyInTopRight &&
      y > face.heightPt * 0.95
    ) {
      return true;
    }
    return false;
  }
  // FORMAT_147: logo @310×700 253×122 overlaps page-2 annex headers GROSS/NET WT @813.2
  // (and page-1 DRAFT / OCEAN / BOOKING labels). Keep all glyphs at y >= 680; pin demo in
  // that band is dropped by isFormat147PinDemoGlyph instead.
  if (/^HBL_DRAFT_REPORT_FORMAT_147$/i.test(face.code) && y >= 680) {
    return false;
  }
  // FORMAT_148: keep BILL OF LADING / Combined Transport / Not Negotiable / Bill of Lading No.
  // / DRAFT chips (logo @381×737 sits below the chip; letterhead below logo is dropped by
  // position in isFormat148PinDemoGlyph).
  if (/^HBL_DRAFT_REPORT_FORMAT_148$/i.test(face.code) && y >= 790) {
    return false;
  }
  // FORMAT_148: mid-right RECEIVED legal (@676.7→623) sits under letterhead y and trips
  // companyInTopRight (company @728) — keep before branding skips.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_148$/i.test(face.code) &&
    isFormat148LegalGlyph(x, y, size || 8)
  ) {
    return false;
  }
  // FORMAT_149: keep title / DRAFT / BL label band (logo fills mid-right below H 797.5; no
  // under-logo letterhead). Taken-in-charge legal kept by isFormat149LegalGlyph.
  if (/^HBL_DRAFT_REPORT_FORMAT_149$/i.test(face.code) && y >= 770) {
    return false;
  }
  if (
    /^HBL_DRAFT_REPORT_FORMAT_149$/i.test(face.code) &&
    isFormat149LegalGlyph(x, y, size || 8)
  ) {
    return false;
  }
  const boxes: Array<ReportBrandingBox | null | undefined> = [
    slots.logo,
    slots.company,
    ...(slots.addressLines || []),
    ...(slots.companyWipes || []),
    slots.issuerCompany,
    ...(slots.issuerAddressLines || []),
    slots.preparedByValue,
  ];
  if (boxes.some((b) => overlapsBrandingChromeBox(x, y, size, b, 3, textRotateDeg))) {
    return true;
  }

  // Invoice / ASN letterhead: right-side sample company+address under the header band.
  // Do not drop form field labels (Invoice No., Job No., Shipper, …).
  // Only when org chrome itself lives in that top-right band — FG_HBL_FORMAT_1 stamps
  // org in Issuing Carrier Agent (~y 580) and must keep HOUSE AIR WAYBILL / Issued by.
  if (
    !textRotateDeg &&
    companyInTopRight &&
    y > face.heightPt * 0.78 &&
    x > face.widthPt * 0.42
  ) {
    // Format-8/9: letterhead ends above INVOICE (~724). Right-col meta labels
    // 6–9 (Booking / BL / HBL / File @710→669) sit under that floor — keep them.
    // Format-14: letterhead ends above title bar H 739; meta grid (INVOICE DATE /
    // CUSTOMER ID / SHIPMENT / DUE DATE / TERMS / JOB @702→632) + Page 1 of 1
    // @722 must not be treated as sample letterhead.
    if (
      (/^INVOICE_REPORT_FORMAT_8_/i.test(face.code) ||
        /^INVOICE_REPORT_FORMAT_9_/i.test(face.code) ||
        /^INVOICE_REPORT_FORMAT_14_INVOICE$|^INVOICE_REPORT_FORMAT_15_INVOICE_FCY$|^INVOICE_REPORT_FORMAT_17_INVOICE_JASPER$/i.test(
          face.code,
        ) ||
          (isFgRpmMeasuredInvoiceCode(face.code) &&
            !/^FG_TAX_INVOICE_INDIA_FORMAT1_RPM_REF_796$|^FG_TAX_INVOICE_INDIA_RPM_REF_237$/i.test(
              face.code,
            ))) &&
      y < 730
    ) {
      return false;
    }
    // Format-16: letterhead ends above TAX INVOICE @699.3; keep meta grid values
    // (Date/Job/Shipment/HBL/Origin @685→554) that sit under companyInTopRight.
    if (
      /^INVOICE_REPORT_FORMAT_16_STANDARD_TAX_INVOICE_PREPRINTED$/i.test(face.code) &&
      y < 710
    ) {
      return false;
    }
    // Format-1/20 / Proforma / Purchase-2 / 18/19: letterhead ends above title
    // bar; keep body meta (Bill To / Client / Job / messrs) under companyInTopRight.
    if (
      /^INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA$|^INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA$|^PROFORMA_INVOICE_ALL_CHARGES_REPORT_FORMAT$|^PROFORMA_INVOICE_REPORT_FORMAT_1_PROFORMA_INVOICE_ALL_CHARGES$|^PROFORMA_INVOICE_REPORT_FORMAT_2_PROFORMA_INVOICE_ALL_CHARGES$|^PURCHASE_INVOICE_REPORT_FORMAT_2$|^INVOICE_REPORT_FORMAT_18_LAND_FREIGHT_TRANSPORTATION_INVOICE$|^INVOICE_REPORT_FORMAT_19_DEBIT_NOTE_VIETNAM$|^FG_INVOICE_FORMAT6_RPM_REF_691$/i.test(
        face.code,
      ) &&
      y < 780
    ) {
      return false;
    }
    // Format-3/21: letterhead ends above INVOICE/TAX INVOICE (~732); keep Client
    // / Invoice No meta under companyInTopRight.
    if (
      /^INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE$|^INVOICE_REPORT_FORMAT_21_WAREHOUSE_INVOICE$/i.test(
        face.code,
      ) &&
      y < 750
    ) {
      return false;
    }
    // Purchase Invoice Format-1: letterhead ends above PURCHASE INVOICE @736.5.
    if (/^PURCHASE_INVOICE_REPORT_FORMAT_1$/i.test(face.code) && y < 740) {
      return false;
    }
    if (
      /^(?:\d+\.?\s*)?(Invoice|Job|Shipper|Consignee|Bill|Client|Customer|Due|MBL|MAWB|HAWB|HBL|Shipment|Terms|Page|Date|Department|Currency|Reference|IGM|TRN|HOUSE|Non\s*Negotiable|Not\s*negotiable|Issued|B\/L\s*Number|B\/L\s*No|Ref\s*No|Registered\s*No|DRAFT|Booking|File|Prepared|Preparer|Quote|Carrier|Payable|ETD|ETA|Port|Place|Move|Voyage|Origin|Final|BL\b)/i.test(
        text,
      )
    ) {
      return false;
    }
    // FORMAT_26: keep pin B/L Number value in the top-right chip (logo/company
    // sit below H 785.5). Live value is restamped when entityBound.
    if (
      /^HBL_DRAFT_REPORT_FORMAT_26$/i.test(face.code) &&
      y > 780 &&
      x >= 390
    ) {
      return false;
    }
    // FORMAT_27: keep B/L No. / Ref No. / Not negotiable chip runs (logo sits
    // below H 786; issuer company is right of logo @423,749.5).
    if (
      /^HBL_DRAFT_REPORT_FORMAT_27$/i.test(face.code) &&
      y >= 770 &&
      x >= 387
    ) {
      return false;
    }
    // FORMAT_36: keep B/L NO. / Shipment Reference chip runs (issuer company
    // sits @309,712.5 under the chips; logo below @623.4).
    if (
      /^HBL_DRAFT_REPORT_FORMAT_36$/i.test(face.code) &&
      y >= 730 &&
      x >= 300
    ) {
      return false;
    }
  // FORMAT_40: keep MTD / Bill of Lading chips + DRAFT (logo @374×712 under
  // DRAFT @779.6; issuer under logo @690.7).
  if (
    /^HBL_DRAFT_REPORT_FORMAT_40$/i.test(face.code) &&
    y >= 770 &&
    x >= 300
  ) {
    return false;
  }
  // FORMAT_136: keep MTD Number / Shipment Reference chip labels (logo @385×721 under chips;
  // company sits in the top-right band so the generic letterhead skip would erase "MTD Number").
  if (
    /^HBL_DRAFT_REPORT_FORMAT_136$/i.test(face.code) &&
    y >= 770 &&
    x >= 300
  ) {
    return false;
  }
  // FORMAT_139: keep BL/MTD Number / Shipment Reference Number chip labels (@788.7 / @768.7;
  // letterhead sits right of the small logo under the chips).
  if (
    /^HBL_DRAFT_REPORT_FORMAT_139$/i.test(face.code) &&
    y >= 765 &&
    x >= 300
  ) {
    return false;
  }
  // FORMAT_140: keep Bill of Lading No. label + CREATED chip (@793.3; logo sits below the chip,
  // letterhead glyphs under the logo are dropped by position).
  if (
    /^HBL_DRAFT_REPORT_FORMAT_140$/i.test(face.code) &&
    y >= 785 &&
    x >= 300
  ) {
    return false;
  }
  // FORMAT_142: keep MTD/ B/L Number + Reference chip labels (@788.7 / @773.7); the Fresa
  // letterhead sits below the logo (dropped by position in `isFormat142PinDemoGlyph`).
  if (
    /^HBL_DRAFT_REPORT_FORMAT_142$/i.test(face.code) &&
    y >= 765 &&
    x >= 300
  ) {
    return false;
  }
  // FORMAT_143: keep the BL NO . : label (@356,808.2); the Fresa letterhead sits below the logo
  // (dropped by position in `isFormat143PinDemoGlyph`).
  if (
    /^HBL_DRAFT_REPORT_FORMAT_143$/i.test(face.code) &&
    y >= 800 &&
    x >= 300
  ) {
    return false;
  }
  // FORMAT_144: keep BILL OF LADING title (@242.5,803.9) + B/L label (@303,786.3); logo sits
  // below the chip and the pin has no under-logo letterhead glyphs.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_144$/i.test(face.code) &&
    y >= 780 &&
    x >= 240
  ) {
    return false;
  }
  // FORMAT_145: keep BILL OF LADING / DRAFT / NOT NEGOTIABLE + Bill of Lading No.: label;
  // logo sits below the chip (no under-logo letterhead).
  if (
    /^HBL_DRAFT_REPORT_FORMAT_145$/i.test(face.code) &&
    y >= 785
  ) {
    return false;
  }
  // FORMAT_146: keep Consigner label band; BL value above logo is dropped by position.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_146$/i.test(face.code) &&
    y >= 805 &&
    x < 300
  ) {
    return false;
  }
  // FORMAT_141: keep Bill of Lading No. label + CREATED chip (@798.7) and the title band
  // (Not Negotiable / BILL OF LADING / Combined Transport @812–814); logo sits below the chip and
  // the pin has no letterhead glyphs, so nothing right-column is a sample branding glyph.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_141$/i.test(face.code) &&
    y >= 795
  ) {
    return false;
  }
  // FORMAT_47: keep MTD Number / Shipment Reference chips (logo @385×721 under chips).
  if (
    /^HBL_DRAFT_REPORT_FORMAT_47$/i.test(face.code) &&
    y >= 770 &&
    x >= 300
  ) {
    return false;
  }
  // FORMAT_51: keep MTD Number / Shipment Reference chips (logo @352×660 under DRAFT).
  if (
    /^HBL_DRAFT_REPORT_FORMAT_51$/i.test(face.code) &&
    y >= 770 &&
    x >= 300
  ) {
    return false;
  }
  // FORMAT_52: keep DRAFT + MTD / Reference chips (logo @395×695 under chips).
  if (
    /^HBL_DRAFT_REPORT_FORMAT_52$/i.test(face.code) &&
    y >= 760 &&
    x >= 280
  ) {
    return false;
  }
  // FORMAT_53: keep title + MTD / Shipment Reference chips (logo mid-right under chips).
  if (
    /^HBL_DRAFT_REPORT_FORMAT_53$/i.test(face.code) &&
    y >= 750 &&
    x >= 100
  ) {
    return false;
  }
  // FORMAT_54: keep title + Country / BL / F-Agent chips (logo under H 646.5).
  if (
    /^HBL_DRAFT_REPORT_FORMAT_54$/i.test(face.code) &&
    y >= 740 &&
    x >= 100
  ) {
    return false;
  }
  // FORMAT_55: keep title + MTD / Shipment Reference chips (logo mid-right under chips).
  if (
    /^HBL_DRAFT_REPORT_FORMAT_55$/i.test(face.code) &&
    y >= 750 &&
    x >= 100
  ) {
    return false;
  }
  // FORMAT_56: keep title + Bill/Lading Number / Shipper's Reference chips.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_56$/i.test(face.code) &&
    y >= 740 &&
    x >= 100
  ) {
    return false;
  }
  // FORMAT_59: keep DRAFT + MTD / Shipment Reference chips (logo @386×705 under chips).
  if (
    /^HBL_DRAFT_REPORT_FORMAT_59$/i.test(face.code) &&
    y >= 750 &&
    x >= 280
  ) {
    return false;
  }
  // FORMAT_65: keep MULTI-MODAL title + MTO Number / HBL chips (logo @350×660 under chips).
  if (
    /^HBL_DRAFT_REPORT_FORMAT_65$/i.test(face.code) &&
    y >= 740 &&
    x >= 12
  ) {
    return false;
  }
  // FORMAT_66: keep DRAFT / BILL OF LADING + Document / B/L / Export Reference chips.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_66$/i.test(face.code) &&
    y >= 740 &&
    x >= 20
  ) {
    return false;
  }
  // FORMAT_128: keep BILL OF LADING title stack + B/L No. / Booking No. chip labels
  // (Delivery Agent org chrome sits below H 743.5 — trips companyInTopRight).
  if (
    /^HBL_DRAFT_REPORT_FORMAT_128$/i.test(face.code) &&
    y >= 780 &&
    x >= 20
  ) {
    return false;
  }
  // FORMAT_69: keep MULTIMODAL title + DRAFT + NOT NEGOTIABLE.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_69$/i.test(face.code) &&
    y >= 780 &&
    x >= 12
  ) {
    return false;
  }
  // FORMAT_70: keep MULTIMODAL title + BL/MTD / Shipping Reference chips.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_70$/i.test(face.code) &&
    y >= 760 &&
    x >= 20
  ) {
    return false;
  }
  // FORMAT_72: keep BILL OF LADING title + BOOKING / BL chips.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_72$/i.test(face.code) &&
    y >= 760 &&
    x >= 20
  ) {
    return false;
  }
  // FORMAT_75: keep Bill of lading title + SHIPPERS REFERENCE / B/L chips.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_75$/i.test(face.code) &&
    y >= 760 &&
    x >= 20
  ) {
    return false;
  }
  // FORMAT_77: keep MULTIMODAL title + MTO/DGS + MTD / BOOKING chips.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_77$/i.test(face.code) &&
    y >= 760 &&
    x >= 20
  ) {
    return false;
  }
  // FORMAT_83: keep MULTI-MODAL title + MTD / Shipment Reference chips + DRAFT.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_83$/i.test(face.code) &&
    ((y >= 760 && x >= 20) || (y >= 150 && y <= 165 && x >= 500 && /DRAFT/i.test(text)))
  ) {
    return false;
  }
  // FORMAT_89: keep MULTI-MODAL title + Reg / MTD / FMC chips + DRAFT.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_89$/i.test(face.code) &&
    ((y >= 760 && x >= 20) || (y >= 160 && y <= 180 && x >= 450 && /DRAFT/i.test(text)))
  ) {
    return false;
  }
  // FORMAT_90: keep BILL OF LADING title + MTD / Shipment Reference chips.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_90$/i.test(face.code) &&
    y >= 760 &&
    x >= 20
  ) {
    return false;
  }
  // FORMAT_95: keep MULTIMODAL title + DRAFT + Bill of Lading / Shipment Reference chips.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_95$/i.test(face.code) &&
    y >= 760 &&
    x >= 20
  ) {
    return false;
  }
  // FORMAT_96: keep COMBINED TRANSPORT title + B/L Number chip.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_96$/i.test(face.code) &&
    y >= 760 &&
    x >= 20
  ) {
    return false;
  }
  // FORMAT_97: keep BILL OF LADING title + Bill/Lading Number + Shipper's Reference chips.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_97$/i.test(face.code) &&
    y >= 740 &&
    x >= 20
  ) {
    return false;
  }
  // FORMAT_99: keep BILL OF LADING title + BL No. chip.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_99$/i.test(face.code) &&
    y >= 750 &&
    x >= 20
  ) {
    return false;
  }
  // FORMAT_100: keep BILL OF LADING title + FOR PORT-TO-PORT (not title FRESA).
  if (
    /^HBL_DRAFT_REPORT_FORMAT_100$/i.test(face.code) &&
    y >= 760 &&
    x >= 20 &&
    !/FRESA\s*DEMO/i.test(text)
  ) {
    return false;
  }
  // FORMAT_101: keep MULTIMODAL title + MTD Number / Shipment Reference chips.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_101$/i.test(face.code) &&
    y >= 780 &&
    x >= 20
  ) {
    return false;
  }
  // FORMAT_102: keep MULTIMODAL title + CREATED + MTD Number / Shipment Reference chips.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_102$/i.test(face.code) &&
    y >= 760 &&
    x >= 20
  ) {
    return false;
  }
  // FORMAT_107: keep BILL OF LADING title + CREATED + Bill/Lading Number chips.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_107$/i.test(face.code) &&
    y >= 780 &&
    x >= 20
  ) {
    return false;
  }
  // FORMAT_109: keep BILL OF LADING title + DOCUMENT NUMBER / B/L NUMBER chips.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_109$/i.test(face.code) &&
    y >= 760 &&
    x >= 20
  ) {
    return false;
  }
  // FORMAT_114: keep B/L No chip + CREATED.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_114$/i.test(face.code) &&
    y >= 790 &&
    x >= 20
  ) {
    return false;
  }
  // FORMAT_116: keep MULTIMODAL title + CREATED + MTD Number / Shipment Reference chips.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_116$/i.test(face.code) &&
    y >= 760 &&
    x >= 20
  ) {
    return false;
  }
  // FORMAT_117: keep HOUSE BILL OF LADING title + CREATED + House Bill chip.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_117$/i.test(face.code) &&
    y >= 790 &&
    x >= 20
  ) {
    return false;
  }
  // FORMAT_67: keep MULTIMODAL title + DRAFT + MTD / Shipment Reference chips.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_67$/i.test(face.code) &&
    y >= 760 &&
    x >= 20
  ) {
    return false;
  }
  // FORMAT_60: keep DRAFT + Reference / BL chips (logo @341×675 under chips).
  if (
    /^HBL_DRAFT_REPORT_FORMAT_60$/i.test(face.code) &&
    y >= 760 &&
    x >= 300
  ) {
    return false;
  }
  // FORMAT_61: keep DRAFT + BILL OF LADING title stack + BL/Ref chips.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_61$/i.test(face.code) &&
    y >= 745 &&
    x >= 290
  ) {
    return false;
  }
  // FORMAT_63: keep title + BILL OF LADING NO chip (logo under H 614.5).
  if (
    /^HBL_DRAFT_REPORT_FORMAT_63$/i.test(face.code) &&
    y >= 770 &&
    x >= 150
  ) {
    return false;
  }
  // FORMAT_48: keep Booking / BL chips + DRAFT (logo @302×661.8 under chips).
  if (
    /^HBL_DRAFT_REPORT_FORMAT_48$/i.test(face.code) &&
    y >= 790 &&
    x >= 300
  ) {
    return false;
  }
  // FORMAT_49: keep BILL OF LADING NO. / Customs / Shipper / Forwarder chips.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_49$/i.test(face.code) &&
    y >= 700 &&
    x >= 300
  ) {
    return false;
  }
  // FORMAT_50: keep DRAFT HBL title band + SHIPPPER'S REFERENCE / B/L / CARRIER.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_50$/i.test(face.code) &&
    y >= 750 &&
    x >= 70
  ) {
    return false;
  }
  // FORMAT_84: keep DRAFT HBL title band + SHIPPPER'S REFERENCE / B/L / CARRIER.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_84$/i.test(face.code) &&
    y >= 750 &&
    x >= 70
  ) {
    return false;
  }
  // FORMAT_85: keep DRAFT / for Ocean title band + Doc/B/L chips above logo cell.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_85$/i.test(face.code) &&
    y >= 730 &&
    x >= 20
  ) {
    return false;
  }
  // FORMAT_86: keep DRAFT title + Shipper/Consignee/Notify labels (logo fills right).
  if (
    /^HBL_DRAFT_REPORT_FORMAT_86$/i.test(face.code) &&
    y >= 790 &&
    x < 320
  ) {
    return false;
  }
  // FORMAT_87: keep BILL OF LADING + DRAFT + Doc/BL chip labels above logo cell.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_87$/i.test(face.code) &&
    y >= 790 &&
    x >= 20
  ) {
    return false;
  }
  // FORMAT_88: keep Shipper/Consignee/Notify labels + Booking/BL chips (logo fills right).
  if (
    /^HBL_DRAFT_REPORT_FORMAT_88$/i.test(face.code) &&
    y >= 800 &&
    x < 320
  ) {
    return false;
  }
  // FORMAT_92: keep BILL OF LADING title + Booking/BL chips above logo cell.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_92$/i.test(face.code) &&
    y >= 760 &&
    x >= 20
  ) {
    return false;
  }
    // FORMAT_42: keep BILL OF LADING FOR / OCEAN / MULTIMODAL + Bill of Lading
    // No. chip (Delivery Agent company @706.5 trips companyInTopRight).
    if (
      /^HBL_DRAFT_REPORT_FORMAT_42$/i.test(face.code) &&
      y >= 770 &&
      x >= 300
    ) {
      return false;
    }
    return true;
  }
  // Ocean HBL agent column sample address (MAGIC FRESA DEMO block) — not legal body.
  // FG_HBL_FORMAT_1 stamps org on the LEFT (Issuing Carrier Agent); the right mid
  // band is Accounting Information + HAWB contract legalese — never skip it.
  // FG_HBL_FORMAT_20 / HBL_DRAFT_REPORT_FORMAT_25 right column is Booking/BL +
  // Export/Forwarding/Origin labels + Delivery Agent — overlap/companyWipes clear
  // FRESA DEMO; never blanket-skip the band (that erased Booking/BL values).
  // FORMAT_26 right column is issuer chrome + legal clauses — blanket skip
  // erased the terms block beside Notify/routing.
  // FORMAT_27 right column is B/L chips + issuer + Not negotiable + delivery agent
  // + LCL-FCL service — blanket skip erased those labels.
  // FORMAT_36 right column is B/L chips + issuer + contact + multimodal legal
  // (@590→) — blanket skip erased the opening legal lines.
  // FORMAT_40 right column is MTD/BL chips + DRAFT + logo/issuer + Destination
  // Agent — blanket skip erased DRAFT / Destination Agent / chip labels.
  // FORMAT_41 right column is Bill of Lading title + ICC clauses + Delivery
  // Agent — blanket skip erased "for combined transport" / ICC / Delivery Agent.
  // FORMAT_42 right column is title + DRAFT + Delivery Agent + Country of Origin
  // / Pre carriage / Place of Receipt — blanket skip erased those labels.
  // FORMAT_43 right column is title + DRAFT + logo + mid-right legal — blanket
  // skip erased the Received-by-the-Carrier clause above routing.
  // FORMAT_44 right column is BL chip + logo/issuer + Agent at Destination —
  // blanket skip erased Bill of Lading No. / Agent at Destination labels.
  // FORMAT_45 right column is NON NEGOTIABLE / B/L chip + logo + For Delivery —
  // blanket skip erased "For Delivery of Goods, please apply to:".
  // FORMAT_46 right column is BL chip + logo + Delivery Agent —
  // blanket skip erased Delivery Agent / BL labels.
  // FORMAT_47 right column is MTD chips + logo + mid-right legal + Delivery Agent —
  // blanket skip erased MTD / Shipment Reference / Delivery Agent / legal.
  // FORMAT_48 right column is DRAFT + Booking/BL + logo + RECEIVED/tariff legal —
  // blanket skip erased those labels (Delivery Agent is bottom LEFT).
  // FORMAT_49 right column is BL/Customs chips + logo/issuer + HOUSE BILL title —
  // blanket skip erased those labels (For Delivery agent is bottom LEFT).
  // FORMAT_50 right column is B/L chips + CARRIER logo/issuer + Destination Agent —
  // blanket skip erased those labels.
  // FORMAT_84 right column is B/L chips + CARRIER logo + Destination Agent —
  // blanket skip erased those labels.
  // FORMAT_85 right column is Doc/B/L/Ref chips + logo + FORWARDING / FOR DELIVERY —
  // blanket skip erased those labels / RECEIVED legal.
  // FORMAT_86 right column is logo + Received legal + Party to contact —
  // blanket skip erased those labels / legal / DRAFT.
  // FORMAT_87 right column is Doc/BL chips + logo + FORWARDING / Delivery Agent —
  // blanket skip erased those labels / In-witness legal.
  // FORMAT_88 right column is Booking/BL chips + logo + Party to contact —
  // blanket skip erased those labels (legal is bottom LEFT).
  // FORMAT_51 right column is MTD chips + DRAFT + logo + Received legal + Delivery Agent —
  // blanket skip erased those labels.
  // FORMAT_52 right column is DRAFT + MTD chips + logo/issuer + Destination Agent —
  // blanket skip erased those labels.
  // FORMAT_53 right column is title + MTD chips + large logo cell —
  // blanket skip erased those labels (For Delivery Apply to is bottom LEFT).
  // FORMAT_54 right column is Country/BL chips + logo + For Delivery Please apply to —
  // blanket skip erased those labels / Jurisdiction header.
  // FORMAT_55 right column is title + MTD chips + large logo cell —
  // blanket skip erased those labels (For Delivery Apply to is bottom LEFT).
  // FORMAT_56 right column is BL chips + logo + RECEIVED legal + DRAFT —
  // blanket skip erased those labels (Delivery Agent is bottom LEFT).
  // FORMAT_59 right column is DRAFT + MTD chips + logo/issuer + Taken-in-charge —
  // blanket skip erased those labels (Delivery Agent is bottom LEFT).
  // FORMAT_60 right column is BL/Reference chips + logo + Delivery Agent —
  // blanket skip erased those labels.
  // FORMAT_61 right column is title + DRAFT + BL/Ref chips + logo + Delivery Agent —
  // blanket skip erased those labels.
  // FORMAT_63 right column is BL chip + logo + Delivery apply-to —
  // blanket skip erased those labels (DRAFT/NON-NEGOTIABLE sit mid-page).
  // FORMAT_64 right column is logo + Bill of Lading title + ICC + Delivery Agent —
  // blanket skip erased "for combined transport" / ICC / Delivery Agent.
  // FORMAT_65 right column is MTO/HBL chips + logo + Taken-in-charge + Delivery Agent —
  // blanket skip erased those labels / legal.
  // FORMAT_66 right column is Document/B/L/Export chips + Delivery Agent —
  // blanket skip erased those labels.
  // FORMAT_67 right column is MTD/Ref chips + logo + Taken-in-charge + Delivery Agent —
  // blanket skip erased those labels / legal.
  // FORMAT_69 right column is logo mid-right above Place of Receipt —
  // blanket skip erased title/DRAFT (Delivery Agent is bottom LEFT).
  // FORMAT_70 right column is BL/MTD chips + mid-right Taken-in-charge legal —
  // blanket skip erased those labels (Delivery Agent is bottom LEFT).
  // FORMAT_72 right column is BOOKING/BL chips + FORWARDING / FOR DELIVERY —
  // blanket skip erased those labels / RECEIVED legal.
  // FORMAT_75 right column is SHIPPERS REF / B/L chips + CARRIER / DESTINATION —
  // blanket skip erased those labels / As Agency.
  // FORMAT_77 right column is MTD/BOOKING chips + mid-right logo + Taken-in-charge —
  // blanket skip erased those labels (Delivery Agent is bottom LEFT).
  // FORMAT_83 right column is MTD/Ref chips + mid-right Taken-in-charge + Delivery Agent —
  // blanket skip erased those labels / legal / DRAFT.
  // FORMAT_89 right column is Reg/MTD/FMC chips + logo + Taken-in-charge + To Obtain Delivery —
  // blanket skip erased those labels / legal / DRAFT.
  // FORMAT_90 right column is MTD/Shipment Ref chips + mid-right logo + Taken-in-charge —
  // blanket skip erased those labels / legal (Delivery Agent is bottom LEFT).
  // FORMAT_92 right column is Booking/BL chips + logo + FOR DELIVERY PLEASE CONTACT —
  // blanket skip erased those labels / RECEIVED legal.
  if (
    /^(HBL_|FG_HBL_)/i.test(face.code) &&
    !/^FG_HBL_FORMAT_1$/i.test(face.code) &&
    !/^FG_HBL_FORMAT_20$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_25$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_26$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_27$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_36$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_40$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_41$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_42$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_43$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_44$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_45$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_46$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_47$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_48$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_49$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_50$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_51$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_52$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_53$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_54$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_55$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_56$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_59$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_60$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_61$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_63$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_64$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_65$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_66$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_67$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_69$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_70$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_72$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_75$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_77$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_83$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_84$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_85$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_86$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_87$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_88$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_89$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_90$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_92$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_95$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_96$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_97$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_99$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_100$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_101$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_102$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_107$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_109$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_114$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_116$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_117$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_118$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_120$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_122$/i.test(face.code) &&
    // FORMAT_128 right column is B/L/Booking chips + Delivery Agent + Country /
    // Precarriage / Place of Receipt labels — blanket skip erased those labels.
    !/^HBL_DRAFT_REPORT_FORMAT_128$/i.test(face.code) &&
    // FORMAT_129 right column is B/L chip + logo/issuer + Agent at Destination —
    // blanket skip erased "Agent at Destination" / "Bill of Lading No." labels.
    !/^HBL_DRAFT_REPORT_FORMAT_129$/i.test(face.code) &&
    // FORMAT_134 right column is B/L chip + logo/letterhead + RECEIVED legal —
    // blanket skip erased the legal (letterhead demo glyphs are dropped by position).
    !/^HBL_DRAFT_REPORT_FORMAT_134$/i.test(face.code) &&
    // FORMAT_135 right column is title chip + B/L + logo/letterhead + Received legal —
    // letterhead demo glyphs are dropped by position (`isFormat135PinDemoGlyph`).
    !/^HBL_DRAFT_REPORT_FORMAT_135$/i.test(face.code) &&
    // FORMAT_136 right column is MTD/Ref chips + logo/letterhead + Taken-in-charge legal —
    // letterhead demo glyphs are dropped by position (`isFormat136PinDemoGlyph`).
    !/^HBL_DRAFT_REPORT_FORMAT_136$/i.test(face.code) &&
    // FORMAT_137 right column holds BILL OF LADING NO. / BOOKING NO. / EXPORT REFERENCES /
    // FORWARDING AGENT / FOR DELIVERY labels + DRAFT — demo values are dropped by position
    // (`isFormat137PinDemoGlyph`); a blanket skip would erase those static labels.
    !/^HBL_DRAFT_REPORT_FORMAT_137$/i.test(face.code) &&
    // FORMAT_138 right column holds CARTA PORTE / AGENTE DESPACHANTE / DATOS DEL TRANPORTISTA
    // labels + logo band — demo glyphs are dropped by position (`isFormat138PinDemoGlyph`).
    !/^HBL_DRAFT_REPORT_FORMAT_138$/i.test(face.code) &&
    // FORMAT_139 right column holds MULTI- MODAL / BL chips + logo/letterhead + Taken-in-charge
    // legal + To Obtain Delivery Contact — demo glyphs dropped by position (isFormat139PinDemoGlyph).
    !/^HBL_DRAFT_REPORT_FORMAT_139$/i.test(face.code) &&
    // FORMAT_140 right column holds BL / CREATED chip + logo/letterhead + Agent at Destination +
    // RECEIVED legal — demo glyphs dropped by position (isFormat140PinDemoGlyph).
    !/^HBL_DRAFT_REPORT_FORMAT_140$/i.test(face.code) &&
    // FORMAT_141 right column holds BL / CREATED chip + logo + Agent at Destination label + dense
    // legal — demo glyphs dropped by position (isFormat141PinDemoGlyph).
    !/^HBL_DRAFT_REPORT_FORMAT_141$/i.test(face.code) &&
    // FORMAT_142 right column holds MTD/Reference chips + logo/letterhead + MTO row — demo
    // glyphs dropped by position (isFormat142PinDemoGlyph).
    !/^HBL_DRAFT_REPORT_FORMAT_142$/i.test(face.code) &&
    // FORMAT_143 right column holds BL NO row + logo/letterhead + delivery agent — demo glyphs
    // dropped by position (isFormat143PinDemoGlyph).
    !/^HBL_DRAFT_REPORT_FORMAT_143$/i.test(face.code) &&
    // FORMAT_144 right column holds B/L chip + logo + Delivery Agent's Address — demo glyphs
    // dropped by position (isFormat144PinDemoGlyph).
    !/^HBL_DRAFT_REPORT_FORMAT_144$/i.test(face.code) &&
    // FORMAT_145 right column holds BL chip + logo + AGENT DETAILS — demo glyphs dropped by
    // position (isFormat145PinDemoGlyph).
    !/^HBL_DRAFT_REPORT_FORMAT_145$/i.test(face.code) &&
    // FORMAT_146 right column holds BL + logo + mid-right agent — demo glyphs dropped by
    // position (isFormat146PinDemoGlyph).
    !/^HBL_DRAFT_REPORT_FORMAT_146$/i.test(face.code) &&
    // FORMAT_147 right column holds BOOKING/BL chips + logo + PARTY TO CONTACT — demo glyphs
    // dropped by position (isFormat147PinDemoGlyph).
    !/^HBL_DRAFT_REPORT_FORMAT_147$/i.test(face.code) &&
    // FORMAT_148 right column holds BL/DRAFT + logo/letterhead + Agent at Destination — demo
    // glyphs dropped by position (isFormat148PinDemoGlyph).
    !/^HBL_DRAFT_REPORT_FORMAT_148$/i.test(face.code) &&
    // FORMAT_149 right column holds BL/MTD + DRAFT + logo + Taken-in-charge legal — demo glyphs
    // dropped by position (isFormat149PinDemoGlyph).
    !/^HBL_DRAFT_REPORT_FORMAT_149$/i.test(face.code) &&
    x > face.widthPt * 0.48 &&
    y > face.heightPt * 0.68 &&
    y < face.heightPt * 0.92
  ) {
    // Format-29 right-column form labels must stay (MTD / B/L.No, Job No, Booking).
    return !/^(F\/Agent|Bill of Lading|B\/L No|Delivery Agent|Destination Agent|MTD\s*\/|Job\s*No|Booking\s*No)/i.test(
      text,
    );
  }
  return false;
}

/** Tall left strip used by /Rotate 90 landscape samples (Format-2 Tax Invoice India). */
function isRotatedTallHeader(band: ReportBrandingBox | null | undefined): boolean {
  return Boolean(band && (band.height || 0) > (band.width || 1) * 2);
}

/**
 * Keep logo/company inside the letterhead band and below the outer top border
 * so the page frame stays intact (Format-4 Standard Tax Invoice pattern).
 * Skips /Rotate 90 tall strips — those use X as the visual vertical axis.
 */
function fitSlotsInsideHeaderBand(
  slots: ReportBrandingSlots,
  frame: PageFrame | null,
): ReportBrandingSlots {
  const band = slots.headerBand;
  if (!band || (band.height || 0) < 24) return slots;
  // Rotated landscape letterheads are already measured in mediaBox space.
  if (isRotatedTallHeader(band)) return slots;
  const bandTop = band.y + band.height;
  const maxTop = Math.min(bandTop - 4, frame ? frame.top - 4 : bandTop - 4);
  let logo = slots.logo;
  if (logo) {
    const height = Math.min(logo.height || 40, Math.max(24, band.height - 16));
    let y = logo.y;
    if (y + height > maxTop) y = maxTop - height;
    if (y < band.y + 4) y = band.y + 4;
    const x = Math.max(logo.x, band.x + 4);
    logo = { ...logo, x, y, height };
  }
  let company = slots.company;
  if (company) {
    const size = company.size || company.height || 12;
    let y = company.y;
    if (y + size > maxTop) y = maxTop - size;
    if (logo && y > logo.y + logo.height - 2) {
      y = Math.min(y, logo.y + logo.height - 4);
    }
    if (y < band.y + 8) y = band.y + Math.min(band.height - 12, 48);
    company = { ...company, y };
  }
  return { ...slots, logo, company };
}

/**
 * Fresa footer: label then value along the footer axis, with a small gap.
 * Prevents "Printed Date :" colliding with the timestamp (Format-2 / all faces).
 */
function footerValueBox(
  label: ReportBrandingBox | null | undefined,
  value: ReportBrandingBox | null | undefined,
  text: string,
  textRotateDeg: number,
  maxAdvance?: number,
): ReportBrandingBox | null {
  if (!label && !value) return null;
  const size = value?.size || label?.size || 7;
  const needed = Math.max(36, text.length * size * 0.52 + 6);
  const advance = maxAdvance && maxAdvance > 0 ? Math.min(needed, maxAdvance) : needed;
  if (textRotateDeg === 90) {
    const x = value?.x ?? label?.x ?? 0;
    const labelEnd = label ? label.y + (label.width || Math.max(40, size * 6)) : null;
    const y = Math.max(value?.y ?? 0, labelEnd != null ? labelEnd + 3 : 0);
    return { x, y, width: advance, height: size, size };
  }
  const y = value?.y ?? label?.y ?? 0;
  const labelEnd = label ? label.x + (label.width || Math.max(40, size * 6)) : null;
  const x = Math.max(value?.x ?? 0, labelEnd != null ? labelEnd + 3 : 0);
  return { x, y, width: advance, height: size, size };
}

/** True when a wipe box sits on the footer strip (not body content). */
function isFooterStripWipe(
  box: ReportBrandingBox | null | undefined,
  textRotateDeg: number,
  pageWidth: number,
  pageHeight: number,
): boolean {
  if (!box) return false;
  if (textRotateDeg === 90) return box.x > pageWidth - 55;
  if (textRotateDeg === 270) return box.x < 55;
  return box.y < 55 || box.y + (box.height || 0) < 60;
}

/** Light title strip between two long horizontals when a centred title sits there. */
function paintTitleBands(
  page: PDFPage,
  facePage: OfficialMeasuredFace['pages'][number],
  widthPt: number,
  frame: PageFrame | null,
): void {
  const lines = facePage.lines || [];
  const horiz = lines
    .filter((l) => Math.abs(l[1] - l[3]) < 0.75 && Math.abs(l[2] - l[0]) > widthPt * 0.55)
    .map((l) => (l[1] + l[3]) / 2)
    .sort((a, b) => b - a);
  const titles = (facePage.texts || []).filter((t) =>
    /^(tax\s*invoice|invoice|quotation|delivery\s*order|arrival\s*notice|debit\s*note|credit\s*note)$/i.test(
      plainLabel(t[0] || ''),
    ),
  );
  if (!titles.length || horiz.length < 2) return;
  const left = frame?.left ?? 20;
  const right = frame?.right ?? widthPt - 20;
  for (const title of titles) {
    const ty = title[2];
    // Invoice pins already paint a blue/cyan TAX INVOICE bar via face rects.
    // A grey fill here shows as a white patch on Formats 3/5/11/16/etc.
    if (resolveInvoiceTitleBandFill(facePage, ty)) continue;
    let above: number | null = null;
    let below: number | null = null;
    for (const y of horiz) {
      if (y > ty + 2 && (above === null || y < above)) above = y;
      if (y < ty - 2 && (below === null || y > below)) below = y;
    }
    if (above === null || below === null) continue;
    const height = above - below;
    if (height < 12 || height > 36) continue;
    page.drawRectangle({
      x: left,
      y: below,
      width: Math.max(40, right - left),
      height,
      color: rgb(0.953, 0.953, 0.953),
    });
  }
}

const invoicePanelWipe = new WeakMap<
  PDFPage,
  { y0: number; y1: number; color: ReturnType<typeof rgb> }
>();

function wipeBox(
  page: PDFPage,
  box: ReportBrandingBox | null | undefined,
  pad = 1,
  clamp?: PageFrame | null,
): void {
  if (!box) return;
  let x = Math.max(0, box.x - pad);
  let y = Math.max(0, box.y - pad);
  let width = Math.max(4, (box.width || 40) + pad * 2);
  let height = Math.max(4, (box.height || box.size || 8) + pad * 2);
  // Never erase the outer page frame with branding wipes.
  if (clamp) {
    const inset = 1.25;
    const maxX = clamp.right - inset;
    const maxY = clamp.top - inset;
    const minX = clamp.left + inset;
    const minY = clamp.bottom + inset;
    x = Math.max(x, minX);
    y = Math.max(y, minY);
    width = Math.min(width, Math.max(2, maxX - x));
    height = Math.min(height, Math.max(2, maxY - y));
  }
  const panel = invoicePanelWipe.get(page);
  const midY = y + height / 2;
  const onPanel = Boolean(panel && midY >= panel.y0 && midY <= panel.y1);
  page.drawRectangle({
    x,
    y,
    width,
    height,
    color: onPanel && panel ? panel.color : rgb(1, 1, 1),
  });
}

/**
 * Wipe a text slot. On /Rotate 90 faces, slot.width is the advance along +Y and
 * height/size is the glyph band along X — do not treat width as an X extent or
 * the wipe erases Client/IGM/table cells across the page.
 */
function wipeTextSlot(
  page: PDFPage,
  box: ReportBrandingBox | null | undefined,
  textRotateDeg = 0,
  pad = 1,
  clamp?: PageFrame | null,
): void {
  if (!box) return;
  if (textRotateDeg === 90) {
    const band = Math.max(box.height || 0, box.size || 8, 8);
    const advance = Math.max(box.width || 40, 12);
    wipeBox(
      page,
      { x: box.x, y: box.y, width: band, height: advance },
      pad,
      clamp,
    );
    return;
  }
  if (textRotateDeg === 270) {
    const band = Math.max(box.height || 0, box.size || 8, 8);
    const advance = Math.max(box.width || 40, 12);
    wipeBox(
      page,
      { x: box.x, y: box.y - advance, width: band, height: advance },
      pad,
      clamp,
    );
    return;
  }
  wipeBox(page, box, pad, clamp);
}

/** Fresa footer timestamps look like `28-JAN-19 01:54PM`. */
function defaultPrintedDate(): string {
  const now = new Date();
  const months = [
    'JAN',
    'FEB',
    'MAR',
    'APR',
    'MAY',
    'JUN',
    'JUL',
    'AUG',
    'SEP',
    'OCT',
    'NOV',
    'DEC',
  ];
  const dd = String(now.getDate()).padStart(2, '0');
  const mon = months[now.getMonth()];
  const yy = String(now.getFullYear()).slice(-2);
  let hours = now.getHours();
  const mi = String(now.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  if (hours === 0) hours = 12;
  const hh = String(hours).padStart(2, '0');
  return `${dd}-${mon}-${yy} ${hh}:${mi}${ampm}`;
}

function footerInk(colorHex?: string | null) {
  if (colorHex && /^#fff/i.test(colorHex.trim())) return rgb(1, 1, 1);
  return rgb(0.05, 0.05, 0.08);
}

/** True when footer slot ink is white — text sits on coloured blue/amber/red chips. */
function isLightOnDarkFooter(
  footer: ReportBrandingSlots['footer'] | null | undefined,
): boolean {
  if (!footer) return false;
  const hint =
    footer.printedByLabel?.color ||
    footer.printedByValue?.color ||
    footer.printedDateLabel?.color ||
    footer.printedDateValue?.color ||
    '';
  return /^#fff/i.test(String(hint).trim());
}

/** True when face bold flag or Fresa-style emphasis (titles / company headers). */
function isEmphasizedRun(text: string, boldFlag: unknown, size: number): boolean {
  if (Boolean(boldFlag)) return true;
  if (size >= 12) return true;
  return /^(tax\s*invoice|invoice|quotation|debit\s*note|credit\s*note|bill of lading|multimodal transport|arrival notice)$/i.test(
    text.trim(),
  );
}

function absolutizeFetchUrl(logoUrl: string): string {
  const trimmed = logoUrl.trim();
  if (!trimmed) return '';
  if (/^(data:|blob:|https?:)/i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/') && typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}${trimmed}`;
  }
  return trimmed;
}

async function loadLogoBytes(
  logoUrl: string,
): Promise<{ bytes: Uint8Array; kind: 'png' | 'jpg' } | null> {
  try {
    if (/fresa/i.test(logoUrl)) return null;
    if (logoUrl.startsWith('data:image/')) {
      const kind = logoUrl.startsWith('data:image/png')
        ? 'png'
        : /^data:image\/jpe?g/i.test(logoUrl)
          ? 'jpg'
          : null;
      if (!kind) return null;
      const payload = logoUrl.split(',')[1] || '';
      const binary = atob(payload);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
      return { bytes, kind };
    }
    const absolute = absolutizeFetchUrl(logoUrl);
    if (!absolute) return null;
    if (!/^https?:/i.test(absolute) && !absolute.startsWith('/')) return null;
    const response = await fetch(absolute, { credentials: 'include' });
    if (!response.ok) return null;
    const type = (response.headers.get('content-type') || '').toLowerCase();
    const bytes = new Uint8Array(await response.arrayBuffer());
    const kind = type.includes('png')
      ? 'png'
      : type.includes('jpeg') || type.includes('jpg')
        ? 'jpg'
        : bytes[0] === 0x89 && bytes[1] === 0x50
          ? 'png'
          : bytes[0] === 0xff && bytes[1] === 0xd8
            ? 'jpg'
            : null;
    if (!kind) return null;
    return { bytes, kind };
  } catch {
    return null;
  }
}

/** Fit org logo into the exact Fresa sample logo box. */
async function drawOrgLogoInSlot(
  pdf: PDFDocument,
  page: PDFPage,
  logoUrl: string | undefined,
  slot: ReportBrandingBox | null | undefined,
  fallback: { x: number; y: number; width: number; height: number },
  textRotateDeg = 0,
  clamp?: PageFrame | null,
): Promise<boolean> {
  const candidates = [logoUrl, resolveCommercialPdfLogoUrl()].filter(
    (u): u is string => Boolean(u && String(u).trim() && !/fresa/i.test(String(u))),
  );
  let loaded: { bytes: Uint8Array; kind: 'png' | 'jpg' } | null = null;
  for (const candidate of candidates) {
    loaded = await loadLogoBytes(candidate);
    if (loaded) break;
  }
  if (!loaded) return false;
  const image =
    loaded.kind === 'png' ? await pdf.embedPng(loaded.bytes) : await pdf.embedJpg(loaded.bytes);
  const box = slot || fallback;
  // Fit inside the measured box with inset so the mark does not crowd borders
  // or letterhead text. Never upscale past native pixels (oversized logos overlap).
  const boxW = Math.max(24, box.width || 78);
  const boxH = Math.max(16, box.height || 36);
  const inset = 0.78;
  const maxWidth = Math.max(18, boxW * inset);
  const maxHeight = Math.max(12, boxH * inset);
  const scale = Math.min(maxWidth / image.width, maxHeight / image.height, 1);
  const width = Math.max(1, image.width * scale);
  const height = Math.max(1, image.height * scale);
  let x = box.x + Math.max(0, (boxW - width) / 2);
  let y = box.y + Math.max(0, (boxH - height) / 2);
  // /Rotate 90: pdf-lib rotates CCW around (x,y) so the image occupies
  // [x-height, x] × [y, y+width]. Keep the origin far enough from the outer
  // left (landscape top) that the wipe cannot nick the page frame.
  if (textRotateDeg === 90) {
    const minOriginX = (clamp?.left ?? 0) + height + 2;
    if (x < minOriginX) x = minOriginX;
    wipeBox(
      page,
      { x: x - height, y, width: height, height: width },
      1,
      clamp,
    );
  } else {
    // Tight wipe — avoid eating the outer letterhead frame.
    wipeBox(
      page,
      { x: x - 1, y: y - 1, width: width + 2, height: height + 2 },
      0,
      clamp,
    );
  }
  // Rotated Fresa samples paint chrome along +Y; rotate the logo so it reads
  // upright after the page /Rotate flag is applied by the viewer.
  page.drawImage(image, {
    x,
    y,
    width,
    height,
    ...(textRotateDeg ? { rotate: degrees(textRotateDeg) } : {}),
  });
  return true;
}

/** Fresa letterhead shows address + web under the company name (not phone/email first). */
function contactLines(data: OfficialFaceData, letterheadStyle = false): string[] {
  const ordered = letterheadStyle
    ? [data.companyAddress, data.companyWeb, data.companyPhone, data.companyEmail]
    : [data.companyAddress, data.companyPhone, data.companyEmail, data.companyWeb];
  return ordered
    .map((part) => (part || '').trim())
    .filter((part) => part && !isFresaIdentityText(part));
}

function wipeIsInHeaderBand(
  wipe: ReportBrandingBox,
  slots: ReportBrandingSlots,
  textRotateDeg: number,
): boolean {
  const band = slots.headerBand;
  if (textRotateDeg === 90 && band) {
    return wipe.x <= band.x + band.width + 4;
  }
  if (band) {
    return wipe.y + (wipe.height || wipe.size || 8) >= band.y - 4;
  }
  return true;
}

function boxesOverlap(
  a: ReportBrandingBox,
  b: ReportBrandingBox,
  pad = 2,
  textRotateDeg = 0,
): boolean {
  // /Rotate 90: width is advance along +Y, height/size is the glyph band along X.
  if (textRotateDeg === 90) {
    const ax = a.x;
    const aw = Math.max(a.height || 0, a.size || 8, 8);
    const ay = a.y;
    const ah = Math.max(a.width || 40, 12);
    const bx = b.x;
    const bw = Math.max(b.height || 0, b.size || 8, 8);
    const by = b.y;
    const bh = Math.max(b.width || 40, 12);
    return !(
      ax + aw + pad < bx ||
      bx + bw + pad < ax ||
      ay + ah + pad < by ||
      by + bh + pad < ay
    );
  }
  const aw = a.width || 40;
  const ah = a.height || a.size || 8;
  const bw = b.width || 40;
  const bh = b.height || b.size || 8;
  return !(
    a.x + aw + pad < b.x ||
    b.x + bw + pad < a.x ||
    a.y + ah + pad < b.y ||
    b.y + bh + pad < a.y
  );
}

/**
 * FG_HBL_HKG agent column (right of Notify): Tel / Email / Prepared By.
 * Pin divider is x≈299.5 — keep wipes at x≥301 so the vertical rule stays intact.
 * Line wipes must not overlap (Email wipe was clipping Tel glyph bottoms).
 */
function stampFgHblHkgAgentContactChrome(
  page: PDFPage,
  fonts: FaceFonts,
  slots: ReportBrandingSlots,
  data: OfficialFaceData,
  company: string,
  textRotateDeg: number,
  clamp?: PageFrame | null,
): void {
  const AGENT_LEFT = 301;
  const AGENT_RIGHT = 572;
  const colW = AGENT_RIGHT - AGENT_LEFT;
  const issuer = slots.issuerCompany;
  const issuerY = issuer?.y ?? 618.7;
  const size = issuer?.size || 8;
  // One inset wipe for the contact stack only (issuer name → Prepared By).
  // Keep wipe above Notify bottom rule (y≈565.5) so the cell floor survives.
  const contactWipeY = 567;
  wipeBox(
    page,
    {
      x: AGENT_LEFT,
      y: contactWipeY,
      width: colW,
      height: Math.max(20, issuerY - contactWipeY + size + 2),
    },
    0,
    clamp,
  );
  drawSafeText(
    page,
    fonts,
    company,
    AGENT_LEFT + 1,
    issuerY,
    size,
    true,
    rgb(0, 0, 0),
    'left',
    colW - 4,
    textRotateDeg,
  );
  const telY = 606.5;
  const emailY = 594.5;
  const prepY = slots.preparedByValue?.y ?? 572.7;
  if (data.companyPhone) {
    drawSafeText(
      page,
      fonts,
      `Tel: ${data.companyPhone}`,
      AGENT_LEFT + 1,
      telY,
      8,
      false,
      rgb(0.05, 0.05, 0.08),
      'left',
      colW - 4,
      textRotateDeg,
    );
  }
  if (data.companyEmail) {
    drawSafeText(
      page,
      fonts,
      `Email: ${data.companyEmail}`,
      AGENT_LEFT + 1,
      emailY,
      8,
      false,
      rgb(0.05, 0.05, 0.08),
      'left',
      colW - 4,
      textRotateDeg,
    );
  }
  const preparedBy = (data.printedBy || data.companyEmail || company || '').trim();
  if (preparedBy) {
    drawSafeText(
      page,
      fonts,
      'Prepared By :',
      AGENT_LEFT + 1,
      prepY,
      8,
      false,
      rgb(0.05, 0.05, 0.08),
      'left',
      72,
      textRotateDeg,
    );
    const valueX = Math.max(slots.preparedByValue?.x ?? 363, AGENT_LEFT + 74);
    drawSafeText(
      page,
      fonts,
      preparedBy,
      valueX,
      prepY,
      8,
      false,
      rgb(0.05, 0.05, 0.08),
      'left',
      Math.max(40, AGENT_RIGHT - valueX - 2),
      textRotateDeg,
    );
  }
}

/** Wipe sample branding and redraw org logo / company / footer at measured slots. */
function applyBrandingSlots(
  page: PDFPage,
  fonts: FaceFonts,
  slots: ReportBrandingSlots,
  data: OfficialFaceData,
  pageIndex: number,
  pageCount: number,
  textRotateDeg = 0,
  clamp?: PageFrame | null,
  pageSize?: { width: number; height: number },
): void {
  const pageWidth = pageSize?.width ?? 595;
  const pageHeight = pageSize?.height ?? 842;
  // Wipe only letterhead branding — never body Client/IGM cells.
  // HKG / FORMAT_20: clamp wipes into the agent column so x≈298.5/299.5 divider
  // is not erased.
  const isFgHblAgentColWipe =
    /^FG_HBL_HKG$/i.test(slots.code || '') ||
    /^FG_HBL_FORMAT_20$/i.test(slots.code || '') ||
    /^HBL_DRAFT_REPORT_FORMAT_25$/i.test(slots.code || '') ||
    /^HBL_DRAFT_REPORT_FORMAT_26$/i.test(slots.code || '') ||
    /^HBL_DRAFT_REPORT_FORMAT_27$/i.test(slots.code || '') ||
    /^HBL_DRAFT_REPORT_FORMAT_36$/i.test(slots.code || '') ||
    /^HBL_DRAFT_REPORT_FORMAT_40$/i.test(slots.code || '') ||
    /^HBL_DRAFT_REPORT_FORMAT_41$/i.test(slots.code || '') ||
    /^HBL_DRAFT_REPORT_FORMAT_42$/i.test(slots.code || '') ||
    /^HBL_DRAFT_REPORT_FORMAT_44$/i.test(slots.code || '') ||
    /^HBL_DRAFT_REPORT_FORMAT_45$/i.test(slots.code || '') ||
    /^HBL_DRAFT_REPORT_FORMAT_46$/i.test(slots.code || '') ||
    /^HBL_DRAFT_REPORT_FORMAT_47$/i.test(slots.code || '') ||
    /^HBL_DRAFT_REPORT_FORMAT_50$/i.test(slots.code || '') ||
    /^HBL_DRAFT_REPORT_FORMAT_51$/i.test(slots.code || '') ||
    /^HBL_DRAFT_REPORT_FORMAT_52$/i.test(slots.code || '') ||
    /^HBL_DRAFT_REPORT_FORMAT_54$/i.test(slots.code || '') ||
    /^HBL_DRAFT_REPORT_FORMAT_60$/i.test(slots.code || '') ||
    /^HBL_DRAFT_REPORT_FORMAT_61$/i.test(slots.code || '') ||
    /^HBL_DRAFT_REPORT_FORMAT_63$/i.test(slots.code || '') ||
    /^HBL_DRAFT_REPORT_FORMAT_64$/i.test(slots.code || '') ||
    /^HBL_DRAFT_REPORT_FORMAT_65$/i.test(slots.code || '') ||
    /^HBL_DRAFT_REPORT_FORMAT_66$/i.test(slots.code || '') ||
    /^HBL_DRAFT_REPORT_FORMAT_67$/i.test(slots.code || '') ||
    /^HBL_DRAFT_REPORT_FORMAT_72$/i.test(slots.code || '') ||
    /^HBL_DRAFT_REPORT_FORMAT_75$/i.test(slots.code || '') ||
    /^HBL_DRAFT_REPORT_FORMAT_83$/i.test(slots.code || '') ||
    /^HBL_DRAFT_REPORT_FORMAT_84$/i.test(slots.code || '') ||
    /^HBL_DRAFT_REPORT_FORMAT_89$/i.test(slots.code || '') ||
    /^HBL_DRAFT_REPORT_FORMAT_92$/i.test(slots.code || '') ||
    /^HBL_DRAFT_REPORT_FORMAT_95$/i.test(slots.code || '') ||
    /^HBL_DRAFT_REPORT_FORMAT_96$/i.test(slots.code || '') ||
    /^HBL_DRAFT_REPORT_FORMAT_97$/i.test(slots.code || '') ||
    /^HBL_DRAFT_REPORT_FORMAT_99$/i.test(slots.code || '') ||
    /^HBL_DRAFT_REPORT_FORMAT_100$/i.test(slots.code || '') ||
    /^HBL_DRAFT_REPORT_FORMAT_102$/i.test(slots.code || '') ||
    /^HBL_DRAFT_REPORT_FORMAT_109$/i.test(slots.code || '') ||
    /^HBL_DRAFT_REPORT_FORMAT_116$/i.test(slots.code || '') ||
    /^HBL_DRAFT_REPORT_FORMAT_120$/i.test(slots.code || '') ||
    /^HBL_DRAFT_REPORT_FORMAT_128$/i.test(slots.code || '') ||
    // FORMAT_129: issuer wipes stay right of party|logo divider V 299.5 (x≥301).
    /^HBL_DRAFT_REPORT_FORMAT_129$/i.test(slots.code || '');
  const clampHkgAgentWipe = (wipe: ReportBrandingBox): ReportBrandingBox => {
    if (!isFgHblAgentColWipe) return wipe;
    // FORMAT_100: title letterhead wipe (FRESA @270,778) must stay centered — do not
    // force it into DESTINATION AGENT column.
    if (
      /^HBL_DRAFT_REPORT_FORMAT_100$/i.test(slots.code || '') &&
      wipe.y >= 760
    ) {
      return wipe;
    }
    // FORMAT_46 / 60 party|agent divider is V 313.5 — clamp into right column at x≥314.
    // FORMAT_63 party|agent divider is V 320.5 — clamp at x≥321.
    // FORMAT_47 / 50 / 51 / 52 / 61 party|agent divider is V ~299.5–300.5 — clamp at x≥301.
    // FORMAT_100 DESTINATION AGENT divider is V 307.5 — clamp at x≥309.
    // FORMAT_120 DESTINATION AGENT divider is V 299.5 — clamp at x≥301.
    // FORMAT_109 FORWARDING AGENT divider is V 299.5 — clamp at x≥301.
    const agentFloor = /^HBL_DRAFT_REPORT_FORMAT_63$/i.test(slots.code || '')
      ? 321
      : /^HBL_DRAFT_REPORT_FORMAT_46$/i.test(slots.code || '') ||
          /^HBL_DRAFT_REPORT_FORMAT_60$/i.test(slots.code || '')
        ? 314
        : /^HBL_DRAFT_REPORT_FORMAT_100$/i.test(slots.code || '')
          ? 309
          : 301;
    const x = Math.max(wipe.x, agentFloor);
    return {
      ...wipe,
      x,
      width: Math.min(wipe.width || 40, Math.max(4, 572 - x)),
    };
  };
  for (const wipe of slots.companyWipes || []) {
    if (!wipeIsInHeaderBand(wipe, slots, textRotateDeg)) continue;
    wipeTextSlot(page, clampHkgAgentWipe(wipe), textRotateDeg, 1, clamp);
  }
  for (const line of slots.addressLines || []) {
    if (slots.company && boxesOverlap(line, slots.company, 4, textRotateDeg)) continue;
    if (!wipeIsInHeaderBand(line, slots, textRotateDeg)) continue;
    wipeTextSlot(page, clampHkgAgentWipe(line), textRotateDeg, 1, clamp);
  }
  wipeTextSlot(page, slots.company, textRotateDeg, 1, clamp);
  // Coloured chip footers (Format-1/3): sample footer glyphs are already skipped in
  // drawFacePage. Never white-wipe — that punches holes through blue/amber/red bars.
  const lightOnDarkFooter = isLightOnDarkFooter(slots.footer);
  if (!lightOnDarkFooter) {
    // Only wipe Powered By when the slot sits on the footer strip (never body cells).
    if (
      slots.footer.poweredByWipe &&
      isFooterStripWipe(slots.footer.poweredByWipe, textRotateDeg, pageWidth, pageHeight)
    ) {
      if (textRotateDeg === 90) {
        wipeTextSlot(page, slots.footer.poweredByWipe, 90, 1);
      } else {
        wipeBox(page, slots.footer.poweredByWipe, 2);
      }
    } else if (textRotateDeg === 90 && slots.footer.pageLabel && slots.footer.printedDateLabel) {
      // Synthesize a Powered By wipe between Printed Date and Page on the footer strip.
      const dateLabel = slots.footer.printedDateLabel;
      const pageLab = slots.footer.pageLabel;
      const wipeY = (dateLabel.y || 0) + (dateLabel.width || 40) + 50;
      const wipeH = Math.max(40, (pageLab.y || 0) - wipeY - 8);
      if (wipeH > 20) {
        wipeTextSlot(
          page,
          {
            x: pageLab.x,
            y: wipeY,
            width: wipeH,
            height: Math.max(pageLab.height || 8, 10),
            size: 8,
          },
          90,
          1,
        );
      }
    }
    wipeTextSlot(page, slots.footer.printedByValue, textRotateDeg, 1);
    wipeTextSlot(page, slots.footer.printedDateValue, textRotateDeg, 1);
  }

  const invoiceContinuation =
    /^(INVOICE_REPORT_FORMAT_|PURCHASE_INVOICE_REPORT_FORMAT_|PROFORMA_INVOICE_|LEFTOVER_INVOICE_|LEFTOVER_PROFORMA_INVOICE_)/i.test(
      slots.code || '',
    ) || isFgRpmMeasuredInvoiceCode(slots.code || '');
  if (pageIndex !== 0 && !invoiceContinuation) return;

  const company = officialCompanyName(data.companyName);
  const letterheadStyle = isRotatedTallHeader(slots.headerBand);
  const isHblFace = /^(HBL_|FG_HBL_)/i.test(slots.code || '');
  const isHblDraft29 = /^HBL_DRAFT_REPORT_FORMAT_29$/i.test(slots.code || '');
  const isHblDraft42 = /^HBL_DRAFT_REPORT_FORMAT_42$/i.test(slots.code || '');
  const isHblDraft44 = /^HBL_DRAFT_REPORT_FORMAT_44$/i.test(slots.code || '');
  const isHblDraft45 = /^HBL_DRAFT_REPORT_FORMAT_45$/i.test(slots.code || '');
  const isHblDraft46 = /^HBL_DRAFT_REPORT_FORMAT_46$/i.test(slots.code || '');
  const isHblDraft47 = /^HBL_DRAFT_REPORT_FORMAT_47$/i.test(slots.code || '');
  const isHblDraft48 = /^HBL_DRAFT_REPORT_FORMAT_48$/i.test(slots.code || '');
  const isHblDraft49 = /^HBL_DRAFT_REPORT_FORMAT_49$/i.test(slots.code || '');
  const isHblDraft50 = /^HBL_DRAFT_REPORT_FORMAT_50$/i.test(slots.code || '');
  const isHblDraft51 = /^HBL_DRAFT_REPORT_FORMAT_51$/i.test(slots.code || '');
  const isHblDraft52 = /^HBL_DRAFT_REPORT_FORMAT_52$/i.test(slots.code || '');
  const isHblDraft53 = /^HBL_DRAFT_REPORT_FORMAT_53$/i.test(slots.code || '');
  const isHblDraft54 = /^HBL_DRAFT_REPORT_FORMAT_54$/i.test(slots.code || '');
  const isHblDraft55 = /^HBL_DRAFT_REPORT_FORMAT_55$/i.test(slots.code || '');
  const isHblDraft56 = /^HBL_DRAFT_REPORT_FORMAT_56$/i.test(slots.code || '');
  const isHblDraft59 = /^HBL_DRAFT_REPORT_FORMAT_59$/i.test(slots.code || '');
  const isHblDraft60 = /^HBL_DRAFT_REPORT_FORMAT_60$/i.test(slots.code || '');
  const isHblDraft61 = /^HBL_DRAFT_REPORT_FORMAT_61$/i.test(slots.code || '');
  const isHblDraft63 = /^HBL_DRAFT_REPORT_FORMAT_63$/i.test(slots.code || '');
  const isHblDraft64 = /^HBL_DRAFT_REPORT_FORMAT_64$/i.test(slots.code || '');
  const isHblDraft65 = /^HBL_DRAFT_REPORT_FORMAT_65$/i.test(slots.code || '');
  const isHblDraft66 = /^HBL_DRAFT_REPORT_FORMAT_66$/i.test(slots.code || '');
  const isHblDraft67 = /^HBL_DRAFT_REPORT_FORMAT_67$/i.test(slots.code || '');
  const isHblDraft69 = /^HBL_DRAFT_REPORT_FORMAT_69$/i.test(slots.code || '');
  const isHblDraft70 = /^HBL_DRAFT_REPORT_FORMAT_70$/i.test(slots.code || '');
  const isHblDraft72 = /^HBL_DRAFT_REPORT_FORMAT_72$/i.test(slots.code || '');
  const isHblDraft75 = /^HBL_DRAFT_REPORT_FORMAT_75$/i.test(slots.code || '');
  const isHblDraft77 = /^HBL_DRAFT_REPORT_FORMAT_77$/i.test(slots.code || '');
  const isHblDraft83 = /^HBL_DRAFT_REPORT_FORMAT_83$/i.test(slots.code || '');
  const isHblDraft84 = /^HBL_DRAFT_REPORT_FORMAT_84$/i.test(slots.code || '');
  const isHblDraft85 = /^HBL_DRAFT_REPORT_FORMAT_85$/i.test(slots.code || '');
  const isHblDraft86 = /^HBL_DRAFT_REPORT_FORMAT_86$/i.test(slots.code || '');
  const isHblDraft87 = /^HBL_DRAFT_REPORT_FORMAT_87$/i.test(slots.code || '');
  const isHblDraft88 = /^HBL_DRAFT_REPORT_FORMAT_88$/i.test(slots.code || '');
  const isHblDraft89 = /^HBL_DRAFT_REPORT_FORMAT_89$/i.test(slots.code || '');
  const isHblDraft90 = /^HBL_DRAFT_REPORT_FORMAT_90$/i.test(slots.code || '');
  const isHblDraft92 = /^HBL_DRAFT_REPORT_FORMAT_92$/i.test(slots.code || '');
  const isHblDraft95 = /^HBL_DRAFT_REPORT_FORMAT_95$/i.test(slots.code || '');
  const isHblDraft96 = /^HBL_DRAFT_REPORT_FORMAT_96$/i.test(slots.code || '');
  const isHblDraft97 = /^HBL_DRAFT_REPORT_FORMAT_97$/i.test(slots.code || '');
  const isHblDraft99 = /^HBL_DRAFT_REPORT_FORMAT_99$/i.test(slots.code || '');
  const isHblDraft100 = /^HBL_DRAFT_REPORT_FORMAT_100$/i.test(slots.code || '');
  const isHblDraft102 = /^HBL_DRAFT_REPORT_FORMAT_102$/i.test(slots.code || '');
  const isHblDraft109 = /^HBL_DRAFT_REPORT_FORMAT_109$/i.test(slots.code || '');
  const isHblDraft114 = /^HBL_DRAFT_REPORT_FORMAT_114$/i.test(slots.code || '');
  const isHblDraft116 = /^HBL_DRAFT_REPORT_FORMAT_116$/i.test(slots.code || '');
  const isHblDraft117 = /^HBL_DRAFT_REPORT_FORMAT_117$/i.test(slots.code || '');
  const isHblDraft118 = /^HBL_DRAFT_REPORT_FORMAT_118$/i.test(slots.code || '');
  const isHblDraft127 = /^HBL_DRAFT_REPORT_FORMAT_127$/i.test(slots.code || '');
  const isHblDraft128 = /^HBL_DRAFT_REPORT_FORMAT_128$/i.test(slots.code || '');
  const isHblDraft130 = /^HBL_DRAFT_REPORT_FORMAT_130$/i.test(slots.code || '');
  const isHblDraft132 = /^HBL_DRAFT_REPORT_FORMAT_132$/i.test(slots.code || '');
  const isHblDraft134 = /^HBL_DRAFT_REPORT_FORMAT_134$/i.test(slots.code || '');
  const isHblDraft135 = /^HBL_DRAFT_REPORT_FORMAT_135$/i.test(slots.code || '');
  const isHblDraft136 = /^HBL_DRAFT_REPORT_FORMAT_136$/i.test(slots.code || '');
  const isHblDraft137 = /^HBL_DRAFT_REPORT_FORMAT_137$/i.test(slots.code || '');
  const isHblDraft138 = /^HBL_DRAFT_REPORT_FORMAT_138$/i.test(slots.code || '');
  const isHblDraft139 = /^HBL_DRAFT_REPORT_FORMAT_139$/i.test(slots.code || '');
  const isHblDraft140 = /^HBL_DRAFT_REPORT_FORMAT_140$/i.test(slots.code || '');
  const isHblDraft142 = /^HBL_DRAFT_REPORT_FORMAT_142$/i.test(slots.code || '');
  const isHblDraft143 = /^HBL_DRAFT_REPORT_FORMAT_143$/i.test(slots.code || '');
  const isHblDraft120 = /^HBL_DRAFT_REPORT_FORMAT_120$/i.test(slots.code || '');
  const isHblDraft122 = /^HBL_DRAFT_REPORT_FORMAT_122$/i.test(slots.code || '');
  const isFgHblFormat1 = /^FG_HBL_FORMAT_1$/i.test(slots.code || '');
  const isFgHblFormat20Pack = /^FG_HBL_FORMAT_20$/i.test(slots.code || '');
  const isFgHblMagicOr10 = /^(FG_HBL_MAGICLOGISYS|FG_HBL_FORMAT_10)$/i.test(
    slots.code || '',
  );
  const isInvoiceFmt1 =
    /^INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA$|^INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA$|^PROFORMA_INVOICE_ALL_CHARGES_REPORT_FORMAT$|^PROFORMA_INVOICE_REPORT_FORMAT_1_PROFORMA_INVOICE_ALL_CHARGES$|^PROFORMA_INVOICE_REPORT_FORMAT_2_PROFORMA_INVOICE_ALL_CHARGES$|^PURCHASE_INVOICE_REPORT_FORMAT_2$/i.test(
      slots.code || '',
    );
  const isInvoiceFmt3 =
    /^INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE$|^INVOICE_REPORT_FORMAT_21_WAREHOUSE_INVOICE$/i.test(
      slots.code || '',
    );
  const isInvoiceFmt4 = /^INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE$/i.test(
    slots.code || '',
  );
  const isInvoiceFmt5 = /^INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA$/i.test(
    slots.code || '',
  );
  const isInvoiceFmt6 =
    /^INVOICE_REPORT_FORMAT_6_SIMPLE_INVOICE_INDIA$|^FG_INVOICE_FORMAT6_RPM_REF_691$|^LAND_FREIGHT_TRANSPORTATION_INVOICE|^OUTSTANDING_LETTER_REPORT_FORMAT_5_OUTSTANDING_LETTER_WITH_INVOICES$|^PROFORMA_INVOICE_FORMAT_1_RPM_/i.test(
      slots.code || '',
    );
  const isInvoiceFmt7 = /^INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE$/i.test(
    slots.code || '',
  );
  const isInvoiceFmt8 = /^INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC$/i.test(
    slots.code || '',
  );
  const isInvoiceFmt9 = /^INVOICE_REPORT_FORMAT_9_STANDARD_INVOICE_USA$/i.test(
    slots.code || '',
  );
  const isInvoiceFmt10 = /^INVOICE_REPORT_FORMAT_10_STANDARD_INVOICE$/i.test(
    slots.code || '',
  );
  const isInvoiceFmt11 = /^INVOICE_REPORT_FORMAT_11_STANDARD_INVOICE_LAND$/i.test(
    slots.code || '',
  );
  const isInvoiceFmt12 = /^INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED$/i.test(
    slots.code || '',
  );
  const isInvoiceFmt13 = /^INVOICE_REPORT_FORMAT_13_STANDARD_INVOICE_USA$/i.test(
    slots.code || '',
  );
  // Format-14 Invoice / Format-15 FCY / Format-17 Jasper share letterhead + party geometry.
  // FG Jasper FORMAT1–5/7–9 + FG RPM catch-all portrait Format-14 image letterheads.
  const isInvoiceFmt14 =
    /^INVOICE_REPORT_FORMAT_14_INVOICE$|^INVOICE_REPORT_FORMAT_15_INVOICE_FCY$|^INVOICE_REPORT_FORMAT_17_INVOICE_JASPER$|^FG_INVOICE_FORMAT(?:1_RPM_REF_443|2_FCY_RPM_REF_490|3_FCY_RPM_REF_1012|3_RPM_REF_478|4_FCY_RPM_REF_1433|5_RPM_REF_672|7_INR_RPM_REF_897|7_RPM_REF_894|8_RPM_REF_1011|9_RPM_REF_1055)$/i.test(
      slots.code || '',
    ) ||
    (isFgRpmMeasuredInvoiceCode(slots.code || '') &&
      !/^FG_INVOICE_FORMAT6_RPM_REF_691$|^FG_TAX_INVOICE_INDIA_FORMAT1_RPM_REF_796$|^FG_TAX_INVOICE_INDIA_RPM_REF_237$|^LAND_FREIGHT_TRANSPORTATION_INVOICE|^OUTSTANDING_LETTER_REPORT_FORMAT_5_|^PROFORMA_INVOICE_FORMAT_1_RPM_/i.test(
        slots.code || '',
      ));
  // Purchase Invoice Format-1: Format-14-class image letterhead above PURCHASE INVOICE @736.5.
  const isPurchaseInvFmt1 = /^PURCHASE_INVOICE_REPORT_FORMAT_1$/i.test(
    slots.code || '',
  );
  const isInvoiceFmt16 =
    /^INVOICE_REPORT_FORMAT_16_STANDARD_TAX_INVOICE_PREPRINTED$/i.test(
      slots.code || '',
    );
  // Format-18 Land Freight and Format-19 Debit Note Vietnam share letterhead geometry.
  const isInvoiceFmt18 =
    /^INVOICE_REPORT_FORMAT_18_LAND_FREIGHT_TRANSPORTATION_INVOICE$|^INVOICE_REPORT_FORMAT_19_DEBIT_NOTE_VIETNAM$/i.test(
      slots.code || '',
    );
  // HKG-style: F/Agent gets city only; Tel/Email sit under the logo issuer block.
  // Format-29: keep a multi-line right stack under company (never one long title-row run).
  // Format-1 HAWB: Issuing Carrier Agent cell is tight — short city/hub line only.
  // Invoice Format-1: right letterhead stack — hub, phone, email (3 distinct lines).
  // Hub is first comma segment only (pin density); long runs clip in drawSafeText.
  // FORMAT_42: issuerCompany is left letterhead only — Delivery Agent still needs
  // hub + combined TEL/EMAIL (pin density, 2 addressLines above H 662.5).
  // FORMAT_44: issuer under logo gets Tel/Email via issuerAddressLines; Agent at
  // Destination still needs hub + combined TEL/EMAIL (2 addressLines above H 577.5).
  // FORMAT_45: logo fills letterhead cell; Delivery Agent needs hub + TEL/EMAIL
  // (2 addressLines above H 564.5).
  // FORMAT_46: Delivery Agent needs hub + TEL/EMAIL above H 514.5.
  // FORMAT_47: Delivery Agent needs hub + TEL/EMAIL above H 519.5.
  // FORMAT_48: left Delivery Agent needs hub + TEL/EMAIL above H 101.5.
  // FORMAT_49: left For Delivery agent needs hub + TEL/EMAIL above H 20.
  // FORMAT_50: Destination Agent needs hub + TEL/EMAIL above H 576.5.
  // FORMAT_51: Delivery Agent needs hub + TEL/EMAIL above H 519.5.
  // FORMAT_52: Destination Agent needs hub + TEL/EMAIL above H 574.5.
  // FORMAT_53: left For Delivery Apply to needs hub + TEL/EMAIL above H 50.
  // FORMAT_54: For Delivery Please apply to needs hub + TEL/EMAIL above H 536.5.
  // FORMAT_55: left For Delivery Apply to needs hub + TEL/EMAIL above H 50.
  // FORMAT_56: left Delivery Agent needs hub + TEL/EMAIL above H 20.
  // FORMAT_59: left Delivery Agent needs hub + TEL/EMAIL above H 31.
  // FORMAT_60: Delivery Agent needs hub + TEL/EMAIL above H 514.5.
  // FORMAT_61: Delivery Agent needs hub + TEL/EMAIL above Mode/Means @544.5.
  // FORMAT_63: Delivery apply-to needs hub + TEL/EMAIL above H 555.
  // FORMAT_64: Delivery Agent needs hub + TEL/EMAIL above Place of issue @570.7.
  // FORMAT_65: Delivery Agent needs hub + TEL/EMAIL above Mode / Means @520.5.
  // FORMAT_66: Delivery Agent needs hub + TEL + EMAIL (3 pin rows) above POINT STATE @661.5.
  // FORMAT_67: Delivery Agent needs hub + TEL/EMAIL above Ocean Vessel @538.5.
  // FORMAT_69: left Delivery Agent needs hub + TEL/EMAIL above Freight H 113.5.
  // FORMAT_70: left Delivery Agent needs hub + TEL/EMAIL above H 33.
  // FORMAT_72: FOR DELIVERY needs hub + TEL/EMAIL above H 564.5.
  // FORMAT_75: DESTINATION AGENT needs hub + TEL/EMAIL above H 574.5.
  // FORMAT_77: left Delivery Agent needs hub + TEL/EMAIL above H 20.
  // FORMAT_83: Delivery Agent needs hub + TEL/EMAIL above H 503.5.
  // FORMAT_84: DESTINATION AGENT needs hub + TEL/EMAIL above H 576.5.
  // FORMAT_85: FOR DELIVERY needs hub + TEL/EMAIL above H 540.5.
  // FORMAT_86: Party to contact needs hub + TEL/EMAIL above H 521.5.
  // FORMAT_87: Delivery Agent needs hub + TEL/EMAIL above EXPORTING (~508).
  // FORMAT_88: Party to contact needs hub + TEL/EMAIL above ~680.
  // FORMAT_89: To Obtain Delivery needs hub + TEL/EMAIL above H 508.5.
  // FORMAT_90: left Delivery Agent needs hub + TEL/EMAIL above H 20.
  // FORMAT_92: FOR DELIVERY PLEASE CONTACT needs hub + TEL/EMAIL above H 554.5.
  // FORMAT_95: Delivery Agent needs hub + TEL/EMAIL above Ocean Vessel @538.5.
  // FORMAT_96: For delivery please contact needs hub + TEL/EMAIL above Ocean Vessel @538.5.
  // FORMAT_97: AGENTS AT PORT OF DISCHARGE needs hub + TEL/EMAIL above routing H 548.5.
  // FORMAT_99: Delivery Agent needs hub + TEL/EMAIL above Mode/Means @480.4.
  // FORMAT_100: DESTINATION AGENT needs hub + TEL/EMAIL above routing H 496.5.
  // FORMAT_102: Delivery Agent needs hub + TEL/EMAIL above routing H 519.5.
  // FORMAT_109: FORWARDING AGENT needs hub + TEL/EMAIL above POINT OF ORIGIN H 656.5.
  // FORMAT_114: left Delivery Agent needs hub + TEL/EMAIL above H 178.
  // FORMAT_116: Delivery Agent needs hub + TEL/EMAIL above routing H 519.5.
  // FORMAT_117: left Delivery Agent needs hub + TEL/EMAIL above H 123.5.
  // FORMAT_118: under-logo letterhead needs hub + TEL/EMAIL above H 586.3.
  // FORMAT_120: DESTINATION AGENT needs hub + TEL/EMAIL above routing H 617.5.
  // FORMAT_122: AGENT DETAILS needs hub + TEL/EMAIL above routing H 560.
  const lines = isInvoiceFmt1
    ? [
        (data.companyAddress || '')
          .split(/[,\n]/)[0]
          ?.trim()
          .replace(/\s+/g, ' ')
          .slice(0, 56) || '',
        data.companyPhone ? String(data.companyPhone).trim().slice(0, 28) : '',
        data.companyEmail
          ? String(data.companyEmail).trim().slice(0, 42)
          : data.companyWeb
            ? String(data.companyWeb).trim().slice(0, 42)
            : '',
      ]
        .filter(Boolean)
        .slice(0, 3)
    : isInvoiceFmt18
      ? [
          // Format-18: 3 pin crumbs @800.4→782.3 — hub + phone + email/WEB so the
          // ~22pt band above VAT @760.3 stays open (no 4th line).
          (data.companyAddress || '')
            .split(/[,\n]/)[0]
            ?.trim()
            .replace(/\s+/g, ' ')
            .slice(0, 56) || '',
          data.companyPhone
            ? String(data.companyPhone).trim().slice(0, 28)
            : (data.companyAddress || '')
                .split(/[,\n]/)
                .slice(1)
                .join(',')
                .trim()
                .replace(/\s+/g, ' ')
                .slice(0, 56) || '',
          data.companyEmail
            ? String(data.companyEmail).trim().slice(0, 42)
            : data.companyWeb
              ? `WEB : ${String(data.companyWeb).replace(/^https?:\/\//i, '').trim().slice(0, 40)}`
              : '',
        ]
          .filter(Boolean)
          .slice(0, 3)
    : isInvoiceFmt3 || isInvoiceFmt11
      ? [
          // Format-3/11: wrap the full org address, then phone / email / WEB.
          ...packInvoiceLetterheadLines([data.companyAddress], 52, 3),
          data.companyPhone ? String(data.companyPhone).trim() : '',
          data.companyWeb
            ? `WEB : ${String(data.companyWeb).replace(/^https?:\/\//i, '').trim()}`
            : data.companyEmail
              ? String(data.companyEmail).trim()
              : '',
        ]
          .filter(Boolean)
          .slice(0, 5)
      : isInvoiceFmt13
        ? [
            // Format-13 left letterhead: hub + address crumbs above INVOICE @734.9.
            (data.companyAddress || '')
              .split(/[,\n]/)[0]
              ?.trim()
              .replace(/\s+/g, ' ')
              .slice(0, 52) || '',
            (data.companyAddress || '')
              .split(/[,\n]/)
              .slice(1, 3)
              .map((p) => p.trim())
              .filter(Boolean)
              .join(', ')
              .slice(0, 52) || '',
            data.companyPhone ? String(data.companyPhone).trim().slice(0, 28) : '',
            data.companyEmail ? String(data.companyEmail).trim().slice(0, 42) : '',
          ]
            .filter(Boolean)
            .slice(0, 4)
      : isInvoiceFmt14 || isInvoiceFmt16 || isPurchaseInvFmt1
        ? [
            // Format-14/16 / Purchase-1 right letterhead: hub + rest + phone + email (+ WEB).
            (data.companyAddress || '')
              .split(/[,\n]/)[0]
              ?.trim()
              .replace(/\s+/g, ' ')
              .slice(0, 48) || '',
            (data.companyAddress || '')
              .split(/[,\n]/)
              .slice(1)
              .join(',')
              .trim()
              .replace(/\s+/g, ' ')
              .slice(0, 48) || '',
            data.companyPhone ? String(data.companyPhone).trim().slice(0, 28) : '',
            data.companyEmail ? String(data.companyEmail).trim().slice(0, 42) : '',
            ...(isPurchaseInvFmt1
              ? []
              : [
                  data.companyWeb
                    ? String(data.companyWeb)
                        .replace(/^https?:\/\//i, '')
                        .trim()
                        .slice(0, 40)
                    : '',
                ]),
          ]
            .filter(Boolean)
            .slice(0, isPurchaseInvFmt1 ? 4 : 5)
      : isInvoiceFmt4 || isInvoiceFmt8 || isInvoiceFmt9 || isInvoiceFmt10 || isInvoiceFmt12
        ? [
            // Format-4/8/9/10/12 pin letterhead: address stack + WEB (Fmt12: phone/email too).
            ...(isInvoiceFmt12
              ? [
                  (data.companyAddress || '')
                    .split(/[,\n]/)[0]
                    ?.trim()
                    .replace(/\s+/g, ' ')
                    .slice(0, 48) || '',
                  (data.companyAddress || '')
                    .split(/[,\n]/)
                    .slice(1)
                    .join(',')
                    .trim()
                    .replace(/\s+/g, ' ')
                    .slice(0, 48) || '',
                  data.companyPhone ? String(data.companyPhone).trim().slice(0, 28) : '',
                  data.companyEmail ? String(data.companyEmail).trim().slice(0, 42) : '',
                  data.companyWeb
                    ? `WEB : ${String(data.companyWeb).replace(/^https?:\/\//i, '').trim().slice(0, 40)}`
                    : '',
                ]
              : [
                  ...packInvoiceLetterheadLines(
                    [data.companyAddress],
                    isInvoiceFmt4 || isInvoiceFmt8 ? 54 : 58,
                    3,
                  ),
                  data.companyPhone ? String(data.companyPhone).trim() : '',
                  data.companyWeb
                    ? `WEB : ${String(data.companyWeb).replace(/^https?:\/\//i, '').trim()}`
                    : data.companyEmail
                      ? String(data.companyEmail).trim()
                      : '',
                ]),
          ]
            .filter(Boolean)
            .slice(0, 5)
      : isInvoiceFmt5
        ? (() => {
            const webLine = data.companyWeb
              ? `WEB : ${String(data.companyWeb).replace(/^https?:\/\//i, '').trim()}`
              : '';
            const contact = [data.companyPhone, data.companyEmail]
              .map((part) => String(part || '').trim())
              .filter(Boolean);
            // Wide slot keeps the live hub address on one row. Phone and email stay
            // separate unless WEB would add a fourth baseline against the INVOICE bar.
            const addressLines = packInvoiceLetterheadLines([data.companyAddress], 96, 2);
            const rows = [...addressLines, ...contact, webLine].filter(Boolean);
            if (rows.length > 3 && contact.length === 2) {
              return [...addressLines, contact.join('   '), webLine].filter(Boolean).slice(0, 4);
            }
            return rows.slice(0, 4);
          })()
      : isInvoiceFmt6
        ? (() => {
            const webLine = data.companyWeb
              ? `WEB : ${String(data.companyWeb).replace(/^https?:\/\//i, '').trim()}`
              : '';
            const contact = [data.companyPhone, data.companyEmail]
              .map((part) => String(part || '').trim())
              .filter(Boolean);
            return [
              ...packInvoiceLetterheadLines([data.companyAddress], 62, 2),
              ...contact,
              webLine,
            ]
              .filter(Boolean)
              .slice(0, 5);
          })()
      : isHblDraft137
      ? [
          // FORMAT_137: pin FOR DELIVERY cell = company + city line + TEL/EMAIL line —
          // hub, then combined TEL + EMAIL (2 baselines above routing top H 520.5).
          (data.companyAddress || '')
            .split(/[,\n]/)[0]
            ?.trim()
            .replace(/\s+/g, ' ')
            .slice(0, 56) || '',
          [
            data.companyPhone ? `TEL: ${String(data.companyPhone).trim().slice(0, 32)}` : '',
            data.companyEmail ? `EMAIL: ${String(data.companyEmail).trim().slice(0, 48)}` : '',
          ]
            .filter(Boolean)
            .join(' '),
        ].filter(Boolean)
    : isHblDraft132 ||
        isHblDraft134 ||
        isHblDraft135 ||
        isHblDraft136 ||
        isHblDraft138 ||
        isHblDraft139 ||
        isHblDraft140 ||
        isHblDraft142 ||
        isHblDraft143
      ? [
          // FORMAT_132: pin letterhead = address stack right of the logo under the
          // company line — hub, then TEL, then EMAIL (3 baselines above H 651.3).
          // FORMAT_134: same stack replaces the Head Office glyphs @672/659/646.
          (data.companyAddress || '')
            .split(/[,\n]/)[0]
            ?.trim()
            .replace(/\s+/g, ' ')
            .slice(0, 56) || '',
          data.companyPhone ? `TEL: ${String(data.companyPhone).trim().slice(0, 32)}` : '',
          data.companyEmail ? `EMAIL: ${String(data.companyEmail).trim().slice(0, 48)}` : '',
        ].filter(Boolean)
    : isHblDraft130
      ? [
          // FORMAT_130: pin letterhead = Regd. Off. line + Tel/Fax/Email line
          // (2 baselines above Shipment Reference H 742.5) — hub, then TEL + EMAIL.
          (data.companyAddress || '')
            .split(/[,\n]/)[0]
            ?.trim()
            .replace(/\s+/g, ' ')
            .slice(0, 56) || '',
          [
            data.companyPhone
              ? `TEL: ${String(data.companyPhone).trim().slice(0, 32)}`
              : '',
            data.companyEmail
              ? `EMAIL: ${String(data.companyEmail).trim().slice(0, 48)}`
              : '',
          ]
            .filter(Boolean)
            .join('   '),
        ].filter(Boolean)
    : isFgHblFormat1
      ? [
          (data.companyAddress || '')
            .split(/[,\n]/)[0]
            ?.trim()
            .replace(/\s+/g, ' ')
            .slice(0, 36) || '',
        ]
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 1)
      : isHblDraft66
        ? [
            (data.companyAddress || '')
              .split(/[,\n]/)[0]
              ?.trim()
              .replace(/\s+/g, ' ')
              .slice(0, 52) || '',
            data.companyPhone
              ? `TEL: ${String(data.companyPhone).trim().slice(0, 28)}`
              : '',
            data.companyEmail
              ? `EMAIL: ${String(data.companyEmail).trim().slice(0, 40)}`
              : '',
          ].filter(Boolean)
      : isHblDraft42 ||
          isHblDraft44 ||
          isHblDraft45 ||
          isHblDraft46 ||
          isHblDraft47 ||
          isHblDraft48 ||
          isHblDraft49 ||
          isHblDraft50 ||
          isHblDraft51 ||
          isHblDraft52 ||
          isHblDraft53 ||
          isHblDraft54 ||
          isHblDraft55 ||
          isHblDraft56 ||
          isHblDraft59 ||
          isHblDraft60 ||
          isHblDraft61 ||
          isHblDraft63 ||
          isHblDraft64 ||
          isHblDraft65 ||
          isHblDraft67 ||
          isHblDraft69 ||
          isHblDraft70 ||
          isHblDraft72 ||
          isHblDraft75 ||
          isHblDraft77 ||
          isHblDraft83 ||
          isHblDraft84 ||
          isHblDraft85 ||
          isHblDraft86 ||
          isHblDraft87 ||
          isHblDraft88 ||
          isHblDraft89 ||
          isHblDraft90 ||
          isHblDraft92 ||
          isHblDraft95
        ? [
            (data.companyAddress || '')
              .split(/[,\n]/)[0]
              ?.trim()
              .replace(/\s+/g, ' ')
              .slice(0, 48) || '',
            [
              data.companyPhone
                ? `TEL: ${String(data.companyPhone).trim().slice(0, 28)}`
                : '',
              data.companyEmail
                ? `EMAIL: ${String(data.companyEmail).trim().slice(0, 36)}`
                : '',
            ]
              .filter(Boolean)
              .join(' '),
          ].filter(Boolean)
        : isHblDraft96 ||
            isHblDraft97 ||
            isHblDraft99 ||
            isHblDraft100 ||
            isHblDraft102 ||
            isHblDraft109 ||
            isHblDraft114 ||
            isHblDraft116 ||
            isHblDraft117 ||
            isHblDraft118 ||
            isHblDraft120 ||
            isHblDraft122 ||
            isHblDraft127 ||
            isHblDraft128
          ? [
              // FORMAT_96/97/99/100/102/109/114/116/117/118/120/122/127/128: hub / TEL / EMAIL on separate baselines — joined TEL+EMAIL
              // truncates long live emails (e.g. …@gmail.com) inside the agent cell.
              (data.companyAddress || '')
                .split(/[,\n]/)[0]
                ?.trim()
                .replace(/\s+/g, ' ')
                .slice(0, 52) || '',
              data.companyPhone
                ? `TEL: ${String(data.companyPhone).trim().slice(0, 32)}`
                : '',
              data.companyEmail
                ? `EMAIL: ${String(data.companyEmail).trim().slice(0, 48)}`
                : '',
            ].filter(Boolean)
        : isFgHblFormat20Pack
          ? // Destination Agent: hub + TEL + EMAIL (pin density). Full address as
            // one run mid-char clips inside the agent cell (QuickParcel hub…).
            [
              (data.companyAddress || '')
                .split(/[,\n]/)[0]
                ?.trim()
                .replace(/\s+/g, ' ')
                .slice(0, 52) || '',
              data.companyPhone
                ? `TEL: ${String(data.companyPhone).trim().slice(0, 32)}`
                : '',
              data.companyEmail
                ? `EMAIL: ${String(data.companyEmail).trim().slice(0, 48)}`
                : '',
            ].filter(Boolean)
        : isFgHblMagicOr10
          ? // Jasper 10 / Magic: pin street + city under logo (not hub-only).
            // Keep full address across addressLines; stay above H 662 / legal.
            (data.companyAddress || '')
              .split(/[,\n]+/)
              .map((part) => part.trim().replace(/\s+/g, ' '))
              .filter(Boolean)
              .slice(0, 4)
          : isHblFace && slots.issuerCompany && !isHblDraft29
            ? [(data.companyAddress || '').trim()].filter(Boolean)
            : isHblDraft29
              ? [
                  // Hub + Tel + Email only — denser stack stays above Job-row rule (~671.8).
                  (data.companyAddress || '')
                    .split(/[,\n]/)[0]
                    ?.trim()
                    .replace(/\s+/g, ' ')
                    .slice(0, 48) || '',
                  data.companyPhone
                    ? `Tel: ${String(data.companyPhone).trim().slice(0, 28)}`
                    : '',
                  data.companyEmail
                    ? `Email: ${String(data.companyEmail).trim().slice(0, 42)}`
                    : '',
                ].filter(Boolean)
              : isInvoiceFmt7
                ? [
                    ...packInvoiceLetterheadLines([data.companyAddress], 56, 3),
                    data.companyPhone ? String(data.companyPhone).trim() : '',
                    data.companyEmail ? String(data.companyEmail).trim() : '',
                  ]
                    .filter(Boolean)
                    .slice(0, 5)
              : /^INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA$/i.test(slots.code || '')
                ? [
                    ...packInvoiceLetterheadLines([data.companyAddress], 54, 2),
                    data.companyPhone ? String(data.companyPhone).trim() : '',
                    data.companyEmail ? String(data.companyEmail).trim() : '',
                  ]
                    .filter(Boolean)
                    .slice(0, 4)
              : isRpmInvoiceMeasuredCode(slots.code || '')
                ? [
                    ...packInvoiceLetterheadLines([data.companyAddress], 62, 2),
                    data.companyPhone ? String(data.companyPhone).trim() : '',
                    data.companyEmail ? String(data.companyEmail).trim() : '',
                  ]
                    .filter(Boolean)
                    .slice(0, 5)
                : contactLines(data, letterheadStyle);
  const companyAlign = slots.company?.align === 'right' ? 'right' : 'left';
  const band = slots.headerBand;
  // Clamp company into the letterhead strip so chrome never lands on IGM/body.
  // Ocean HBL: org chrome stays in the agent/carrier column (right half).
  let companySlot =
    slots.company && band && letterheadStyle
      ? {
          ...slots.company,
          x: Math.min(
            Math.max(slots.company.x, band.x + 2),
            band.x + Math.max(8, band.width - 14),
          ),
        }
      : slots.company;
  // Ocean HBL (HKG): left column is Shipper — never stamp org name there.
  // FG_HBL_FORMAT_1: org belongs in Issuing Carrier Agent (left mid, ~y 580–610).
  // FORMAT_49 / 53 / 55 / 56 / 69 / 70 / 77 / 90 / 114: intentional left Delivery/For Delivery agent — keep companySlot.
  if (
    isHblFace &&
    companySlot &&
    companySlot.x < pageWidth * 0.4 &&
    (Boolean(slots.issuerCompany) || companySlot.y > pageHeight * 0.85) &&
    !isHblDraft49 &&
    !isHblDraft53 &&
    !isHblDraft55 &&
    !isHblDraft56 &&
    !isHblDraft69 &&
    !isHblDraft70 &&
    !isHblDraft77 &&
    !isHblDraft90 &&
    !isHblDraft114
  ) {
    companySlot = null;
  }
  const addressSlots = (slots.addressLines || []).filter((box) => {
    if (!wipeIsInHeaderBand(box, slots, textRotateDeg)) return false;
    if (!companySlot) return true;
    // Format-1: pin hub @800.4 sits under company @811.7 size 15.8. boxesOverlap
    // with pad=4 false-positives and drops the hub slot → address/phone shift onto
    // email baselines (catalogue overlap). Use baseline gap instead.
    // Format-3/4/5: same right stack under company (pad=4 false-drops hub).
    if (
      (isInvoiceFmt1 ||
        isInvoiceFmt3 ||
        isInvoiceFmt11 ||
        isInvoiceFmt18 ||
        isInvoiceFmt4 ||
        isInvoiceFmt5 ||
        isInvoiceFmt6 ||
        isInvoiceFmt8 ||
        isInvoiceFmt9 ||
        isInvoiceFmt10 ||
        isInvoiceFmt12 ||
        isInvoiceFmt13 ||
        isInvoiceFmt14 ||
        isInvoiceFmt16 ||
        isPurchaseInvFmt1) &&
      !textRotateDeg
    ) {
      return box.y < companySlot.y - 8;
    }
    // FG_HBL_FORMAT_1: agent city line sits ~10pt under company; boxesOverlap
    // would drop it and fall through to the y−40 wipe that erases IATA/Account.
    if (isFgHblFormat1 && !textRotateDeg) {
      return box.y < companySlot.y - 6 && box.y >= 590;
    }
    // FORMAT_75: DESTINATION AGENT hub @613.7 is ~11pt under company @624.5;
    // boxesOverlap pad=4 false-drops hub so TEL/EMAIL never gets a slot.
    if (isHblDraft75 && !textRotateDeg) {
      return box.y < companySlot.y - 6 && box.y >= 575;
    }
    // FORMAT_77: Delivery Agent hub @65.7 is ~11pt under company @76.5;
    // boxesOverlap pad=4 false-drops hub so TEL/EMAIL never gets a slot.
    if (isHblDraft77 && !textRotateDeg) {
      return box.y < companySlot.y - 6 && box.y >= 45;
    }
    // FORMAT_83: Delivery Agent hub @544.7 is ~11pt under company @555.5;
    // boxesOverlap pad=4 false-drops hub so TEL/EMAIL never gets a slot.
    if (isHblDraft83 && !textRotateDeg) {
      return box.y < companySlot.y - 6 && box.y >= 520;
    }
    // FORMAT_84: DESTINATION AGENT hub @625.1 is ~9pt under company @634.5;
    // boxesOverlap pad=4 false-drops hub so TEL/EMAIL never gets a slot.
    if (isHblDraft84 && !textRotateDeg) {
      return box.y < companySlot.y - 6 && box.y >= 578;
    }
    // FORMAT_85: FOR DELIVERY hub @560.1 is ~10pt under company @570.5;
    // boxesOverlap pad=4 false-drops hub so TEL/EMAIL never gets a slot.
    if (isHblDraft85 && !textRotateDeg) {
      return box.y < companySlot.y - 6 && box.y >= 542;
    }
    // FORMAT_86: Party-to-contact hub @566.1 is ~9pt under company @575.5;
    // boxesOverlap pad=4 false-drops hub so TEL/EMAIL never gets a slot.
    if (isHblDraft86 && !textRotateDeg) {
      return box.y < companySlot.y - 6 && box.y >= 523;
    }
    // FORMAT_87: Delivery Agent hub @522.1 is ~9pt under company @531.5;
    // boxesOverlap pad=4 false-drops hub so TEL/EMAIL never gets a slot.
    if (isHblDraft87 && !textRotateDeg) {
      return box.y < companySlot.y - 6 && box.y >= 505;
    }
    // FORMAT_88: Party-to-contact hub @693.1 is ~9pt under company @702.5;
    // boxesOverlap pad=4 false-drops hub so TEL/EMAIL never gets a slot.
    if (isHblDraft88 && !textRotateDeg) {
      return box.y < companySlot.y - 6 && box.y >= 680;
    }
    // FORMAT_89: To Obtain Delivery hub @545.7 is ~11pt under company @556.5;
    // boxesOverlap pad=4 false-drops hub so TEL/EMAIL never gets a slot.
    if (isHblDraft89 && !textRotateDeg) {
      return box.y < companySlot.y - 6 && box.y >= 520;
    }
    // FORMAT_90: Delivery Agent hub @72.7 is ~11pt under company @83.5;
    // boxesOverlap pad=4 false-drops hub so TEL/EMAIL never gets a slot.
    if (isHblDraft90 && !textRotateDeg) {
      return box.y < companySlot.y - 6 && box.y >= 50;
    }
    // FORMAT_92: FOR DELIVERY hub @596.1 is ~9pt under company @605.5;
    // boxesOverlap pad=4 false-drops hub so TEL/EMAIL never gets a slot.
    if (isHblDraft92 && !textRotateDeg) {
      return box.y < companySlot.y - 6 && box.y >= 555;
    }
    // FORMAT_95: Delivery Agent hub @544.7 is ~11pt under company @555.5;
    // boxesOverlap pad=4 false-drops hub so TEL/EMAIL never gets a slot.
    if (isHblDraft95 && !textRotateDeg) {
      return box.y < companySlot.y - 6 && box.y >= 520;
    }
    // FORMAT_96: For delivery hub @544.7 is ~11pt under company @555.5;
    // boxesOverlap pad=4 false-drops hub so TEL/EMAIL never gets a slot.
    if (isHblDraft96 && !textRotateDeg) {
      return box.y < companySlot.y - 6 && box.y >= 520;
    }
    // FORMAT_97: Agents hub @597.7 is ~11pt under company @608.5;
    // boxesOverlap pad=4 false-drops hub so TEL/EMAIL never gets a slot.
    if (isHblDraft97 && !textRotateDeg) {
      return box.y < companySlot.y - 6 && box.y >= 549;
    }
    // FORMAT_99: Delivery Agent hub @521.7 is ~11pt under company @532.5;
    // boxesOverlap pad=4 false-drops hub so TEL/EMAIL never gets a slot.
    if (isHblDraft99 && !textRotateDeg) {
      return box.y < companySlot.y - 6 && box.y >= 489;
    }
    // FORMAT_100: DESTINATION AGENT hub @567.7 is ~11pt under company @578.5;
    // boxesOverlap pad=4 false-drops hub so TEL/EMAIL never gets a slot.
    if (isHblDraft100 && !textRotateDeg) {
      return box.y < companySlot.y - 6 && box.y >= 500;
    }
    // FORMAT_120: DESTINATION AGENT hub @683 is ~11pt under company @694;
    // boxesOverlap pad=4 false-drops hub so TEL/EMAIL never gets a slot.
    if (isHblDraft120 && !textRotateDeg) {
      return box.y < companySlot.y - 6 && box.y >= 620;
    }
    // FORMAT_122: AGENT DETAILS hub @672 is ~38pt under company @710;
    // boxesOverlap pad=4 false-drops hub so TEL/EMAIL never gets a slot.
    if (isHblDraft122 && !textRotateDeg) {
      return box.y < companySlot.y - 6 && box.y >= 560;
    }
    // FORMAT_102: Delivery Agent hub @544.7 is ~11pt under company @555.5;
    // boxesOverlap pad=4 false-drops hub so TEL/EMAIL never gets a slot.
    if (isHblDraft102 && !textRotateDeg) {
      return box.y < companySlot.y - 6 && box.y >= 521;
    }
    // FORMAT_109: FORWARDING AGENT hub @675.1 is ~9pt under company @684.5;
    // boxesOverlap pad=4 false-drops hub so TEL/EMAIL never gets a slot.
    if (isHblDraft109 && !textRotateDeg) {
      return box.y < companySlot.y - 6 && box.y >= 657;
    }
    // FORMAT_114: Delivery Agent hub @211.2 is ~11pt under company @222;
    // boxesOverlap pad=4 false-drops hub so TEL/EMAIL never gets a slot.
    if (isHblDraft114 && !textRotateDeg) {
      return box.y < companySlot.y - 6 && box.y >= 185;
    }
    // FORMAT_116: Delivery Agent hub @544.7 is ~11pt under company @555.5;
    // boxesOverlap pad=4 false-drops hub so TEL/EMAIL never gets a slot.
    if (isHblDraft116 && !textRotateDeg) {
      return box.y < companySlot.y - 6 && box.y >= 521;
    }
    // FORMAT_117: Delivery Agent hub @164.2 is ~11pt under company @175;
    // boxesOverlap pad=4 false-drops hub so TEL/EMAIL never gets a slot.
    if (isHblDraft117 && !textRotateDeg) {
      return box.y < companySlot.y - 6 && box.y >= 125;
    }
    // FORMAT_118: under-logo hub @628 is ~12pt under company @640;
    // boxesOverlap pad=4 false-drops hub so TEL/EMAIL never gets a slot.
    if (isHblDraft118 && !textRotateDeg) {
      return box.y < companySlot.y - 6 && box.y >= 592;
    }
    // FORMAT_127: under-logo hub @652 is ~13pt under company @665.
    if (isHblDraft127 && !textRotateDeg) {
      return box.y < companySlot.y - 6 && box.y >= 600;
    }
    // FORMAT_128: Delivery Agent hub @712 is ~10pt under company @722;
    // stay above Country of Origin (H 645.5 / label @637.5).
    if (isHblDraft128 && !textRotateDeg) {
      return box.y < companySlot.y - 6 && box.y >= 650;
    }
    // FORMAT_130: Regd. hub @754.5 / TEL+EMAIL @746 sit under company @763;
    // stay above Shipment Reference row H 742.5.
    if (isHblDraft130 && !textRotateDeg) {
      return box.y < companySlot.y - 6 && box.y >= 744;
    }
    // FORMAT_132: hub / TEL / EMAIL @694/683/672 sit right of the logo under company
    // @714; stay above the Registration No. row rule (H 651.3).
    if (isHblDraft132 && !textRotateDeg) {
      return box.y < companySlot.y - 6 && box.y >= 654;
    }
    // FORMAT_134: hub / TEL / EMAIL @672/659/646 sit ~14pt under company @686;
    // stay above the RECEIVED legal (first baseline 628.6, cap top ~634.6).
    if (isHblDraft134 && !textRotateDeg) {
      return box.y < companySlot.y - 6 && box.y >= 640;
    }
    // FORMAT_135: hub / TEL / EMAIL @633/620/606 sit under company @646 below the
    // logo; stay above the routing labels (@567.5, H 576.5).
    if (isHblDraft135 && !textRotateDeg) {
      return box.y < companySlot.y - 6 && box.y >= 580;
    }
    // FORMAT_136: hub / TEL / EMAIL @700/690/680 sit ~10pt apart under company @711.4
    // right of the logo; stay above the Registration No. row (@658.3) / legal (~647).
    if (isHblDraft136 && !textRotateDeg) {
      return box.y < companySlot.y - 6 && box.y >= 668;
    }
    // FORMAT_137: hub / TEL+EMAIL @565/556 sit ~9pt under company @574.5 in the FOR DELIVERY
    // cell (right of V 300.5); stay above the routing top H 520.5.
    if (isHblDraft137 && !textRotateDeg) {
      return box.x >= 301 && box.y < companySlot.y - 4 && box.y >= 525;
    }
    // FORMAT_138: hub / TEL / EMAIL @639/628/617 sit under company @650 below the AGENTE
    // DESPACHANTE label (@662.5); stay above the routing top H 593.5 (>= 600).
    if (isHblDraft138 && !textRotateDeg) {
      return box.x >= 301 && box.y < companySlot.y - 6 && box.y >= 600;
    }
    // FORMAT_139: hub / TEL / EMAIL @730/718/706 sit under company @742 right of the logo;
    // stay above the MTO / FMC rows (@662 / @649) and the legal (first baseline 637.6).
    if (isHblDraft139 && !textRotateDeg) {
      return box.x >= 301 && box.y < companySlot.y - 6 && box.y >= 690;
    }
    // FORMAT_140: hub / TEL / EMAIL @660/648/636 sit under company @672 BELOW the logo;
    // stay above the Agent at Destination band (label @605.5 / H 615.5): y >= 620.
    if (isHblDraft140 && !textRotateDeg) {
      return box.x >= 301 && box.y < companySlot.y - 6 && box.y >= 620;
    }
    // FORMAT_142: hub / TEL / EMAIL @636/624/612 sit under company @650 BELOW the logo;
    // stay above the MTO row (@588) / routing top (~549): y >= 595, x >= 301.
    if (isHblDraft142 && !textRotateDeg) {
      return box.x >= 301 && box.y < companySlot.y - 6 && box.y >= 595;
    }
    // FORMAT_143: hub / TEL / EMAIL @664/652/640 sit under company @679 BELOW the logo; stay
    // above the "For delivery of goods Please apply to" label (@575.5): y >= 585, x >= 301.
    if (isHblDraft143 && !textRotateDeg) {
      return box.x >= 301 && box.y < companySlot.y - 6 && box.y >= 585;
    }
    if (boxesOverlap(box, companySlot, 4, textRotateDeg)) return false;
    return (
      Math.abs(box.x - companySlot.x) > 2 ||
      Math.abs(box.y - companySlot.y) > 2
    );
  });
  if (addressSlots.length > 0 && lines.length > 0) {
    const uniqueY = [
      ...new Map(addressSlots.map((b) => [`${Math.round(b.y)}:${Math.round(b.x)}`, b])).values(),
    ].sort((a, b) => b.y - a.y || a.x - b.x);
    const belowCompany = uniqueY.filter((b) => {
      if (!companySlot) return true;
      // Rotated letterhead: "below" company is toward +X (visual down).
      if (textRotateDeg === 90) return b.x > companySlot.x + 4;
      // Format-1/3/4/5/6/8 pin hub is ~11pt under company baseline.
      return b.y <
        companySlot.y -
          (isInvoiceFmt1 ||
          isInvoiceFmt3 ||
          isInvoiceFmt11 ||
          isInvoiceFmt18 ||
          isInvoiceFmt4 ||
          isInvoiceFmt5 ||
          isInvoiceFmt6 ||
          isInvoiceFmt8 ||
          isInvoiceFmt9 ||
          isInvoiceFmt10 ||
          isInvoiceFmt12 ||
          isInvoiceFmt13 ||
          isInvoiceFmt14 ||
          isInvoiceFmt16 ||
          isPurchaseInvFmt1
            ? 8
            : 4);
    });
    const targets = (belowCompany.length >= 1 ? belowCompany : uniqueY).slice(0, lines.length);
    // One contiguous wipe clears leftover sample address fragments (overlap fix).
    if (!textRotateDeg && targets.length > 0) {
      const isFgHblFormat20 = /^FG_HBL_FORMAT_20$/i.test(slots.code || '');
      const isHblDraft25 = /^HBL_DRAFT_REPORT_FORMAT_25$/i.test(slots.code || '');
      const isHblDraft26 = /^HBL_DRAFT_REPORT_FORMAT_26$/i.test(slots.code || '');
      const isHblDraft27 = /^HBL_DRAFT_REPORT_FORMAT_27$/i.test(slots.code || '');
      const isHblDraft36 = /^HBL_DRAFT_REPORT_FORMAT_36$/i.test(slots.code || '');
      const isHblDraft40 = /^HBL_DRAFT_REPORT_FORMAT_40$/i.test(slots.code || '');
      const isHblDraft43 = /^HBL_DRAFT_REPORT_FORMAT_43$/i.test(slots.code || '');
      const isHblDraft44Wipe = /^HBL_DRAFT_REPORT_FORMAT_44$/i.test(slots.code || '');
      const isHblDraft45Wipe = /^HBL_DRAFT_REPORT_FORMAT_45$/i.test(slots.code || '');
      const isHblDraft46Wipe = /^HBL_DRAFT_REPORT_FORMAT_46$/i.test(slots.code || '');
      const isHblDraft47Wipe = /^HBL_DRAFT_REPORT_FORMAT_47$/i.test(slots.code || '');
      const isHblDraft48Wipe = /^HBL_DRAFT_REPORT_FORMAT_48$/i.test(slots.code || '');
      const isHblDraft49Wipe = /^HBL_DRAFT_REPORT_FORMAT_49$/i.test(slots.code || '');
      const isHblDraft50Wipe = /^HBL_DRAFT_REPORT_FORMAT_50$/i.test(slots.code || '');
      const isHblDraft51Wipe = /^HBL_DRAFT_REPORT_FORMAT_51$/i.test(slots.code || '');
      const isHblDraft52Wipe = /^HBL_DRAFT_REPORT_FORMAT_52$/i.test(slots.code || '');
      const isHblDraft53Wipe = /^HBL_DRAFT_REPORT_FORMAT_53$/i.test(slots.code || '');
      const isHblDraft54Wipe = /^HBL_DRAFT_REPORT_FORMAT_54$/i.test(slots.code || '');
      const isHblDraft55Wipe = /^HBL_DRAFT_REPORT_FORMAT_55$/i.test(slots.code || '');
      const isHblDraft56Wipe = /^HBL_DRAFT_REPORT_FORMAT_56$/i.test(slots.code || '');
      const isHblDraft59Wipe = /^HBL_DRAFT_REPORT_FORMAT_59$/i.test(slots.code || '');
      const isHblDraft60Wipe = /^HBL_DRAFT_REPORT_FORMAT_60$/i.test(slots.code || '');
      const isHblDraft61Wipe = /^HBL_DRAFT_REPORT_FORMAT_61$/i.test(slots.code || '');
      const isHblDraft63Wipe = /^HBL_DRAFT_REPORT_FORMAT_63$/i.test(slots.code || '');
      const isHblDraft64Wipe = /^HBL_DRAFT_REPORT_FORMAT_64$/i.test(slots.code || '');
      const isHblDraft65Wipe = /^HBL_DRAFT_REPORT_FORMAT_65$/i.test(slots.code || '');
      const isHblDraft66Wipe = /^HBL_DRAFT_REPORT_FORMAT_66$/i.test(slots.code || '');
      const isHblDraft67Wipe = /^HBL_DRAFT_REPORT_FORMAT_67$/i.test(slots.code || '');
      const isHblDraft69Wipe = /^HBL_DRAFT_REPORT_FORMAT_69$/i.test(slots.code || '');
      const isHblDraft70Wipe = /^HBL_DRAFT_REPORT_FORMAT_70$/i.test(slots.code || '');
      const isHblDraft72Wipe = /^HBL_DRAFT_REPORT_FORMAT_72$/i.test(slots.code || '');
      const isHblDraft75Wipe = /^HBL_DRAFT_REPORT_FORMAT_75$/i.test(slots.code || '');
      const isHblDraft77Wipe = /^HBL_DRAFT_REPORT_FORMAT_77$/i.test(slots.code || '');
      const isHblDraft83Wipe = /^HBL_DRAFT_REPORT_FORMAT_83$/i.test(slots.code || '');
      const isHblDraft84Wipe = /^HBL_DRAFT_REPORT_FORMAT_84$/i.test(slots.code || '');
      const isHblDraft85Wipe = /^HBL_DRAFT_REPORT_FORMAT_85$/i.test(slots.code || '');
      const isHblDraft86Wipe = /^HBL_DRAFT_REPORT_FORMAT_86$/i.test(slots.code || '');
      const isHblDraft87Wipe = /^HBL_DRAFT_REPORT_FORMAT_87$/i.test(slots.code || '');
      const isHblDraft88Wipe = /^HBL_DRAFT_REPORT_FORMAT_88$/i.test(slots.code || '');
      const isHblDraft89Wipe = /^HBL_DRAFT_REPORT_FORMAT_89$/i.test(slots.code || '');
      const isHblDraft90Wipe = /^HBL_DRAFT_REPORT_FORMAT_90$/i.test(slots.code || '');
      const isHblDraft92Wipe = /^HBL_DRAFT_REPORT_FORMAT_92$/i.test(slots.code || '');
      const isHblDraft95Wipe = /^HBL_DRAFT_REPORT_FORMAT_95$/i.test(slots.code || '');
      const isHblDraft96Wipe = /^HBL_DRAFT_REPORT_FORMAT_96$/i.test(slots.code || '');
      const isHblDraft97Wipe = /^HBL_DRAFT_REPORT_FORMAT_97$/i.test(slots.code || '');
      const isHblDraft99Wipe = /^HBL_DRAFT_REPORT_FORMAT_99$/i.test(slots.code || '');
      const isHblDraft100Wipe = /^HBL_DRAFT_REPORT_FORMAT_100$/i.test(slots.code || '');
      const isHblDraft102Wipe = /^HBL_DRAFT_REPORT_FORMAT_102$/i.test(slots.code || '');
      const isHblDraft109Wipe = /^HBL_DRAFT_REPORT_FORMAT_109$/i.test(slots.code || '');
      const isHblDraft114Wipe = /^HBL_DRAFT_REPORT_FORMAT_114$/i.test(slots.code || '');
      const isHblDraft116Wipe = /^HBL_DRAFT_REPORT_FORMAT_116$/i.test(slots.code || '');
      const isHblDraft117Wipe = /^HBL_DRAFT_REPORT_FORMAT_117$/i.test(slots.code || '');
      const isHblDraft118Wipe = /^HBL_DRAFT_REPORT_FORMAT_118$/i.test(slots.code || '');
      const isHblDraft120Wipe = /^HBL_DRAFT_REPORT_FORMAT_120$/i.test(slots.code || '');
      const isHblDraft122Wipe = /^HBL_DRAFT_REPORT_FORMAT_122$/i.test(slots.code || '');
      const isHblDraft127Wipe = /^HBL_DRAFT_REPORT_FORMAT_127$/i.test(slots.code || '');
      const isHblDraft128Wipe = /^HBL_DRAFT_REPORT_FORMAT_128$/i.test(slots.code || '');
      const isHblDraft130Wipe = /^HBL_DRAFT_REPORT_FORMAT_130$/i.test(slots.code || '');
      const isHblDraft132Wipe = /^HBL_DRAFT_REPORT_FORMAT_132$/i.test(slots.code || '');
      const isHblDraft134Wipe = /^HBL_DRAFT_REPORT_FORMAT_134$/i.test(slots.code || '');
      const isHblDraft135Wipe = /^HBL_DRAFT_REPORT_FORMAT_135$/i.test(slots.code || '');
      const isHblDraft136Wipe = /^HBL_DRAFT_REPORT_FORMAT_136$/i.test(slots.code || '');
      const isHblDraft137Wipe = /^HBL_DRAFT_REPORT_FORMAT_137$/i.test(slots.code || '');
      const isHblDraft138Wipe = /^HBL_DRAFT_REPORT_FORMAT_138$/i.test(slots.code || '');
      const isHblDraft139Wipe = /^HBL_DRAFT_REPORT_FORMAT_139$/i.test(slots.code || '');
      const isHblDraft140Wipe = /^HBL_DRAFT_REPORT_FORMAT_140$/i.test(slots.code || '');
      const isHblDraft142Wipe = /^HBL_DRAFT_REPORT_FORMAT_142$/i.test(slots.code || '');
      const isHblDraft143Wipe = /^HBL_DRAFT_REPORT_FORMAT_143$/i.test(slots.code || '');
      // FORMAT_20 / 25 / 26 / 27 / 36 / 40 / 44 / 45 / 47 / 50 / 51 / 52 / 54 / 61 / 64 / 65 / 66 / 67 / 72 / 75 / 83 / 84 / 85 / 86 / 87 / 88 / 89 / 92 / 95 / 96 / 97 / 99 / 100 / 102 / 109 / 116 / 118 / 120 / 122 / HKG: never cross the party|agent divider (~x 299.5).
      // FORMAT_86 / 88 party|agent divider is V 320.5 — wipe left starts at 321.
      // FORMAT_46 / 60 party|agent divider is V 313.5 — wipe left starts at 314.
      // FORMAT_63 party|agent divider is V 320.5 — wipe left starts at 321.
      // FORMAT_92 / 100 party|agent divider is V 307.5 — wipe left starts at 309 for 100 / 301 for 92.
      // FORMAT_43 / 48 / 49 / 53 / 55 / 56 / 59 / 69 / 70 / 77 / 90 / 114 / 117 Delivery Agent is LEFT — do not force x≥301.
      const left = isHblDraft63Wipe || isHblDraft86Wipe || isHblDraft88Wipe
        ? 321
        : isHblDraft46Wipe || isHblDraft60Wipe
          ? 314
          : isHblDraft100Wipe
            ? 309
          : isFgHblFormat20 ||
              isHblDraft25 ||
              isHblDraft26 ||
              isHblDraft27 ||
              isHblDraft36 ||
              isHblDraft40 ||
              isHblDraft44Wipe ||
              isHblDraft45Wipe ||
              isHblDraft47Wipe ||
              isHblDraft50Wipe ||
              isHblDraft51Wipe ||
              isHblDraft52Wipe ||
              isHblDraft54Wipe ||
              isHblDraft61Wipe ||
              isHblDraft64Wipe ||
              isHblDraft65Wipe ||
              isHblDraft66Wipe ||
              isHblDraft67Wipe ||
              isHblDraft72Wipe ||
              isHblDraft75Wipe ||
              isHblDraft83Wipe ||
              isHblDraft84Wipe ||
              isHblDraft85Wipe ||
              isHblDraft87Wipe ||
              isHblDraft89Wipe ||
              isHblDraft92Wipe ||
              isHblDraft95Wipe ||
              isHblDraft96Wipe ||
              isHblDraft97Wipe ||
              isHblDraft99Wipe ||
              isHblDraft102Wipe ||
              isHblDraft109Wipe ||
              isHblDraft116Wipe ||
              isHblDraft118Wipe ||
              isHblDraft120Wipe ||
              isHblDraft122Wipe ||
              isHblDraft127Wipe ||
              isHblDraft128Wipe ||
              isHblDraft135Wipe ||
              isHblDraft136Wipe ||
              isHblDraft137Wipe ||
              isHblDraft138Wipe ||
              isHblDraft139Wipe ||
              isHblDraft140Wipe ||
              isHblDraft142Wipe ||
              isHblDraft143Wipe
            ? 301
            : Math.min(...targets.map((b) => b.x)) - 2;
      const rightEdge = Math.max(
        ...targets.map((b) => b.x + (b.width || 160)),
        isInvoiceFmt1 ||
          isInvoiceFmt3 ||
          isInvoiceFmt11 ||
          isInvoiceFmt18 ||
          isInvoiceFmt4 ||
          isInvoiceFmt5 ||
          isInvoiceFmt6 ||
          isInvoiceFmt8 ||
          isInvoiceFmt9 ||
          isInvoiceFmt10 ||
          isInvoiceFmt12 ||
          isInvoiceFmt13 ||
          isInvoiceFmt14 ||
          isInvoiceFmt16 ||
          isPurchaseInvFmt1
          ? isInvoiceFmt13
            ? 300
            : isInvoiceFmt12
              ? 593
              : isInvoiceFmt14 || isInvoiceFmt16 || isPurchaseInvFmt1
                ? 573
                : 575
          : 0,
      );
      const top =
        Math.max(
          ...targets.map((b) => b.y + (b.size || 8)),
          isInvoiceFmt1 ||
            isInvoiceFmt3 ||
            isInvoiceFmt11 ||
            isInvoiceFmt18 ||
            isInvoiceFmt4 ||
            isInvoiceFmt5 ||
            isInvoiceFmt6 ||
            isInvoiceFmt8 ||
            isInvoiceFmt9 ||
            isInvoiceFmt10 ||
            isInvoiceFmt12 ||
            isInvoiceFmt13 ||
            isInvoiceFmt14 ||
            isInvoiceFmt16 ||
            isPurchaseInvFmt1
            ? isInvoiceFmt12
              ? 780
              : 808
            : 0,
        ) + 2;
      // Format-1: wipe through the letterhead rule so sample WEB/city cannot peek.
      // FORMAT_20: stay above Notify/routing floor (H 544.5).
      // FORMAT_25: stay above particulars header (H 506).
      // FORMAT_26: stay above legal floor (H 640.5 / clauses @633.7).
      // FORMAT_27: stay above LCL-FCL / delivery-agent floor (~641.5).
      // FORMAT_36: stay above legal floor (H 604.5 / clauses @590.6).
      // FORMAT_40: stay above Destination Agent floor (H 629.5).
      // FORMAT_43: stay above Place and Date floor (H 129.5 / label @120.5).
      // FORMAT_44: stay above routing floor (H 577.5) — agent contact @617.7/607.
      // FORMAT_45: stay above routing floor (H 564.5) — agent contact @623.1/613.8.
      // FORMAT_46: stay above routing floor (H 514.5).
      // FORMAT_47: stay above routing floor (H 519.5).
      // FORMAT_48: stay above signature floor (H 101.5).
      // FORMAT_49: stay above outer floor (H 20) for For Delivery agent.
      // FORMAT_50: stay above Place of Receipt floor (H 576.5).
      // FORMAT_51: stay above routing floor (H 519.5).
      // FORMAT_52: stay above routing floor (H 574.5).
      // FORMAT_53: stay above outer floor (H 50) for For Delivery Apply to.
      // FORMAT_54: stay above routing floor (H 536.5) for For Delivery Please apply to.
      // FORMAT_55: stay above outer floor (H 50) for For Delivery Apply to.
      // FORMAT_56: stay above outer floor (H 20) for Delivery Agent.
      // FORMAT_59: stay above outer floor (H 31) for Delivery Agent.
      // FORMAT_69: stay above Freight floor (H 113.5) for left Delivery Agent.
      // FORMAT_70: stay above outer floor (H 33) for left Delivery Agent.
      // FORMAT_72: stay above routing floor (H 564.5) for FOR DELIVERY.
      // FORMAT_75: stay above left notify floor (H 574.5) for DESTINATION AGENT.
      // FORMAT_77: stay above outer floor (H 20) for left Delivery Agent.
      // FORMAT_83: stay above routing floor (H 503.5) for Delivery Agent.
      // FORMAT_84: stay above Place of Receipt floor (H 576.5).
      // FORMAT_85: stay above routing floor (H 540.5) for FOR DELIVERY.
      // FORMAT_86: stay above routing floor (H 521.5) for Party to contact.
      // FORMAT_87: stay above EXPORTING CARRIER (~508) for Delivery Agent.
      // FORMAT_88: stay above Party-to-contact floor (~680) under label @713.5.
      // FORMAT_89: stay above Mode/Means floor (H 508.5) for To Obtain Delivery.
      // FORMAT_90: stay above outer floor (H 20) for left Delivery Agent.
      // FORMAT_92: stay above routing floor (H 554.5) for FOR DELIVERY PLEASE CONTACT.
      // FORMAT_95: stay above Ocean Vessel floor (~521) for Delivery Agent.
      // FORMAT_96: stay above Ocean Vessel floor (~521) for For delivery please contact.
      // FORMAT_97: stay above routing floor (H 548.5) for AGENTS AT PORT OF DISCHARGE.
      // FORMAT_99: stay above Mode/Means floor (~489) for Delivery Agent.
      // FORMAT_100: stay above routing floor (H 496.5) for DESTINATION AGENT.
      // FORMAT_102: stay above routing floor (H 519.5) for Delivery Agent.
      // FORMAT_109: stay above POINT OF ORIGIN floor (H 656.5) for FORWARDING AGENT.
      // FORMAT_114: stay above freight floor (H 178) for left Delivery Agent.
      // FORMAT_116: stay above routing floor (H 519.5) for Delivery Agent.
      // FORMAT_117: stay above In Witness floor (H 123.5) for left Delivery Agent.
      // FORMAT_118: stay above legal floor (H 586.3) for under-logo letterhead.
      // FORMAT_120: stay above routing floor (H 617.5) for DESTINATION AGENT.
      // FORMAT_122: stay above routing floor (H 560) for AGENT DETAILS.
      const bottom = isInvoiceFmt1 || isInvoiceFmt6
        ? // Format-1/6: stay above letterhead rule; WEB sits @782.3, title @759.
          780.4
        : isInvoiceFmt3 || isInvoiceFmt11
          ? // Pin letterhead rule @762.3 — wipe through it (like Format-1 @780.4),
            // then restroke full-width after branding so the header box stays closed.
            762.3
          : isInvoiceFmt18
            ? // Stay above letterhead bottom rule @780.4 (header box floor).
              781.5
          : isInvoiceFmt4
            ? // Stay above TAX INVOICE title rule (H 741); WEB sits @749.
              748
            : isInvoiceFmt8 || isInvoiceFmt9 || isInvoiceFmt10
              ? // Stay above INVOICE title (~724); WEB sits @748.
                746
            : isInvoiceFmt12
              ? // Stay above preprinted body (~677); WEB sits @714.
                700
            : isInvoiceFmt13
              ? // Stay above INVOICE title @734.9; last contact @759.6.
                750
            : isInvoiceFmt14
              ? // Stay above title-bar rule H 739; last contact @760.
                742
            : isPurchaseInvFmt1
              ? // Stay above PURCHASE INVOICE @736.5; last contact @759.
                752
            : isInvoiceFmt16
              ? // Stay above TAX INVOICE @699.3; last contact @765.
                710
            : isInvoiceFmt5
              ? // Stay above the INVOICE title bar (top ~777); last contact sits @784.
                780
        : isFgHblMagicOr10
          ? // Stay above issuer legal floor (H 662 / "Taken in charge…" @655.8).
            Math.max(668, Math.min(...targets.map((b) => b.y)) - 2)
          : isFgHblFormat20
            ? Math.max(546, Math.min(...targets.map((b) => b.y)) - 2)
            : isHblDraft25
              ? Math.max(520, Math.min(...targets.map((b) => b.y)) - 2)
            : isHblDraft26 || isHblDraft27
              ? Math.max(645, Math.min(...targets.map((b) => b.y)) - 2)
              : isHblDraft36
                ? Math.max(610, Math.min(...targets.map((b) => b.y)) - 2)
                : isHblDraft40
                  ? Math.max(632, Math.min(...targets.map((b) => b.y)) - 2)
                  : isHblDraft43
                    ? Math.max(131, Math.min(...targets.map((b) => b.y)) - 2)
                    : isHblDraft44Wipe
                      ? Math.max(580, Math.min(...targets.map((b) => b.y)) - 2)
                      : isHblDraft45Wipe
                        ? Math.max(566, Math.min(...targets.map((b) => b.y)) - 2)
                        : isHblDraft46Wipe || isHblDraft60Wipe
                          ? Math.max(516, Math.min(...targets.map((b) => b.y)) - 2)
                          : isHblDraft47Wipe ||
                              isHblDraft51Wipe ||
                              isHblDraft65Wipe ||
                              isHblDraft67Wipe ||
                              isHblDraft83Wipe ||
                              isHblDraft89Wipe ||
                              isHblDraft95Wipe ||
                              isHblDraft96Wipe
                            ? Math.max(521, Math.min(...targets.map((b) => b.y)) - 2)
                            : isHblDraft72Wipe
                              ? Math.max(566, Math.min(...targets.map((b) => b.y)) - 2)
                            : isHblDraft75Wipe
                              ? Math.max(576, Math.min(...targets.map((b) => b.y)) - 2)
                            : isHblDraft66Wipe
                              ? Math.max(665, Math.min(...targets.map((b) => b.y)) - 2)
                            : isHblDraft48Wipe
                              ? Math.max(103, Math.min(...targets.map((b) => b.y)) - 2)
                              : isHblDraft49Wipe ||
                                  isHblDraft56Wipe ||
                                  isHblDraft77Wipe ||
                                  isHblDraft90Wipe ||
                                  isHblDraft114Wipe ||
                                  isHblDraft117Wipe
                                ? Math.max(
                                    isHblDraft114Wipe
                                      ? 180
                                      : isHblDraft117Wipe
                                        ? 125
                                        : 22,
                                    Math.min(...targets.map((b) => b.y)) - 2,
                                  )
                                : isHblDraft69Wipe
                                  ? Math.max(115, Math.min(...targets.map((b) => b.y)) - 2)
                                : isHblDraft70Wipe
                                  ? Math.max(35, Math.min(...targets.map((b) => b.y)) - 2)
                                : isHblDraft50Wipe || isHblDraft84Wipe
                                  ? Math.max(578, Math.min(...targets.map((b) => b.y)) - 2)
                                  : isHblDraft85Wipe
                                    ? Math.max(542, Math.min(...targets.map((b) => b.y)) - 2)
                                  : isHblDraft86Wipe
                                    ? Math.max(523, Math.min(...targets.map((b) => b.y)) - 2)
                                  : isHblDraft87Wipe
                                    ? Math.max(505, Math.min(...targets.map((b) => b.y)) - 2)
                                  : isHblDraft88Wipe
                                    ? Math.max(680, Math.min(...targets.map((b) => b.y)) - 2)
                                  : isHblDraft92Wipe
                                    ? Math.max(555, Math.min(...targets.map((b) => b.y)) - 2)
                                  : isHblDraft97Wipe
                                    ? Math.max(549, Math.min(...targets.map((b) => b.y)) - 2)
                                  : isHblDraft99Wipe
                                    ? Math.max(489, Math.min(...targets.map((b) => b.y)) - 2)
                                  : isHblDraft100Wipe
                                    ? Math.max(500, Math.min(...targets.map((b) => b.y)) - 2)
                                  : isHblDraft130Wipe
                                    ? // Stay above Shipment Reference top rule (H 741.5–743.1).
                                      Math.max(744.5, Math.min(...targets.map((b) => b.y)) - 2)
                                  : isHblDraft132Wipe
                                    ? // Stay above the Registration No. row rule (H 651.3).
                                      Math.max(653, Math.min(...targets.map((b) => b.y)) - 2)
                                  : isHblDraft134Wipe
                                    ? // Stay above the RECEIVED legal (cap top ≈634.6).
                                      Math.max(640, Math.min(...targets.map((b) => b.y)) - 2)
                                  : isHblDraft143Wipe
                                    ? // Stay above the For delivery label (@575.5 / H 584.5): bottom >= 585.
                                      Math.max(585, Math.min(...targets.map((b) => b.y)) - 2)
                                  : isHblDraft142Wipe
                                    ? // Stay above the MTO row (@588) / routing top (H 549.5): bottom >= 595.
                                      Math.max(595, Math.min(...targets.map((b) => b.y)) - 2)
                                  : isHblDraft140Wipe
                                    ? // Stay above the Agent at Destination band (label @605.5 / H 615.5).
                                      Math.max(620, Math.min(...targets.map((b) => b.y)) - 2)
                                  : isHblDraft139Wipe
                                    ? // Stay above the MTO / FMC rows (@662 / @649) and legal (first baseline 637.6).
                                      Math.max(690, Math.min(...targets.map((b) => b.y)) - 2)
                                  : isHblDraft138Wipe
                                    ? // Stay above the routing top H 593.5 (under-logo letterhead band).
                                      Math.max(600, Math.min(...targets.map((b) => b.y)) - 2)
                                  : isHblDraft137Wipe
                                    ? // Stay above the routing top H 520.5 (FOR DELIVERY cell).
                                      Math.max(525, Math.min(...targets.map((b) => b.y)) - 2)
                                  : isHblDraft136Wipe
                                    ? // Stay above the Registration No. row (@658.3) / legal (~647.6).
                                      Math.max(668, Math.min(...targets.map((b) => b.y)) - 2)
                                  : isHblDraft135Wipe
                                    ? // Stay above the routing labels (@567.5) / H 576.5.
                                      Math.max(580, Math.min(...targets.map((b) => b.y)) - 2)
                                  : isHblDraft128Wipe
                                    ? // Stay above Country of Origin floor (H 645.5).
                                      Math.max(650, Math.min(...targets.map((b) => b.y)) - 2)
                                  : isHblDraft120Wipe
                                    ? Math.max(620, Math.min(...targets.map((b) => b.y)) - 2)
                                  : isHblDraft122Wipe
                                    ? Math.max(560, Math.min(...targets.map((b) => b.y)) - 2)
                                  : isHblDraft102Wipe || isHblDraft116Wipe
                                    ? Math.max(521, Math.min(...targets.map((b) => b.y)) - 2)
                                  : isHblDraft118Wipe
                                    ? Math.max(592, Math.min(...targets.map((b) => b.y)) - 2)
                                  : isHblDraft127Wipe
                                    ? // Stay below MTD/Ref chip floor H 722.5.
                                      Math.max(600, Math.min(...targets.map((b) => b.y)) - 2)
                                  : isHblDraft109Wipe
                                    ? Math.max(657, Math.min(...targets.map((b) => b.y)) - 2)
                                  : isHblDraft52Wipe
                                    ? Math.max(576, Math.min(...targets.map((b) => b.y)) - 2)
                                    : isHblDraft53Wipe || isHblDraft55Wipe
                                      ? Math.max(52, Math.min(...targets.map((b) => b.y)) - 2)
                                      : isHblDraft54Wipe
                                        ? Math.max(538, Math.min(...targets.map((b) => b.y)) - 2)
                                        : isHblDraft59Wipe
                                          ? Math.max(33, Math.min(...targets.map((b) => b.y)) - 2)
                                          : isHblDraft61Wipe || isHblDraft63Wipe
                                            ? Math.max(556, Math.min(...targets.map((b) => b.y)) - 2)
                                            : isHblDraft64Wipe
                                              ? Math.max(616, Math.min(...targets.map((b) => b.y)) - 2)
                                              : Math.min(...targets.map((b) => b.y)) - 2;
      // FORMAT_127: contiguous letterhead wipe must stay below MTD/Ref chip floor
      // (H 722.5) and left of chip value-right V 536 — else chip boxes open.
      const wipeTop = isHblDraft127Wipe ? Math.min(top, 720) : top;
      const wipeRight = isHblDraft127Wipe ? Math.min(rightEdge, 535) : rightEdge;
      wipeBox(
        page,
        {
          x: left,
          y: bottom,
          width: Math.max(40, wipeRight - left),
          height: Math.max(10, wipeTop - bottom),
        },
        1,
        clamp,
      );
    }
    let lastY = companySlot?.y ?? targets[0]?.y ?? 0;
    // Format-1/3/4/5/6/8/9/10 pin leading ≈9–11pt; never let live hub wrap/crowd into next line.
    const minContactGap =
      isInvoiceFmt6
        ? 6.2
        : isInvoiceFmt5
        ? 9
        : isInvoiceFmt1 ||
      isInvoiceFmt3 ||
      isInvoiceFmt11 ||
      isInvoiceFmt18 ||
      isInvoiceFmt4 ||
      isInvoiceFmt6 ||
      isInvoiceFmt8 ||
      isInvoiceFmt9 ||
      isInvoiceFmt10 ||
      isInvoiceFmt12 ||
      isInvoiceFmt13 ||
      isInvoiceFmt14 ||
      isInvoiceFmt16 ||
      isPurchaseInvFmt1
        ? 9
        : 8;
    targets.forEach((box, index) => {
      const value = lines[index];
      if (!value) return;
      const drawBox =
        textRotateDeg === 90 && band
          ? {
              ...box,
              x: Math.min(Math.max(box.x, band.x + 2), band.x + band.width - 8),
            }
          : box;
      // Keep contact lines on distinct baselines (avoids "Dubai, UAE+971" glue).
      let drawY = drawBox.y;
      if (!textRotateDeg && index > 0 && lastY - drawY < minContactGap) {
        drawY =
          lastY -
          (isInvoiceFmt6
            ? 6.2
            : isInvoiceFmt5
            ? 9
            : isInvoiceFmt1 ||
          isInvoiceFmt3 ||
          isInvoiceFmt11 ||
          isInvoiceFmt18 ||
          isInvoiceFmt4 ||
          isInvoiceFmt8 ||
          isInvoiceFmt9 ||
          isInvoiceFmt10 ||
          isInvoiceFmt12 ||
          isInvoiceFmt13 ||
          isInvoiceFmt14 ||
          isInvoiceFmt16 ||
          isPurchaseInvFmt1
            ? 9.1
            : 9);
      }
      // Format-1/6: keep contact above the title bar; Format-6 needs phone/email rows.
      if (isInvoiceFmt1 && !textRotateDeg && drawY < 782.3) {
        drawY = 782.3;
      }
      if (isInvoiceFmt6 && !textRotateDeg && drawY < 780.7) {
        drawY = 780.7;
      }
      // Format-3: keep WEB / last contact above the TAX INVOICE bar (~732).
      if ((isInvoiceFmt3 || isInvoiceFmt11) && !textRotateDeg && drawY < 764.3) {
        drawY = 764.3;
      }
      // Format-18: keep last contact on pin WEB baseline (padding above VAT @760.3).
      if (isInvoiceFmt18 && !textRotateDeg && drawY < 782.3) {
        drawY = 782.3;
      }
      // Format-4: keep WEB above TAX INVOICE title rule (H 741).
      if (isInvoiceFmt4 && !textRotateDeg && drawY < 749) {
        drawY = 749;
      }
      // Format-8/9/10: keep WEB above INVOICE title (~724).
      if (
        (isInvoiceFmt8 || isInvoiceFmt9 || isInvoiceFmt10) &&
        !textRotateDeg &&
        drawY < 748
      ) {
        drawY = 748;
      }
      // Format-12: keep last contact above body (~677).
      if (isInvoiceFmt12 && !textRotateDeg && drawY < 714) {
        drawY = 714;
      }
      // Format-13: keep last contact above INVOICE title @734.9.
      if (isInvoiceFmt13 && !textRotateDeg && drawY < 759.6) {
        drawY = 759.6;
      }
      // Format-14: keep last contact (WEB) above title-bar rule H 739.
      if (isInvoiceFmt14 && !textRotateDeg && drawY < 753) {
        drawY = 753;
      }
      // Purchase Invoice Format-1: keep last contact above PURCHASE INVOICE @736.5.
      if (isPurchaseInvFmt1 && !textRotateDeg && drawY < 759) {
        drawY = 759;
      }
      // Format-16: keep last contact (WEB) above TAX INVOICE @699.3.
      if (isInvoiceFmt16 && !textRotateDeg && drawY < 765) {
        drawY = 765;
      }
      // Format-5: 9pt rows when three contacts fit; last baseline stays above the bar.
      if (isInvoiceFmt5 && !textRotateDeg) {
        const count = Math.max(1, targets.length);
        const step = count <= 3 ? 9 : 7.2;
        drawY = 784 + (count - 1 - index) * step;
      }
      lastY = drawY;
      wipeTextSlot(
        page,
        {
          ...drawBox,
          y: drawY,
          width: Math.max(
            drawBox.width || 200,
            isInvoiceFmt1 || isInvoiceFmt6
              ? 222
              : isInvoiceFmt3 || isInvoiceFmt11
                ? 257
                : isInvoiceFmt18
                  ? 222
                : isInvoiceFmt13
                  ? 280
                  : isInvoiceFmt4 || isInvoiceFmt8
                    ? 280
                    : isInvoiceFmt5
                      ? 340
                    : isInvoiceFmt9 ||
                      isInvoiceFmt10 ||
                      isInvoiceFmt12 ||
                      isInvoiceFmt14 ||
                      isInvoiceFmt16 ||
                      isPurchaseInvFmt1
                    ? 230
                    : 40,
          ),
        },
        textRotateDeg,
        1,
        clamp,
      );
      const align = drawBox.align === 'right' || companyAlign === 'right' ? 'right' : 'left';
      const maxW = Math.min(
        drawBox.width || 200,
        textRotateDeg === 90
          ? pageHeight - drawY - 16
          : isInvoiceFmt1 || isInvoiceFmt6
            ? 280
            : isInvoiceFmt3 || isInvoiceFmt7 || isInvoiceFmt11
              ? 300
              : isInvoiceFmt18
                ? 222
              : isInvoiceFmt13
                ? 280
                : isInvoiceFmt4 || isInvoiceFmt8
                  ? 280
                  : isInvoiceFmt5
                    ? 340
                  : isInvoiceFmt9 ||
                    isInvoiceFmt10 ||
                    isInvoiceFmt12 ||
                    isInvoiceFmt14 ||
                    isInvoiceFmt16 ||
                    isPurchaseInvFmt1
                  ? 230
            : isHblDraft96 ||
                isHblDraft97 ||
                isHblDraft99 ||
                isHblDraft100 ||
                isHblDraft120 ||
                isHblDraft128 ||
                isHblDraft130 ||
                isHblDraft137
              ? 260
              : isHblDraft134 ||
                  isHblDraft135 ||
                  isHblDraft136 ||
                  isHblDraft138 ||
                  isHblDraft139 ||
                  isHblDraft140 ||
                  isHblDraft142 ||
                  isHblDraft143
                ? 245
                : isRpmInvoiceMeasuredCode(slots.code || '')
                  ? 280
                  : 220,
      );
      // FORMAT_96/97/99/100/120/128: shrink long EMAIL/hub so the agent cell keeps full domain.
      let drawSize = drawBox.size || 7;
      const invoiceLetterhead =
        /^INVOICE_REPORT_FORMAT_|^PURCHASE_INVOICE_REPORT_FORMAT_|^PROFORMA_INVOICE_/i.test(
          slots.code || '',
        ) || isRpmInvoiceMeasuredCode(slots.code || '');
      // Invoice letterhead must keep the full org line; 90-char slices dropped city/email tails.
      let drawValue = invoiceLetterhead ? value : value.slice(0, 90);
      if (invoiceLetterhead && fonts.latin) {
        while (drawSize > 5.6 && fonts.latin.widthOfTextAtSize(drawValue, drawSize) > maxW) {
          drawSize -= 0.2;
        }
      }
      if (
        (isHblDraft96 ||
          isHblDraft97 ||
          isHblDraft99 ||
          isHblDraft100 ||
          isHblDraft120 ||
          isHblDraft128 ||
          isHblDraft130 ||
          isHblDraft132 ||
          isHblDraft134 ||
          isHblDraft135 ||
          isHblDraft136 ||
          isHblDraft137 ||
          isHblDraft138 ||
          isHblDraft139 ||
          isHblDraft140 ||
          isHblDraft142 ||
          isHblDraft143) &&
        !textRotateDeg &&
        fonts.latin
      ) {
        while (
          drawSize > 5.5 &&
          fonts.latin.widthOfTextAtSize(drawValue, drawSize) > maxW
        ) {
          drawSize -= 0.25;
        }
        while (
          drawValue.length > 1 &&
          fonts.latin.widthOfTextAtSize(drawValue, drawSize) > maxW
        ) {
          drawValue = drawValue.slice(0, -1);
        }
      }
      drawSafeText(
        page,
        fonts,
        drawValue,
        drawBox.x,
        drawY,
        drawSize,
        false,
        colorFromHex(drawBox.color || companySlot?.color, rgb(0.06, 0.3, 0.59)),
        align,
        maxW,
        textRotateDeg,
      );
    });
  } else if (companySlot && lines.length > 0) {
    // Wipe a clean band under the company name before drawing contact lines.
    // FG_HBL_FORMAT_1: never wipe through Agent IATA floor (~589) — a 40pt band
    // from company @612 erases "Agent's IATA Code" / "Account No." @ y≈581.5.
    if (!textRotateDeg) {
      const wipeY = isFgHblFormat1
        ? Math.max(590, companySlot.y - 16)
        : Math.max(8, companySlot.y - 40);
      const wipeH = isFgHblFormat1
        ? Math.max(10, companySlot.y - wipeY + 2)
        : 44;
      wipeBox(
        page,
        {
          x: companyAlign === 'right' ? companySlot.x - 40 : companySlot.x,
          y: wipeY,
          width: Math.min(260, (companySlot.width || 200) + 48),
          height: wipeH,
        },
        1,
        clamp,
      );
    }
    lines.slice(0, 3).forEach((line, index) => {
      let lineX =
        textRotateDeg === 90
          ? companySlot.x + 10 * (index + 1)
          : companySlot.x;
      if (textRotateDeg === 90 && band) {
        lineX = Math.min(lineX, band.x + band.width - 8);
      }
      const lineY =
        textRotateDeg === 90
          ? companySlot.y
          : Math.max(
              band ? band.y + 6 : 8,
              companySlot.y - 11 * (index + 1),
            );
      drawSafeText(
        page,
        fonts,
        line.slice(0, 90),
        lineX,
        lineY,
        7,
        false,
        colorFromHex(companySlot.color, rgb(0.06, 0.3, 0.59)),
        companyAlign,
        Math.min(companySlot.width || 200, textRotateDeg === 90 ? pageHeight - lineY - 16 : 220),
        textRotateDeg,
      );
    });
  }

  // Draw company last so address wipes cannot clip the letterhead name.
  // Long org names wrap to a second letterhead line (Formats 4/8 long_party) so
  // the overflow suffix stays extractable — single-run drawText overflows the
  // page and pdfjs only surfaces the first ≈100 glyphs of one item.
  // Never paint the stub "Company" — leave the pin letterhead slot empty.
  if (companySlot && company !== 'Company') {
    const size = companySlot.size || companySlot.height || 11;
    const maxAdvance =
      textRotateDeg === 90
        ? Math.min(companySlot.width || 420, Math.max(120, pageHeight - companySlot.y - 24))
        : Math.min(
            280,
            Math.max(120, (companySlot.width || 0) > 40 ? companySlot.width! : 280),
            pageWidth - companySlot.x - 8,
          );
    const font = pickFont(fonts, company, true);
    let companySize = size;
    let companyLines =
      textRotateDeg === 90
        ? [company]
        : wrapTextToWidth(font, company, companySize, Math.max(80, maxAdvance - 4), 2);
    while (textRotateDeg !== 90 && companyLines.length > 2 && companySize > 7) {
      companySize -= 0.25;
      companyLines = wrapTextToWidth(
        font,
        company,
        companySize,
        Math.max(80, maxAdvance - 4),
        2,
      );
    }
    const lineGap = companySize + 2;
    const wipeH = companyLines.length > 1 ? size + lineGap + 2 : size + 2;
    const wipeY =
      companyLines.length > 1
        ? companySlot.y - (companyLines.length - 1) * lineGap
        : companySlot.y;
    const widest = Math.max(
      ...companyLines.map((line) => font.widthOfTextAtSize(line, companySize)),
      40,
    );
    const advance = Math.min(Math.max(companySlot.width || 0, widest) + 8, maxAdvance);
    wipeTextSlot(
      page,
      {
        ...companySlot,
        y: wipeY,
        width: advance,
        height: wipeH,
        size,
      },
      textRotateDeg,
      1,
      clamp,
    );
    companyLines.forEach((line, index) => {
      const drawY = textRotateDeg === 90
        ? companySlot.y
        :         companySlot.y - index * lineGap;
      const drawX =
        textRotateDeg === 90
          ? companySlot.x + index * lineGap
          : companySlot.x;
      drawSafeText(
        page,
        fonts,
        line,
        drawX,
        drawY,
        companySize,
        true,
        colorFromHex(companySlot.color, rgb(0, 0, 0)),
        companyAlign,
        advance,
        textRotateDeg,
      );
    });
  }

  // Format-6 / HKG: logo sits in the mid-right Notify / agent band; stamp issuer
  // name + Tel/Email under the logo. Avoid wiping into Prepared By.
  const isHblDraft6 = /^HBL_DRAFT_REPORT_FORMAT_6$/i.test(slots.code || '');
  const isFgHblHkg = /^FG_HBL_HKG$/i.test(slots.code || '');
  const hasLiveLogo = Boolean(data.logoUrl && !/fresa/i.test(data.logoUrl));
  const issuer = slots.issuerCompany;
  // HKG with a live logo: agent Tel/Email is painted once after logo draw
  // (avoids duplicate extractable Email runs from stamp-then-restamp).
  const hkgDeferAgentChrome =
    isFgHblHkg && Boolean(data.logoUrl && !/fresa/i.test(data.logoUrl));
  if (isFgHblHkg && company && !hkgDeferAgentChrome) {
    stampFgHblHkgAgentContactChrome(page, fonts, slots, data, company, textRotateDeg, clamp);
  } else if (issuer && company && !isFgHblHkg) {
    const size = issuer.size || issuer.height || 8;
    // FORMAT_42: pin left letterhead is name-only beside logo @121 — never invent
    // Tel/Email under the issuer (that ran into the logo). Clamp name to logo.
    const format42LogoLeft = isHblDraft42 && slots.logo ? slots.logo.x - 4 : null;
    const advance = format42LogoLeft
      ? Math.max(40, format42LogoLeft - issuer.x)
      : Math.min(
          220,
          Math.max(issuer.width || 0, company.length * size * 0.55) + 8,
        );
    // Clear sample FRESA DEMO address so Tel/Email do not stack — but stop above
    // Prepared By (HKG pin label ~y 573). A tall wipe was erasing "Prepared By :"
    // and left a naked second email that looked like duplication.
    // FORMAT_42: wipe name row only — do not paint a tall band under the logo.
    if (!(isHblDraft6 && hasLiveLogo) && !isHblDraft42) {
      const preparedFloor = slots.preparedByValue
        ? slots.preparedByValue.y + (slots.preparedByValue.size || 8) + 2
        : Math.max(8, issuer.y - 48);
      const wipeBottom = Math.max(preparedFloor, Math.max(8, issuer.y - 36));
      const wipeTop = issuer.y + size + 2;
      wipeBox(
        page,
        {
          x: issuer.x - 2,
          y: wipeBottom,
          width: Math.min(240, advance + 40),
          height: Math.max(12, wipeTop - wipeBottom),
        },
        1,
        clamp,
      );
    }
    wipeTextSlot(
      page,
      { ...issuer, width: advance, height: size + 2, size },
      textRotateDeg,
      1,
      clamp,
    );
    drawSafeText(
      page,
      fonts,
      company,
      issuer.x,
      issuer.y,
      size,
      true,
      colorFromHex(issuer.color, rgb(0, 0, 0)),
      'left',
      advance,
      textRotateDeg,
    );
    // FORMAT_42 pin has no Tel/Email under left issuer — Delivery Agent holds contact.
    if (isHblDraft42) {
      // name-only letterhead
    } else {
      const issuerTexts = [
        data.companyPhone ? `Tel: ${data.companyPhone}` : '',
        data.companyEmail ? `Email: ${data.companyEmail}` : '',
      ].filter(Boolean);
      const issuerSlots = (slots.issuerAddressLines || []).slice(0, issuerTexts.length);
      const issuerLineWidth = isHblDraft6 ? 210 : 220;
      if (issuerSlots.length > 0) {
        issuerSlots.forEach((box, index) => {
          const text = issuerTexts[index];
          if (!text) return;
          const lineW = Math.max(box.width || 0, issuerLineWidth);
          wipeTextSlot(
            page,
            { ...box, width: lineW, height: (box.size || 7) + 2 },
            textRotateDeg,
            1,
            clamp,
          );
          drawSafeText(
            page,
            fonts,
            text.slice(0, 90),
            box.x,
            box.y,
            box.size || 7,
            false,
            rgb(0.05, 0.05, 0.08),
            'left',
            lineW,
            textRotateDeg,
          );
        });
      } else {
        issuerTexts.forEach((text, index) => {
          drawSafeText(
            page,
            fonts,
            text.slice(0, 90),
            issuer.x,
            Math.max(8, issuer.y - 11 * (index + 1)),
            7,
            false,
            rgb(0.05, 0.05, 0.08),
            'left',
            issuerLineWidth,
            textRotateDeg,
          );
        });
      }
    }
  }

  // Prepared By (non-HKG). HKG paints label+value inside stampFgHblHkgAgentContactChrome.
  const preparedByRaw = (data.printedBy || data.companyEmail || company || '').trim();
  const preparedBy = preparedByRaw;
  if (preparedBy && slots.preparedByValue && !isFgHblHkg) {
    const box = slots.preparedByValue;
    const prepSize = box.size || 8;
    if (isHblDraft6) {
      wipeBox(
        page,
        {
          x: Math.min(issuer?.x ?? box.x, 300) - 2,
          y: box.y - 1,
          width: 260,
          height: prepSize + 4,
        },
        1,
        clamp,
      );
      drawSafeText(
        page,
        fonts,
        'Prepared By :',
        issuer?.x ?? 302,
        box.y,
        prepSize,
        false,
        rgb(0.05, 0.05, 0.08),
        'left',
        70,
        textRotateDeg,
      );
    } else {
      wipeTextSlot(page, box, textRotateDeg, 1, clamp);
    }
    drawSafeText(
      page,
      fonts,
      preparedBy.slice(0, 48),
      box.x,
      box.y,
      prepSize,
      false,
      rgb(0.05, 0.05, 0.08),
      'left',
      Math.max(box.width || 0, isHblDraft6 ? 200 : 160),
      textRotateDeg,
    );
  }
  if (company && slots.signatureBy) {
    const box = slots.signatureBy;
    const isFmt29Sig = /^HBL_DRAFT_REPORT_FORMAT_29$/i.test(slots.code || '');
    const isFmt26Sig = /^HBL_DRAFT_REPORT_FORMAT_26$/i.test(slots.code || '');
    const isFmt36Sig = /^HBL_DRAFT_REPORT_FORMAT_36$/i.test(slots.code || '');
    const isFmt40Sig = /^HBL_DRAFT_REPORT_FORMAT_40$/i.test(slots.code || '');
    const isFmt46Sig = /^HBL_DRAFT_REPORT_FORMAT_46$/i.test(slots.code || '');
    const isFmt47Sig = /^HBL_DRAFT_REPORT_FORMAT_47$/i.test(slots.code || '');
    const isFmt48Sig = /^HBL_DRAFT_REPORT_FORMAT_48$/i.test(slots.code || '');
    const isFmt49Sig = /^HBL_DRAFT_REPORT_FORMAT_49$/i.test(slots.code || '');
    const isFmt50Sig = /^HBL_DRAFT_REPORT_FORMAT_50$/i.test(slots.code || '');
    const isFmt51Sig = /^HBL_DRAFT_REPORT_FORMAT_51$/i.test(slots.code || '');
    const isFmt52Sig = /^HBL_DRAFT_REPORT_FORMAT_52$/i.test(slots.code || '');
    const isFmt53Sig = /^HBL_DRAFT_REPORT_FORMAT_53$/i.test(slots.code || '');
    const isFmt54Sig = /^HBL_DRAFT_REPORT_FORMAT_54$/i.test(slots.code || '');
    const isFmt55Sig = /^HBL_DRAFT_REPORT_FORMAT_55$/i.test(slots.code || '');
    const isFmt59Sig = /^HBL_DRAFT_REPORT_FORMAT_59$/i.test(slots.code || '');
    const isFmt60Sig = /^HBL_DRAFT_REPORT_FORMAT_60$/i.test(slots.code || '');
    const isFmt65Sig = /^HBL_DRAFT_REPORT_FORMAT_65$/i.test(slots.code || '');
    const isFmt67Sig = /^HBL_DRAFT_REPORT_FORMAT_67$/i.test(slots.code || '');
    const isFmt69Sig = /^HBL_DRAFT_REPORT_FORMAT_69$/i.test(slots.code || '');
    const isFmt70Sig = /^HBL_DRAFT_REPORT_FORMAT_70$/i.test(slots.code || '');
    const isFmt75Sig = /^HBL_DRAFT_REPORT_FORMAT_75$/i.test(slots.code || '');
    const isFmt77Sig = /^HBL_DRAFT_REPORT_FORMAT_77$/i.test(slots.code || '');
    const isFmt83Sig = /^HBL_DRAFT_REPORT_FORMAT_83$/i.test(slots.code || '');
    const isFmt86Sig = /^HBL_DRAFT_REPORT_FORMAT_86$/i.test(slots.code || '');
    const isFmt89Sig = /^HBL_DRAFT_REPORT_FORMAT_89$/i.test(slots.code || '');
    const isFmt90Sig = /^HBL_DRAFT_REPORT_FORMAT_90$/i.test(slots.code || '');
    const isFmt92Sig = /^HBL_DRAFT_REPORT_FORMAT_92$/i.test(slots.code || '');
    const isFmt95Sig = /^HBL_DRAFT_REPORT_FORMAT_95$/i.test(slots.code || '');
    const isFmt96Sig = /^HBL_DRAFT_REPORT_FORMAT_96$/i.test(slots.code || '');
    const isFmt99Sig = /^HBL_DRAFT_REPORT_FORMAT_99$/i.test(slots.code || '');
    const isFmt100Sig = /^HBL_DRAFT_REPORT_FORMAT_100$/i.test(slots.code || '');
    const isFmt101Sig = /^HBL_DRAFT_REPORT_FORMAT_101$/i.test(slots.code || '');
    const isFmt102Sig = /^HBL_DRAFT_REPORT_FORMAT_102$/i.test(slots.code || '');
    const isFmt116Sig = /^HBL_DRAFT_REPORT_FORMAT_116$/i.test(slots.code || '');
    const isFmt118Sig = /^HBL_DRAFT_REPORT_FORMAT_118$/i.test(slots.code || '');
    const isFmt120Sig = /^HBL_DRAFT_REPORT_FORMAT_120$/i.test(slots.code || '');
    const isFmt127Sig = /^HBL_DRAFT_REPORT_FORMAT_127$/i.test(slots.code || '');
    // Format-137 pin: static "BY" label @363,27.7 stays; demo org "FRESA DEMO INDIA PVT LTD"
    // @382,28 size 5 is dropped in the face loop (`isFormat137PinDemoGlyph`) and restamped as
    // the org NAME ONLY (no For/By prefix — the BY label is already on the face).
    const isFmt137Sig = /^HBL_DRAFT_REPORT_FORMAT_137$/i.test(slots.code || '');
    // Format-130 pin: "For TIGERS WORLDWIDE LOGISTICS PVT. LTD." black bold @345.5,114 —
    // wiped in the underlay pass; restamped as `For {org}` (black bold).
    const isFmt130Sig = /^HBL_DRAFT_REPORT_FORMAT_130$/i.test(slots.code || '');
    // Format-132 pin: "For MAGICLOGISYS GLOBAL PRIVATE LIMITED" black bold @381.5,116.7 —
    // wiped in the underlay pass; restamped as `For {org}` (black bold, clipped inside V 566).
    const isFmt132Sig = /^HBL_DRAFT_REPORT_FORMAT_132$/i.test(slots.code || '');
    // Format-136 pin: "FOR FRESA DEMO INDIA PVT LTD" black @439.5,108.5 — pin glyph dropped in the
    // face loop (`isFormat136PinDemoGlyph`); restamped ONCE here as `For {org}` (black bold).
    const isFmt136Sig = /^HBL_DRAFT_REPORT_FORMAT_136$/i.test(slots.code || '');
    // Format-139 pin: "For FRESA DEMO INDIA PVT LTD" black @352,66.5 — pin glyph dropped in the face
    // loop (isFormat139PinDemoGlyph); restamped ONCE here as `For {org}` (black bold).
    const isFmt139Sig = /^HBL_DRAFT_REPORT_FORMAT_139$/i.test(slots.code || '');
    // Format-142 pin: "For FRESA DEMO INDIA PVT LTD" black @304,76.5 size 8 — pin glyph dropped in
    // the face loop (isFormat142PinDemoGlyph); restamped ONCE here as `For {org}` (black bold).
    const isFmt142Sig = /^HBL_DRAFT_REPORT_FORMAT_142$/i.test(slots.code || '');
    // Format-14/15 invoice: pin "For FRESA DEMO INDIA PVT LTD" @429.6,41.4.
    // FG Jasper FORMAT2/3/4/8 share the same For-signature chip.
    const isInvoiceFmt14Sig =
      /^INVOICE_REPORT_FORMAT_14_INVOICE$|^INVOICE_REPORT_FORMAT_15_INVOICE_FCY$|^INVOICE_REPORT_FORMAT_17_INVOICE_JASPER$|^FG_INVOICE_FORMAT(?:1_RPM_REF_443|2_FCY_RPM_REF_490|3_FCY_RPM_REF_1012|3_RPM_REF_478|4_FCY_RPM_REF_1433|8_RPM_REF_1011)$/i.test(
        slots.code || '',
      );
    // FG Format-6: pin "FOR FRESA DEMO INDIA PVT LTD" @383.3,131.7.
    const isFgInvoiceFmt6Sig = /^FG_INVOICE_FORMAT6_RPM_REF_691$/i.test(
      slots.code || '',
    );
    // FG Format-7 / 7-INR: pin issuer name only (no For/By) @33/37 beside AUTHORIZED SIGNATURE.
    const isFgInvoiceFmt7NameSig =
      /^FG_INVOICE_FORMAT7_(INR_RPM_REF_897|RPM_REF_894)$/i.test(slots.code || '');
    const isFmt16Sig = /^FG_HBL_FORMAT_16$/i.test(slots.code || '');
    // Format-29 pin: "FOR GRACE…" @ ~418,76. Format-26 pin: "For FRESA DEMO…" @370,105.4.
    // Format-36 pin: "For FRESA DEMO" @448,131.3 + "INDIA PVT LTD" @458,114.9.
    // Format-40 pin: "For FRESA DEMO INDIA PVT LTD" @301,82.5.
    // Format-46 / 60 pin: "For FRESA DEMO…" @333,93.5.
    // Format-47 pin: "For FRESA DEMO INDIA PVT LTD" @312,97.5.
    // Format-48 pin: "For, FRESA DEMO…" @312.8,107.5.
    // Format-49 pin: org name only under "For and on behalf of" @403,99.5.
    // Format-50 pin: "For FRESA DEMO…" @256/275,44.5.
    // Format-51 pin: "FOR FRESA DEMO INDIA PVT LTD" @455.8,98.5.
    // Format-52 pin: "For FRESA DEMO INDIA PVT LTD" @460,82.7.
    // Format-53 pin: "For FRESA DEMO INDIA PVT LTD" @444.4,73.5.
    // Format-54 pin: "For FRESA DEMO INDIA PVT LTD" @302,56.5.
    // Format-55 pin: "For FRESA DEMO INDIA PVT LTD" @460.1,85.5.
    // Format-59 pin: "FOR FRESA DEMO INDIA PVT LTD" @439.5,97.5.
    // Format-65 pin: "For FRESA DEMO INDIA PVT LTD" @343,85.5.
    // Format-67 pin: "FOR FRESA DEMO INDIA PVT LTD" @440.5,97.5.
    // Format-69 pin: "For :FRESA DEMO INDIA PVT LTD" @441.1,72.5.
    // Format-70 pin: "For FRESA DEMO INDIA PVT LTD" @460.1,97.5.
    // Format-75 pin: "For FRESA DEMO INDIA PVT LTD (as carrier)" @303,33.6.
    // Format-77 pin: "FOR FRESA DEMO INDIA PVT LTD" @457.8,90.5.
    // Format-83 pin: "For FRESA DEMO INDIA PVT LTD" @444.4,109.5.
    // Format-86 pin: "For FRESA DEMO INDIA PVT LTD" @399,51.5.
    // Format-89 pin: "For FRESA DEMO INDIA PVT LTD" @368,113.5.
    // Format-90 pin: "For FRESA DEMO INDIA PVT LTD" @312,97.5.
    // Format-92 pin: org name @293,71.3 above separate BY @299.7 (name-only).
    // Format-95 pin: "FOR FRESA DEMO INDIA PVT LTD" @439.5,111.5.
    // Format-96 pin: org name @378,70.5 under separate By: @376,81.5 (name-only).
    // Format-99 pin: "For NAUKA LINE PTE LTD." @312,97.5.
    // Format-100 pin: org name @38,55.6 under separate BY: @71.7 / As Carrier (name-only).
    // Format-120 pin: org name @305.8,92.5 under separate By @306,107.8 (name-only).
    // Format-101 pin: "FOR FRESA DEMO INDIA PVT LTD" @303,97.5.
    // Format-102 pin: "FOR FRESA DEMO INDIA PVT LTD" @439.5,97.5.
    // Format-116 pin: "For FRESA DEMO INDIA PVT LTD" @444.4,91.5.
    // Format-118 pin: "For Magnitude Shipping & Logistics Pvt. Ltd." @~340,118.
    // Format-127: Delivery Agent left; right signature = org company name only in green
    // (no "For …" prefix — pin IFE line wiped; Authorised Signatory stays on underlay).
    const useForSig =
      isInvoiceFmt14Sig ||
      isFmt29Sig ||
      isFmt26Sig ||
      isFmt36Sig ||
      isFmt40Sig ||
      isFmt46Sig ||
      isFmt47Sig ||
      isFmt48Sig ||
      isFmt50Sig ||
      isFmt51Sig ||
      isFmt52Sig ||
      isFmt53Sig ||
      isFmt54Sig ||
      isFmt55Sig ||
      isFmt59Sig ||
      isFmt60Sig ||
      isFmt65Sig ||
      isFmt67Sig ||
      isFmt69Sig ||
      isFmt70Sig ||
      isFmt75Sig ||
      isFmt77Sig ||
      isFmt83Sig ||
      isFmt86Sig ||
      isFmt89Sig ||
      isFmt90Sig ||
      isFmt95Sig ||
      isFmt99Sig ||
      isFmt101Sig ||
      isFmt102Sig ||
      isFmt116Sig ||
      isFmt118Sig ||
      isFmt130Sig ||
      isFmt132Sig ||
      isFmt136Sig ||
      isFmt139Sig ||
      isFmt142Sig;
    const byLine = isFmt49Sig || isFmt92Sig || isFmt96Sig || isFmt100Sig || isFmt120Sig || isFmt127Sig || isFmt137Sig || isFgInvoiceFmt7NameSig
      ? company.slice(0, 48)
      : isFmt51Sig || isFmt59Sig || isFmt67Sig || isFmt77Sig || isFmt95Sig || isFmt101Sig || isFmt102Sig || isFgInvoiceFmt6Sig
        ? `FOR ${company}`.slice(0, 48)
        : isFmt69Sig
          ? `For :${company}`.slice(0, 48)
        : isFmt75Sig
          ? `For ${company} (as carrier)`.slice(0, 56)
        : isFmt48Sig
          ? `For, ${company}`.slice(0, 48)
          : useForSig
            ? `For ${company}`.slice(0, 48)
            : `By ${company}`;
    // Format-48: keep signature wipe above H 101.5 so bottom legal cell closes.
    // Format-49: name-only under label — wipe value row only (do not nick label @113.5).
    // Format-92: name-only above BY — wipe value row only (do not nick BY @49.5).
    // Format-100: name-only under BY:/As Carrier — wipe value row only (do not nick BY @71.7).
    // Wipe static "By"/"For" label + sample issuer so we redraw a single Fresa-style line.
    // Format-6: widen left so pin "By" @ x=313 cannot leave a doubled glyph.
    // Format-29: keep wipe below Place/Date floor (~83.2) so those cell rules survive.
    // Format-16: keep wipe below freight-row floor (~108.5) so Original MTD / Place cells close.
    // Format-36: cover both signature lines so "INDIA PVT LTD" cannot remain.
    const wipeX = useForSig || isFmt49Sig || isFmt92Sig || isFmt96Sig || isFmt100Sig || isFmt120Sig || isFmt127Sig || isFmt137Sig || isFgInvoiceFmt6Sig || isFgInvoiceFmt7NameSig
      ? box.x - 2
      : isHblDraftFormat6Code(slots.code || '')
        ? 308
        : 310;
    const wipeY = isFmt36Sig ? 112 : box.y - 1;
    let wipeH = (box.size || 8) + 4;
    if (isFmt36Sig) {
      wipeH = Math.max(wipeH, box.y + (box.size || 14) - wipeY + 2);
    }
    if (isFmt29Sig && wipeY + wipeH > 82.5) {
      wipeH = Math.max((box.size || 8) + 1, 82.5 - wipeY);
    }
    // Freight floor is y=108.5; pad=1 on wipeTextSlot → keep top ≤107.5.
    if (isFmt16Sig && wipeY + wipeH > 106.5) {
      wipeH = Math.max((box.size || 8) + 1, 106.5 - wipeY);
    }
    // Format-49: keep wipe below "For and on behalf of" label @113.5.
    if (isFmt49Sig && wipeY + wipeH > 110) {
      wipeH = Math.max((box.size || 8) + 1, 110 - wipeY);
    }
    // Format-92: keep wipe above BY @49.5 / H 43.5.
    if (isFmt92Sig && wipeY + wipeH > 60) {
      wipeH = Math.max((box.size || 10) + 1, 60 - wipeY);
    }
    // Format-100: keep wipe below BY:/As Carrier @71.7 and above DATE @36.7.
    if (isFmt100Sig && wipeY + wipeH > 68) {
      wipeH = Math.max((box.size || 6) + 1, 68 - wipeY);
    }
    // Format-120: keep wipe below By @107.8 and above B/L NO @34.2 — widen for Caribbean line.
    if (isFmt120Sig && wipeY + wipeH > 104) {
      wipeH = Math.max((box.size || 7) + 1, 104 - wipeY);
    }
    // Format-69: keep wipe below Place and Date floor (H 82.5).
    if (isFmt69Sig && wipeY + wipeH > 81.5) {
      wipeH = Math.max((box.size || 8) + 1, 81.5 - wipeY);
    }
    // Format-70: keep wipe below Delivery Agent / Freight floor (H 108.5).
    if (isFmt70Sig && wipeY + wipeH > 106.5) {
      wipeH = Math.max((box.size || 7) + 1, 106.5 - wipeY);
    }
    // Format-77: keep wipe below Freight / Delivery Agent floor (H 100.5).
    if (isFmt77Sig && wipeY + wipeH > 98.5) {
      wipeH = Math.max((box.size || 7) + 1, 98.5 - wipeY);
    }
    // Format-83: keep wipe below Freight / Place of issue floor (H 120.5).
    if (isFmt83Sig && wipeY + wipeH > 119.5) {
      wipeH = Math.max((box.size || 8) + 1, 119.5 - wipeY);
    }
    wipeTextSlot(
      page,
      {
        x: wipeX,
        y: wipeY,
        width: isFgInvoiceFmt7NameSig
          ? Math.min(box.width || 160, 200)
          : Math.max(box.width || 160, byLine.length * (box.size || 8) * 0.55 + 16),
        height: wipeH,
        size: box.size || 8,
      },
      textRotateDeg,
      1,
      clamp,
    );
    drawSafeText(
      page,
      fonts,
      byLine.slice(0, 60),
      useForSig ||
        isFmt49Sig ||
        isFmt92Sig ||
        isFmt96Sig ||
        isFmt100Sig ||
        isFmt120Sig ||
        isFmt127Sig ||
        isFmt137Sig ||
        isFgInvoiceFmt6Sig ||
        isFgInvoiceFmt7NameSig
        ? box.x
        : 313,
      box.y,
      box.size || 8,
      isFmt130Sig || isFmt132Sig || isFmt136Sig || isFmt139Sig || isFmt142Sig,
      isFmt127Sig
        ? colorFromHex(box.color, rgb(0.0078, 0.5686, 0.2549))
        : rgb(0.05, 0.05, 0.08),
      'left',
      isFmt137Sig
        ? Math.min(box.width || 180, 180)
        : isFgInvoiceFmt7NameSig
          ? Math.min(box.width || 160, 160)
        : isFmt139Sig || isFmt142Sig
        ? Math.min(box.width || 200, 200)
        : isFmt136Sig
        ? Math.min(box.width || 130, 130)
        : isFmt132Sig
        ? Math.min(box.width || 182, 182)
        : isFmt127Sig
          ? Math.max(box.width || 0, 220)
          : 220,
      textRotateDeg,
    );
  }

  // Fresa footer: Printed By : | Printed Date : | Page n of m (Powered By wiped).
  paintFresaFooterStrip(
    page,
    fonts,
    slots,
    data,
    company,
    pageIndex,
    pageCount,
    textRotateDeg,
    pageWidth,
    pageHeight,
  );
  // Format-14/15: disclaimer must paint after the full-width footer wipe.
  stampInvoiceFormat14ComputerGenerated(page, fonts, slots.code || '');
}

/**
 * Stamp the Fresa footer strip at measured slots so layout matches the pin:
 * `Printed By : {user}    Printed Date :{date}    Page {n} of {m}`
 * Never paints "Powered By : Fresa …" (identity wipe only).
 */
function paintFresaFooterStrip(
  page: PDFPage,
  fonts: FaceFonts,
  slots: ReportBrandingSlots,
  data: OfficialFaceData,
  company: string,
  pageIndex: number,
  pageCount: number,
  textRotateDeg: number,
  pageWidth: number,
  pageHeight: number,
): void {
  const footer = slots.footer;
  if (!footer) return;
  // Rotated faces keep measured slot geometry (advance along +Y); portrait gets
  // the Fresa one-line strip layout.
  if (textRotateDeg === 90 || textRotateDeg === 270) {
    const printedByRaw = (data.printedBy || company || '').trim();
    const printedBy =
      printedByRaw && printedByRaw !== 'Company' ? printedByRaw : '';
    const byBox = footerValueBox(
      footer.printedByLabel,
      footer.printedByValue,
      printedBy.slice(0, 40),
      textRotateDeg,
      160,
    );
    if (printedBy && byBox) {
      wipeTextSlot(page, byBox, textRotateDeg, 1);
      drawSafeText(
        page,
        fonts,
        printedBy.slice(0, 40),
        byBox.x,
        byBox.y,
        byBox.size || 7,
        false,
        rgb(0.05, 0.05, 0.08),
        'left',
        byBox.width,
        textRotateDeg,
      );
    }
    const printedDate = (data.printedDate || defaultPrintedDate()).trim();
    const dateBox = footerValueBox(
      footer.printedDateLabel,
      footer.printedDateValue,
      printedDate.slice(0, 28),
      textRotateDeg,
      140,
    );
    if (printedDate && dateBox) {
      wipeTextSlot(page, dateBox, textRotateDeg, 1);
      drawSafeText(
        page,
        fonts,
        printedDate.slice(0, 28),
        dateBox.x,
        dateBox.y,
        dateBox.size || 7,
        false,
        rgb(0.05, 0.05, 0.08),
        'left',
        dateBox.width,
        textRotateDeg,
      );
    }
    if (footer.pageLabel) {
      const label = data.pageLabel || `Page ${pageIndex + 1} of ${pageCount}`;
      wipeTextSlot(page, footer.pageLabel, textRotateDeg, 1);
      drawSafeText(
        page,
        fonts,
        label,
        footer.pageLabel.x,
        footer.pageLabel.y,
        footer.pageLabel.size || 7,
        false,
        rgb(0.05, 0.05, 0.08),
        'left',
        Math.max(footer.pageLabel.width || 40, label.length * 4),
        textRotateDeg,
      );
    }
    return;
  }
  const paintPrintedBy = Boolean(footer.printedByLabel || footer.printedByValue);
  const paintPrintedDate = Boolean(
    footer.printedDateLabel || footer.printedDateValue,
  );
  // FORMAT_25 / 26 / 27 / 36 (and peers): pin has no footer strip — do not invent
  // Printed By / Date / Page when every measured slot was cleared.
  if (!paintPrintedBy && !paintPrintedDate && !footer.pageLabel) {
    return;
  }
  const y =
    footer.printedByLabel?.y ??
    footer.printedByValue?.y ??
    footer.printedDateValue?.y ??
    footer.pageLabel?.y ??
    22;
  const size =
    footer.printedByLabel?.size ||
    footer.printedByValue?.size ||
    footer.printedDateLabel?.size ||
    footer.pageLabel?.size ||
    7;
  const lightOnDark = isLightOnDarkFooter(footer);
  // White slot colour often means text on a coloured footer chip (Format-1/3). Prefer
  // black ink on a wiped strip unless we know the chip must stay (lightOnDark).
  const ink = lightOnDark ? rgb(1, 1, 1) : rgb(0.05, 0.05, 0.08);
  // Format-1/3 maps sample "User :" mid-chip; Fresa pin starts "Printed By :" at the left.
  let byLabelX = footer.printedByLabel?.x ?? 22;
  let byValueX =
    footer.printedByValue?.x ?? byLabelX + (footer.printedByLabel?.width || 48) + 4;
  if (lightOnDark && byLabelX > 40) {
    byLabelX = 16;
    byValueX = 70;
  }
  // Coloured chips: keep "Printed Date :" inside the amber bar (not spilling onto blue).
  let dateLabelX =
    footer.printedDateLabel?.x ??
    (footer.printedDateValue ? Math.max(200, footer.printedDateValue.x - 70) : 245);
  let dateValueX =
    footer.printedDateValue?.x ?? dateLabelX + (footer.printedDateLabel?.width || 55) + 2;
  if (lightOnDark && !footer.printedDateLabel && footer.printedDateValue) {
    dateLabelX = Math.max(220, footer.printedDateValue.x - 40);
    dateValueX = dateLabelX + 72;
  }
  const pageX = footer.pageLabel?.x ?? Math.max(500, pageWidth - 90);

  // Clear sample User:/emails/Powered By only when this face actually has Printed
  // By/Date chrome. FORMAT_20 page-label-only must keep "Bill of Lading Number".
  // Do not clamp to the outer frame here: Format-6 Printed By sits just under the
  // content bottom (y≈22 vs frame y=25); clamp would shove the wipe into the box.
  // strokeOuterFrame after branding restores the nicked bottom edge.
  // Format-14/15: pin disclaimer @31.6 sits just above Printed By @22.1 — a tall
  // full-width wipe (size+6) clips the bottom half of that line. Cap wipe top ≤28.5.
  if (!textRotateDeg && !lightOnDark && (paintPrintedBy || paintPrintedDate)) {
    const isInvoiceFmt14Family =
      /^INVOICE_REPORT_FORMAT_14_INVOICE$|^INVOICE_REPORT_FORMAT_15_INVOICE_FCY$|^INVOICE_REPORT_FORMAT_17_INVOICE_JASPER$/i.test(
        slots.code || '',
      ) ||
      (isFgRpmMeasuredInvoiceCode(slots.code || '') &&
        !/^FG_TAX_INVOICE_INDIA_FORMAT1_RPM_REF_796$|^FG_TAX_INVOICE_INDIA_RPM_REF_237$/i.test(
          slots.code || '',
        ));
    const wipeY = y - 2;
    const wipeH = isInvoiceFmt14Family
      ? Math.max(4, Math.min(size + 6, 28.5 - wipeY))
      : size + 6;
    wipeBox(
      page,
      { x: Math.min(14, byLabelX - 2), y: wipeY, width: pageWidth - 28, height: wipeH },
      0,
    );
  }

  const stamp = (
    text: string,
    x: number,
    bold = false,
    maxW = 160,
    atY = y,
    atSize = size,
  ) => {
    drawSafeText(
      page,
      fonts,
      text,
      x,
      atY,
      atSize,
      bold,
      ink,
      'left',
      maxW,
      textRotateDeg,
    );
  };

  // Labels always use Fresa wording (not "User :" / "Created By :") when the pin
  // has Printed By / Printed Date slots. Never invent them for page-only footers.
  if (paintPrintedBy) {
    stamp('Printed By :', byLabelX, false, 55);
    const printedByRaw = (data.printedBy || company || '').trim();
    const printedBy =
      printedByRaw && printedByRaw !== 'Company' ? printedByRaw : '';
    if (printedBy) stamp(printedBy.slice(0, 42), byValueX, false, 150);
  }

  if (paintPrintedDate) {
    stamp('Printed Date :', dateLabelX, false, 70);
    const printedDate = (data.printedDate || defaultPrintedDate()).trim();
    // Fresa pin: `Printed Date :28-JAN-19 01:54PM` (value follows label slot).
    if (printedDate) stamp(printedDate.slice(0, 28), dateValueX, false, 130);
  }

  // Chip footers without a pageLabel slot keep the compact "n/m" under the strip
  // (Format-1/3). Do not stamp "Page n of m" onto the red Powered-by chip.
  if (footer.pageLabel) {
    const pageLabel =
      data.pageLabel || `Page ${pageIndex + 1} of ${pageCount}`;
    if (!paintPrintedBy && !paintPrintedDate && !lightOnDark) {
      wipeTextSlot(page, footer.pageLabel, textRotateDeg, 1);
    }
    stamp(pageLabel, pageX, false, 80);
  } else if (lightOnDark) {
    // Under-strip marker sits on white paper (not on a coloured chip).
    const marker = data.pageLabel || `${pageIndex + 1}/${pageCount}`;
    drawSafeText(
      page,
      fonts,
      marker,
      Math.max(500, pageWidth - 40),
      Math.max(8, y - 17),
      8,
      false,
      rgb(0.05, 0.05, 0.08),
      'left',
      40,
      textRotateDeg,
    );
  } else {
    const pageLabel =
      data.pageLabel || `Page ${pageIndex + 1} of ${pageCount}`;
    stamp(pageLabel, pageX, false, 80);
  }
}

const DOC_TITLE =
  /invoice|quotation|statement|draft|shipment|document|arrival|delivery|notice|manifest|receipt|bill of/i;

/** Near-black cell fills are clipped text blocks. They paint as solid bars over the data. */
function hiddenCellFill(w: number, h: number, r = 0, g = 0, b = 0): boolean {
  const dark = r < 40 && g < 40 && b < 40;
  return dark && Math.min(w, h) > 3.5;
}

function letterheadAnchor(
  face: OfficialMeasuredFace,
  texts: OfficialMeasuredFace['pages'][number]['texts'],
): { x: number; y: number; size: number; wipeWidth: number } {
  const top = texts.filter((run) => {
    const text = plainLabel(run[0] || '');
    return Boolean(text) && run[2] > face.heightPt - 64 && run[1] < face.widthPt * 0.5;
  });
  const left = [...top].sort((a, b) => a[1] - b[1] || b[2] - a[2])[0];
  const label = plainLabel(left?.[0] || '');
  const replacesTitle = label.length > 18 && DOC_TITLE.test(label);
  if (!left || replacesTitle) {
    return { x: 24, y: Math.max(8, face.heightPt - 18), size: 9, wipeWidth: 0 };
  }
  const wipeWidth = Math.min(200, Math.max(72, label.length * (left[3] || 8) * 0.62));
  return {
    x: Math.max(14, left[1] - 1),
    y: left[2],
    size: Math.max(8, Math.min(left[3] || 10, 12)),
    wipeWidth,
  };
}

function drawHeuristicLetterhead(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  facePage: OfficialMeasuredFace['pages'][number],
  data: OfficialFaceData,
  shiftForLogo: boolean,
): void {
  const company = officialCompanyName(data.companyName);
  // Never paint the stub "Company" placeholder into the letterhead.
  if (!company || company === 'Company') return;
  const slot = letterheadAnchor(face, facePage.texts);
  const letterheadX = shiftForLogo ? Math.max(slot.x, 96) : slot.x;
  const nameWidth = Math.min(190, Math.max(80, company.length * 5.6));
  const wipeWidth = Math.min(Math.max(slot.wipeWidth, nameWidth), face.widthPt * 0.42);
  page.drawRectangle({
    x: letterheadX,
    y: slot.y - 2,
    width: wipeWidth,
    height: (slot.size || 9) + 4,
    color: rgb(1, 1, 1),
  });
  drawSafeText(page, fonts, company, letterheadX, slot.y, slot.size || 11, true);
  const contact = contactLines(data).join('  ');
  if (contact && slot.wipeWidth > 0) {
    drawSafeText(
      page,
      fonts,
      contact.slice(0, 90),
      letterheadX,
      Math.max(8, slot.y - 11),
      7,
      false,
    );
  }
}

function drawFacePage(
  page: PDFPage,
  facePage: OfficialMeasuredFace['pages'][number],
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  pageIndex: number,
  pageCount: number,
  slots: ReportBrandingSlots | undefined,
  opts: { shiftLetterheadForLogo?: boolean; frame?: PageFrame | null } = {},
): void {
  const textRotateDeg = Number(face.rotateDeg) || 0;
  const pageArea = face.widthPt * face.heightPt;
  const frame = opts.frame ?? null;
  if (!textRotateDeg) {
    paintTitleBands(page, facePage, face.widthPt, frame);
  }
  for (const rect of facePage.rects) {
    const [x, y, w, h, r, g, b, kind] = rect;
    if (w < 0.4 || h < 0.4) continue;
    if (w * h > pageArea * 0.9) continue;
    if (kind === 1) {
      if (hiddenCellFill(w, h, r, g, b)) continue;
      page.drawRectangle({
        x,
        y,
        width: w,
        height: h,
        color: ink(r, g, b),
      });
    } else {
      page.drawRectangle({
        x,
        y,
        width: w,
        height: h,
        borderWidth: 0.6,
        borderColor: ink(r, g, b),
      });
    }
  }
  for (const line of facePage.lines) {
    const [x1, y1, x2, y2, r, g, b, width] = line;
    const minX = Math.min(x1, x2);
    const maxX = Math.max(x1, x2);
    const minY = Math.min(y1, y2);
    const maxY = Math.max(y1, y2);
    if (maxX < -4 || minX > face.widthPt + 4 || maxY < -4 || minY > face.heightPt + 4) continue;
    page.drawLine({
      start: { x: x1, y: y1 },
      end: { x: x2, y: y2 },
      thickness: Math.max(0.4, Math.min(width || 0.6, 2)),
      color: ink(r, g, b),
    });
  }
  // Footer strip is fully redrawn by paintFresaFooterStrip — skip all sample footer glyphs.
  const footerKeep =
    /^(printed by\s*:?|printed date\s*:?|created by\b.*|powered by|this is a computer|user\s*:)/i;
  const isHblFacePage = /^(HBL_|FG_HBL_)/i.test(face.code);
  const isHawbFacePage = /^HAWB_/i.test(face.code);
  const isInvoiceFacePage =
    /^INVOICE_REPORT_FORMAT_|^PURCHASE_INVOICE_REPORT_FORMAT_|^PROFORMA_INVOICE_|^LEFTOVER_INVOICE_|^LEFTOVER_PROFORMA_INVOICE_/i.test(
      face.code,
    ) || isRpmInvoiceMeasuredCode(face.code);
  const hawbDemoLeftover =
    /BABU|AL NASER|FRESA|176-?23456882|\d{3}\|[A-Z0-9]+\|\d+|[A-Z]{3}\/[A-Z]{3}\/\d+|MAA\/DXB|1,?250\.00|EK9876|18-FEB|20-FEB|STC:|CTN\s|N\.V\.D|AS PER INV|N\.C\.V|^NIL$|^INR$|^DXB$|^PP$|AS ARRANGED|^RAM$|PAPER CUPS|DIMS IN|CHENNAI, INDIA|DUBAI INTERNATIONAL|NEELANKARAI|MAKTHOOM|UNITED ARAB|SHARJAH|PHONE:|04-233|CAE190028|GLOBAL EXPORT|GULF IMPORT|^100$|^0\.00$|TOTAL\s*:\s*\(|EMIRATES|PACKAGES ONLY/i;
  // Invoice sample party/demo leftovers (Format 2/14/15/17): wipe+label skip alone
  // misses same-column Consignee blocks and rotated Format 2 value glyphs.
  const invoiceDemoLeftover =
    /BABU|AL NASER|FRESA\s*DEMO|YOUR COMPANY NAME|HDFC|ABA:XXXXXX|^CHENNAI\.?$|^:?\s*HDFC$|^:?\s*CHENNAI\.?$|^:?\s*X{5,}$|^#:\s*X{5,}|^#:\s*\d{5,}|^#:\s*X+\s*\(USD\)$|^XXXXXXXXXXX$|^:?\s*XXXXXXXXXXX$|^X{6,}$|0198766|9877777|9876666|XXXXXXXXXXXX|GST18-(?:CGST|SGST)9%|^792\.00$|^776\.750$|^815\.590$|^720\.15$|^720\.150$|^36\.01$|^36\.010$|Total No\. of Pcs|G\.Weight\s*:|1\/28\/2019|Standard Invoice-INV|TAX_INVOICE_|4G\s*LOGISTICS|4GLOGIST001|DEMOCLIE\w+|DEMO\s*LOGISTICS|DEMO-?SHIPPER|DEMO\s*STEEL|DEMO-?PERSON|PORT\s*BLAIR|POR\s*T\s*BLAIR|KRISHNA\s*ST|MANNARGUDI|TAMIL\s*NADU,\s*INDIA|T\s*AMIL\s*NADU|B\/EXP\/19\/0251|BOM\/EXP\/23|BOMINV230500382|MAAINV\d+|INV1800\d+|CEXP\d+|Phone\s*:\s*798798798|Fax\s*:\s*9879878|GLOBAL EXPORT|GULF IMPORT|PAHILAJRAI|AL NABHA|TRANS WORLD SHIPPING|SAME AS CONSIGNEE|^RAM$|ram\.ae@fresatechnologies|fresatechnologies\.com|NSAJED85630124277|NSA\.JEA\.|CAP\s*SAN\s*JUAN|TTNU0712894|TEMU\d+|NORTHERN\s*GENERAL|NHAVA\s*SHEVA|DELIVERY\s*ORDER\s*CHARGES|THC\s*CHARGES|DOCUMENTATION\s*CHARGES|HANDLING\s*CHARGES|FREIGHT\s*CHARGE|LOCAL\s*CHARGES|SEA\s*FREIGHT\s*CHARGE|EMAIL\s*SERVICE\s*CHARGE|CONTAINER\s*CLEANING\s*FEE|SEAL\s*FEE|TERMINAL\s*HANDLING\s*CHARGES|SHIPMENT\s+FROM\s+INDIA|PO\s*REF\s*#\s*\d+|1,?116\.000|1\.903\s*CBM|STC:\s*|VALVE\s*MATERIALS|Dirham\s+Seven|Rupee\s+(?:Seventeen|Four\s+Thousand)|17,?384\.00|4,?200\.00|4,?776\.00|otal\s*\(\s*INR\s*\)|Net\s*Payable|756\.16|PARTICULARS\s+FURNISHED|MSC\s*MARINA|PLMAAJEA\d+|MBLC\d+|TCNU\d+|500138050266|12\.00\s*PACKAGES|^12\.00$|^1,?116\.00$|^1\.903$|HBL NO\.\s*PLMAAJEA|HBL NO\.|JOB NO\.CEXP|\(CREATED\)|VATNO98766655555|GSTIN No\.\s*:\s*29760737473|29760737473|68768978898098|888329087642356|100617975600003|17-MAY-23|16-MAY-23|24-MAY-23|01-MAR-23|20-MAR-23|Credit\s*Term\s*:\s*CASH|^:?\s*MUMBAI\.?,?$|MUMBAI,|MAHARASTRA|473A|SAI SHAHI|CORPORATE PARK|SECTOR 21|400001|406,\s*4TH FLOOR|^9879878$|^GST18$|24-MAY-23|INMAA-?CHENNAI|JEDDAH,?\s*SAUDI|GENERAL CARGO|^(?:\.\s*){2,}\.?$|^\.{2,}$|^…+$|^BOE\s*\d{4,}$/i;
  // Format-1: pin Narration shares the ETA row — drop sample narration value runs
  // when bound so leftover MBL/HBL text cannot collide with the right column.
  const invoiceFmt1NarrationLeftover =
    /B\/EXP\/\d+.*MBL NO|MBL NO\.?\s*MBLC|\/\s*HBL NO\.|JOB NO\.?\s*CEX/i;
  // FG_HBL_* + HBL_DRAFT_* siblings: pin parties / cargo / issuer leftovers.
  const hblDemoLeftover =
    /BABU|AL NASER|FRESA\s*DEMO|4G\s*LOGISTICS|GLOBAL EXPORT|GULF IMPORT|MAKTHOOM|NUNGAMBAKKAM|DBS CENTRE|CHENNAI FREIGHT FORWARDING|SHANMUGAM|MBL\|INMAA|MBL-COPY|COPY87667888|MBLCOPY|TAMILNADU\s*600084|CHENNAI\s*\(EX MADRAS\)|JEBEL ALI|EVERGREEN MARINE|CMA CGM|STC:\s*VALVE|VALVE MATERIALS|ALL DESTINATION CHARGES|AS ARRANGED|^N\.V\.D\.?$|^AS PER INV$|^NIL$|^INR$|^NIL MARKS$|TOTAL\s*:\s*\(\s*125\s*\)|PACKAGES ONLY|^125$|^18,?000\.00$|^18000\s*KGS$|^9887$|^24\.00$|Job ref:\s*CEXP|CEXP190150|ABCU9877666|SL345566|SL345567|SL3455689|^CONTAINER\s*NO\s*:$|^[ACML]\.\s*SEAL|PKGS:\s*125|GR\s*WT:\s*18|125\s*PACKAGES|18,?000\.000|24\.000\s*CBM|1\s*\(\s*ONE\s*\)|0\s*\(\s*ZERO\s*\)|^FCL$|20'\s*DC|ONE\s*\(\s*1X|Prepared By\s*:|RAM@FRESA|USER@FRESADEMO|demo@fresatechnologies|16-JAN-19|28-JAN-19|CHENNAI\s+28-JAN|PAYABLE AT\s*:\s*CHENNAI|^FREIGHT PREPAID$|^PREPAID$|DEMO-SHIPPER|DEMO\s*STEEL|NSAJED85630124277|BOM\/EXP\/23|CAP\s*SAN\s*JUAN|^310W$|TTNU0712894|INMAA-?CHENNAI|NHAVA\s*SHEVA|JEDDAH,?\s*SAUDI|JEDDAH\s*SAUDI|^JEDDAH$|22,?700|GENERAL\s*CARGO|^3\s*PACKAGES$|3\s*\(\s*THREE\s*\)|3\(THREE\)|\(THREE\)\s*3\s*PACKAGES|Caribeean|Caribbean|interline\s*Connecions|FMC-OTI|^COLLECT$|FREIGHT\s*COLLECT|MUMBAI--1111|FOR\s*FRESA|SAID\s*TO\s*CONTAIN|40'\s*FLAT|GRACE\s*WORLDWIDE|Shiv\s*Shakthi|Support@graceworld|U63011MH2008|~?BL_SERVICE_TYPE~?|--BL_SERVICE_TYPE--|B\/EXP\/19\/0254|PLMAAJEA\d+|18,?000\.00\s*KGS|^24\s*CBM$|17,?000\.000|^ACCOUNT$|^EMIRATES$|^INDIA$|^UNITED ARAB$|^CHENNAI$|^0$/i;
  // When the job/invoice is bound, drop Fresa demo party glyphs so live stamps
  // do not stack on top of 4G / AL NASER sample lines (wipe alone is unreliable).
  // FORMAT_129: party / routing / cargo demo glyphs are dropped by position in
  // `isFormat129PinDemoGlyph` (party bands also eat static cargo-header labels).
  const skipHblPartySamples =
    isHblFacePage &&
    Boolean(data.entityBound) &&
    !/^HBL_DRAFT_REPORT_FORMAT_129$/i.test(face.code) &&
    // FORMAT_134: demo glyphs are dropped by position in `isFormat134PinDemoGlyph`.
    !/^HBL_DRAFT_REPORT_FORMAT_134$/i.test(face.code) &&
    // FORMAT_135: demo glyphs are dropped by position in `isFormat135PinDemoGlyph`.
    !/^HBL_DRAFT_REPORT_FORMAT_135$/i.test(face.code) &&
    // FORMAT_136: demo glyphs are dropped by position in `isFormat136PinDemoGlyph`.
    !/^HBL_DRAFT_REPORT_FORMAT_136$/i.test(face.code) &&
    // FORMAT_137: demo glyphs are dropped by position in `isFormat137PinDemoGlyph`.
    !/^HBL_DRAFT_REPORT_FORMAT_137$/i.test(face.code) &&
    // FORMAT_138: demo glyphs are dropped by position in `isFormat138PinDemoGlyph`.
    !/^HBL_DRAFT_REPORT_FORMAT_138$/i.test(face.code) &&
    // FORMAT_139: demo glyphs are dropped by position in `isFormat139PinDemoGlyph`.
    !/^HBL_DRAFT_REPORT_FORMAT_139$/i.test(face.code) &&
    // FORMAT_140: demo glyphs are dropped by position in `isFormat140PinDemoGlyph`.
    !/^HBL_DRAFT_REPORT_FORMAT_140$/i.test(face.code) &&
    // FORMAT_141: demo glyphs are dropped by position in `isFormat141PinDemoGlyph`.
    !/^HBL_DRAFT_REPORT_FORMAT_141$/i.test(face.code) &&
    // FORMAT_142: demo glyphs are dropped by position in `isFormat142PinDemoGlyph`.
    !/^HBL_DRAFT_REPORT_FORMAT_142$/i.test(face.code) &&
    // FORMAT_143: demo glyphs are dropped by position in `isFormat143PinDemoGlyph`.
    !/^HBL_DRAFT_REPORT_FORMAT_143$/i.test(face.code) &&
    // FORMAT_144: demo glyphs are dropped by position in `isFormat144PinDemoGlyph`.
    !/^HBL_DRAFT_REPORT_FORMAT_144$/i.test(face.code) &&
    // FORMAT_145: demo glyphs are dropped by position in `isFormat145PinDemoGlyph`.
    !/^HBL_DRAFT_REPORT_FORMAT_145$/i.test(face.code) &&
    // FORMAT_146: demo glyphs are dropped by position in `isFormat146PinDemoGlyph`.
    !/^HBL_DRAFT_REPORT_FORMAT_146$/i.test(face.code) &&
    // FORMAT_147: demo glyphs are dropped by position in `isFormat147PinDemoGlyph`.
    !/^HBL_DRAFT_REPORT_FORMAT_147$/i.test(face.code) &&
    // FORMAT_148: demo glyphs are dropped by position in `isFormat148PinDemoGlyph`.
    !/^HBL_DRAFT_REPORT_FORMAT_148$/i.test(face.code) &&
    // FORMAT_149: demo glyphs are dropped by position in `isFormat149PinDemoGlyph`.
    !/^HBL_DRAFT_REPORT_FORMAT_149$/i.test(face.code);
  const hblPartyBands = skipHblPartySamples
    ? collectHblPartyBands(facePage, face)
    : [];
  // Org letterhead alone (catalogue Generate) must still drop pin 4G / AL NASER
  // party glyphs — otherwise Shipper wipe leaves "…gistics" under Zoyan.
  // Bound: full sample-key wipe for parties + doc nos. Branded-only: party
  // samples only — never Job No / MBL belowPad (that ate ":" and Place of Receipt).
  const invoiceOrgBranded = invoiceHasOrgChrome(data);
  const invoiceSampleKeys =
    isInvoiceFacePage && data.entityBound
      ? collectInvoiceSampleValueRuns(facePage, face)
      : isInvoiceFacePage && invoiceOrgBranded
        ? collectInvoiceSampleValueRuns(facePage, face, { partiesOnly: true })
        : null;
  // Entity-bound: skip pin charge+tax and cargo-table demo glyphs so wipe+restamp
  // is not fighting extractable FREIGHT/TERMINAL/TEMU leftovers.
  const invoiceChargeBand =
    isInvoiceFacePage &&
    data.entityBound &&
    shouldStampMeasuredInvoiceCharges(face.code)
      ? resolveInvoiceMeasuredChargeBand(facePage, face)
      : null;
  const invoiceCargoBand =
    isInvoiceFacePage && data.entityBound
      ? resolveInvoiceMeasuredCargoBand(facePage)
      : null;
  const invoiceTaxBand =
    isInvoiceFacePage && data.entityBound && invoiceChargeBand
      ? resolveInvoiceMeasuredTaxSummary(facePage, invoiceChargeBand.headerY)
      : null;
  for (const run of facePage.texts) {
    const [raw, x, y, size, bold] = run;
    let text = plainLabel(raw || '');
    // Pin document titles (TAX INVOICE / INVOICE - INV… / DEBIT NOTE) are
    // restamped below. Never treat Invoice No. / Invoice Date / Invoice To as titles
    // — `\bINV` matches the word INVOICE itself.
    if (
      isInvoiceFacePage &&
      data.entityBound &&
      isInvoiceDocumentTitleRun(text, Number(size) || 0, face)
    ) {
      continue;
    }
    // Format-14/15 terms cite FRESA DEMO INDIA PVT LTD — rewrite to org (do not drop
    // the whole clause). "For FRESA…" is skipped and restamped via signatureBy.
    if (
      isInvoiceFacePage &&
      (/^INVOICE_REPORT_FORMAT_14_INVOICE$|^INVOICE_REPORT_FORMAT_15_INVOICE_FCY$|^INVOICE_REPORT_FORMAT_17_INVOICE_JASPER$/i.test(
        face.code,
      ) ||
        isRpmInvoiceMeasuredCode(face.code)) &&
      /FRESA\s*DEMO|DEMO\s*INDIA/i.test(text)
    ) {
      if (/^For\s+FRESA|^FOR\s+FRESA/i.test(text)) continue;
      if (/^DEMO\s*INDIA$/i.test(text.trim())) continue;
      const org = officialCompanyName(data.companyName);
      if (!org || org === 'Company') continue;
      text = text.replace(
        /FRESA\s*DEMO(?:\s+INDIA)?(?:\s+PVT\.?\s*LTD\.?)?/gi,
        org,
      );
    } else if (!text || isFresaIdentityText(text)) {
      continue;
    }
    // Sample cargo figures, dates and addresses of the HBL drafts that were read as static text.
    if (isHblFacePage && data.entityBound) text = withoutHblSampleValue(text, data);
    if (!text) continue;
    // FORMAT_23 page 1: measured extract mixes page-2 conditions (≤4.5pt) over the
    // Shipper/routing/cargo grid — skip so live chrome is not collapsed/overlapped.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_23$/i.test(face.code) &&
      pageIndex === 0 &&
      (size || 8) <= 4.5
    ) {
      continue;
    }
    // HAWB measured faces: never leave pin demo cargo glyphs under live stamps.
    if (isHawbFacePage && hawbDemoLeftover.test(text)) continue;
    // Keep "Beneficiary Name: YOUR COMPANY NAME" for placeholder swap — leftover
    // skip would erase the whole bank beneficiary row (Format-5 and peers).
    if (
      isInvoiceFacePage &&
      data.entityBound &&
      /(?:BOM)?INV[-/]?\d{3,}|MAAINV\d{3,}|MAAPI\d{3,}|(?:CAE|CSI)\d{3,}/i.test(
        text,
      ) &&
      !isInvoiceDocumentTitleRun(text, Number(size) || 0, face) &&
      !/^Debit\s*Note\s*-/i.test(text)
    ) {
      const liveNo = invoiceTitleDocNumber(data);
      if (liveNo) {
        text = text.replace(
          /(?:BOM)?INV[-/]?\d{3,}|MAAINV\d{3,}|MAAPI\d{3,}|(?:CAE|CSI)\d{3,}/gi,
          liveNo,
        );
      }
    }
    if (
      isInvoiceFacePage &&
      data.entityBound &&
      /^Debit\s*Note\s*-/i.test(text)
    ) {
      continue;
    }
    // Combined Invoice No / Invoice ref runs are restamped with the live number.
    if (
      isInvoiceFacePage &&
      data.entityBound &&
      /^(?:Invoice\s*(?:ref\s*)?no\.?|Invoice\s*Number|INV\s*No\.?|Invoice\s*#|INVOICE#)\s*:\s*\S/i.test(
        text,
      )
    ) {
      continue;
    }
    if (
      isInvoiceFacePage &&
      (data.entityBound || invoiceOrgBranded) &&
      (invoiceDemoLeftover.test(text) ||
        /Remarks\s*:.*SHIPMENT\s+FROM\s+INDIA/i.test(text) ||
        /CHENNAI\s*\(EX MADRAS\)|JEBEL ALI/i.test(text) ||
        (/^(?:27-NOV-18|28-JAN-19|10-OCT-18|12-OCT-18|22-JAN-19|21-JAN-19|23-JAN-19|17-JAN-19|25-JAN-19)(?:\s*\(CREATED\))?$/i.test(
          text.trim(),
        ) &&
          !String(data.invoiceDate || data.etd || data.eta || '').includes(
            text.trim().slice(0, 9),
          ))) &&
      !isSampleCompanyPlaceholder(text) &&
      !(
        !data.entityBound &&
        isInvoiceDocumentTitleRun(text, Number(size) || 0, face)
      ) &&
      // Combined pin labels ("Invoice ref no. : MAAINV…") must keep the label
      // even when the live invoice number still looks like the Fresa sample.
      !(data.entityBound && isInvoiceMetaFieldLabel(text))
    ) {
      continue;
    }
    // Pin BOE / meta placeholders (". . ." / "… …" / ellipsis runs) — never leave when bound.
    if (
      isInvoiceFacePage &&
      data.entityBound &&
      (/^(?:[.\u2026…·]+\s*){2,}$|^(?:\.\s*){2,}\.?$|^\.{2,}$|^[…·]{2,}$/.test(
        text.trim(),
      ) ||
        /^BOE\s*No\s*:\s*(?:[.\u2026…·\s])+$/i.test(text.trim()))
    ) {
      continue;
    }
    // Format-2 (and peers): pin "Created By : RAM" is Fresa sample operator — never ship.
    if (
      isInvoiceFacePage &&
      (/^Created By\s*:\s*RAM$/i.test(text) ||
        (/^RAM$/i.test(text) && textRotateDeg === 90 && x > face.widthPt * 0.9))
    ) {
      continue;
    }
    // Format-3 bank left column: pin FRESA address (473A / BUR DUBAI / DUBAI UAE)
    // shares baselines with SWIFT/ACCOUNT — drop demo address; org restamped below.
    if (
      isInvoiceFacePage &&
      /^INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE$/i.test(face.code) &&
      x < 150 &&
      y >= 320 &&
      y <= 360 &&
      (/473A|SAI SHAHI|BUR DUBAI|^DUBAI UAE$/i.test(text) ||
        (/COMPANY LTD/i.test(text) && !/Zoyan|Live /i.test(text)))
    ) {
      continue;
    }
    // Format-7 bank left: FRESA crumbs @373→353 beside ACCOUNT @155.9.
    if (
      isInvoiceFacePage &&
      /^INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE$/i.test(face.code) &&
      x < 150 &&
      y >= 345 &&
      y <= 400 &&
      (/473A|SAI SHAHI|BUR DUBAI|^DUBAI UAE$/i.test(text) ||
        (/COMPANY LTD/i.test(text) && !/Zoyan|Live /i.test(text)))
    ) {
      continue;
    }
    // Format-8 bank left: FRESA crumbs @273→249 beside ACCOUNT @185.
    if (
      isInvoiceFacePage &&
      /^INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC$/i.test(face.code) &&
      x < 180 &&
      y >= 240 &&
      y <= 285 &&
      (/473A|SAI SHAHI|BUR DUBAI|^DUBAI UAE$/i.test(text) ||
        (/COMPANY LTD/i.test(text) && !/Zoyan|Live /i.test(text)))
    ) {
      continue;
    }
    // Format-21 Warehouse: bank left FRESA @392.3→363.5 beside ACCOUNT @155.9.
    if (
      isInvoiceFacePage &&
      /^INVOICE_REPORT_FORMAT_21_WAREHOUSE_INVOICE$/i.test(face.code) &&
      x < 150 &&
      y >= 355 &&
      y <= 405 &&
      (/473A|SAI SHAHI|BUR DUBAI|^DUBAI UAE$/i.test(text) ||
        (/FRESA\s*DEMO|COMPANY LTD/i.test(text) && !/Zoyan|Live /i.test(text)))
    ) {
      continue;
    }
    // Format-21: drop pin top chrome filename row (+ sample date).
    if (
      isInvoiceFacePage &&
      /^INVOICE_REPORT_FORMAT_21_WAREHOUSE_INVOICE$/i.test(face.code) &&
      y > 810 &&
      (/Standard\s*Invoice-/i.test(text) ||
        /^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(text.trim()))
    ) {
      continue;
    }
    // Format-21 Client / Consignee FRESA samples under Client @706.
    if (
      isInvoiceFacePage &&
      /^INVOICE_REPORT_FORMAT_21_WAREHOUSE_INVOICE$/i.test(face.code) &&
      (data.entityBound || invoiceOrgBranded) &&
      x < 320 &&
      y >= 640 &&
      y <= 720 &&
      (/FRESA\s*DEMO|AL NABHA|Phone\s*:\s*04-233|GSTIN No\.\s*:\s*297607/i.test(
        text,
      ) &&
        !/Zoyan|Live /i.test(text))
    ) {
      continue;
    }
    // Purchase Invoice Format-1: Client sample (4G) @696.7 / 380.
    if (
      isInvoiceFacePage &&
      /^PURCHASE_INVOICE_REPORT_FORMAT_1$/i.test(face.code) &&
      (data.entityBound || invoiceOrgBranded) &&
      y >= 680 &&
      y <= 710 &&
      x >= 360 &&
      (/4G\s*LOGISTICS|FRESA\s*DEMO/i.test(text) && !/Zoyan|Live /i.test(text))
    ) {
      continue;
    }
    // Purchase Invoice Format-2: Client sample (4G) @720.7 / 408.9.
    if (
      isInvoiceFacePage &&
      /^PURCHASE_INVOICE_REPORT_FORMAT_2$/i.test(face.code) &&
      (data.entityBound || invoiceOrgBranded) &&
      y >= 710 &&
      y <= 735 &&
      x >= 380 &&
      (/4G\s*LOGISTICS|FRESA\s*DEMO/i.test(text) && !/Zoyan|Live /i.test(text))
    ) {
      continue;
    }
    // Format-4 bank left column: same FRESA address crumbs beside SWIFT @185.
    if (
      isInvoiceFacePage &&
      /^INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE$/i.test(face.code) &&
      x < 180 &&
      y >= 365 &&
      y <= 410 &&
      (/473A|SAI SHAHI|BUR DUBAI|^DUBAI UAE$/i.test(text) ||
        (/COMPANY LTD/i.test(text) && !/Zoyan|Live /i.test(text)))
    ) {
      continue;
    }
    // Format-10 bank left column: FRESA crumbs @382→358 beside SWIFT @185.
    if (
      isInvoiceFacePage &&
      /^INVOICE_REPORT_FORMAT_10_STANDARD_INVOICE$/i.test(face.code) &&
      x < 180 &&
      y >= 350 &&
      y <= 395 &&
      (/473A|SAI SHAHI|BUR DUBAI|^DUBAI UAE$/i.test(text) ||
        (/FRESA\s*DEMO|COMPANY LTD/i.test(text) && !/Zoyan|Live /i.test(text)))
    ) {
      continue;
    }
    // Format-12 bank left: FRESA crumbs @115.9→78.2 beside ACCOUNT @220 / SWIFT @180.
    if (
      isInvoiceFacePage &&
      /^INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED$/i.test(face.code) &&
      x < 175 &&
      y >= 70 &&
      y <= 130 &&
      (/473A|SAI SHAHI|BUR DUBAI|^DUBAI UAE$/i.test(text) ||
        (/FRESA\s*DEMO|COMPANY LTD/i.test(text) && !/Zoyan|Live /i.test(text)))
    ) {
      continue;
    }
    // Format-16 bank left: FRESA crumbs @364.4→340.6 beside ACCOUNT @185 / SWIFT @185.
    if (
      isInvoiceFacePage &&
      /^INVOICE_REPORT_FORMAT_16_STANDARD_TAX_INVOICE_PREPRINTED$/i.test(face.code) &&
      x < 175 &&
      y >= 330 &&
      y <= 375 &&
      (/473A|SAI SHAHI|BUR DUBAI|^DUBAI UAE$/i.test(text) ||
        (/FRESA\s*DEMO|COMPANY LTD/i.test(text) && !/Zoyan|Live /i.test(text)))
    ) {
      continue;
    }
    // Format-16 Client samples (FRESA / AL NABHA / Phone) under Client @684.7.
    if (
      isInvoiceFacePage &&
      /^INVOICE_REPORT_FORMAT_16_STANDARD_TAX_INVOICE_PREPRINTED$/i.test(face.code) &&
      (data.entityBound || invoiceOrgBranded) &&
      x < 280 &&
      y >= 640 &&
      y <= 690 &&
      (/FRESA\s*DEMO|AL NABHA|Phone\s*:\s*04-233|GSTIN No\.\s*:\s*2976|Credit Term\s*:\s*CASH/i.test(
        text,
      ) &&
        !/Zoyan|Live /i.test(text))
    ) {
      continue;
    }
    // Format-18 Bill To samples (4G / DBS / Phone / GSTIN) under BILL TO:- @698.7.
    if (
      isInvoiceFacePage &&
      /^INVOICE_REPORT_FORMAT_18_LAND_FREIGHT_TRANSPORTATION_INVOICE$/i.test(
        face.code,
      ) &&
      (data.entityBound || invoiceOrgBranded) &&
      x < 380 &&
      y >= 640 &&
      y <= 690 &&
      (/FRESA\s*DEMO|4G\s*LOGISTICS|DBS CENTRE|NUNGAMBAKKAM|Phone\s*:\s*N\/A|GSTIN No\.\s*:\s*GSTNO987/i.test(
        text,
      ) &&
        !/Zoyan|Live /i.test(text))
    ) {
      continue;
    }
    // Format-1/20 / Proforma / Purchase-2 / 18/19: drop pin top chrome filename
    // row (+ sample date) — letterhead owns the header band.
    if (
      isInvoiceFacePage &&
      /^INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA$|^INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA$|^PROFORMA_INVOICE_ALL_CHARGES_REPORT_FORMAT$|^PROFORMA_INVOICE_REPORT_FORMAT_1_PROFORMA_INVOICE_ALL_CHARGES$|^PROFORMA_INVOICE_REPORT_FORMAT_2_PROFORMA_INVOICE_ALL_CHARGES$|^PURCHASE_INVOICE_REPORT_FORMAT_2$|^INVOICE_REPORT_FORMAT_18_LAND_FREIGHT_TRANSPORTATION_INVOICE$|^INVOICE_REPORT_FORMAT_19_DEBIT_NOTE_VIETNAM$/i.test(
        face.code,
      ) &&
      y > 810 &&
      (/TAX_INVOICE_|Proforma\s*Invoice-|Purchase\s*Invoice-|LAND_FREIGHT__TRANSPORTATION|Debit\s*Note\s*-/i.test(
        text,
      ) ||
        /^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(text.trim()))
    ) {
      continue;
    }
    // Format-19: clear pin messrs party sample (4G) under Kính Gủi @725.8.
    if (
      isInvoiceFacePage &&
      /^INVOICE_REPORT_FORMAT_19_DEBIT_NOTE_VIETNAM$/i.test(face.code) &&
      (data.entityBound || invoiceOrgBranded) &&
      y >= 710 &&
      y <= 735 &&
      x >= 150 &&
      x < 400 &&
      (/4G\s*LOGISTICS|FRESA\s*DEMO/i.test(text) && !/Zoyan|Live /i.test(text))
    ) {
      continue;
    }
    // Format-12 left party samples (no Bill To label — preprinted colon only).
    if (
      isInvoiceFacePage &&
      /^INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED$/i.test(face.code) &&
      (data.entityBound || invoiceOrgBranded) &&
      x < 280 &&
      y >= 640 &&
      y <= 685 &&
      (/FRESA\s*DEMO|AL NABHA|Phone\s*:\s*04-233/i.test(text) && !/Zoyan|Live /i.test(text))
    ) {
      continue;
    }
    // Format-13: pin left letterhead DUBAI crumbs + BILL TO FRESA samples.
    if (
      isInvoiceFacePage &&
      /^INVOICE_REPORT_FORMAT_13_STANDARD_INVOICE_USA$/i.test(face.code) &&
      (data.entityBound || invoiceOrgBranded) &&
      x < 320 &&
      ((y >= 760 && y <= 820 && /^DUBAI$/i.test(text)) ||
        (y >= 685 &&
          y <= 730 &&
          (/FRESA\s*DEMO|AL NABHA|Phone\s*:\s*04-233/i.test(text) && !/Zoyan|Live /i.test(text))))
    ) {
      continue;
    }
    // Format-14/15 + FG Jasper twins: unlabeled left customer block (4G / DEMO LOGISTICS / Phone).
    if (
      isInvoiceFacePage &&
      /^INVOICE_REPORT_FORMAT_14_INVOICE$|^INVOICE_REPORT_FORMAT_15_INVOICE_FCY$|^INVOICE_REPORT_FORMAT_17_INVOICE_JASPER$|^FG_INVOICE_FORMAT(?:1_RPM_REF_443|2_FCY_RPM_REF_490|3_FCY_RPM_REF_1012|3_RPM_REF_478|4_FCY_RPM_REF_1433|8_RPM_REF_1011|9_RPM_REF_1055)$/i.test(
        face.code,
      ) &&
      (data.entityBound || invoiceOrgBranded) &&
      x < 320 &&
      y >= 660 &&
      y <= 710 &&
      (/4G\s*LOGISTICS|DEMO\s*LOGISTICS|DBS\s*CENTRE|NUNGAMBAKKAM|TAMILNADU|Phone\s*:\s*N\/A|VAT No\.|VRN No\.|GSTNO987|GSTIN No\.\s*:\s*GSTNO|PORT BLAIR|MANNARGUDI/i.test(
        text,
      ) &&
        !/Zoyan|Live /i.test(text))
    ) {
      continue;
    }
    // Format-8/9/11 bank / wire block: pin FRESA DEMO COMPANY LTD + address crumbs.
    if (
      isInvoiceFacePage &&
      (/^INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC$/i.test(face.code) ||
        /^INVOICE_REPORT_FORMAT_9_STANDARD_INVOICE_USA$/i.test(face.code) ||
        /^INVOICE_REPORT_FORMAT_11_STANDARD_INVOICE_LAND$/i.test(face.code)) &&
      x < 200 &&
      y >= 235 &&
      y <= 290 &&
      (/473A|SAI SHAHI|BUR DUBAI|^DUBAI UAE$/i.test(text) ||
        (/FRESA\s*DEMO|COMPANY LTD/i.test(text) && !/Zoyan|Live /i.test(text)))
    ) {
      continue;
    }
    // Format-9/11: measured face truncates Telex @120 — skip; restamped in full below.
    if (
      isInvoiceFacePage &&
      (/^INVOICE_REPORT_FORMAT_9_STANDARD_INVOICE_USA$/i.test(face.code) ||
        /^INVOICE_REPORT_FORMAT_11_STANDARD_INVOICE_LAND$/i.test(face.code) ||
        /^INVOICE_REPORT_FORMAT_16_STANDARD_TAX_INVOICE_PREPRINTED$/i.test(
          face.code,
        )) &&
      /Telex Released issued in USA/i.test(text)
    ) {
      continue;
    }
    if (
      isInvoiceFacePage &&
      data.entityBound &&
      /^INVOICE_REPORT_FORMAT_1_/i.test(face.code) &&
      x < face.widthPt * 0.5 &&
      y > 590 &&
      y < 625 &&
      invoiceFmt1NarrationLeftover.test(text)
    ) {
      continue;
    }
    // Format-29: never print ~BL_SERVICE_TYPE~; always drop Grace pin issuer when
    // org chrome will redraw that band. Other HBL demo leftovers skip when bound.
    if (isHblFacePage && hblDemoLeftover.test(text)) {
      const isFmt29 = /^HBL_DRAFT_REPORT_FORMAT_29$/i.test(face.code);
      const isPlaceholder = /~?BL_SERVICE_TYPE~?|--BL_SERVICE_TYPE--/i.test(text);
      const isGraceIssuer =
        isFmt29 &&
        /GRACE\s*WORLDWIDE|Shiv\s*Shakthi|Support@graceworld|U63011MH2008|FOR\s+GRACE/i.test(
          text,
        );
      // FORMAT_1: title-band "Issued by CMA CGM" (@345,786.3) → org company
      // (stampFgHblFormat1BoundChrome). Routing CMA (@y≈523) stays for bound replace.
      const dropFmt1TitleCarrier =
        /^FG_HBL_FORMAT_1$/i.test(face.code) &&
        Boolean(officialCompanyName(data.companyName)) &&
        /^CMA CGM$/i.test(text) &&
        y > 750;
      // FORMAT_1: when org is branded, drop pin signature issuer glyphs so
      // stampFgHblFormat1BoundChrome can redraw without pdftotext still seeing
      // covered sample text under the white wipe.
      const dropFmt1PinIssuer =
        /^FG_HBL_FORMAT_1$/i.test(face.code) &&
        Boolean(officialCompanyName(data.companyName)) &&
        (/CHENNAI\s*FREIGHT\s*FORWARDING/i.test(text) || /SHANMUGAM/i.test(text));
      // FORMAT_66 freight-rates column header "COLLECT" @229,218.7 — not a demo mark.
      const keepFmt66FreightCollectHeader =
        /^HBL_DRAFT_REPORT_FORMAT_66$/i.test(face.code) &&
        /^COLLECT$/i.test(text) &&
        y > 210 &&
        y < 230 &&
        x < 297;
      // FORMAT_128 freight-table column header "Collect" @492,136.5 — not a demo mark.
      const keepFmt128FreightCollectHeader =
        /^HBL_DRAFT_REPORT_FORMAT_128$/i.test(face.code) &&
        /^COLLECT$/i.test(text) &&
        y > 130 &&
        y < 142 &&
        x > 480;
      // FORMAT_129 cargo-header static label "shipper load stow and count said to contain".
      const keepFmt129CargoHeaderLabel =
        /^HBL_DRAFT_REPORT_FORMAT_129$/i.test(face.code) &&
        /^shipper load stow and count said to contain$/i.test(text) &&
        y > 478 &&
        y < 488;
      // FORMAT_136 cargo-header static label "description of goods ( said to contain)" @260.1,472.7.
      const keepFmt136CargoHeaderLabel =
        /^HBL_DRAFT_REPORT_FORMAT_136$/i.test(face.code) &&
        /^description of goods \( said to contain\)$/i.test(text) &&
        y > 468 &&
        y < 478;
      // FORMAT_149: PARTICULARS header + Taken-in-charge opener both contain "said to contain"
      // and trip hblDemoLeftover — keep as static form chrome / legal (not demo cargo).
      const keepFmt149SaidToContainChrome =
        /^HBL_DRAFT_REPORT_FORMAT_149$/i.test(face.code) &&
        (/PARTICULARS FURNISHED BY CONSIGNOR/i.test(text) ||
          isFormat149LegalGlyph(x, y, size || 8));
      // FORMAT_137 freight-table COLLECT column header @499.9,165.5 — not a demo mark.
      const keepFmt137FreightCollectHeader =
        /^HBL_DRAFT_REPORT_FORMAT_137$/i.test(face.code) &&
        isFormat137FreightCollectHeader(x, y, text);
      // FORMAT_143 freight-table "Collect" column header @452,178.2 — not a demo mark.
      const keepFmt143FreightCollectHeader =
        /^HBL_DRAFT_REPORT_FORMAT_143$/i.test(face.code) &&
        isFormat143FreightCollectHeader(x, y, text);
      if (
        !keepFmt66FreightCollectHeader &&
        !keepFmt128FreightCollectHeader &&
        !keepFmt137FreightCollectHeader &&
        !keepFmt143FreightCollectHeader &&
        !keepFmt129CargoHeaderLabel &&
        !keepFmt136CargoHeaderLabel &&
        !keepFmt149SaidToContainChrome &&
        (dropFmt1TitleCarrier ||
          dropFmt1PinIssuer ||
          data.entityBound ||
          isPlaceholder ||
          isGraceIssuer)
      ) {
        continue;
      }
    }
    // FORMAT_36: leftover second signature line ("INDIA PVT LTD") after
    // hblDemoLeftover skips only "For FRESA DEMO" — not in leftover regex.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_36$/i.test(face.code) &&
      Boolean(officialCompanyName(data.companyName)) &&
      /^INDIA\s*PVT\s*LTD$/i.test(text)
    ) {
      continue;
    }
    // FORMAT_40: never leave Fresa MTO registration in the MTD No chip
    // (white wipe alone still shows up in pdfjs text extraction).
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_40$/i.test(face.code) &&
      /MTO\s*\/\s*DGS|DGS\/\d+/i.test(text)
    ) {
      continue;
    }
    // FORMAT_47: never leave Fresa Registration No / MTO / Mumbai phone crumbs.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_47$/i.test(face.code) &&
      (/Registration No\.\s*:\s*MTO|MTO\s*\/\s*DGS|DGS\/\d+/i.test(text) ||
        (x >= 300 &&
          y >= 650 &&
          y <= 720 &&
          /MUMBAI|Phone\s*:|fresatechnologies|\+91\s*7806805429|^INDIA$/i.test(text)))
    ) {
      continue;
    }
    // FORMAT_40: skip pin legal runs — restamped wrapped inside the cell
    // (Arimo @ pin 4pt overflows outer V 575 / signature floor H 90.5).
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_40$/i.test(face.code) &&
      isFormat40LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_41: skip pin legal runs — restamped wrapped inside the cell
    // (Arimo @ pin 7pt overflows outer V 575 into place/date band).
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_41$/i.test(face.code) &&
      isFormat41LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_64: skip pin legal runs — restamped wrapped inside the cell
    // (Arimo @ pin 7pt overflows outer V 575 into place/date band).
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_64$/i.test(face.code) &&
      isFormat64LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_64: never leave Fresa MTO/DGS / FMC letterhead crumbs under logo.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_64$/i.test(face.code) &&
      (x >= 350 &&
        y >= 710 &&
        y <= 740 &&
        /Registration\s*NO\.|MTO\s*\/\s*DGS|FMC\s*-\s*OTI|NVOCC/i.test(text))
    ) {
      continue;
    }
    // FORMAT_42: skip pin legal runs — restamped wrapped inside the cell
    // (Arimo @ pin 8pt overflows content right ~575).
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_42$/i.test(face.code) &&
      isFormat42LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_45: skip pin RECEIVED runs — restamped wrapped left of V 230.5
    // (Arimo @ pin 7pt overflows into middle signature columns).
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_45$/i.test(face.code) &&
      isFormat45LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_46: skip pin RECEIVED / IN WITNESS runs — restamped wrapped in legal clip.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_46$/i.test(face.code) &&
      isFormat46LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_47: skip pin Taken-in-charge / MTD legal — restamped wrapped above Delivery Agent.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_47$/i.test(face.code) &&
      isFormat47LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_65: skip pin Taken-in-charge / MTD legal — restamped wrapped above Delivery Agent.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_65$/i.test(face.code) &&
      isFormat65LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_66: skip pin Received legal — restamped wrapped above DATED AT.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_66$/i.test(face.code) &&
      isFormat66LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_67: skip pin Taken-in-charge / MTD legal — restamped wrapped above Delivery Agent.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_67$/i.test(face.code) &&
      isFormat67LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_67: skip pin MTD / Ref demo + Delivery Agent sample crumbs.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_67$/i.test(face.code) &&
      ((x >= 420 && y >= 770 && y <= 800 && /PLMAAJEA|B\/EXP/i.test(text)) ||
        (x >= 300 &&
          y >= 520 &&
          y <= 560 &&
          /FRESA DEMO|DUBAI|fresademocompany|USER@|TEL:\s*04-/i.test(text)))
    ) {
      continue;
    }
    // FORMAT_66: skip pin AS AGENT — restamped unbound (avoids double-draw).
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_66$/i.test(face.code) &&
      x >= 290 &&
      y >= 110 &&
      y <= 122 &&
      /^AS AGENT/i.test(text)
    ) {
      continue;
    }
    // FORMAT_66: skip pin BL / MBLCOPY demo + Delivery Agent sample crumbs.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_66$/i.test(face.code) &&
      ((x >= 430 && y >= 770 && y <= 785 && /PLMAAJEA/i.test(text)) ||
        (x >= 290 && y >= 742 && y <= 755 && /MBLCOPY/i.test(text)) ||
        (x >= 290 &&
          y >= 680 &&
          y <= 725 &&
          /FRESA DEMO|DUBAI|fresademocompany|USER@|TEL:\s*04-/i.test(text)))
    ) {
      continue;
    }
    // FORMAT_65: never leave Fresa MTO/DGS chip sample or HBL demo under logo.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_65$/i.test(face.code) &&
      ((x >= 340 &&
        y >= 745 &&
        y <= 760 &&
        /MTO\s*\/\s*DGS|PLMAAJEA|HBL:\s*PLMAA/i.test(text)) ||
        (x >= 300 &&
          y >= 540 &&
          y <= 585 &&
          /FRESA DEMO|DUBAI|fresademocompany|USER@|TEL:\s*04-/i.test(text)))
    ) {
      continue;
    }
    // FORMAT_48: skip pin RECEIVED / tariff / bottom carriage legal — restamped in clips.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_48$/i.test(face.code) &&
      (isFormat48ReceivedGlyph(x, y, text) ||
        isFormat48TariffGlyph(x, y, text) ||
        isFormat48BottomLegalGlyph(x, y, text))
    ) {
      continue;
    }
    // FORMAT_48: never leave Fresa sales@fresa.io footer crumb.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_48$/i.test(face.code) &&
      /sales@fresa\.io|E-mail\s*:/i.test(text) &&
      y < 40
    ) {
      continue;
    }
    // FORMAT_49: skip pin disclaimer — restamped wrapped above freight row.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_49$/i.test(face.code) &&
      isFormat49LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_49: never leave Fresa Mumbai phone crumb under logo.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_49$/i.test(face.code) &&
      x >= 300 &&
      y >= 580 &&
      y <= 625 &&
      /MUMBAI|Phone\s*:|fresatechnologies|\+91\s*7806805429|^INDIA$/i.test(text)
    ) {
      continue;
    }
    // FORMAT_50: skip pin fine-print legal — restamped wrapped above issue row.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_50$/i.test(face.code) &&
      isFormat50LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_50: never leave Fresa Mumbai / phone crumbs under CARRIER.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_50$/i.test(face.code) &&
      x >= 360 &&
      y >= 685 &&
      y <= 735 &&
      /MUMBAI|Phone\s*:|fresatechnologies|\+91\s*7806805429|^INDIA$|support@/i.test(text)
    ) {
      continue;
    }
    // FORMAT_51: skip pin Received legal — restamped wrapped above Delivery Agent.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_51$/i.test(face.code) &&
      isFormat51LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_51: skip pin Delivery Agent @567.5 — restamped lower after grid restroke
    // (pin baseline clips under H 576.5 with Arimo; leave no clipped original).
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_51$/i.test(face.code) &&
      isFormat51DeliveryAgentLabelGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_52: skip pin Taken-in-charge legal — restamped wrapped above Other Particulars.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_52$/i.test(face.code) &&
      isFormat52LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_52: skip pin Destination Agent @613.7 — restamped lower after grid restroke.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_52$/i.test(face.code) &&
      isFormat52DestinationAgentLabelGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_52: never leave Fresa MTO Reg / MTO/DGS chip sample or letterhead
    // phone / FMC crumbs (white wipe alone still shows in pdfjs text extraction).
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_52$/i.test(face.code) &&
      (/MTO\s*Reg|MTO\s*\/\s*DGS|DGS\/\d+|Registration No\.\s*:\s*MTO|FMC Organization/i.test(
        text,
      ) ||
        (x >= 300 &&
          y >= 628 &&
          y <= 660 &&
          /fresatechnologies|\+91\s*7806805429|support@/i.test(text)))
    ) {
      continue;
    }
    // FORMAT_54: skip pin Jurisdiction legal — restamped wrapped above Place and date.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_54$/i.test(face.code) &&
      isFormat54LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_54: skip pin BL / Country of Origin demo + For Delivery sample city/email crumbs.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_54$/i.test(face.code) &&
      ((x >= 420 && y >= 760 && y <= 780 && /PLMAAJEA/i.test(text)) ||
        (x >= 300 && x < 420 && y >= 760 && y <= 780 && /^INDIA$/i.test(text)) ||
        (x >= 300 &&
          y >= 590 &&
          y <= 635 &&
          /DUBAI UAE|^COM$|fresademocompany|USER@|TEL:\s*04-/i.test(text)))
    ) {
      continue;
    }
    // FORMAT_55: skip pin BL / Ref demo + left For Delivery sample city/email crumbs.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_55$/i.test(face.code) &&
      ((x >= 450 && y >= 755 && y <= 790 && /PLMAAJEA|B\/EXP/i.test(text)) ||
        (x < 200 &&
          y >= 100 &&
          y <= 130 &&
          /DUBAI UAE|fresademocompany|USER@|TEL:\s*04-/i.test(text)))
    ) {
      continue;
    }
    // FORMAT_56: skip pin RECEIVED / Singapore law / WITNESS — restamped wrapped.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_56$/i.test(face.code) &&
      (isFormat56ReceivedGlyph(x, y, text) ||
        isFormat56LawGlyph(x, y, text) ||
        isFormat56WitnessGlyph(x, y, text))
    ) {
      continue;
    }
    // FORMAT_56: skip pin BL demo + left Delivery Agent sample crumbs.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_56$/i.test(face.code) &&
      ((x >= 410 && y >= 765 && y <= 780 && /PLMAAJEA/i.test(text)) ||
        (x < 200 &&
          y >= 60 &&
          y <= 90 &&
          /FRESA DEMO|DUBAI TEL|fresademocompany|USER@/i.test(text)))
    ) {
      continue;
    }
    // FORMAT_69: skip pin BL demo + left Delivery Agent sample crumbs.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_69$/i.test(face.code) &&
      ((x >= 300 && y >= 530 && y <= 545 && /PLMAAJEA/i.test(text)) ||
        (x < 200 &&
          y >= 120 &&
          y <= 175 &&
          /FRESA DEMO|DUBAI|UAE|TEL:\s*04-|fresademocompany|USER@/i.test(text)))
    ) {
      continue;
    }
    // FORMAT_70: skip pin Taken-in-charge legal — restamped wrapped beside routing.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_70$/i.test(face.code) &&
      isFormat70LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_70: skip pin BL / Ref demo + left Delivery Agent sample crumbs.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_70$/i.test(face.code) &&
      ((x >= 420 && y >= 770 && y <= 800 && /PLMAAJEA|CEXP/i.test(text)) ||
        (x < 200 &&
          y >= 55 &&
          y <= 90 &&
          /FRESA DEMO|DUBAI UAE|TEL:\s*04-|fresademocompany|USER@/i.test(text)))
    ) {
      continue;
    }
    // FORMAT_72: skip pin RECEIVED legal — restamped wrapped above BY.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_72$/i.test(face.code) &&
      isFormat72LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_72: skip pin BOOKING/BL demo + FOR DELIVERY sample crumbs.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_72$/i.test(face.code) &&
      ((x >= 300 && y >= 760 && y <= 780 && /PLMAAJEA|B\/EXP/i.test(text)) ||
        (x >= 300 &&
          y >= 570 &&
          y <= 630 &&
          /FRESA DEMO|DUBAI|UAE|TEL:\s*04-|fresademocompany|USER@/i.test(text)))
    ) {
      continue;
    }
    // FORMAT_75: skip pin RECEIVED legal — restamped wrapped above DISBURSEMENTS.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_75$/i.test(face.code) &&
      isFormat75LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_75: skip pin B/L demo + Destination Agent sample + For FRESA signature
    // + As Agency / DESTINATION AGENT labels (restamped after agent wipes).
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_75$/i.test(face.code) &&
      ((x >= 430 && y >= 770 && y <= 785 && /PLMAAJEA/i.test(text)) ||
        (x >= 300 &&
          y >= 595 &&
          y <= 635 &&
          /FRESA DEMO|DUBAI UAE|TEL:\s*04-|fresademocompany|USER@/i.test(text)) ||
        (x >= 300 && y >= 28 && y <= 40 && /For FRESA|as carrier/i.test(text)) ||
        (x >= 480 && y >= 640 && y <= 655 && /^As Agency$/i.test(text)) ||
        (x >= 300 && y >= 630 && y <= 640 && /^DESTINATION AGENT/i.test(text)))
    ) {
      continue;
    }
    // FORMAT_77: skip pin Taken-in-charge legal — restamped wrapped beside Notify/routing.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_77$/i.test(face.code) &&
      isFormat77LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_77: skip pin BOOKING demo + left Delivery Agent sample + FOR FRESA signature.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_77$/i.test(face.code) &&
      ((x >= 420 && y >= 770 && y <= 785 && /B\/EXP/i.test(text)) ||
        (x < 200 &&
          y >= 50 &&
          y <= 85 &&
          /FRESA DEMO|DUBAI UAE|TEL:\s*04-|fresademocompany|USER@/i.test(text)) ||
        (x >= 430 && y >= 85 && y <= 98 && /FOR FRESA/i.test(text)))
    ) {
      continue;
    }
    // FORMAT_83: skip pin Taken-in-charge legal — restamped wrapped above Delivery Agent.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_83$/i.test(face.code) &&
      isFormat83LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_83: skip pin MTD demo + Delivery Agent sample + For FRESA signature
    // + Delivery Agent label (restamped after agent wipes).
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_83$/i.test(face.code) &&
      ((x >= 430 && y >= 785 && y <= 800 && /PLMAAJEA/i.test(text)) ||
        (x >= 300 &&
          y >= 520 &&
          y <= 565 &&
          /FRESA DEMO|DUBAI UAE|TEL:\s*04-|fresademocompany|USER@/i.test(text)) ||
        (x >= 430 && y >= 100 && y <= 120 && /For FRESA/i.test(text)) ||
        (x >= 300 && y >= 560 && y <= 572 && /^Delivery Agent$/i.test(text)))
    ) {
      continue;
    }
    // FORMAT_89: skip pin Taken-in-charge legal — restamped wrapped above To Obtain Delivery.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_89$/i.test(face.code) &&
      isFormat89LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_89: skip pin MTD/FMC demo + To Obtain sample + For FRESA signature
    // + To Obtain Delivery label (restamped after agent wipes).
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_89$/i.test(face.code) &&
      ((x >= 340 && y >= 765 && y <= 790 && /PLMAAJEA|73298473984AMC/i.test(text)) ||
        (x >= 295 &&
          y >= 520 &&
          y <= 565 &&
          /FRESA DEMO|DUBAI UAE|TEL:\s*04-|fresademocompany|USER@/i.test(text)) ||
        (x >= 350 && y >= 105 && y <= 120 && /For FRESA/i.test(text)) ||
        (x >= 295 && y >= 560 && y <= 575 && /^To Obtain Delivery/i.test(text)))
    ) {
      continue;
    }
    // FORMAT_90: skip pin Taken-in-charge legal — restamped wrapped mid-right below logo.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_90$/i.test(face.code) &&
      isFormat90LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_90: skip pin MTD/Ref demo + left Delivery Agent sample + For FRESA signature
    // + Delivery Agent label (restamped after agent wipes).
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_90$/i.test(face.code) &&
      ((x >= 430 && y >= 770 && y <= 800 && /PLMAAJEA|B\/EXP/i.test(text)) ||
        (x < 200 &&
          y >= 50 &&
          y <= 95 &&
          /FRESA DEMO|DUBAI UAE|TEL:\s*04-|fresademocompany|USER@/i.test(text)) ||
        (x >= 300 && y >= 90 && y <= 105 && /For FRESA/i.test(text)) ||
        (x < 120 && y >= 92 && y <= 105 && /^Delivery Agent$/i.test(text)))
    ) {
      continue;
    }
    // FORMAT_95: skip pin Taken-in-charge legal — restamped wrapped above Delivery Agent.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_95$/i.test(face.code) &&
      isFormat95LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_95: skip pin BL/Ref demo + Delivery Agent sample + under-logo Fresa + FOR FRESA signature.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_95$/i.test(face.code) &&
      ((x >= 420 && y >= 770 && y <= 800 && /PLMAAJEA|B\/EXP/i.test(text)) ||
        (x >= 300 &&
          y >= 640 &&
          y <= 710 &&
          /FRESA DEMO|MUMBAI|Phone\s*:|Registration No|fresatechnologies|support@/i.test(
            text,
          )) ||
        (x >= 300 &&
          y >= 520 &&
          y <= 560 &&
          /FRESA DEMO|DUBAI|fresademocompany|USER@|TEL:\s*04-/i.test(text)) ||
        (x >= 400 && y >= 100 && y <= 120 && /FOR\s+FRESA|FRESA DEMO/i.test(text)))
    ) {
      continue;
    }
    // FORMAT_96: skip pin Dispute Resolution legal — restamped wrapped left of V 214.5.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_96$/i.test(face.code) &&
      isFormat96LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_96: skip pin BL demo + For delivery sample + signature org +
    // For delivery label (restamped after agent wipes) + DRAFT (restamped).
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_96$/i.test(face.code) &&
      ((x >= 350 && y >= 780 && y <= 800 && /PLMAAJEA/i.test(text)) ||
        (x >= 300 &&
          y >= 520 &&
          y <= 570 &&
          /FRESA DEMO|DUBAI UAE|TEL:\s*04-|fresademocompany|USER@|For delivery please contact/i.test(
            text,
          )) ||
        (x >= 360 && y >= 60 && y <= 85 && /FRESA DEMO INDIA|^By:$/i.test(text)) ||
        (x >= 70 && y >= 25 && y <= 45 && /^DRAFT$/i.test(text)))
    ) {
      continue;
    }
    // FORMAT_97: skip pin RECEIVED/LAW legal + Excess Value — restamped wrapped.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_97$/i.test(face.code) &&
      isFormat97LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_97: skip pin BL/Ref demo + Agents sample + Agents label (restamped).
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_97$/i.test(face.code) &&
      ((x >= 440 && y >= 740 && y <= 790 && /PLMAAJEA|B\/EXP/i.test(text)) ||
        (x >= 300 &&
          y >= 560 &&
          y <= 625 &&
          /FRESA DEMO|DUBAI UAE|TEL:\s*04-|fresademocompany|USER@|AGENTS AT PORT OF DISCHARGE/i.test(
            text,
          )) ||
        (x >= 300 && y >= 20 && y <= 35 && /^By:$/i.test(text)))
    ) {
      continue;
    }
    // FORMAT_99: skip pin Jurisdiction legal — restamped wrapped left of V 298.5.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_99$/i.test(face.code) &&
      isFormat99LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_99: skip pin BL demo + Delivery Agent sample + signature org +
    // Delivery Agent label (restamped after agent wipes) + Authorised (restamped).
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_99$/i.test(face.code) &&
      ((x >= 430 && y >= 750 && y <= 770 && /PLMAAJEA/i.test(text)) ||
        (x >= 300 &&
          y >= 490 &&
          y <= 550 &&
          /FRESA DEMO|DUBAI UAE|TEL:\s*04-|fresademocompany|USER@|Delivery Agent/i.test(
            text,
          )) ||
        (x >= 300 && y >= 85 && y <= 110 && /NAUKA|FRESA DEMO|^For\s+/i.test(text)) ||
        (x >= 450 && y >= 15 && y <= 30 && /^Authorised Signatory$/i.test(text)))
    ) {
      continue;
    }
    // FORMAT_100: skip pin accepting/witness legal — restamped wrapped left of V 237.5.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_100$/i.test(face.code) &&
      isFormat100LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_100: skip pin BL/booking demo + title FRESA + signature org +
    // DESTINATION AGENT label (restamped after agent wipes).
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_100$/i.test(face.code) &&
      ((x >= 300 && y >= 700 && y <= 755 && /NSAJED|BOM\/EXP/i.test(text)) ||
        (x >= 200 && y >= 770 && y <= 790 && /FRESA\s*DEMO/i.test(text)) ||
        (x >= 300 &&
          y >= 500 &&
          y <= 595 &&
          /FRESA DEMO|DUBAI UAE|TEL:\s*04-|fresademocompany|USER@|DESTINATION AGENT/i.test(
            text,
          )) ||
        (x < 250 && y >= 50 && y <= 65 && /FRESA\s*DEMO/i.test(text)))
    ) {
      continue;
    }
    // FORMAT_120: skip pin accepting/export-admin legal — restamped wrapped.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_120$/i.test(face.code) &&
      isFormat120LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_120: skip pin BL/booking demo + Caribbean signature + DESTINATION AGENT label.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_120$/i.test(face.code) &&
      ((x >= 300 && y >= 820 && y <= 845 && /NSAJED|BOM\/EXP/i.test(text)) ||
        (x >= 420 && y >= 28 && y <= 45 && /NSAJED/i.test(text)) ||
        (x >= 300 &&
          y >= 620 &&
          y <= 715 &&
          /FRESA DEMO|DUBAI UAE|TEL:\s*04-|fresademocompany|USER@|DESTINATION AGENT/i.test(
            text,
          )) ||
        (x >= 300 && y >= 80 && y <= 100 && /Caribeean|Caribbean|interline|FMC-OTI/i.test(text)))
    ) {
      continue;
    }
    // FORMAT_128: skip pin BL/booking demo + Delivery Agent label (restamped); when
    // bound also the pin cargo / container-row / issue-footer demo values.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_128$/i.test(face.code) &&
      ((x >= 430 && y >= 795 && y <= 806 && /NSAJED/i.test(text)) ||
        (x >= 300 && y >= 765 && y <= 778 && /BOM\/EXP/i.test(text)) ||
        (x >= 300 && y >= 730 && y <= 740 && /^Delivery Agent$/i.test(text)) ||
        (data.entityBound &&
          ((x >= 500 && y >= 470 && y <= 480 && /^CBM$/i.test(text)) ||
            (x >= 296 && x <= 330 && y >= 418 && y <= 428 && /^\d+$/.test(text)) ||
            (x >= 420 && y >= 160 && y <= 170 && /^MOVE TYPE\s*:/i.test(text)) ||
            (x < 80 && y >= 30 && y <= 40 && /^\d+\s*\/\s*\(\s*[A-Z]+\s*\)$/i.test(text)) ||
            (x >= 225 && x <= 270 && y >= 30 && y <= 38 && /^\d{2}-\d{2}-\d{2,4}$/.test(text)) ||
            (x >= 95 && x <= 150 && y >= 74 && y <= 82 && /Container\(s\)/i.test(text)) ||
            (x < 110 && y >= 58 && y <= 65 && /^CREATED$/i.test(text)))))
    ) {
      continue;
    }
    // FORMAT_129: skip pin legal (justified words spill past V 295.5 into the
    // signature column / past the page edge) — restamped clipped per column.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_129$/i.test(face.code) &&
      isFormat129LegalGlyph(x, y, size || 8, text)
    ) {
      continue;
    }
    // FORMAT_129: skip Fresa issuer / signature crumbs always, and (when bound) the
    // pin demo B/L + parties + routing + cargo + freight values — restamped live.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_129$/i.test(face.code) &&
      isFormat129PinDemoGlyph(x, y, size || 8, text, Boolean(data.entityBound))
    ) {
      continue;
    }
    // FORMAT_101: skip pin Taken-in-charge legal — restamped wrapped above Modes.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_101$/i.test(face.code) &&
      isFormat101LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_101: skip pin MTD/Ref demo + FOR FRESA signature + Authorised (restamped).
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_101$/i.test(face.code) &&
      ((x >= 420 && y >= 780 && y <= 820 && /NSAJED|BOM\/EXP/i.test(text)) ||
        (x >= 280 && y >= 85 && y <= 110 && /FRESA\s*DEMO|^FOR\s+/i.test(text)) ||
        (x >= 450 && y >= 15 && y <= 30 && /^Authorised Signatory$/i.test(text)))
    ) {
      continue;
    }
    // FORMAT_102: skip pin Taken-in-charge legal — restamped wrapped above Delivery Agent.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_102$/i.test(face.code) &&
      isFormat102LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_102: skip pin MTD/Ref demo + Mumbai letterhead + Delivery Agent sample +
    // FOR FRESA signature + Authorised (restamped).
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_102$/i.test(face.code) &&
      ((x >= 420 && y >= 770 && y <= 810 && /NSAJED|BOM\/EXP/i.test(text)) ||
        (x >= 300 &&
          y >= 640 &&
          y <= 700 &&
          /FRESA DEMO|MUMBAI|INDIA|Phone\s*:|Registration No|fresatechnologies|support@/i.test(
            text,
          )) ||
        (x >= 300 &&
          y >= 520 &&
          y <= 565 &&
          /FRESA DEMO|DUBAI|fresademocompany|USER@|TEL:\s*04-/i.test(text)) ||
        (x >= 400 && y >= 85 && y <= 110 && /FOR\s+FRESA|FRESA DEMO/i.test(text)) ||
        (x >= 450 && y >= 15 && y <= 30 && /^Authorised Signatory$/i.test(text)) ||
        (x >= 300 && y >= 560 && y <= 575 && /^Delivery Agent$/i.test(text)))
    ) {
      continue;
    }
    // FORMAT_107: skip pin Received/LAW/Note legal — restamped wrapped.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_107$/i.test(face.code) &&
      isFormat107LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_107: skip pin BL demo (NSAJED) — restamped in bound chrome.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_107$/i.test(face.code) &&
      x >= 420 &&
      y >= 790 &&
      y <= 820 &&
      /NSAJED/i.test(text)
    ) {
      continue;
    }
    // FORMAT_109: skip pin CGTP + Received/WITNESS legal — restamped wrapped.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_109$/i.test(face.code) &&
      isFormat109LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_114: skip pin legal (none) — keep labels; skip pin BL demo + Mumbai
    // letterhead + Delivery Agent label (restamped).
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_114$/i.test(face.code) &&
      isFormat114LegalGlyph(x, y, text)
    ) {
      continue;
    }
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_114$/i.test(face.code) &&
      ((x >= 340 && y >= 790 && y <= 820 && /NSAJED/i.test(text)) ||
        (x >= 300 &&
          y >= 600 &&
          y <= 660 &&
          /MUMBAI|INDIA|Phone\s*:|fresatechnologies|support@/i.test(text)) ||
        (x < 120 && y >= 225 && y <= 245 && /^Delivery Agent/i.test(text)))
    ) {
      continue;
    }
    // FORMAT_116: skip pin Taken-in-charge legal — restamped wrapped above Delivery Agent.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_116$/i.test(face.code) &&
      isFormat116LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_116: skip pin MTD/Ref demo + Registration letterhead + Delivery Agent sample +
    // For FRESA signature + Authorised (restamped).
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_116$/i.test(face.code) &&
      ((x >= 420 && y >= 770 && y <= 810 && /NSAJED|BOM\/EXP/i.test(text)) ||
        (x >= 300 &&
          y >= 640 &&
          y <= 670 &&
          /Registration No|MTO\/DGS|FRESA DEMO|MUMBAI|Phone\s*:|fresatechnologies|support@/i.test(
            text,
          )) ||
        (x >= 300 &&
          y >= 520 &&
          y <= 565 &&
          /FRESA DEMO|DUBAI|fresademocompany|USER@|TEL:\s*04-/i.test(text)) ||
        (x >= 400 && y >= 80 && y <= 105 && /For\s+FRESA|FRESA DEMO/i.test(text)) ||
        (x >= 450 && y >= 15 && y <= 35 && /^Authorised Signatory$/i.test(text)) ||
        (x >= 300 && y >= 560 && y <= 575 && /^Delivery Agent$/i.test(text)))
    ) {
      continue;
    }
    // FORMAT_117: skip pin Received + In Witness legal — restamped wrapped.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_117$/i.test(face.code) &&
      isFormat117LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_117: skip pin House Bill demo + Delivery Agent label (restamped).
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_117$/i.test(face.code) &&
      ((x >= 450 && y >= 785 && y <= 815 && /NSAJED/i.test(text)) ||
        (x < 120 && y >= 175 && y <= 195 && /^Delivery Agent$/i.test(text)))
    ) {
      continue;
    }
    // FORMAT_118: skip ALL pin face glyphs — form underlay already has labels;
    // demo values + REG are wiped/restamped in bound chrome / legal / branding.
    if (isHblFacePage && /^HBL_DRAFT_REPORT_FORMAT_118$/i.test(face.code)) {
      continue;
    }
    // FORMAT_122: skip ALL pin face glyphs — form underlay already has labels;
    // demo values wiped+restamped in bound chrome (parties/routing/cargo/BL).
    if (isHblFacePage && /^HBL_DRAFT_REPORT_FORMAT_122$/i.test(face.code)) {
      continue;
    }
    // FORMAT_127: skip ALL pin face glyphs — form underlay already has labels;
    // demo values wiped+restamped in bound chrome / branding.
    if (isHblFacePage && /^HBL_DRAFT_REPORT_FORMAT_127$/i.test(face.code)) {
      continue;
    }
    // FORMAT_130: skip ALL pin face glyphs — they are DEMO VALUES only (labels +
    // grid live in the form underlay); live values stamp in bound chrome.
    if (isHblFacePage && /^HBL_DRAFT_REPORT_FORMAT_130$/i.test(face.code)) {
      continue;
    }
    // FORMAT_132: skip ALL pin face glyphs — DEMO VALUES only (labels + grid live in
    // the form underlay); live values stamp in bound chrome.
    if (isHblFacePage && /^HBL_DRAFT_REPORT_FORMAT_132$/i.test(face.code)) {
      continue;
    }
    // FORMAT_134: skip the Fresa Head Office letterhead stack + every pin DEMO VALUE
    // (B/L, shipper, consignee, routing, cargo row, issue place) — always, bound or
    // not (Fresa demo data is never copied). Labels, red title, RECEIVED legal and
    // LAW AND JURISDICTION stay as pin glyphs; live values stamp in bound chrome.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_134$/i.test(face.code) &&
      isFormat134PinDemoGlyph(x, y, size || 7, text)
    ) {
      continue;
    }
    // FORMAT_135: skip the Fresa letterhead stack (MUMBAI--1111 / INDIA / Phone / Email)
    // + every pin DEMO VALUE (B/L, shipper, consignee, routing, cargo row, container row)
    // — always, bound or not. Labels, black title and the Received legal stay as pin
    // glyphs; live values stamp in bound chrome.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_135$/i.test(face.code) &&
      isFormat135PinDemoGlyph(x, y, size || 7, text)
    ) {
      continue;
    }
    // FORMAT_136: skip the Fresa letterhead stack (company / MUMBAI--1111 / INDIA / Phone+Email),
    // the Registration No. run (Fresa identity — label restamped blank in bound chrome), every pin
    // DEMO VALUE and FOR FRESA… — always, bound or not. Labels, black title and the Taken-in-charge
    // legal stay as pin glyphs; live values stamp in bound chrome / signatureBy slot.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_136$/i.test(face.code) &&
      isFormat136PinDemoGlyph(x, y, size || 7, text)
    ) {
      continue;
    }
    // FORMAT_137: skip every pin DEMO VALUE (shipper / consignee / notify, B/L + Booking,
    // origin, FOR DELIVERY Fresa Dubai stack, routing, cargo + container lines + freight terms,
    // BY org, ON date, demo PREPAID) — always, bound or not. Labels, DRAFT, title, For
    // notification purpose, Page 1 of 1 and both legals stay as pin glyphs; live values stamp in
    // bound chrome / branding slots / signatureBy.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_137$/i.test(face.code) &&
      isFormat137PinDemoGlyph(x, y, size || 7, text)
    ) {
      continue;
    }
    // FORMAT_138: skip every pin DEMO VALUE (shipper / consignee / notify, BL, "null" DATOS,
    // routing, cargo row, Consol Number, TYPE FCL, FREIGHT PREPAID, Fresa Delivery Agent stack,
    // place of acceptance) — always, bound or not. Labels stay as pin glyphs; live values stamp
    // in bound chrome / branding slots.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_138$/i.test(face.code) &&
      (isFormat138PinDemoGlyph(x, y, size || 7, text) || isFormat138AgentLabelGlyph(x, y, text))
    ) {
      continue;
    }
    // FORMAT_139: skip the Fresa letterhead stack (company / MUMBAI--1111 / INDIA / Phone /
    // support@), the MTO + "FMC Reg No. : null" rows (Fresa identity / null — FMC label
    // restamped blank in bound chrome), every pin DEMO VALUE and FOR FRESA… — always, bound or
    // not. Labels, titles, the Taken-in-charge legal, To Obtain Delivery Contact (empty) and
    // Authorised Signatory stay as pin glyphs; live values stamp in bound chrome / signatureBy.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_139$/i.test(face.code) &&
      isFormat139PinDemoGlyph(x, y, size || 7, text)
    ) {
      continue;
    }
    // FORMAT_140: skip the Fresa letterhead stack under the logo (MUMBAI--1111 / INDIA / Phone /
    // support@), every pin DEMO VALUE (BL, parties, routing, cargo, totals) and FRESA DEMO under
    // "By :" — always, bound or not. Labels, CREATED chip, particulars header, Agent at
    // Destination (EMPTY), RECEIVED legal, JURISDICTION, By : and Authorise Signatory stay as pin
    // glyphs; live values stamp in bound chrome.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_140$/i.test(face.code) &&
      isFormat140PinDemoGlyph(x, y, size || 8, text)
    ) {
      continue;
    }
    // FORMAT_141: skip every pin DEMO VALUE (BL, exporter, consignee, routing, cargo, totals,
    // place of issue) and FRESA DEMO under For / By — always, bound or not. Labels, titles,
    // CREATED chip, Agent at Destination (EMPTY), dense legal, Signed on behalf, (as agents only)
    // and By Authorise Signatory stay as pin glyphs. There is NO under-logo letterhead.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_141$/i.test(face.code) &&
      isFormat141PinDemoGlyph(x, y, size || 7, text)
    ) {
      continue;
    }
    // FORMAT_142: skip the Fresa letterhead stack under the logo (company / MUMBAI--1111 / INDIA /
    // Phone / support@), the MTO REGISTRATION NUMBER row (Fresa identity) and every pin DEMO VALUE
    // (BL, shipper, consignee, notify, routing, cargo, freight prepaid, SOB date, freight row,
    // For FRESA…) — always, bound or not. Titles, labels, "Take in Charge" legal, Above particulars,
    // TERMS CONTINUED and Authorised Signatory stay as pin glyphs; live values stamp in bound chrome.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_142$/i.test(face.code) &&
      isFormat142PinDemoGlyph(x, y, size || 7, text)
    ) {
      continue;
    }
    // FORMAT_142: Take-in-Charge legal face runs are cut at 120 glyphs — skipped here and
    // restamped in full from the pin by `stampHblDraftFormat142BoundChrome`.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_142$/i.test(face.code) &&
      !textRotateDeg &&
      isFormat142LegalGlyph(x, y, size || 7)
    ) {
      continue;
    }
    // FORMAT_143: skip the Fresa letterhead under the logo, the Fresa Dubai delivery-agent stack
    // and every pin DEMO VALUE (BL, shipper, consignee, notify, routing, cargo, SOB date, total
    // words, PREPAID, payable / issue / originals, FRESA under For and on behalf of) — always,
    // bound or not. Labels, DRAFT and the RECEIVED legal stay as pin glyphs; live values stamp
    // in bound chrome.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_143$/i.test(face.code) &&
      isFormat143PinDemoGlyph(x, y, size || 7, text)
    ) {
      continue;
    }
    // FORMAT_144: skip the Fresa Dubai delivery-agent stack and every pin DEMO VALUE (BL, shipper,
    // consignee, notify, routing, cargo, SOB / freight status, issue date, Signed As Carrier
    // FRESA…) — always, bound or not. Title, labels, By:/As Agents, SHIPPERS LOAD and the
    // right-column legal stay as pin glyphs; live values stamp in bound chrome.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_144$/i.test(face.code) &&
      isFormat144PinDemoGlyph(x, y, size || 8, text)
    ) {
      continue;
    }
    // FORMAT_145: skip the Fresa Dubai AGENT DETAILS stack and every pin DEMO VALUE (BL, shipper,
    // consignee, notify, routing, cargo, issue date) — always, bound or not. Title / DRAFT /
    // NOT NEGOTIABLE, labels, By:, LAW / NOTE / RECEIVED legal stay; live values stamp in bound chrome.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_145$/i.test(face.code) &&
      isFormat145PinDemoGlyph(x, y, size || 8, text)
    ) {
      continue;
    }
    // FORMAT_146: skip mid-right Fresa agent stack and every pin DEMO VALUE (BL, consigners,
    // routing, cargo, payable / issue / originals) — always. Labels, FIATA legal, declaration
    // boxes, For delivery apply-to (empty), Stamp and signature stay; live values in bound chrome.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_146$/i.test(face.code) &&
      isFormat146PinDemoGlyph(x, y, size || 8, text)
    ) {
      continue;
    }
    // FORMAT_147: skip PARTY TO CONTACT Fresa stack and every pin DEMO VALUE (booking/BL,
    // shipper/consignee/notify, routing, cargo, FCL/SOB/freight, originals/issue; page-2 annex
    // row) — always. DRAFT / OCEAN BILL OF LADING, labels, legal, declaration boxes, Stamp stay;
    // live values stamp in bound chrome / page-2 annex.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_147$/i.test(face.code) &&
      isFormat147PinDemoGlyph(x, y, size || 8, text, pageIndex)
    ) {
      continue;
    }
    // FORMAT_148: skip Fresa letterhead + Agent at Destination stack and every pin DEMO VALUE
    // (BL, parties, routing, cargo, totals, SOB/issue, By org) — always. Titles / DRAFT /
    // labels / RECEIVED legal / bottom fine print / By Authorise Signatory stay; live values
    // stamp in bound chrome.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_148$/i.test(face.code) &&
      isFormat148PinDemoGlyph(x, y, size || 8, text)
    ) {
      continue;
    }
    // FORMAT_149: skip Destination Agent Fresa stack + For FRESA + every pin DEMO VALUE (BL,
    // parties, routing, cargo, originals/issue) — always. Titles / DRAFT / labels / Taken-in-
    // charge legal / footnotes / Authorised Signatory stay; live values in bound chrome.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_149$/i.test(face.code) &&
      isFormat149PinDemoGlyph(x, y, size || 8, text)
    ) {
      continue;
    }
    // FORMAT_109: skip pin BL/export-ref demo + FORWARDING AGENT sample +
    // FORWARDING AGENT label (restamped after agent wipes).
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_109$/i.test(face.code) &&
      ((x >= 430 && y >= 735 && y <= 760 && /PLMAAJEA/i.test(text)) ||
        (x >= 300 &&
          y >= 710 &&
          y <= 730 &&
          /MBLCOPY|INV\s*:|COPY87667888/i.test(text)) ||
        (x >= 300 &&
          y >= 655 &&
          y <= 695 &&
          /FRESA DEMO|DUBAI UAE|TEL:\s*04-|fresademocompany|USER@|FORWARDING AGENT/i.test(
            text,
          )) ||
        (x >= 300 &&
          y >= 630 &&
          y <= 650 &&
          /CHENNAI|EX MADRAS|POINT \(STATE\) OF ORIGIN/i.test(text)))
    ) {
      continue;
    }
    // FORMAT_92: skip pin RECEIVED legal — restamped wrapped above signature.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_92$/i.test(face.code) &&
      isFormat92LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_92: skip pin Booking/BL demo + FOR DELIVERY sample + signature org +
    // FOR DELIVERY label (restamped after agent wipes) + DRAFT (restamped).
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_92$/i.test(face.code) &&
      ((x >= 300 && y >= 740 && y <= 760 && /PLMAAJEA|B\/EXP/i.test(text)) ||
        (x >= 300 &&
          y >= 575 &&
          y <= 620 &&
          /FRESA DEMO|DUBAI UAE|TEL:\s*04-|fresademocompany|USER@|FOR DELIVERY PLEASE CONTACT/i.test(
            text,
          )) ||
        (x >= 280 && y >= 60 && y <= 85 && /FRESA DEMO INDIA/i.test(text)) ||
        (x >= 250 && y >= 225 && y <= 250 && /^DRAFT$|APPLICABLE ONLY WHEN USED/i.test(text)) ||
        (x >= 290 && y >= 45 && y <= 55 && /^BY$/i.test(text)))
    ) {
      continue;
    }
    // FORMAT_84: skip pin fine-print legal — restamped wrapped above issue row.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_84$/i.test(face.code) &&
      isFormat84LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_84: skip pin B/L demo + Destination Agent sample + as-agents +
    // DESTINATION AGENT label (restamped after agent wipes).
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_84$/i.test(face.code) &&
      ((x >= 430 && y >= 770 && y <= 790 && /PLMAAJEA/i.test(text)) ||
        (x >= 300 &&
          y >= 610 &&
          y <= 645 &&
          /FRESA DEMO|DUBAI UAE|TEL:\s*04-|fresademocompany|USER@/i.test(text)) ||
        (x >= 240 && y >= 20 && y <= 35 && /as agents on behalf/i.test(text)) ||
        (x >= 300 && y >= 640 && y <= 652 && /^DESTINATION AGENT/i.test(text)))
    ) {
      continue;
    }
    // FORMAT_85: skip pin RECEIVED legal — restamped wrapped above DECLARED CARGO.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_85$/i.test(face.code) &&
      isFormat85LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_85: skip pin Doc/BL demo + left 4G letterhead + Deep Blue as-agent +
    // FOR DELIVERY label (restamped after agent wipes) + scrambled routing demo.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_85$/i.test(face.code) &&
      ((x >= 300 && y >= 730 && y <= 750 && /B\/EXP|PLMAAJEA/i.test(text)) ||
        (x < 200 &&
          y >= 730 &&
          y <= 790 &&
          /4G\s*LOGISTICS|10DBS|NUNGAMBAKKAM|CHENNAI TAMILNADU/i.test(text)) ||
        (x >= 400 && y >= 35 && y <= 50 && /Deep Blue|as agent for/i.test(text)) ||
        (x >= 300 &&
          y >= 575 &&
          y <= 595 &&
          /\(8\)\s*FOR DELIVERY|FOR DELIVERY OF GOODS/i.test(text)) ||
        (x < 300 &&
          y >= 500 &&
          y <= 555 &&
          /EVERGREEN|CHENNAI \(EX MADRAS\)|JEBEL ALI/i.test(text)) ||
        (x >= 300 && y >= 500 && y <= 520 && /JEBEL ALI/i.test(text)))
    ) {
      continue;
    }
    // FORMAT_86: skip pin Received legal — restamped wrapped above Party to contact.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_86$/i.test(face.code) &&
      isFormat86LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_86: skip pin BL demo + Party-to-contact sample + For FRESA signature
    // + Party-to-contact label (restamped after agent wipes).
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_86$/i.test(face.code) &&
      ((x >= 430 && y >= 770 && y <= 790 && /PLMAAJEA/i.test(text)) ||
        (x >= 320 &&
          y >= 550 &&
          y <= 585 &&
          /FRESA DEMO|DUBAI UAE|TEL:\s*04-|fresademocompany|USER@/i.test(text)) ||
        (x >= 390 && y >= 45 && y <= 60 && /For FRESA/i.test(text)) ||
        (x >= 320 &&
          y >= 580 &&
          y <= 595 &&
          /^Party to contact for cargo release$/i.test(text)))
    ) {
      continue;
    }
    // FORMAT_87: skip pin In-witness legal — restamped wrapped above By:.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_87$/i.test(face.code) &&
      isFormat87LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_87: skip pin Doc/BL demo + Delivery Agent sample + Delivery Agent
    // label (restamped after agent wipes) + issue-date demo.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_87$/i.test(face.code) &&
      ((x >= 300 && y >= 770 && y <= 790 && /B\/EXP|PLMAAJEA/i.test(text)) ||
        (x >= 300 &&
          y >= 505 &&
          y <= 540 &&
          /FRESA DEMO|DUBAI UAE|TEL:\s*04-|fresademocompany|USER@/i.test(text)) ||
        (x >= 300 && y >= 535 && y <= 550 && /^DELIVERY AGENT$/i.test(text)) ||
        (x >= 300 && y >= 40 && y <= 55 && /28-JAN-19|0 \(ZERO\)/i.test(text)))
    ) {
      continue;
    }
    // FORMAT_88: skip pin bottom-left legal — restamped wrapped left of Number of original.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_88$/i.test(face.code) &&
      isFormat88LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_88: skip pin Booking/BL demo + Party-to-contact sample + Party-to-contact
    // label (restamped after agent wipes) + issue-date demo.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_88$/i.test(face.code) &&
      ((x >= 320 && y >= 720 && y <= 740 && /PLMAAJEA/i.test(text)) ||
        (x >= 320 &&
          y >= 680 &&
          y <= 710 &&
          /FRESA DEMO|DUBAI UAE|TEL:\s*04-|fresademocompany|USER@/i.test(text)) ||
        (x >= 320 &&
          y >= 705 &&
          y <= 720 &&
          /^PARTY TO CONTACT FOR CARGO RELEASE$/i.test(text)) ||
        (x >= 440 && y >= 120 && y <= 160 && /ZERO \(0\)|CHENNAI 28-JAN/i.test(text)))
    ) {
      continue;
    }
    // FORMAT_59: skip pin Taken-in-charge legal — restamped wrapped above routing.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_59$/i.test(face.code) &&
      isFormat59LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_60: skip pin RECEIVED / IN WITNESS runs — restamped wrapped in legal clip.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_60$/i.test(face.code) &&
      isFormat60LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_60: skip pin BL demo + Delivery Agent sample crumbs.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_60$/i.test(face.code) &&
      ((x >= 430 && y >= 765 && y <= 780 && /PLMAAJEA/i.test(text)) ||
        (x >= 310 &&
          y >= 545 &&
          y <= 590 &&
          /FRESA DEMO|DUBAI|fresademocompany|USER@|TEL:\s*04-/i.test(text)))
    ) {
      continue;
    }
    // FORMAT_61: skip pin LAW body — restamped wrapped left of V 298.5.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_61$/i.test(face.code) &&
      isFormat61LawGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_61: skip pin BL demo + Delivery Agent sample crumbs.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_61$/i.test(face.code) &&
      ((x >= 490 && y >= 752 && y <= 768 && /PLMAAJEA/i.test(text)) ||
        (x >= 300 &&
          y >= 560 &&
          y <= 610 &&
          /FRESA DEMO|DUBAI|fresademocompany|USER@|TEL:\s*04-/i.test(text)))
    ) {
      continue;
    }
    // FORMAT_63: skip pin NAFL legal — restamped wrapped above Place and Date.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_63$/i.test(face.code) &&
      isFormat63LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_63: skip pin title — restamped fitted so Bill does not collide with FOR.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_63$/i.test(face.code) &&
      isFormat63TitleGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_63: skip pin BL demo + Delivery apply-to sample crumbs.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_63$/i.test(face.code) &&
      ((x >= 410 && y >= 775 && y <= 790 && /PLMAAJEA/i.test(text)) ||
        (x >= 315 &&
          y >= 555 &&
          y <= 610 &&
          /FRESA DEMO|DUBAI|fresademocompany|USER@|TEL:\s*04-/i.test(text)))
    ) {
      continue;
    }
    // FORMAT_59: never leave Fresa MTO/DGS / Mumbai letterhead crumbs, BL demo,
    // or combined Delivery Agent sample run (restamped label + org chrome).
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_59$/i.test(face.code) &&
      (/MTO\s*Reg|MTO\s*\/\s*DGS|DGS\/\d+|Registration No\.\s*:\s*MTO/i.test(text) ||
        /^DELIVERY\s*AGENT\s*:/i.test(text) ||
        (x >= 300 &&
          y >= 615 &&
          y <= 700 &&
          /MUMBAI|INDIA|fresatechnologies|\+91|support@|Ph\.\s*:/i.test(text)) ||
        (x >= 420 && y >= 750 && y <= 785 && /PLMAAJEA|B\/EXP/i.test(text)) ||
        (x < 200 &&
          y >= 50 &&
          y <= 90 &&
          /FRESA DEMO|DUBAI|fresademocompany|USER@|TEL:\s*04-/i.test(text)))
    ) {
      continue;
    }
    // FORMAT_42: skip pin title stack — restamped clamped left of BL chip V 435.5.
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_42$/i.test(face.code) &&
      isFormat42TitleGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_42: skip pin BL sequence "1" when live BL will be restamped.
    if (
      isHblFacePage &&
      data.entityBound &&
      /^HBL_DRAFT_REPORT_FORMAT_42$/i.test(face.code) &&
      isFormat42BlSequenceGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_43: skip pin legal runs — restamped wrapped inside the cell
    // (Arimo @ pin 7pt overflows content right ~575).
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_43$/i.test(face.code) &&
      isFormat43LegalGlyph(x, y, text)
    ) {
      continue;
    }
    // FORMAT_43: skip pin Singapore law + Note body — restamped inside clips
    // (Arimo @ pin 5pt can cross V 383.5 / invent-footer band).
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_43$/i.test(face.code) &&
      isFormat43LawNoteGlyph(x, y, text)
    ) {
      continue;
    }
    // Format-6: pin paints bare KGS/CBM beside cargo values; live stamp uses
    // "n KGS" / "n CBM" — skip the unit-only glyphs to avoid dual units.
    if (
      isHblFacePage &&
      data.entityBound &&
      isHblDraftFormat6Code(face.code) &&
      /^(KGS|CBM)$/i.test(text)
    ) {
      continue;
    }
    if (
      skipHblPartySamples &&
      isInsideHblPartyBand(x, y, text, face.widthPt, hblPartyBands)
    ) {
      continue;
    }
    if (
      invoiceSampleKeys?.has(
        `${Math.round(x * 10)}:${Math.round(y * 10)}:${text.slice(0, 40)}`,
      )
    ) {
      continue;
    }
    // Format-14 pin prints a stray "." immediately before Terms.
    if (
      isInvoiceFacePage &&
      data.entityBound &&
      text.trim() === '.' &&
      facePage.texts.some((run) => {
        const raw = String(run[0] || '').trim();
        return (
          /^Terms\b/i.test(raw) &&
          Math.abs((run[2] || 0) - y) <= 3 &&
          (run[1] || 0) >= x &&
          (run[1] || 0) <= x + 16
        );
      })
    ) {
      continue;
    }
    if (
      invoiceChargeBand &&
      y < invoiceChargeBand.top &&
      y > invoiceChargeBand.bottom
    ) {
      continue;
    }
    if (
      invoiceTaxBand &&
      y < invoiceTaxBand.headerY - 1.5 &&
      y > invoiceTaxBand.bottom &&
      x > invoiceTaxBand.left - 6 &&
      !/^Tax$/i.test(text.trim()) &&
      !/^Amount(?:\s*\([^)]*\))?$/i.test(text.trim())
    ) {
      continue;
    }
    // Format-2 /Rotate 90: charge *rows* are media-X bands (headers @x≈227, data
    // @238→271, Total @282). Portrait Y-band skip never matches — drop pin cells.
    if (
      isInvoiceFacePage &&
      data.entityBound &&
      /^INVOICE_REPORT_FORMAT_2_/i.test(face.code) &&
      x > 232 &&
      x < 290 &&
      y > 15 &&
      y < 820
    ) {
      continue;
    }
    // Format-2 /Rotate 90 cargo values share media X ≈366; portrait cargo skip misses them.
    if (
      isInvoiceFacePage &&
      data.entityBound &&
      /^INVOICE_REPORT_FORMAT_2_/i.test(face.code) &&
      x > 360 &&
      x < 374 &&
      y > 15 &&
      y < 820 &&
      !/^(Container|Type|No\.|G\.Weight|Volume)/i.test(text.trim())
    ) {
      continue;
    }
    // Format-2 GST demo amounts sit at media X ≈310/322, Y ≈795.
    if (
      isInvoiceFacePage &&
      data.entityBound &&
      /^INVOICE_REPORT_FORMAT_2_/i.test(face.code) &&
      x > 304 &&
      x < 330 &&
      y > 580 &&
      /GST18|792\.00/i.test(text)
    ) {
      continue;
    }
    if (
      invoiceCargoBand &&
      y < invoiceCargoBand.headerY - 1.6 &&
      y > invoiceCargoBand.bottom &&
      !/^(Container\s*No|Type|Description|Pcs|Weight|Volume|No\.?\s*of)/i.test(text.trim())
    ) {
      continue;
    }
    // Drop sample letterhead/agent glyphs that branding slots will redraw — prevents
    // Tamil Nadu / FRESA DEMO / Tel lines stacking under org address.
    if (
      slots &&
      shouldSkipSampleBrandingGlyph(x, y, size || 8, text, face, slots, textRotateDeg)
    ) {
      continue;
    }
    // Ocean HBL: sample Tel/Email/By/agent-city are org chrome — redraw from slots.
    // FORMAT_66 pin form label "BY" @131.5 must stay (signature band, not agent By).
    if (
      isHblFacePage &&
      (/^Tel\s*:/i.test(text) ||
        /^Email\s*:/i.test(text) ||
        (/^By\s*$/i.test(text) &&
          !(
            /^HBL_DRAFT_REPORT_FORMAT_66$/i.test(face.code) &&
            y < 160 &&
            x >= 290
          ) &&
          // FORMAT_141: pin "By" labels @24,57.9 / @24,28.9 (signature lines) must stay; the org
          // is stamped after them in bound chrome.
          !(
            /^HBL_DRAFT_REPORT_FORMAT_141$/i.test(face.code) &&
            x < 298 &&
            y < 160
          ) &&
          // FORMAT_134: "by" inside the RECEIVED legal ("agrees by accepting") must stay.
          !(
            /^HBL_DRAFT_REPORT_FORMAT_134$/i.test(face.code) &&
            isFormat134LegalGlyph(x, y, size || 6)
          ) &&
          // FORMAT_135: "by" inside the Received legal must stay.
          !(
            /^HBL_DRAFT_REPORT_FORMAT_135$/i.test(face.code) &&
            isFormat135LegalGlyph(x, y, size || 7)
          ) &&
          // FORMAT_137: static "BY" label @363,27.7 (signature line) must stay.
          !(
            /^HBL_DRAFT_REPORT_FORMAT_137$/i.test(face.code) &&
            isFormat137ByLabelGlyph(x, y, text)
          )) ||
        (/^DUBAI\b/i.test(text) && x > face.widthPt * 0.45))
    ) {
      continue;
    }
    // Rotated footers live on high X; drop sample values (RAM, dates, "of 1")
    // so branding can redraw without stacking on top of the sample.
    if (
      textRotateDeg === 90 &&
      x > face.widthPt - 50 &&
      !footerKeep.test(text)
    ) {
      continue;
    }
  // Portrait footer band — paintFresaFooterStrip owns Printed By/Date when present.
  // FORMAT_20 (and similar) only redraw Page n of m — keep "Bill of Lading Number".
  // Format-9 (and peers): keep body copy in y∈[40,55] (THANK YOU / computer generated).
  // Format-16 pin footer strip is @84.1 (disclaimer @99.7) — not the default y=22 band.
  if (!textRotateDeg && slots?.footer) {
    const footerBandY =
      slots.footer.printedByLabel?.y ??
      slots.footer.printedByValue?.y ??
      slots.footer.printedDateLabel?.y ??
      slots.footer.pageLabel?.y ??
      22;
    const inFooterBand =
      footerBandY <= 30 ? y < 55 : Math.abs(y - footerBandY) <= 8;
    if (inFooterBand) {
      const redrawsPrintedChrome = Boolean(
        slots.footer.printedByLabel ||
          slots.footer.printedByValue ||
          slots.footer.printedDateLabel ||
          slots.footer.printedDateValue,
      );
      const keepFooterBody =
        /thank\s*you|computer\s*generated|terms\s*and\s*conditions/i.test(text);
      if (redrawsPrintedChrome && !keepFooterBody) continue;
      if (
        slots.footer.pageLabel &&
        /^(page\s+\d|powered by)/i.test(text)
      ) {
        continue;
      }
    }
  }
    if (CHECK_ONLY.test(text)) {
      drawCheckMark(page, x, y, size || 8, textRotateDeg);
      continue;
    }
    // Replace demo beneficiary / letterhead placeholders with org company.
    let drawn = replaceSampleCompanyPlaceholder(text, data.companyName);
    // HAWB face extract often clips the shipper-cert line — restore pin wording.
    if (isHawbFacePage && !/properly$/i.test(drawn)) {
      if (/such part is pro$/i.test(drawn)) {
        drawn = `${drawn.replace(/\s*pro$/i, '').trimEnd()} properly`;
      } else if (/contains dangerous goods,?$/i.test(drawn)) {
        drawn = `${drawn.replace(/,?$/, '')}, such part is properly`;
      }
    }
    // Draft / Draft-2: dense chrome restamps these cell labels after value wipes.
    // Skip the face copy to avoid dual paint.
    if (
      isHawbFacePage &&
      (/^HAWB_DRAFT_REPORT_FORMAT$/i.test(face.code) ||
        /^HAWB_DRAFT_REPORT_FORMAT_2$/i.test(face.code)) &&
      (/^Issuing Carrier['']s?\s+Agent Name/i.test(drawn) ||
        /^Declared Value for Carriage$/i.test(drawn) ||
        /^Declared Value for Customs$/i.test(drawn) ||
        /^Airport of Destination$/i.test(drawn))
    ) {
      continue;
    }
    if (!drawn.trim()) continue;
    // FORMAT_137: the RECEIVED legal face runs are cut at 120 glyphs — skipped here and restamped
    // in full from the pin by `stampHblDraftFormat137BoundChrome`. The export-control legal is
    // drawn verbatim (4pt runs; `drawSafeText` would re-clamp).
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_137$/i.test(face.code) &&
      !textRotateDeg &&
      isFormat137ReceivedLegalGlyph(x, y, size || 4)
    ) {
      continue;
    }
    if (
      isHblFacePage &&
      /^HBL_DRAFT_REPORT_FORMAT_137$/i.test(face.code) &&
      !textRotateDeg &&
      isFormat137LegalGlyph(x, y, size || 4)
    ) {
      const legalText = winAnsiLabel(plainLabel(drawn)).trim();
      if (legalText) {
        page.drawText(legalText, {
          x,
          y,
          size: size || 4,
          font: fonts.latin,
          color: rgb(0, 0, 0),
        });
      }
      continue;
    }
    // FORMAT_2 /Rotate 90: Helvetica/Arimo runs ~6–8% wider than pin Arial, so
    // headers like "Total Amount (INR)" @y≈758 overshoot outer H 822 and look cut.
    // Nudge 8pt body to 7.5 and shrink-to-fit against the landscape right edge
    // (never slice glyphs — that reintroduces visible truncation).
    let drawSize = size || 8;
    if (
      textRotateDeg === 90 &&
      /^INVOICE_REPORT_FORMAT_2_/i.test(face.code)
    ) {
      if (drawSize >= 7.8 && drawSize <= 8.2) drawSize = 7.5;
      const limitY = frame?.top ?? face.heightPt - 20;
      const maxAdv = Math.max(4, limitY - y - 1);
      const font = pickFont(
        fonts,
        drawn,
        isEmphasizedRun(drawn, bold, size || 8),
      );
      const printable = winAnsiLabel(drawn) || drawn;
      while (
        drawSize > 5 &&
        font.widthOfTextAtSize(printable, drawSize) > maxAdv
      ) {
        drawSize -= 0.25;
      }
    }
    // HAWB: Arimo micro lines (cert / legal) run wider than pin Arial — shrink to
    // fit the page instead of clipping mid-word ("…pro" / broken apostrophes).
    if (isHawbFacePage && !textRotateDeg && drawSize <= 6 && drawn.length > 60) {
      const font = pickFont(
        fonts,
        drawn,
        isEmphasizedRun(drawn, bold, size || 8),
      );
      const printable = winAnsiLabel(drawn) || drawn;
      const maxAdv = Math.max(40, face.widthPt - x - 8);
      while (drawSize > 3.5 && font.widthOfTextAtSize(printable, drawSize) > maxAdv) {
        drawSize -= 0.1;
      }
    }
    // Invoice static / Vietnamese legal lines: Arimo is wider than pin Arial —
    // shrink so the last glyphs are not cut at the page edge (Format-19 remarks).
    if (isInvoiceFacePage && !textRotateDeg && drawn.length > 70) {
      const font = pickFont(
        fonts,
        drawn,
        isEmphasizedRun(drawn, bold, size || 8),
      );
      const printable =
        (HAS_LATIN_EXTENDED.test(drawn) && !fontIsStandardHelvetica(font)
          ? latinExtendedLabel(drawn)
          : winAnsiLabel(drawn)) || drawn;
      const maxAdv = Math.max(40, face.widthPt - x - 8);
      while (drawSize > 5 && font.widthOfTextAtSize(printable, drawSize) > maxAdv) {
        drawSize -= 0.1;
      }
    }
    drawSafeText(
      page,
      fonts,
      drawn,
      x,
      y,
      drawSize,
      isEmphasizedRun(drawn, bold, size || 8),
      // FORMAT_134: pin title glyph is red (#de0804); face runs carry no colour.
      // FORMAT_137: pin "For notification purpose" glyph is red (209,8,4).
      isHblFacePage &&
        /^HBL_DRAFT_REPORT_FORMAT_134$/i.test(face.code) &&
        isFormat134TitleGlyph(x, y, size || 12, text)
        ? rgb(FORMAT_134_TITLE_RGB.r, FORMAT_134_TITLE_RGB.g, FORMAT_134_TITLE_RGB.b)
        : isHblFacePage &&
            /^HBL_DRAFT_REPORT_FORMAT_137$/i.test(face.code) &&
            isFormat137NoticeGlyph(x, y, text)
          ? rgb(FORMAT_137_NOTICE_RGB.r, FORMAT_137_NOTICE_RGB.g, FORMAT_137_NOTICE_RGB.b)
          : rgb(0.05, 0.05, 0.08),
      'left',
      undefined,
      textRotateDeg,
    );
  }

  // FORMAT_136 page 2 is the blank terms back (outer box only): no branding wipes / chrome there.
  // FORMAT_138 / 144 page 2 is EMPTY on the pin (no lines, no text): no branding wipes / chrome / ghosts.
  // FORMAT_147 page 2 is the container annex (no logo / letterhead): no branding wipes / chrome.
  if (
    slots &&
    !(
      pageIndex > 0 &&
      (/^HBL_DRAFT_REPORT_FORMAT_136$/i.test(face.code) ||
        /^HBL_DRAFT_REPORT_FORMAT_138$/i.test(face.code) ||
        /^HBL_DRAFT_REPORT_FORMAT_142$/i.test(face.code) ||
        /^HBL_DRAFT_REPORT_FORMAT_144$/i.test(face.code) ||
        /^HBL_DRAFT_REPORT_FORMAT_147$/i.test(face.code) ||
        /^HBL_DRAFT_REPORT_FORMAT_149$/i.test(face.code))
    )
  ) {
    applyBrandingSlots(
      page,
      fonts,
      slots,
      data,
      pageIndex,
      pageCount,
      textRotateDeg,
      frame,
      { width: face.widthPt, height: face.heightPt },
    );
  } else if (
    pageIndex === 0 &&
    !/^HAWB_/i.test(face.code) &&
    !isMawbDraftMeasuredCode(face.code)
  ) {
    // HAWB Issued-by sits right of shipper — heuristic top-left letterhead would overlap.
    // MAWB Draft stamps the org as Issuing Carrier's Agent (no top-left letterhead).
    drawHeuristicLetterhead(
      page,
      fonts,
      face,
      facePage,
      data,
      Boolean(opts.shiftLetterheadForLogo),
    );
  }

  // MAWB Draft is a copy set with demo-free chrome: stamp live data on every copy.
  if (isMawbDraftMeasuredCode(face.code)) {
    stampMawbDraftFace(page, fonts, face, data);
    return;
  }

  const isHawbFaceEarly = /^HAWB_/i.test(face.code);
  const isInvoiceFaceEarly =
    /^INVOICE_REPORT_FORMAT_|^PURCHASE_INVOICE_REPORT_FORMAT_|^PROFORMA_INVOICE_|^LEFTOVER_INVOICE_|^LEFTOVER_PROFORMA_INVOICE_/i.test(
      face.code,
    ) || isRpmInvoiceMeasuredCode(face.code);
  // HAWB Draft-1 is a 9-page copy set — stamp every face. Invoice continuation
  // pages (Format-16 Cum AN page 2, FG Format-22 copies) still bind live charges.
  if (pageIndex !== 0 && !isHawbFaceEarly && !isInvoiceFaceEarly) return;
  // /Rotate 90 measured fieldSlots are often mediaBox-misaligned vs the visible
  // sample values (Format-2 Tax Invoice India). Skip fieldSlots for those faces,
  // but still run labeled-value / charge binding below.
  if (
    (textRotateDeg === 90 || textRotateDeg === 270) &&
    !isInvoiceFaceEarly
  ) {
    return;
  }
  const skipRotatedFieldSlots = textRotateDeg === 90 || textRotateDeg === 270;
  const isHblFace = /^(HBL_|FG_HBL_)/i.test(face.code);
  const values: Record<string, string> = {
    shipper: (data.shipperLines || []).filter(Boolean).join('\n'),
    consignee: (data.consigneeLines || []).filter(Boolean).join('\n'),
    notify: (data.notifyLines || []).filter(Boolean).join('\n'),
    jobNumber: data.jobNumber || '',
    referenceNo: data.referenceNo || '',
    invoiceNumber: data.invoiceNumber || '',
    hawbNo: data.hawbNo || '',
    hblNo: data.hblNo || '',
    mawbNo: data.mawbNo || '',
    pieces: data.pieces || '',
    grossWeight: data.grossWeight || '',
    chargeableWeight:
      data.chargeableWeight ||
      (isInvoiceFaceEarly ? '' : data.measurement) ||
      '',
    // HBL uses measurement (CBM); HAWB faces also read chargeableWeight.
    measurement: data.measurement || data.chargeableWeight || '',
    nature: data.nature || data.commodity || data.handling || '',
    // HBL jobs hydrate commodity / vesselFlight — never drop them for HAWB-only aliases.
    commodity: data.commodity || data.nature || data.handling || '',
    handling: data.handling || '',
    accounting: data.accounting || '',
    packagesLine: data.packagesLine || '',
    marks: data.marks || '',
    containerNo: data.containerNo || '',
    containerType: data.containerType || '',
    containersInWords: data.containersInWords || '',
    netWeight: data.netWeight || '',
    loadType: data.loadType || '',
    shippedOnBoardDate:
      data.shippedOnBoardDate ||
      (data as OfficialFaceData & { onBoardDate?: string }).onBoardDate ||
      '',
    freightPayableAt: data.freightPayableAt || '',
    freightTermsNote: data.freightTermsNote || '',
    placeOfReceipt: data.placeOfReceipt || data.pol || '',
    portOfLoading: data.portOfLoading || data.pol || '',
    placeOfDelivery: data.placeOfDelivery || data.pod || '',
    portOfDischarge: data.portOfDischarge || data.pod || '',
    // Catalogue LIVE.pol / LIVE.pod / LIVE.vesselFlight land on departure/destination/flightDate.
    pol: data.pol || data.portOfLoading || data.departure || '',
    pod: data.pod || data.portOfDischarge || data.destination || '',
    vesselFlight:
      data.vesselFlight || data.flightDate || data.carrier || data.byCarrier || '',
    bookingNo: data.bookingNo || '',
    preCarriage: data.preCarriage || '',
    numberOfBls: data.numberOfBls || '',
    departure: data.departure || data.placeOfReceipt || data.pol || '',
    destination: data.destination || data.placeOfDelivery || data.pod || '',
    flightDate: data.flightDate || data.vesselFlight || '',
    toCode: data.toCode || '',
    currency: data.currency || data.currencyCode || '',
    declaredCarriage: data.declaredCarriage || '',
    declaredCustoms: data.declaredCustoms || '',
    insurance: data.insurance || '',
    carrier: data.carrier || '',
    // Never fall back to full airline name — By-carrier cell is flight-designator only.
    byCarrier: data.byCarrier || '',
    executedOn: data.executedOn || '',
    executedAt: data.executedAt || '',
    total: data.total || '',
    rateCharge: data.rateCharge || '',
    prepaidMark: data.prepaidMark || data.freightTermsNote || '',
    incoterm: data.incoterm || data.prepaidMark || '',
    mode: data.containerType || '',
    sealNo: (() => {
      const explicit = String(data.sealNo || '').trim();
      if (explicit) return explicit;
      const joined = String(data.containerNo || '');
      const m = joined.match(/\bSEAL\s*NO\.?\s*:?\s*(.+)$/i);
      return m ? String(m[1] || '').trim() : '';
    })(),
    carrierSign: data.carrierSign || '',
    companyPhone: data.companyPhone || '',
    companyName: officialCompanyName(data.companyName),
    cargo: data.commodity || data.nature || data.handling || '',
  };

  const isHawbFace = isHawbFaceEarly;
  if (isHawbFace) {
    stampHawbMultiLine(page, fonts, face, 'shipper', data.shipperLines, textRotateDeg, frame);
    stampHawbMultiLine(page, fonts, face, 'consignee', data.consigneeLines, textRotateDeg, frame);
    stampHawbMultiLine(page, fonts, face, 'notify', data.notifyLines, textRotateDeg, frame);
    stampHawbMultiLine(
      page,
      fonts,
      face,
      'nature',
      String(data.nature || '')
        .split(/\n/)
        .map((l) => l.trim())
        .filter(Boolean),
      textRotateDeg,
      frame,
    );
  }

  // HBL: measured fieldSlots for parties often sit on the label row. When the
  // record is bound, stamp live parties at the sample value anchors (left column).
  // FORMAT_118 / 122 / 127: parties stamped in bound chrome (labels live only in form underlay).
  // FORMAT_128: parties stamped in bound chrome (pin party glyph bands skipped when bound).
  if (
    isHblFace &&
    data.entityBound &&
    !/^HBL_DRAFT_REPORT_FORMAT_118$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_122$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_127$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_128$/i.test(face.code) &&
    // FORMAT_129: parties + B/L stamped in bound chrome (pin Notify cell is empty;
    // the generic party stamp dropped Notify into the routing band).
    !/^HBL_DRAFT_REPORT_FORMAT_129$/i.test(face.code) &&
    // FORMAT_130: parties stamped in bound chrome (labels live only in the underlay).
    !/^HBL_DRAFT_REPORT_FORMAT_130$/i.test(face.code) &&
    // FORMAT_132: parties stamped in bound chrome (labels live only in the underlay).
    !/^HBL_DRAFT_REPORT_FORMAT_132$/i.test(face.code) &&
    // FORMAT_134: parties stamped in bound chrome (generic stamp mis-anchors on the label row).
    !/^HBL_DRAFT_REPORT_FORMAT_134$/i.test(face.code) &&
    // FORMAT_135: parties stamped in bound chrome (generic stamp mis-anchors on the label row).
    !/^HBL_DRAFT_REPORT_FORMAT_135$/i.test(face.code) &&
    // FORMAT_136: parties stamped in bound chrome (generic stamp mis-anchors on the label row).
    !/^HBL_DRAFT_REPORT_FORMAT_136$/i.test(face.code) &&
    // FORMAT_137: parties stamped in bound chrome (generic stamp mis-anchors on the label row).
    !/^HBL_DRAFT_REPORT_FORMAT_137$/i.test(face.code) &&
    // FORMAT_138: parties stamped in bound chrome (generic stamp mis-anchors on the label row).
    !/^HBL_DRAFT_REPORT_FORMAT_138$/i.test(face.code) &&
    // FORMAT_139: parties stamped in bound chrome (generic stamp mis-anchors on the label row).
    !/^HBL_DRAFT_REPORT_FORMAT_139$/i.test(face.code) &&
    // FORMAT_140: parties stamped in bound chrome (generic stamp mis-anchors on the label row).
    !/^HBL_DRAFT_REPORT_FORMAT_140$/i.test(face.code) &&
    // FORMAT_141: parties stamped in bound chrome (generic stamp mis-anchors on the label row).
    !/^HBL_DRAFT_REPORT_FORMAT_141$/i.test(face.code) &&
    // FORMAT_142: parties stamped in bound chrome (generic stamp mis-anchors on the label row).
    !/^HBL_DRAFT_REPORT_FORMAT_142$/i.test(face.code) &&
    // FORMAT_143: parties stamped in bound chrome (generic stamp mis-anchors on the label row).
    !/^HBL_DRAFT_REPORT_FORMAT_143$/i.test(face.code) &&
    // FORMAT_144: parties stamped in bound chrome (generic stamp mis-anchors on the label row).
    !/^HBL_DRAFT_REPORT_FORMAT_144$/i.test(face.code) &&
    // FORMAT_145: parties stamped in bound chrome (generic stamp mis-anchors on the label row).
    !/^HBL_DRAFT_REPORT_FORMAT_145$/i.test(face.code) &&
    // FORMAT_146: parties stamped in bound chrome (pin label is "Consigner").
    !/^HBL_DRAFT_REPORT_FORMAT_146$/i.test(face.code) &&
    // FORMAT_147: parties stamped in bound chrome (generic stamp mis-anchors on the label row).
    !/^HBL_DRAFT_REPORT_FORMAT_147$/i.test(face.code) &&
    // FORMAT_148: parties stamped in bound chrome (generic stamp mis-anchors on the label row).
    !/^HBL_DRAFT_REPORT_FORMAT_148$/i.test(face.code) &&
    // FORMAT_149: parties stamped in bound chrome (generic stamp mis-anchors on the label row).
    !/^HBL_DRAFT_REPORT_FORMAT_149$/i.test(face.code) &&
    // Magic / Format-10 / Format-14 / Format-23: sparse pin-anchor chrome owns
    // parties + B/L (generic Shipper band double-paints and collapses typography).
    !/^FG_HBL_MAGICLOGISYS$/i.test(face.code) &&
    !/^FG_HBL_FORMAT_10$/i.test(face.code) &&
    !/^FG_HBL_FORMAT_14$/i.test(face.code) &&
    !/^HBL_DRAFT_REPORT_FORMAT_23$/i.test(face.code)
  ) {
    // FORMAT_26 / 29 / 36 / 53 / 55 / 56 / 59 pins use "Consignor" / "Consignor / Shipper" (not bare Shipper).
    if (
      /^HBL_DRAFT_REPORT_FORMAT_26$/i.test(face.code) ||
      /^HBL_DRAFT_REPORT_FORMAT_29$/i.test(face.code) ||
      /^HBL_DRAFT_REPORT_FORMAT_36$/i.test(face.code) ||
      /^HBL_DRAFT_REPORT_FORMAT_53$/i.test(face.code) ||
      /^HBL_DRAFT_REPORT_FORMAT_55$/i.test(face.code) ||
      /^HBL_DRAFT_REPORT_FORMAT_56$/i.test(face.code) ||
      /^HBL_DRAFT_REPORT_FORMAT_59$/i.test(face.code) ||
      /^HBL_DRAFT_REPORT_FORMAT_61$/i.test(face.code) ||
      /^HBL_DRAFT_REPORT_FORMAT_65$/i.test(face.code) ||
      /^HBL_DRAFT_REPORT_FORMAT_67$/i.test(face.code) ||
      /^HBL_DRAFT_REPORT_FORMAT_69$/i.test(face.code) ||
      /^HBL_DRAFT_REPORT_FORMAT_77$/i.test(face.code) ||
      /^HBL_DRAFT_REPORT_FORMAT_83$/i.test(face.code) ||
      /^HBL_DRAFT_REPORT_FORMAT_89$/i.test(face.code) ||
      /^HBL_DRAFT_REPORT_FORMAT_90$/i.test(face.code) ||
      /^HBL_DRAFT_REPORT_FORMAT_95$/i.test(face.code) ||
      /^HBL_DRAFT_REPORT_FORMAT_101$/i.test(face.code) ||
      /^HBL_DRAFT_REPORT_FORMAT_102$/i.test(face.code) ||
      /^HBL_DRAFT_REPORT_FORMAT_116$/i.test(face.code)
    ) {
      stampHblPartyBlock(page, fonts, facePage, face, 'Consignor', data.shipperLines, frame);
    } else {
      stampHblPartyBlock(page, fonts, facePage, face, 'Shipper', data.shipperLines, frame);
    }
    stampHblPartyBlock(page, fonts, facePage, face, 'Consignee', data.consigneeLines, frame);
    stampHblPartyBlock(page, fonts, facePage, face, 'Notify', data.notifyLines, frame);
    // FORMAT_25 / 26 / 27 / 36 / 40 / 41 / 42 / 43 / 44 stamp BL in dedicated bound-chrome helpers
    // (fieldSlots mis-anchored or label+value share one pin run).
    const blAnchor =
      /^HBL_DRAFT_REPORT_FORMAT_(2[567]|36|40|41|42|43|44)$/i.test(face.code)
        ? undefined
        : facePage.texts.find(
            (run) =>
              /^[A-Z0-9]{6,}$/i.test(String(run[0] || '').trim()) &&
              (run[1] || 0) > face.widthPt * 0.55 &&
              (run[2] || 0) > face.heightPt * 0.9,
          );
    if (values.hblNo && blAnchor) {
      const size = blAnchor[3] || 9;
      wipeTextSlot(
        page,
        {
          x: blAnchor[1],
          y: blAnchor[2],
          width: Math.min(200, values.hblNo.length * size * 0.55 + 8),
          height: size + 2,
          size,
        },
        textRotateDeg,
        1,
        frame,
      );
      drawSafeText(
        page,
        fonts,
        values.hblNo.slice(0, 40),
        blAnchor[1],
        blAnchor[2],
        size,
        false,
        rgb(0.05, 0.05, 0.08),
        'left',
        undefined,
        textRotateDeg,
      );
    }
    // Format-6 / 29 / 25 / 26 / 27 / 36: sparse fieldSlots — stamp at pin anchors.
    stampHblDraftFormat6BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat29BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat25BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat26BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat27BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat36BoundChrome(page, fonts, facePage, face, data, values, frame);
  }
  // Magic / Format-10 / Format-14 / Format-23: pin-anchor chrome owns parties + B/L + cargo
  // (must run even when generic Shipper/Consignee band is skipped).
  // Format-16 / 20: routing + container + cargo only (parties stay generic).
  if (isHblFace && data.entityBound) {
    stampFgHblMagiclogisysBoundChrome(page, fonts, facePage, face, data, values, frame);
    stampFgHblFormat14BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampFgHblFormat16BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampFgHblFormat20BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat23BoundChrome(page, fonts, facePage, face, data, values, frame);
  }
  // Format-1: signature issuer chrome runs unbound (catalogue branding); cargo
  // swaps stay entityBound-gated inside the stamp.
  if (isHblFace) {
    stampFgHblFormat1BoundChrome(page, fonts, facePage, face, data, values, frame);
  }
  // HKG: DRAFT (+ bound live stamps) — must run unbound so catalogue preview
  // keeps the pin DRAFT mark after branding wipes.
  if (isHblFace) {
    stampFgHblHkgBoundChrome(page, fonts, facePage, face, data, values, frame);
  }
  // FORMAT_40: DRAFT restamp + MTD wipe unbound; BL value when entityBound.
  if (isHblFace) {
    stampHblDraftFormat40BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat40LegalClause(page, fonts, face, frame);
  }
  // FORMAT_41: DRAFT + Delivery Agent label unbound; BL value when entityBound.
  if (isHblFace) {
    stampHblDraftFormat41BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat41LegalClause(page, fonts, face, frame);
  }
  // FORMAT_42: DRAFT + Delivery Agent label unbound; BL value when entityBound.
  if (isHblFace) {
    stampHblDraftFormat42BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat42LegalClause(page, fonts, face, frame);
  }
  // FORMAT_43: DRAFT + Delivery Agent label unbound; BL value when entityBound.
  if (isHblFace) {
    stampHblDraftFormat43BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat43LegalClause(page, fonts, face, frame);
  }
  // FORMAT_44: DRAFT + Agent at Destination label unbound; BL value when entityBound.
  if (isHblFace) {
    stampHblDraftFormat44BoundChrome(page, fonts, facePage, face, data, values, frame);
  }
  // FORMAT_45: For Delivery / NON NEGOTIABLE unbound; BL + carrier when entityBound.
  if (isHblFace) {
    stampHblDraftFormat45BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat45LegalClause(page, fonts, face, frame);
  }
  // FORMAT_46: BL chip / Delivery Agent unbound; legal clause restamped.
  if (isHblFace) {
    stampHblDraftFormat46BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat46LegalClause(page, fonts, face, frame);
  }
  // FORMAT_47: MTD / Delivery Agent unbound; mid-right legal restamped.
  if (isHblFace) {
    stampHblDraftFormat47BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat47LegalClause(page, fonts, face, frame);
  }
  // FORMAT_48: DRAFT / Delivery Agent unbound; RECEIVED + tariff + bottom legal restamped.
  if (isHblFace) {
    stampHblDraftFormat48BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat48LegalClause(page, fonts, face, frame);
  }
  // FORMAT_49: For Delivery / For and on behalf of unbound; disclaimer restamped wrapped.
  if (isHblFace) {
    stampHblDraftFormat49BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat49LegalClause(page, fonts, face, frame);
  }
  // FORMAT_50: Destination Agent unbound; fine-print legal restamped wrapped.
  if (isHblFace) {
    stampHblDraftFormat50BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat50LegalClause(page, fonts, face, frame);
  }
  // FORMAT_51: MTD / Delivery Agent unbound; mid-right Received legal restamped.
  if (isHblFace) {
    stampHblDraftFormat51BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat51LegalClause(page, fonts, face, frame);
  }
  // FORMAT_52: DRAFT / Destination Agent unbound; Taken-in-charge legal restamped.
  if (isHblFace) {
    stampHblDraftFormat52BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat52LegalClause(page, fonts, face, frame);
  }
  // FORMAT_53: For Delivery Apply to unbound; BL/Ref when entityBound.
  if (isHblFace) {
    stampHblDraftFormat53BoundChrome(page, fonts, facePage, face, data, values, frame);
  }
  // FORMAT_54: For Delivery Please apply to unbound; Jurisdiction legal restamped; BL/Ref when entityBound.
  if (isHblFace) {
    stampHblDraftFormat54BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat54LegalClause(page, fonts, face, frame);
  }
  // FORMAT_55: For Delivery Apply to unbound; BL/Ref when entityBound.
  if (isHblFace) {
    stampHblDraftFormat55BoundChrome(page, fonts, facePage, face, data, values, frame);
  }
  // FORMAT_56: DRAFT / Delivery Agent unbound; RECEIVED + Singapore law + WITNESS restamped; BL/Ref when bound.
  if (isHblFace) {
    stampHblDraftFormat56BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat56LegalClause(page, fonts, face, frame);
  }
  // FORMAT_59: DRAFT / Delivery Agent unbound; Taken-in-charge legal restamped; BL/Ref when bound.
  if (isHblFace) {
    stampHblDraftFormat59BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat59LegalClause(page, fonts, face, frame);
  }
  // FORMAT_60: DRAFT / Delivery Agent unbound; RECEIVED legal restamped; BL/Ref when bound.
  if (isHblFace) {
    stampHblDraftFormat60BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat60LegalClause(page, fonts, face, frame);
  }
  // FORMAT_61: DRAFT / Delivery Agent unbound; LAW clause restamped; BL/Ref when bound.
  if (isHblFace) {
    stampHblDraftFormat61BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat61LegalClause(page, fonts, face, frame);
  }
  // FORMAT_63: DRAFT / NON-NEGOTIABLE / Delivery apply-to unbound; NAFL legal restamped; BL when bound.
  if (isHblFace) {
    stampHblDraftFormat63BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat63LegalClause(page, fonts, face, frame);
  }
  // FORMAT_64: DRAFT + Delivery Agent label unbound; Received legal restamped; BL when bound.
  if (isHblFace) {
    stampHblDraftFormat64BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat64LegalClause(page, fonts, face, frame);
  }
  // FORMAT_65: DRAFT + Delivery Agent unbound; Taken/MTD legal restamped; HBL when bound.
  if (isHblFace) {
    stampHblDraftFormat65BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat65LegalClause(page, fonts, face, frame);
  }
  // FORMAT_66: DRAFT + Delivery Agent + AS AGENT unbound; Received legal; BL/Ref when bound.
  if (isHblFace) {
    stampHblDraftFormat66BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat66LegalClause(page, fonts, face, frame);
  }
  // FORMAT_67: DRAFT + Delivery Agent unbound; Taken/MTD legal; MTD/Ref + routing when bound.
  if (isHblFace) {
    stampHblDraftFormat67BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat67LegalClause(page, fonts, face, frame);
  }
  // FORMAT_69: DRAFT + NOT NEGOTIABLE + Delivery Agent unbound; BL + routing when bound.
  if (isHblFace) {
    stampHblDraftFormat69BoundChrome(page, fonts, facePage, face, data, values, frame);
  }
  // FORMAT_70: BL Status DRAFT + Delivery Agent unbound; Taken legal; BL/Ref + routing when bound.
  if (isHblFace) {
    stampHblDraftFormat70BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat70LegalClause(page, fonts, face, frame);
  }
  // FORMAT_72: FOR DELIVERY unbound; RECEIVED legal; BOOKING/BL + routing when bound.
  if (isHblFace) {
    stampHblDraftFormat72BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat72LegalClause(page, fonts, face, frame);
  }
  // FORMAT_75: DESTINATION AGENT unbound; RECEIVED legal; BL/Ref + routing when bound.
  if (isHblFace) {
    stampHblDraftFormat75BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat75LegalClause(page, fonts, face, frame);
  }
  // FORMAT_77: Delivery Agent unbound; Taken legal; MTD/BOOKING + routing when bound.
  if (isHblFace) {
    stampHblDraftFormat77BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat77LegalClause(page, fonts, face, frame);
  }
  // FORMAT_83: Delivery Agent unbound; Taken legal; MTD/Ref + routing + cargo when bound.
  if (isHblFace) {
    stampHblDraftFormat83BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat83LegalClause(page, fonts, face, frame);
  }
  // FORMAT_84: DESTINATION AGENT unbound; fine-print legal; BL/Ref + routing + cargo when bound.
  if (isHblFace) {
    stampHblDraftFormat84BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat84LegalClause(page, fonts, face, frame);
  }
  // FORMAT_85: FOR DELIVERY unbound; RECEIVED legal; Doc/BL/Ref + routing + cargo when bound.
  if (isHblFace) {
    stampHblDraftFormat85BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat85LegalClause(page, fonts, face, frame);
  }
  // FORMAT_86: Party to contact unbound; Received legal; BL + routing + cargo when bound.
  if (isHblFace) {
    stampHblDraftFormat86BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat86LegalClause(page, fonts, face, frame);
  }
  // FORMAT_87: Delivery Agent unbound; In-witness legal; Doc/BL + routing + cargo when bound.
  if (isHblFace) {
    stampHblDraftFormat87BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat87LegalClause(page, fonts, face, frame);
  }
  // FORMAT_88: Party to contact unbound; bottom-left legal; Booking/BL + routing + cargo when bound.
  if (isHblFace) {
    stampHblDraftFormat88BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat88LegalClause(page, fonts, face, frame);
  }
  // FORMAT_89: To Obtain Delivery unbound; Taken legal; MTD + routing + cargo when bound.
  if (isHblFace) {
    stampHblDraftFormat89BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat89LegalClause(page, fonts, face, frame);
  }
  // FORMAT_90: Delivery Agent unbound; Taken legal; MTD/Ref + routing + cargo when bound.
  if (isHblFace) {
    stampHblDraftFormat90BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat90LegalClause(page, fonts, face, frame);
  }
  // FORMAT_92: FOR DELIVERY unbound; RECEIVED legal; Booking/BL + routing + cargo when bound.
  if (isHblFace) {
    stampHblDraftFormat92BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat92LegalClause(page, fonts, face, frame);
  }
  // FORMAT_95: Delivery Agent unbound; Taken legal; BL/Ref + routing + cargo when bound.
  if (isHblFace) {
    stampHblDraftFormat95BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat95LegalClause(page, fonts, face, frame);
  }
  // FORMAT_96: For delivery unbound; Dispute legal; BL + routing + cargo when bound.
  if (isHblFace) {
    stampHblDraftFormat96BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat96LegalClause(page, fonts, face, frame);
  }
  // FORMAT_97: Agents unbound; RECEIVED/LAW legal; BL + routing + cargo when bound.
  // Issue footer restamped after legal (LAW spill wipe used to cut Place/Signed/By).
  if (isHblFace) {
    stampHblDraftFormat97BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat97LegalClause(
      page,
      fonts,
      face,
      frame,
      values.dateOfIssue ||
        values.issueDate ||
        data.printedDate ||
        values.printedDate ||
        null,
    );
  }
  // FORMAT_99: Delivery Agent unbound; Jurisdiction legal; BL + routing + cargo when bound.
  if (isHblFace) {
    stampHblDraftFormat99BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat99LegalClause(page, fonts, face, frame);
  }
  // FORMAT_100: DESTINATION AGENT unbound; accepting legal; BL + routing + cargo when bound.
  if (isHblFace) {
    stampHblDraftFormat100BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat100LegalClause(page, fonts, face, frame);
  }
  // FORMAT_120: DESTINATION AGENT unbound; accepting/export legal; BL + routing + cargo when bound.
  if (isHblFace) {
    stampHblDraftFormat120BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat120LegalClause(page, fonts, face, frame);
  }
  // FORMAT_128: Delivery Agent label + "{org} AS AGENT FOR THE CARRIER" (no For/By);
  // BL/Booking wipe + parties + routing + cargo + container row when bound (legal stays pin glyphs).
  if (isHblFace) {
    stampHblDraftFormat128BoundChrome(page, fonts, facePage, face, data, values, frame);
  }
  // FORMAT_129: "By" label always; B/L wipe + parties + routing + cargo + freight + "By {org}"
  // when bound; both legal paragraphs restamped clipped per column. Agent at Destination
  // stays EMPTY (pin value cell is empty) — org lives under the logo only.
  if (isHblFace) {
    stampHblDraftFormat129BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat129LegalClause(page, fonts, face, frame);
  }
  // FORMAT_101: logo + FOR signature; Taken legal; MTD/Ref + routing + cargo when bound.
  if (isHblFace) {
    stampHblDraftFormat101BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat101LegalClause(page, fonts, face, frame);
  }
  // FORMAT_102: Delivery Agent unbound; Taken legal; MTD/Ref + routing + cargo when bound.
  if (isHblFace) {
    stampHblDraftFormat102BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat102LegalClause(page, fonts, face, frame);
  }
  // FORMAT_107: logo only; Received/LAW legal; BL + routing + cargo when bound.
  if (isHblFace) {
    stampHblDraftFormat107BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat107LegalClause(page, fonts, face, frame);
  }
  // FORMAT_109: FORWARDING AGENT unbound; CGTP/Received legal; BL + routing + cargo when bound.
  if (isHblFace) {
    stampHblDraftFormat109BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat109LegalClause(page, fonts, face, frame);
  }
  // FORMAT_114: Delivery Agent unbound; BL + routing + cargo when bound (no long legal).
  if (isHblFace) {
    stampHblDraftFormat114BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat114LegalClause(page, fonts, face, frame);
  }
  // FORMAT_116: Delivery Agent unbound; Taken legal; MTD/Ref + routing + cargo when bound.
  if (isHblFace) {
    stampHblDraftFormat116BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat116LegalClause(page, fonts, face, frame);
  }
  // FORMAT_117: Delivery Agent unbound; Received/In Witness legal; House Bill + routing + cargo when bound.
  if (isHblFace) {
    stampHblDraftFormat117BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat117LegalClause(page, fonts, face, frame);
  }
  // FORMAT_118: under-logo letterhead; Taken legal; MTD/Ref + parties + routing + cargo when bound.
  if (isHblFace) {
    stampHblDraftFormat118BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat118LegalClause(page, fonts, face, frame);
  }
  // FORMAT_122: logo + AGENT DETAILS; Received legal; BL/Originals + parties + routing + cargo when bound.
  if (isHblFace) {
    stampHblDraftFormat122BoundChrome(page, fonts, facePage, face, data, values, frame);
    stampHblDraftFormat122LegalClause(page, fonts, face, frame);
  }
  // FORMAT_127: under-logo letterhead; MTD/Ref + parties + routing + cargo when bound
  // (legal stays in form underlay raster).
  if (isHblFace) {
    stampHblDraftFormat127BoundChrome(page, fonts, facePage, face, data, values, frame);
  }
  // FORMAT_130: pin demo cells wiped; MTD/Ref + parties + routing + cargo + freight
  // + originals when bound (labels/grid stay in the form underlay raster).
  if (isHblFace) {
    stampHblDraftFormat130BoundChrome(page, fonts, facePage, face, data, values, frame);
  }
  // FORMAT_132: pin demo cells wiped; MTD/Ref + parties + routing + cargo + freight
  // + originals when bound (labels/grid stay in the form underlay raster).
  if (isHblFace) {
    stampHblDraftFormat132BoundChrome(page, fonts, facePage, face, data, values, frame);
  }
  // FORMAT_134: pin demo cells dropped in the face loop; B/L cell wipe + parties + routing
  // + vessel + cargo + payable + originals + issue place + "By" org when bound (To Obtain
  // Delivery Contact stays EMPTY — org lives under the logo only; RECEIVED legal stays).
  if (isHblFace) {
    stampHblDraftFormat134BoundChrome(page, fonts, facePage, face, data, values, frame);
  }
  // FORMAT_135: pin demo cells dropped in the face loop; B/L cell wipe + parties + routing
  // + vessel/voy + cargo + container row + originals + place/date when bound (Delivery
  // Agent stays EMPTY — org lives under the logo only; Received legal stays).
  if (isHblFace) {
    stampHblDraftFormat135BoundChrome(page, fonts, facePage, face, data, values, frame);
  }
  // FORMAT_136: pin demo cells dropped in the face loop; MTD/Ref + parties + routing + cargo
  // + freight/originals + Registration restamp when bound (Delivery Agent stays EMPTY; legal
  // stays). Page 2 (outer box only) is skipped inside the module.
  if (isHblFace) {
    stampHblDraftFormat136BoundChrome(page, fonts, facePage, face, data, values, frame);
  }
  // FORMAT_137: pin demo cells dropped in the face loop; B/L + Booking wipe, parties, origin,
  // routing, cargo + container lines + freight terms, originals and issue place/date when bound
  // (FOR DELIVERY org lives in the branding slots; BY org in signatureBy; legals stay).
  if (isHblFace) {
    stampHblDraftFormat137BoundChrome(page, fonts, facePage, face, data, values, frame);
  }
  // FORMAT_138: pin demo cells dropped in the face loop; BL + parties + routing + cargo + consol +
  // TYPE + terms + Delivery Agent org + acceptance/delivery places when bound (AGENTE DESPACHANTE
  // / DATOS DEL TRANPORTISTA stay EMPTY; org letterhead under the logo lives in branding slots).
  if (isHblFace) {
    stampHblDraftFormat138BoundChrome(page, fonts, facePage, face, data, values, frame);
  }
  // FORMAT_139: pin demo cells dropped in the face loop; BL/MTD + Ref + parties + routing + cargo +
  // freight row when bound; FMC Reg No. label restamped blank (MTO / null dropped). To Obtain
  // Delivery Contact stays EMPTY; "For {org}" lives in signatureBy.
  if (isHblFace) {
    stampHblDraftFormat139BoundChrome(page, fonts, facePage, face, data, values, frame);
  }
  // FORMAT_140: pin demo cells dropped in the face loop; BL + parties + routing + cargo + totals +
  // org under "By :" when bound. Notify + Agent at Destination stay EMPTY (never invent an agent).
  if (isHblFace) {
    stampHblDraftFormat140BoundChrome(page, fonts, facePage, face, data, values, frame);
  }
  // FORMAT_141: pin demo cells dropped in the face loop; BL + parties + routing + cargo + totals +
  // For / By org when bound. Notify + Agent at Destination stay EMPTY (never invent an agent).
  if (isHblFace) {
    stampHblDraftFormat141BoundChrome(page, fonts, facePage, face, data, values, frame);
  }
  // FORMAT_142: pin demo cells dropped in the face loop; BL + Ref + parties + routing + cargo +
  // freight/originals/issue + SOB when bound. Letterhead lives under the logo in branding slots;
  // "For {org}" in signatureBy; MTO row (Fresa identity) dropped; Printed By never stamped.
  if (isHblFace) {
    stampHblDraftFormat142BoundChrome(page, fonts, facePage, face, data, values, frame);
  }
  // FORMAT_143: pin demo cells dropped in the face loop; BL + parties + routing + cargo + totals +
  // delivery-agent org + org under "For and on behalf of" when bound. Letterhead lives under the
  // logo in branding slots; Printed By never stamped.
  if (isHblFace) {
    stampHblDraftFormat143BoundChrome(page, fonts, facePage, face, data, values, frame);
  }
  // FORMAT_144: pin demo cells dropped in the face loop; BL + parties + routing + cargo + delivery
  // agent + Signed As Carrier {org} when bound. Logo-only mid-right (no under-logo letterhead);
  // Printed By never stamped. Page 2 is an empty stub.
  if (isHblFace) {
    stampHblDraftFormat144BoundChrome(page, fonts, facePage, face, data, values, frame);
  }
  // FORMAT_145: pin demo cells dropped; BL + parties + routing + cargo + AGENT DETAILS org when
  // bound. Logo-only mid-right; By: stays blank (no org); Printed By never stamped.
  if (isHblFace) {
    stampHblDraftFormat145BoundChrome(page, fonts, facePage, face, data, values, frame);
  }
  // FORMAT_146 FIATA FBL: pin demo dropped; BL + parties + routing + cargo + mid-right agent when
  // bound. Logo-only top-right; bottom delivery apply-to stays empty; Printed By never stamped.
  if (isHblFace) {
    stampHblDraftFormat146BoundChrome(page, fonts, facePage, face, data, values, frame);
  }
  // FORMAT_147 OCEAN BILL OF LADING: pin demo dropped; booking/BL + parties + routing + cargo +
  // PARTY TO CONTACT org when bound. Logo-only mid-right; Printed By never stamped. Page-2 annex
  // is stamped in the page loop (drawFacePage returns early for pageIndex > 0).
  if (isHblFace) {
    stampHblDraftFormat147BoundChrome(page, fonts, facePage, face, data, values, frame, 0);
  }
  // FORMAT_148 Combined Transport: pin demo dropped; BL + parties + routing + cargo + Agent at
  // Destination org + By org when bound. Letterhead under logo in branding slots; Printed By
  // never stamped.
  if (isHblFace) {
    stampHblDraftFormat148BoundChrome(page, fonts, facePage, face, data, values, frame);
  }
  // FORMAT_149 Multimodal: pin demo dropped; BL + parties + routing + cargo + Destination Agent
  // + For {org} when bound. Logo-only mid-right; Printed By never stamped. Page 2 empty stub.
  if (isHblFace) {
    stampHblDraftFormat149BoundChrome(page, fonts, facePage, face, data, values, frame);
  }
  // Sparse HBL / FG_HBL faces (no dedicated routing chrome): label-relative POR/POL/POD/cargo.
  if (isHblFace && data.entityBound && facePage) {
    stampHblLabeledRoutingCargo(page, fonts, facePage, face, data, values, frame);
  }

  // Invoice portrait: stamp Bill To / Shipper / Consignee / Invoice No at sample
  // value anchors (fieldSlots often sit on the label, not the value cell).
  const isInvoiceFace =
    /^INVOICE_REPORT_FORMAT_|^PURCHASE_INVOICE_REPORT_FORMAT_|^PROFORMA_INVOICE_|^LEFTOVER_INVOICE_|^LEFTOVER_PROFORMA_INVOICE_/i.test(
      face.code,
    ) || isRpmInvoiceMeasuredCode(face.code);
  if (isInvoiceFace && (data.entityBound || invoiceHasOrgChrome(data))) {
    prepareInvoicePartyMetaShift(page, fonts, facePage, face, data);
    stampInvoiceFormat2RotatedMeta(page, fonts, facePage, face, data, frame);
    // Prefer hard line breaks so wrapTextToWidth keeps address rows (pin Bill To).
    const billTo =
      (data.billToLines || []).filter(Boolean).join('\n') ||
      (data.consigneeLines || []).filter(Boolean).join('\n');
    // Shipper: live lines, else letterhead org name + address (Format-5 pin is
    // one row above Job No — compact single line when falling back to header).
    const shipper = invoiceShipperStampText(data, face.code);
    if (billTo) {
      stampInvoiceLabeledValue(page, fonts, facePage, face, 'Bill\\s*To', billTo, frame);
      stampInvoiceLabeledValue(page, fonts, facePage, face, 'To(?:\\s*:)?$', billTo, frame);
      // Format-8 bilingual face uses Customer (not Bill To) — left value @103.
      // Format-14/15/17 "CUSTOMER ID" and Format-18 "Customer Ref." must not match
      // bare Customer (would stamp into the meta/reference grid).
      if (
        !/^INVOICE_REPORT_FORMAT_14_INVOICE$|^INVOICE_REPORT_FORMAT_15_INVOICE_FCY$|^INVOICE_REPORT_FORMAT_17_INVOICE_JASPER$|^INVOICE_REPORT_FORMAT_18_LAND_FREIGHT_TRANSPORTATION_INVOICE$|^FG_INVOICE_FORMAT(?:1_RPM_REF_443|2_FCY_RPM_REF_490|3_FCY_RPM_REF_1012|3_RPM_REF_478|4_FCY_RPM_REF_1433|8_RPM_REF_1011|9_RPM_REF_1055)$/i.test(
          face.code,
        )
      ) {
        stampInvoiceLabeledValue(page, fonts, facePage, face, 'Customer', billTo, frame);
      }
      // Format-10 Standard Invoice / Purchase Format-2: Client (not Bill To).
      // Purchase-2 pin Client is a single meta-grid row @720.7 — never stack
      // address lines into HBL/MBL.
      const clientStamp = /^PURCHASE_INVOICE_REPORT_FORMAT_2$/i.test(face.code)
        ? billTo.split(/\n/)[0]?.trim() || billTo
        : billTo;
      stampInvoiceLabeledValue(page, fonts, facePage, face, 'Client', clientStamp, frame);
      // Format-19 Vietnam: "Kính Gủi (messrs)" party line.
      if (/^INVOICE_REPORT_FORMAT_19_DEBIT_NOTE_VIETNAM$/i.test(face.code)) {
        stampInvoiceFormat19Messrs(page, fonts, face, data);
      }
      // Format-7: pin "Bill T"+"o" never matches Bill\s*To — dedicated party block.
      stampInvoiceFormat7PartyBlock(page, fonts, face, data);
    }
    // Format-9 USA numbered "22.Shipper/Bill To" — Bill To wins when present,
    // else live shipper/org (never leave pin FRESA DEMO in the cell).
    if (billTo || shipper) {
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        '\\d+\\.?\\s*Shipper/Bill\\s*To',
        billTo || shipper,
        frame,
      );
    }
    // Org-as-shipper fallback is for bound invoices missing shipperLines
    // (Format-5). Letterhead-only catalogue must not stamp org into Shipper
    // (Format-2 /Rotate 90 was painting a second "Zoyan Logistics" outside the strip).
    if (
      shipper &&
      (data.entityBound ||
        (data.shipperLines || []).some((line) => String(line || '').trim()))
    ) {
      // Never rematch Format-9 "22.Shipper/Bill To" (Bill To wins there).
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'Shipper(?!\\s*(?:/|NAME))',
        shipper,
        frame,
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'SHIPPER\\s*NAME',
        shipper,
        frame,
      );
    }
    const consignee = (data.consigneeLines || []).filter(Boolean).join('\n');
    stampInvoiceLabeledValue(page, fonts, facePage, face, 'Consignee', consignee, frame);
    // Format-9: "25.Consignee / Notify".
    if (consignee) {
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        '\\d+\\.?\\s*Consignee\\s*/\\s*Notify',
        consignee,
        frame,
      );
    }
    // Proforma Format-1: Notify1 column (pin sample 4G).
    const notify = (data.notifyLines || []).filter(Boolean).join('\n');
    if (
      notify &&
      /^PROFORMA_INVOICE_REPORT_FORMAT_1_PROFORMA_INVOICE_ALL_CHARGES$|^PROFORMA_INVOICE_ALL_CHARGES_REPORT_FORMAT$/i.test(
        face.code,
      )
    ) {
      stampInvoiceLabeledValue(page, fonts, facePage, face, 'Notify\\d*', notify, frame);
    }
    if (data.entityBound) {
      const invoiceDocNo = invoiceTitleDocNumber(data);
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'Invoice\\s*No\\.?',
        invoiceDocNo,
        frame,
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'INV\\s*No\\.?',
        invoiceDocNo,
        frame,
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'Invoice\\s*#',
        invoiceDocNo,
        frame,
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'INVOICE#',
        invoiceDocNo,
        frame,
      );
      stampInvoiceCombinedInvNo(page, fonts, facePage, face, invoiceDocNo, frame);
      // Format-18 "Invoice Number" / Format-19 "Invoice ref no."
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'Invoice\\s*Number',
        invoiceDocNo,
        frame,
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'Invoice\\s*ref\\s*no\\.?',
        invoiceDocNo,
        frame,
      );
      // Format-9 numbered "1.Invoice No."
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        '\\d+\\.?\\s*Invoice\\s*No\\.?',
        invoiceDocNo,
        frame,
      );
      // Purchase Invoice faces.
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'Purchase\\s*Invoice\\s*No',
        invoiceDocNo,
        frame,
      );
      if (billTo) {
        stampInvoiceLabeledValue(
          page,
          fonts,
          facePage,
          face,
          'Vendor',
          billTo,
          frame,
        );
      }
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'Job\\s*No',
        data.jobNumber,
        frame,
      );
      // Charge-column header "Total Amount" is not the grand-total row (Format-9 / 84).
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'Total\\s*Amount\\s*:',
        invoiceLiveChargeTotal(data),
        frame,
      );
      // Format-14/15/17 meta grid uses "JOB NUMBER" (not Job No).
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'Job\\s*Number',
        data.jobNumber,
        frame,
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'Job\\s*Date',
        data.invoiceDate,
        frame,
        { clearWhenEmpty: true },
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'Master\\s*Number',
        data.mblNo || data.mawbNo,
        frame,
        { clearWhenEmpty: true },
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'Notify\\s*Name',
        (data.notifyLines || []).filter(Boolean).join('\n') || undefined,
        frame,
        { clearWhenEmpty: true },
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'JOB\\s*:?$',
        data.jobNumber,
        frame,
      );
      if (!/^INVOICE_REPORT_FORMAT_(4|5|8)_/i.test(face.code)) {
        stampInvoiceLabeledValue(
          page,
          fonts,
          facePage,
          face,
          'HBL',
          data.hblNo,
          frame,
        );
      }
      // Live meta grid — only stamp when the value is present (never invent).
      stampInvoiceLabeledValue(page, fonts, facePage, face, 'Due\\s*Date', data.dueDate, frame, {
        clearWhenEmpty: true,
      });
      // Header / meta date slots (Invoice Date, bare Date) — live record only.
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'Invoice\\s*Date',
        data.invoiceDate,
        frame,
        { clearWhenEmpty: true },
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'INV\\s*Date',
        data.invoiceDate,
        frame,
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        '\\d+\\.?\\s*Invoice\\s*Date',
        data.invoiceDate,
        frame,
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'Date\\s*of\\s*Invoice',
        data.invoiceDate,
        frame,
      );
      // Bare "Date" / "Date :" header slot (not Due Date / Date of Invoice).
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        '^Date(?:\\s*:)?$',
        data.invoiceDate,
        frame,
        { clearWhenEmpty: true },
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'Shipment\\s*No',
        data.shipmentNumber || data.bookingNo || data.jobNumber,
        frame,
      );
      // Format-14/15/17 goods band — stamp live commodity (pin STC wiped via leftover).
      if (data.commodity || data.nature) {
        stampInvoiceLabeledValue(
          page,
          fonts,
          facePage,
          face,
          'GOODS\\s*DESCRIPTION',
          data.commodity || data.nature,
          frame,
        );
      }
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'Place of Receipt',
        data.placeOfReceipt || data.pol,
        frame,
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'Port of Loading',
        data.portOfLoading || data.pol,
        frame,
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'Port of Discharge',
        data.portOfDischarge || data.pod,
        frame,
      );
      // Proforma / compact grids use bare POL / POD.
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'POL\\b',
        data.portOfLoading || data.pol,
        frame,
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'POD\\b',
        data.portOfDischarge || data.pod,
        frame,
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'Place of Delivery',
        data.placeOfDelivery || data.pod,
        frame,
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'Origin',
        data.placeOfReceipt || data.portOfLoading || data.departure,
        frame,
        { clearWhenEmpty: true },
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'Place of Origin',
        data.placeOfReceipt || data.portOfLoading || data.departure,
        frame,
        { clearWhenEmpty: true },
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'Destination',
        data.placeOfDelivery || data.pod || data.destination,
        frame,
        { clearWhenEmpty: true },
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'Number of Packs',
        data.pieces,
        frame,
        { clearWhenEmpty: true },
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'Weight in Kgs',
        data.grossWeight,
        frame,
        { clearWhenEmpty: true },
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'Volume in CBM',
        data.measurement,
        frame,
        { clearWhenEmpty: true },
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'House\\s*No',
        data.hblNo || data.hawbNo,
        frame,
        { clearWhenEmpty: true },
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'Paymet\\s*Due\\s*Date|Payment\\s*Due\\s*Date',
        data.dueDate,
        frame,
        { clearWhenEmpty: true },
      );
      stampInvoiceFormat4CargoMeta(page, fonts, face, data);
      // Format-9 "15.Final Destination".
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'Final\\s*Destination',
        data.placeOfDelivery || data.pod,
        frame,
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'Vessel(?:\\s*/\\s*Voyage)?',
        data.vesselFlight,
        frame,
      );
      // Format-4 pin label is "Vsl / Voyage", which the Vessel matcher misses.
      if (/^INVOICE_REPORT_FORMAT_4_/i.test(face.code)) {
        stampInvoiceLabeledValue(
          page,
          fonts,
          facePage,
          face,
          'Vsl\\s*/\\s*Voyage',
          data.vesselFlight,
          frame,
          { clearWhenEmpty: true },
        );
      }
      // Format-3 pin may split "V" + "essel / Flight Name".
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        '(?:Vessel|essel)\\s*/\\s*Flight',
        data.vesselFlight,
        frame,
      );
      // Format-9 "20.Origin Vessel Name" — vessel only (not voyage/carrier tail).
      {
        const vesselOnly = String(data.vesselFlight || '')
          .split(/\s*\/\s*/)[0]
          ?.trim();
        stampInvoiceLabeledValue(
          page,
          fonts,
          facePage,
          face,
          'Origin\\s*Vessel',
          vesselOnly || data.vesselFlight,
          frame,
        );
      }
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'Voyage',
        data.voyageNo ||
          String(data.vesselFlight || '')
            .split(/\s*\/\s*/)
            .slice(1, 2)[0]
            ?.trim(),
        frame,
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'Booking\\s*No',
        data.bookingNo || data.shipmentNumber,
        frame,
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'BL\\s*No',
        data.referenceNo || data.mawbNo,
        frame,
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'HBL\\s*No',
        data.hblNo || data.hawbNo,
        frame,
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'File\\s*No',
        data.jobNumber,
        frame,
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'Carrier\\s*Name',
        data.carrier,
        frame,
      );
      stampInvoiceLabeledValue(page, fonts, facePage, face, 'ETD', data.etd, frame);
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'ETD\\s*Origin',
        data.etd,
        frame,
      );
      stampInvoiceLabeledValue(page, fonts, facePage, face, 'ETA', data.eta, frame);
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'ETA\\s*Discharge',
        data.eta,
        frame,
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'ETA\\s*Final',
        data.eta,
        frame,
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'Terms\\s*of\\s*Freight',
        data.freightTermsNote,
        frame,
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'Currency',
        data.currencyCode || data.currency,
        frame,
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'INCO\\s*Terms?',
        data.incoterm,
        frame,
        { clearWhenEmpty: true },
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'MBL(?:\\s*/\\s*MAWB)?',
        data.mblNo || data.mawbNo || data.referenceNo,
        frame,
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'HBL(?:\\s*/\\s*HAWB)?(?:\\s*No\\.?)?',
        data.hblNo || data.hawbNo,
        frame,
      );
      stampInvoiceLabeledValue(page, fonts, facePage, face, 'MAWB', data.mawbNo, frame);
      stampInvoiceLabeledValue(page, fonts, facePage, face, 'HAWB', data.hawbNo, frame);
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'Reference\\s*No',
        data.referenceNo,
        frame,
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'BOE\\s*No',
        data.boeNo,
        frame,
        { clearWhenEmpty: true },
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'IGM\\s*No',
        data.igmNo,
        frame,
        { clearWhenEmpty: true },
      );
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        '(?:Narration|Remarks)',
        data.remarks,
        frame,
        { clearWhenEmpty: true },
      );
      // Format-9 "26.Tracking Information & Remarks" + "29.Description of Packages".
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        '\\d+\\.?\\s*Tracking',
        data.remarks,
        frame,
        { clearWhenEmpty: true },
      );
      {
        const packagesDesc = [
          data.commodity,
          data.containerNo
            ? data.containerNo
                .split(/[,;|/]+/)
                .map((part) => part.trim())
                .filter(Boolean)
                .join('\n')
            : '',
          [data.pieces, data.grossWeight, data.measurement]
            .filter(Boolean)
            .join(' · '),
        ]
          .filter(Boolean)
          .join('\n');
        stampInvoiceLabeledValue(
          page,
          fonts,
          facePage,
          face,
          '\\d+\\.?\\s*Description\\s*of\\s*Packages',
          packagesDesc || undefined,
          frame,
          { clearWhenEmpty: true },
        );
      }
      if (data.entityBound) {
        const cargoBand = resolveInvoiceMeasuredCargoBand(facePage);
        const chargeBand = resolveInvoiceMeasuredChargeBand(facePage, face);
        const containerCount = String(data.containerNo || '')
          .split(/[,;|/]+/)
          .map((part) => part.replace(/^SEAL\s*NO\.?\s*:?\s*/i, '').trim())
          .filter((part) => part && !/^SEAL\b/i.test(part)).length;
        if (
          cargoBand &&
          chargeBand &&
          cargoBand.headerY > chargeBand.headerY + 8 &&
          containerCount > 1
        ) {
          const leadingNeed = Math.max(cargoBand.size + 0.8, 8.2);
          const extraCargo = (containerCount - 1) * leadingNeed;
          const valueY =
            cargoBand.valueY != null && cargoBand.valueY < cargoBand.headerY - 4
              ? cargoBand.valueY
              : cargoBand.headerY - 12;
          const neededBottom = valueY - extraCargo - cargoBand.size - 3;
          const chargeTop = invoiceChargeHeaderBandYs(facePage, chargeBand.headerY).top;
          if (neededBottom < chargeTop + 2) {
            const cargoShift = Math.min(
              chargeTop + 2 - neededBottom,
              extraCargo + 16,
            );
            shiftInvoicePinFooter(
              page,
              fonts,
              facePage,
              face,
              'y',
              chargeTop,
              cargoShift,
            );
          }
        }
      }
      stampInvoiceMeasuredCharges(page, fonts, facePage, face, data, frame);
      stampInvoiceBoundDocTitle(page, fonts, facePage, face, data, frame);
      stampInvoiceMeasuredCargo(page, fonts, facePage, face, data, frame);
      if (data.entityBound && isInvoiceFace) {
        stampInvoiceLabeledValue(page, fonts, facePage, face, 'Pieces', data.pieces, frame, {
          clearWhenEmpty: true,
        });
        stampInvoiceLabeledValue(page, fonts, facePage, face, 'Gross\\s*weight', data.grossWeight, frame, {
          clearWhenEmpty: true,
        });
        stampInvoiceLabeledValue(
          page,
          fonts,
          facePage,
          face,
          'Chargeable\\s*unit',
          data.chargeableWeight,
          frame,
          { clearWhenEmpty: true },
        );
      }
      if (data.entityBound) {
        const chargeBand = resolveInvoiceMeasuredChargeBand(facePage, face);
        const cargoBand = resolveInvoiceMeasuredCargoBand(facePage);
        if (chargeBand) {
          // Remarks/Terms shifts must not move the charge header. Only a
          // cargo-above-charges expand (Format-11) shifts that header.
          const chargeHeaderShift =
            cargoBand && cargoBand.headerY > chargeBand.headerY + 8
              ? invoiceFooterShiftAmount(page, 'y')
              : invoiceChargeBlockShiftAmount(page);
          restoreInvoiceChargeHeaderChrome(
            page,
            fonts,
            facePage,
            face,
            chargeBand,
            chargeHeaderShift,
          );
        }
      }
      // Format-10 Client is stamped with billTo above (org chrome / bound).
      // Format-9 Payable to = org (pin FRESA issuer).
      const payableTo = officialCompanyName(data.companyName);
      if (payableTo && payableTo !== 'Company') {
        stampInvoiceLabeledValue(
          page,
          fonts,
          facePage,
          face,
          '\\d+\\.?\\s*Payable\\s*to',
          payableTo,
          frame,
        );
      }
      stampInvoiceBankDemoClear(page, fonts, facePage, face, data);
      if (/^INVOICE_REPORT_FORMAT_5_/i.test(face.code)) {
        const narrDrop = invoiceMetaShiftAt(page, 612);
        wipeBox(
          page,
          { x: 300, y: 612 - narrDrop, width: 270, height: 12 },
          0.6,
          frame,
        );
      }
      restoreInvoiceFormat8MetaLabels(page, fonts, facePage, face, data);
      restoreInvoiceWireHeading(page, fonts, facePage, face, data);
      finishInvoiceBoundLayout(page, fonts, facePage, face, data, frame);
      stampInvoiceFormat3BankLeft(page, fonts, face, data);
      stampInvoiceFormat21BankLeft(page, fonts, face, data);
      stampInvoiceFormat4BankLeft(page, fonts, face, data);
      stampInvoiceFormat7BankLeft(page, fonts, face, data);
      stampInvoiceFormat8BankLeft(page, fonts, face, data);
      // Bank left wipes can clip payment lines. One footer restamp follows the bank block.
      restampInvoiceShiftedFooterLines(page, fonts, facePage, face, data);
      restoreInvoiceWireHeading(page, fonts, facePage, face, data);
      cleanupInvoiceFinalPass(page, fonts, facePage, face, data, frame);
      if (/^INVOICE_REPORT_FORMAT_4_/i.test(face.code)) {
        stampInvoiceFormat4CargoMeta(page, fonts, face, data);
      }
      polishInvoiceBoundFaces(page, fonts, face, data);
      stampInvoiceFormat9BankLeft(page, fonts, face, data);
      stampInvoiceFormat10BankLeft(page, fonts, face, data);
      stampInvoiceFormat11BankLeft(page, fonts, face, data);
      stampInvoiceFormat12BankLeft(page, fonts, face, data);
      stampInvoiceFormat12PartyBlock(page, fonts, face, data);
      stampInvoiceFormat16BankLeft(page, fonts, face, data);
      stampInvoiceFormat14PartyBlock(page, fonts, face, data);
      stampInvoiceFormat14Terms(page, fonts, face, data);
      finalizeInvoiceBoundSectionFace(page, fonts, face, data, frame);
    }
    // Face extract caps Telex at 120 glyphs — always restamp pin string for Format-9/11/16.
    stampInvoiceFormat9TelexTerms(page, fonts, face);
    stampInvoiceFormat11TelexTerms(page, fonts, face);
    stampInvoiceFormat16TelexTerms(page, fonts, face);
    finishInvoiceFormat12Preprinted(page, fonts, face, data);
    finishOfficialInvoiceRepairPass(page, fonts, face, data);
    finishInvoiceTableBorderPass(page, fonts, facePage, face, data);
  }
  // Catalogue unbound without org chrome: still wrap explicit fixture parties.
  if (isInvoiceFace && !data.entityBound && !invoiceHasOrgChrome(data)) {
    const previewBill =
      (data.billToLines || []).filter(Boolean).join('\n') ||
      (data.consigneeLines || []).filter(Boolean).join('\n');
    if (previewBill) {
      stampInvoiceLabeledValue(page, fonts, facePage, face, 'Bill\\s*To', previewBill, frame);
    }
    if ((data.consigneeLines || []).filter(Boolean).length) {
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'Consignee',
        (data.consigneeLines || []).filter(Boolean).join('\n'),
        frame,
      );
    }
    if ((data.shipperLines || []).filter(Boolean).length) {
      stampInvoiceLabeledValue(
        page,
        fonts,
        facePage,
        face,
        'Shipper',
        (data.shipperLines || []).filter(Boolean).join('\n'),
        frame,
      );
    }
  }

  // Format-2 /Rotate 90: fieldSlots stay mediaBox-misaligned — binding above is enough.
  if (skipRotatedFieldSlots) return;

  for (const field of face.fieldSlots) {
    // HBL parties / hblNo handled above via sample anchors when entity-bound.
    // Format-1 hawbNo slot sits on the title band — stamped in format-1 chrome.
    if (
      isHblFace &&
      (field.key === 'shipper' ||
        field.key === 'consignee' ||
        field.key === 'notify' ||
        field.key === 'hblNo' ||
        // Format-25: referenceNo fieldSlot sits on EXPORT REFERENCES — booking
        // is stamped in bound chrome at the pin Booking value baseline.
        // Format-36: referenceNo shares the "Shipment Reference No :" run —
        // stamped in bound chrome with the label.
        ((/^HBL_DRAFT_REPORT_FORMAT_25$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_36$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_51$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_52$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_53$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_54$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_55$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_56$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_59$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_60$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_61$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_66$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_67$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_70$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_72$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_75$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_77$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_83$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_84$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_85$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_86$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_87$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_88$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_89$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_90$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_92$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_95$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_96$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_97$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_99$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_100$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_101$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_102$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_107$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_109$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_116$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_117$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_118$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_120$/i.test(face.code) ||
          /^HBL_DRAFT_REPORT_FORMAT_122$/i.test(face.code)) &&
          field.key === 'referenceNo') ||
        // Format-96: hblNo stamped in bound chrome at B/L Number value cell.
        (/^HBL_DRAFT_REPORT_FORMAT_96$/i.test(face.code) && field.key === 'hblNo') ||
        // Format-97: hblNo stamped in bound chrome at Bill/Lading Number value cell.
        (/^HBL_DRAFT_REPORT_FORMAT_97$/i.test(face.code) && field.key === 'hblNo') ||
        // Format-99: hblNo stamped in bound chrome at BL No. value cell.
        (/^HBL_DRAFT_REPORT_FORMAT_99$/i.test(face.code) && field.key === 'hblNo') ||
        // Format-100: hblNo stamped in bound chrome at BILL OF LADING NUMBER value cell.
        (/^HBL_DRAFT_REPORT_FORMAT_100$/i.test(face.code) && field.key === 'hblNo') ||
        // Format-100: jobNumber stamped as BOOKING NUMBER in bound chrome.
        (/^HBL_DRAFT_REPORT_FORMAT_100$/i.test(face.code) && field.key === 'jobNumber') ||
        // Format-120: hblNo stamped in bound chrome at Bill of Lading Number + bottom B/L NO.
        (/^HBL_DRAFT_REPORT_FORMAT_120$/i.test(face.code) && field.key === 'hblNo') ||
        // Format-120: jobNumber stamped as Booking No. in bound chrome.
        (/^HBL_DRAFT_REPORT_FORMAT_120$/i.test(face.code) && field.key === 'jobNumber') ||
        // Format-101: hblNo stamped in bound chrome at MTD Number value cell.
        (/^HBL_DRAFT_REPORT_FORMAT_101$/i.test(face.code) && field.key === 'hblNo') ||
        // Format-102: hblNo stamped in bound chrome at MTD Number value cell.
        (/^HBL_DRAFT_REPORT_FORMAT_102$/i.test(face.code) && field.key === 'hblNo') ||
        // Format-107: hblNo stamped in bound chrome at Bill/Lading Number value cell.
        (/^HBL_DRAFT_REPORT_FORMAT_107$/i.test(face.code) && field.key === 'hblNo') ||
        // Format-109: hblNo stamped in bound chrome at 5a. B/L NUMBER value cell.
        (/^HBL_DRAFT_REPORT_FORMAT_109$/i.test(face.code) && field.key === 'hblNo') ||
        // Format-114: hblNo stamped in bound chrome at B/L No value cell.
        (/^HBL_DRAFT_REPORT_FORMAT_114$/i.test(face.code) && field.key === 'hblNo') ||
        // Format-116: hblNo stamped in bound chrome at MTD Number value cell.
        (/^HBL_DRAFT_REPORT_FORMAT_116$/i.test(face.code) && field.key === 'hblNo') ||
        // Format-117: hblNo stamped in bound chrome at House Bill of Lading value cell.
        (/^HBL_DRAFT_REPORT_FORMAT_117$/i.test(face.code) && field.key === 'hblNo') ||
        // Format-118: hblNo stamped in bound chrome at MTD Number value cell.
        (/^HBL_DRAFT_REPORT_FORMAT_118$/i.test(face.code) && field.key === 'hblNo') ||
        // Format-122: hblNo stamped in bound chrome at Bill / Lading Number value cell.
        (/^HBL_DRAFT_REPORT_FORMAT_122$/i.test(face.code) && field.key === 'hblNo') ||
        // Format-127: hblNo / referenceNo stamped in bound chrome at MTD / Shipment Ref.
        (/^HBL_DRAFT_REPORT_FORMAT_127$/i.test(face.code) && field.key === 'hblNo') ||
        (/^HBL_DRAFT_REPORT_FORMAT_127$/i.test(face.code) && field.key === 'referenceNo') ||
        // Format-130: hblNo / referenceNo stamped in bound chrome at MTD/BL No. / Shipment Ref.
        (/^HBL_DRAFT_REPORT_FORMAT_130$/i.test(face.code) && field.key === 'hblNo') ||
        (/^HBL_DRAFT_REPORT_FORMAT_130$/i.test(face.code) && field.key === 'referenceNo') ||
        // Format-132: hblNo / referenceNo stamped in bound chrome at MTD/BL No. / Shipment Ref.
        (/^HBL_DRAFT_REPORT_FORMAT_132$/i.test(face.code) && field.key === 'hblNo') ||
        (/^HBL_DRAFT_REPORT_FORMAT_132$/i.test(face.code) && field.key === 'referenceNo') ||
        // Format-136: referenceNo fieldSlot sits on the label row — stamped in bound chrome.
        (/^HBL_DRAFT_REPORT_FORMAT_136$/i.test(face.code) && field.key === 'referenceNo') ||
        // Format-139: referenceNo fieldSlot sits on the label row — stamped in bound chrome.
        (/^HBL_DRAFT_REPORT_FORMAT_139$/i.test(face.code) && field.key === 'referenceNo') ||
        // Format-140: fieldSlots (shipper / consignee / notify / hblNo) sit on label rows — all
        // values are stamped in bound chrome.
        (/^HBL_DRAFT_REPORT_FORMAT_140$/i.test(face.code) &&
          ['referenceNo', 'shipper', 'consignee', 'notify', 'hblNo'].includes(field.key)) ||
        // Format-141: fieldSlots (hblNo sits on the TITLE band @333,812.8; shipper / consignee /
        // notify sit on label rows) — all values are stamped in bound chrome.
        (/^HBL_DRAFT_REPORT_FORMAT_141$/i.test(face.code) &&
          ['referenceNo', 'shipper', 'consignee', 'notify', 'hblNo'].includes(field.key)) ||
        // Format-142: fieldSlots (hblNo sits on the TITLE band @162,809.2; shipper / consignee /
        // notify / referenceNo sit on label rows) — all values are stamped in bound chrome.
        (/^HBL_DRAFT_REPORT_FORMAT_142$/i.test(face.code) &&
          ['referenceNo', 'shipper', 'consignee', 'notify', 'hblNo'].includes(field.key)) ||
        // Format-143: fieldSlots (hblNo @92,72.6 sits on the RECEIVED legal; shipper / consignee /
        // notify sit on label rows) — all values are stamped in bound chrome.
        (/^HBL_DRAFT_REPORT_FORMAT_143$/i.test(face.code) &&
          ['referenceNo', 'shipper', 'consignee', 'notify', 'hblNo'].includes(field.key)) ||
        // Format-144: fieldSlots (hblNo sits on the BILL OF LADING title @312.5,803.9; shipper /
        // consignee / notify sit on label rows) — all values are stamped in bound chrome.
        (/^HBL_DRAFT_REPORT_FORMAT_144$/i.test(face.code) &&
          ['referenceNo', 'shipper', 'consignee', 'notify', 'hblNo'].includes(field.key)) ||
        // Format-145: fieldSlots (shipper / consignee / notify / hblNo) sit on label rows —
        // all values are stamped in bound chrome.
        (/^HBL_DRAFT_REPORT_FORMAT_145$/i.test(face.code) &&
          ['referenceNo', 'shipper', 'consignee', 'notify', 'hblNo'].includes(field.key)) ||
        // Format-146: fieldSlots sit on label rows — values stamped in bound chrome.
        (/^HBL_DRAFT_REPORT_FORMAT_146$/i.test(face.code) &&
          ['referenceNo', 'shipper', 'consignee', 'notify', 'hblNo'].includes(field.key)) ||
        // Format-147: fieldSlots sit on label rows — values stamped in bound chrome.
        (/^HBL_DRAFT_REPORT_FORMAT_147$/i.test(face.code) &&
          ['referenceNo', 'shipper', 'consignee', 'notify', 'hblNo'].includes(field.key)) ||
        // Format-148: fieldSlots sit on label rows — values stamped in bound chrome.
        (/^HBL_DRAFT_REPORT_FORMAT_148$/i.test(face.code) &&
          ['referenceNo', 'shipper', 'consignee', 'notify', 'hblNo'].includes(field.key)) ||
        // Format-149: fieldSlots sit on label/title rows — values stamped in bound chrome.
        (/^HBL_DRAFT_REPORT_FORMAT_149$/i.test(face.code) &&
          ['referenceNo', 'shipper', 'consignee', 'notify', 'hblNo'].includes(field.key)) ||
        // Format-137: referenceNo fieldSlot sits on the EXPORT REFERENCES label row — Booking No.
        // is stamped in bound chrome at the pin Booking value cell.
        (/^HBL_DRAFT_REPORT_FORMAT_137$/i.test(face.code) && field.key === 'referenceNo') ||
        (/^FG_HBL_FORMAT_1$/i.test(face.code) && field.key === 'hawbNo') ||
        // Format-6 / 29: jobNumber stamped in bound chrome at the Job No. value cell.
        (/^HBL_DRAFT_REPORT_FORMAT_6$/i.test(face.code) && field.key === 'jobNumber') ||
        (/^HBL_DRAFT_REPORT_FORMAT_29$/i.test(face.code) && field.key === 'jobNumber'))
    ) {
      continue;
    }
    // HAWB multi-line parties / nature stamped above.
    if (
      isHawbFace &&
      (field.key === 'shipper' ||
        field.key === 'consignee' ||
        field.key === 'notify' ||
        field.key === 'nature')
    ) {
      continue;
    }
    // Invoice meta/parties are stamped at label-adjacent anchors above. Skipping
    // only a few keys left Format-3 mawbNo/hblNo fieldSlots to wipe AFTER those
    // stamps — white boxes clipped the bottom half of Consignee/Shipment/Job rows.
    if (isInvoiceFace && (data.entityBound || invoiceHasOrgChrome(data))) {
      continue;
    }
    // HAWB: one stamp per key (first slot) except multi-line parties handled above.
    if (isHawbFace && field.key === 'companyName') {
      const first = face.fieldSlots.find((s) => s.key === 'companyName');
      if (first && (first.x !== field.x || first.y !== field.y)) continue;
    }
    if (
      isHawbFace &&
      !['shipper', 'consignee', 'notify', 'nature', 'prepaidMark'].includes(field.key)
    ) {
      const first = face.fieldSlots.find((s) => s.key === field.key);
      if (first && (first.x !== field.x || first.y !== field.y)) continue;
    }
    // Skip stray handling stamps in the cargo table (keep left CTN-under-pieces slot).
    if (
      isHawbFace &&
      field.key === 'handling' &&
      field.y < face.heightPt * 0.45 &&
      field.x > 80
    ) {
      continue;
    }
    // Misclassified "cargo" slot lands in the kg column on Draft-1 — nature already stamped.
    if (isHawbFace && field.key === 'cargo') continue;
    // Draft: handling/CTN under pieces owned by dense chrome (Draft-2 keeps fieldSlots).
    if (
      isHawbFace &&
      field.key === 'handling' &&
      /^HAWB_DRAFT_REPORT_FORMAT$/i.test(face.code)
    ) {
      continue;
    }
    // Bare Draft dense chrome owns prepaid / by-carrier / to / executed place / bottom MAWB.
    if (
      /^HAWB_DRAFT_REPORT_FORMAT$/i.test(face.code) &&
      (field.key === 'prepaidMark' ||
        field.key === 'byCarrier' ||
        field.key === 'toCode' ||
        field.key === 'executedAt' ||
        field.key === 'mawbNo')
    ) {
      continue;
    }
    // Draft-1: mis-keyed `carrier` slot lands in the Consignee band (@~658) — skip.
    if (
      /^HAWB_DRAFT_REPORT_FORMAT_1$/i.test(face.code) &&
      field.key === 'carrier' &&
      field.y > 640 &&
      field.y < 690 &&
      field.x < 80
    ) {
      continue;
    }
    // Draft-1 chrome restamps full AS ARRANGED in the rate column.
    if (
      /^HAWB_DRAFT_REPORT_FORMAT_1$/i.test(face.code) &&
      (field.key === 'total' || field.key === 'rateCharge') &&
      /AS ARRANGED/i.test(String(values[field.key] || ''))
    ) {
      continue;
    }
    // Draft-2: still skip under-pieces handling that dense chrome restamps as K/S only.
    if (
      isHawbFace &&
      field.key === 'handling' &&
      /^HAWB_DRAFT_REPORT_FORMAT_2$/i.test(face.code) &&
      field.y < 390 &&
      field.x < 40
    ) {
      continue;
    }
    // toCode stays when destination is a city name (pin: DXB + DUBAI INTERNATIONAL…).
    // Only skip when destination itself is already a bare 3-letter code.
    if (
      isHawbFace &&
      field.key === 'toCode' &&
      values.destination &&
      /^[A-Z]{3}$/i.test(String(values.destination).trim())
    ) {
      continue;
    }
    // Draft-1 / Draft-2 HAWB NO owned by chrome stampers (avoid dual paint).
    if (
      (/HAWB_DRAFT_REPORT_FORMAT_1$/i.test(face.code) ||
        /HAWB_DRAFT_REPORT_FORMAT_2$/i.test(face.code)) &&
      field.key === 'hawbNo'
    ) {
      continue;
    }
    // Job numbers belong in jobNumber slots only — never as HAWB/MAWB face text.
    if (
      isHawbFace &&
      (field.key === 'hawbNo' || field.key === 'mawbNo') &&
      /^JB/i.test(String(values[field.key] || '').trim())
    ) {
      continue;
    }
    const value = values[field.key];
    if (!value || isFresaIdentityText(value)) continue;
    const size = field.size || 8;
    const colMax = isHawbFace ? hawbFieldSlotMaxWidth(field.key, field.x, face.widthPt) : 220;
    const lines = value.split(/\n/).map((l) => l.trim()).filter(Boolean);
    lines.slice(0, 3).forEach((line, lineIndex) => {
      const y = field.y - lineIndex * (size * 1.15);
      const advance = Math.min(
        colMax,
        Math.max(40, line.length * size * 0.55 + 10),
      );
      // HAWB: keep wipe under the value baseline — size+5 was eating cell labels
      // above (Declared Value / Airport of Destination / Agent Name).
      wipeTextSlot(
        page,
        {
          x: Math.max(0, field.x - 1),
          y: isHawbFace ? y - 0.5 : y - 1,
          width: advance,
          height: isHawbFace ? Math.max(size, 7) : size + 2,
          size,
        },
        textRotateDeg,
        1,
        frame,
      );
      drawSafeText(
        page,
        fonts,
        line.slice(0, isHawbFace ? 100 : 80),
        field.x,
        y,
        size,
        false,
        rgb(0.05, 0.05, 0.08),
        'left',
        colMax,
        textRotateDeg,
      );
    });
  }

  // Draft-1 pin: top-right inverted HAWB NO badge + Issued-by company under title
  // (on every copy face — Fresa 9-page set is identical).
  if (/HAWB_DRAFT_REPORT_FORMAT_1$/i.test(face.code)) {
    stampHawbDraft1Chrome(page, fonts, face, data, textRotateDeg, frame);
  }
  // Draft / Draft-2: fill agent / Issued-by / cargo marks the fieldSlots miss.
  if (
    /^HAWB_DRAFT_REPORT_FORMAT$/i.test(face.code) ||
    /^HAWB_DRAFT_REPORT_FORMAT_2$/i.test(face.code)
  ) {
    stampHawbDraftDenseChrome(page, fonts, face, data, textRotateDeg, frame);
  }
}

/** Fresa Draft-1 chrome missing from fieldSlots: black HAWB badge + title company. */
function stampHawbDraft1Chrome(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  textRotateDeg: number,
  frame: PageFrame | null,
): void {
  const hawb = String(data.hawbNo || '').trim();
  const mawb = String(data.mawbNo || '').trim();
  const hawbLabel = hawb
    ? /^HAWB NO\./i.test(hawb)
      ? hawb
      : `HAWB NO. ${hawb}`
    : '';
  const mawbLabel = mawb
    ? /^MAWB NO\./i.test(mawb)
      ? mawb
      : `MAWB NO. ${mawb}`
    : '';

  if (hawbLabel) {
    // Pin: black inverted badge @ ~415.9,799. Shrink font before truncating serial.
    // Pin barcode ends ~574; keep badge clear of the right outer (max ~158pt).
    let size = 11;
    const x = 415.9;
    const y = 799;
    const padX = 4;
    const maxW = 158;
    let badge = hawbLabel;
    while (
      size > 6.5 &&
      fonts.latinBold.widthOfTextAtSize(badge, size) > maxW - padX * 2
    ) {
      size -= 0.25;
    }
    while (badge.length > 12 && fonts.latinBold.widthOfTextAtSize(badge, size) > maxW - padX * 2) {
      badge = badge.slice(0, -1);
    }
    if (badge.length < hawbLabel.length) badge = `${badge.slice(0, -1)}…`;
    const w = Math.min(maxW, fonts.latinBold.widthOfTextAtSize(badge, size) + padX * 2);
    const h = size + 6;
    wipeTextSlot(page, { x, y: y - 2, width: w, height: h, size }, textRotateDeg, 1, frame);
    page.drawRectangle({
      x,
      y: y - 2,
      width: w,
      height: h,
      color: rgb(0, 0, 0),
    });
    drawSafeText(
      page,
      fonts,
      badge,
      x + padX,
      y,
      size,
      true,
      rgb(1, 1, 1),
      'left',
      maxW - padX * 2,
      textRotateDeg,
    );
  }

  const company = officialCompanyName(data.companyName);
  if (company && !isFresaIdentityText(company)) {
    // Pin company @282,744.8 — stop before logo box @432,754 (85×41).
    const size = 11;
    const x = 282;
    const y = 744.8;
    const maxW = 140;
    let name = company;
    while (name.length > 4 && fonts.latinBold.widthOfTextAtSize(name, size) > maxW) {
      name = name.slice(0, -1);
    }
    if (name.length < company.length) {
      const space = name.lastIndexOf(' ');
      if (space > Math.floor(name.length * 0.4)) name = name.slice(0, space).trimEnd();
      else name = `${name.slice(0, -1)}…`;
    }
    wipeTextSlot(
      page,
      { x, y: y - 1, width: maxW + 4, height: size + 4, size },
      textRotateDeg,
      1,
      frame,
    );
    drawSafeText(page, fonts, name, x, y, size, true, rgb(0.05, 0.05, 0.08), 'left', maxW, textRotateDeg);
  }

  // Pin job block: MAWB NO. / HAWB NO. under JOB NO. (285,667.6 / 285,656.6).
  if (mawbLabel) {
    drawSafeText(page, fonts, mawbLabel, 285, 667.6, 9, false, rgb(0.05, 0.05, 0.08), 'left', undefined, textRotateDeg);
  }
  if (hawbLabel) {
    drawSafeText(page, fonts, hawbLabel, 285, 656.6, 9, false, rgb(0.05, 0.05, 0.08), 'left', undefined, textRotateDeg);
  }

  // Second PP mark (WT/VAL PPD) — pin has PP @ 316.8 and 353.8.
  if (String(data.prepaidMark || '').trim()) {
    drawSafeText(page, fonts, 'PP', 316.8, 509.3, 10, true, rgb(0.05, 0.05, 0.08), 'left', undefined, textRotateDeg);
  }

  // Pin cargo kg column "K" @ 149,383.7
  if (data.pieces || data.grossWeight) {
    drawSafeText(page, fonts, 'K', 149, 383.7, 9, false, rgb(0.05, 0.05, 0.08), 'left', undefined, textRotateDeg);
  }

  // Pin Weight Charge + Total Prepaid + Rate/Charge "AS ARRANGED".
  const arranged = /AS ARRANGED/i.test(`${data.total || ''} ${data.rateCharge || ''}`);
  if (arranged) {
    wipeTextSlot(page, { x: 275, y: 380, width: 70, height: 12, size: 8 }, textRotateDeg, 1, frame);
    drawSafeText(page, fonts, 'AS ARRANGED', 281.5, 383.7, 8, false, rgb(0.05, 0.05, 0.08), 'left', 70, textRotateDeg);
    drawSafeText(page, fonts, 'AS ARRANGED', 46.9, 203.4, 8, false, rgb(0.05, 0.05, 0.08), 'left', undefined, textRotateDeg);
    drawSafeText(page, fonts, 'AS ARRANGED', 44.4, 60.4, 8, false, rgb(0.05, 0.05, 0.08), 'left', undefined, textRotateDeg);
  }

  // Under-pieces CTN marks (pin CTN - 1-20 @26,364.5).
  const handling = String(data.handling || '').trim();
  const ctn = handling.match(/CTN\s*-?\s*([\d\-–]+)/i);
  if (ctn) {
    wipeTextSlot(page, { x: 22, y: 360, width: 90, height: 12, size: 8 }, textRotateDeg, 1, frame);
    drawSafeText(
      page,
      fonts,
      `CTN - ${ctn[1]}`.slice(0, 22),
      26,
      364.5,
      8,
      false,
      rgb(0.05, 0.05, 0.08),
      'left',
      90,
      textRotateDeg,
    );
  }

  // Footer HAWB badge text — pin size 11 @ 392,29.9
  if (hawbLabel) {
    drawSafeText(page, fonts, hawbLabel, 392, 29.9, 11, true, rgb(0.05, 0.05, 0.08), 'left', undefined, textRotateDeg);
  }

  // Value/chrome wipes nick section rules — restore internal grid only (no outer).
  strokeHawbDraftSectionGrid(page, face);
}

/** True when value looks like an IATA AWB serial (not a job number like JB…). */
function isHawbAwbSerial(value: string): boolean {
  const trimmed = String(value || '').trim();
  if (!trimmed) return false;
  if (/^JB/i.test(trimmed) || /\bJOB\b/i.test(trimmed)) return false;
  if (/^HAWB\s*NO/i.test(trimmed) || /^MAWB\s*NO/i.test(trimmed)) {
    return isHawbAwbSerial(trimmed.replace(/^(HAWB|MAWB)\s*NO\.?\s*/i, ''));
  }
  const digits = trimmed.replace(/\D/g, '');
  return digits.length >= 8;
}

/**
 * Draft / Draft-2 chrome the promote pass left thin: top AWB strip, Issued-by
 * carrier, agent name, kg/rate-class marks, CTN under pieces, charge zeros.
 * Always wipe pin sample ink before stamping so live values never stack.
 */
function stampHawbDraftDenseChrome(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  textRotateDeg: number,
  frame: PageFrame | null,
): void {
  const isDraft2 = /FORMAT_2$/i.test(face.code);
  const mawbRaw = String(data.mawbNo || '')
    .replace(/^MAWB\s*NO\.?\s*/i, '')
    .trim();
  const hawbRaw = String(data.hawbNo || '')
    .replace(/^HAWB\s*NO\.?\s*/i, '')
    .trim();
  const company = officialCompanyName(data.companyName);
  const carrier = String(data.carrier || '').trim();
  const wipe = (x: number, y: number, width: number, height: number, size = 8) => {
    wipeTextSlot(page, { x, y, width, height, size }, textRotateDeg, 1, frame);
  };

  const awbSource = isHawbAwbSerial(mawbRaw)
    ? mawbRaw
    : isHawbAwbSerial(hawbRaw)
      ? hawbRaw
      : '';

  // Top AWB strip (Draft pin: left pipe form + right copy). Never use job numbers.
  if (!isDraft2) {
    wipe(12, 826, 220, 14, 11);
    wipe(500, 826, 90, 14, 11);
    if (awbSource) {
      const digits = awbSource.replace(/\D/g, '');
      // Pin uses origin airport (MAA), not destination (DXB). Prefer HAWB
      // "MAA/DXB/…" prefix, then IATA from departure (CHENNAI / AEAUH→AUH).
      const hawbOrigin = String(hawbRaw || '').match(/^([A-Za-z]{3})\//);
      const departure = String(data.departure || '').trim();
      const parenDep = departure.match(/\(([A-Z]{3})\)/i)?.[1];
      const unlocode = departure.match(/^([A-Z]{2})([A-Z]{3})$/i);
      const bareIata = departure.match(/\b([A-Z]{3})\b/i)?.[1];
      const airport = (
        hawbOrigin?.[1] ||
        parenDep ||
        (unlocode ? unlocode[2] : '') ||
        (bareIata && bareIata.length === 3 ? bareIata : '') ||
        'XXX'
      )
        .replace(/[^A-Za-z]/g, '')
        .slice(0, 3)
        .toUpperCase() || 'XXX';
      const left =
        digits.length >= 11
          ? `${digits.slice(0, 3)}|${airport}|${digits.slice(3)}`
          : awbSource.replace(/-/g, '|');
      const right = digits.length >= 11 ? `${digits.slice(0, 3)}-${digits.slice(3)}` : awbSource;
      drawSafeText(
        page,
        fonts,
        left,
        13,
        828.1,
        11,
        true,
        rgb(0.05, 0.05, 0.08),
        'left',
        210,
        textRotateDeg,
      );
      drawSafeText(
        page,
        fonts,
        right,
        513.1,
        828.1,
        11,
        true,
        rgb(0.05, 0.05, 0.08),
        'left',
        80,
        textRotateDeg,
      );
    }
  }

  // Issued by — Draft carrier @ 345,786.3; Draft-2 title company @ 353.9,772.2
  if (!isDraft2) {
    wipe(340, 784, 160, 14, 10);
    if (carrier) {
      drawSafeText(
        page,
        fonts,
        carrier.slice(0, 28),
        345,
        786.3,
        10,
        true,
        rgb(0.05, 0.05, 0.08),
        'left',
        150,
        textRotateDeg,
      );
    }
  }
  if (isDraft2 && company && !isFresaIdentityText(company)) {
    // Pin company @353.9,772.2 — stop before logo box @387,785 (81×39).
    const maxW = 130;
    let name = company;
    while (name.length > 4 && fonts.latinBold.widthOfTextAtSize(name, 12) > maxW) {
      name = name.slice(0, -1);
    }
    if (name.length < company.length) {
      const space = name.lastIndexOf(' ');
      if (space > Math.floor(name.length * 0.4)) name = name.slice(0, space).trimEnd();
      else name = `${name.slice(0, -1)}…`;
    }
    wipe(350, 768, maxW + 8, 16, 12);
    drawSafeText(
      page,
      fonts,
      name,
      353.9,
      772.2,
      12,
      true,
      rgb(0.05, 0.05, 0.08),
      'left',
      maxW,
      textRotateDeg,
    );
  }

  // Agent name under "Issuing Carrier's Agent" (both Draft + Draft-2 pin @ 13,617.5).
  // Wipe must stay below the label baseline @628.5 — a tall wipe was clipping it.
  wipe(12, 612, 220, 14, 8);
  if (company && !isFresaIdentityText(company) && company !== 'Company') {
    drawSafeText(
      page,
      fonts,
      company.slice(0, 40),
      13,
      617.5,
      8,
      false,
      rgb(0.05, 0.05, 0.08),
      'left',
      210,
      textRotateDeg,
    );
  }

  // Pin CHGS/WT/VAL/Other prepaid marks (fieldSlots only has one prepaidMark slot).
  if (!isDraft2 && String(data.prepaidMark || '').trim()) {
    wipe(345, 520, 50, 12, 7);
    wipe(382, 520, 50, 12, 7);
    drawSafeText(page, fonts, 'PP', 348.8, 524.2, 7, false, rgb(0.05, 0.05, 0.08), 'left', 16, textRotateDeg);
    drawSafeText(page, fonts, 'PP', 385.8, 524.2, 7, false, rgb(0.05, 0.05, 0.08), 'left', 16, textRotateDeg);
  }

  // By first Carrier — flight designator only (pin EK9876 @ 40,523.5).
  if (!isDraft2) {
    const flightCode =
      String(data.byCarrier || '').trim() ||
      String(data.flightDate || '').match(/[A-Z]{2}\d{2,4}/i)?.[0]?.toUpperCase() ||
      '';
    if (flightCode) {
      wipe(36, 519, 50, 12, 7);
      drawSafeText(
        page,
        fonts,
        flightCode.slice(0, 8),
        40,
        523.5,
        7,
        false,
        rgb(0.05, 0.05, 0.08),
        'left',
        48,
        textRotateDeg,
      );
    }
  }

  // to (airport) — pin DXB @ 16.8,521.9 (separate from destination city line).
  if (!isDraft2) {
    const toCode =
      String(data.toCode || '').trim() ||
      String(data.destination || '').match(/\(([A-Z]{3})\)/i)?.[1]?.toUpperCase() ||
      '';
    if (toCode && /^[A-Z0-9]{3}$/i.test(toCode)) {
      wipe(14, 518, 36, 12, 7);
      drawSafeText(
        page,
        fonts,
        toCode.toUpperCase(),
        16.8,
        521.9,
        7,
        false,
        rgb(0.05, 0.05, 0.08),
        'left',
        32,
        textRotateDeg,
      );
    }
  }

  // Executed at (Place) — pin CHENNAI @ 360.8,66.9; issuing sign @ 492.2,66.9.
  if (!isDraft2) {
    const place = String(data.executedAt || '').trim();
    if (place) {
      wipe(355, 62, 90, 12, 7);
      drawSafeText(
        page,
        fonts,
        place.slice(0, 18),
        360.8,
        66.9,
        7,
        false,
        rgb(0.05, 0.05, 0.08),
        'left',
        85,
        textRotateDeg,
      );
    }
    if (company && !isFresaIdentityText(company) && company !== 'Company') {
      wipe(488, 62, 90, 12, 7);
      drawSafeText(
        page,
        fonts,
        company.slice(0, 16),
        492.2,
        66.9,
        7,
        false,
        rgb(0.05, 0.05, 0.08),
        'left',
        85,
        textRotateDeg,
      );
    }
  }

  // Cargo marks: K + rate class S (Draft S@138; Draft-2 S@140) + charge zeros
  if (data.pieces || data.grossWeight || data.total) {
    wipe(120, 401, 30, 12, 8);
    drawSafeText(page, fonts, 'K', 124, 403.4, 8, false, rgb(0.05, 0.05, 0.08), 'left', 12, textRotateDeg);
    if (data.nature || data.pieces) {
      drawSafeText(
        page,
        fonts,
        'S',
        isDraft2 ? 140 : 138,
        403.4,
        8,
        false,
        rgb(0.05, 0.05, 0.08),
        'left',
        12,
        textRotateDeg,
      );
    }
    const zero = data.total?.trim() || '0.00';
    wipe(62, 213, 50, 12, 7);
    wipe(62, 74, 50, 12, 7);
    drawSafeText(page, fonts, zero, 64.9, 215.9, 7, false, rgb(0.05, 0.05, 0.08), 'left', 40, textRotateDeg);
    drawSafeText(page, fonts, zero, 64.9, 76.9, 7, false, rgb(0.05, 0.05, 0.08), 'left', 40, textRotateDeg);
  }

  // Handling / CTN marks — pin CTN 1-20 @12,474.4 and CTN - 1-20 @16,373.5.
  if (!isDraft2) {
    const handling = String(data.handling || '').trim();
    const ctn = handling.match(/CTN\s*-?\s*([\d\-–]+)/i);
    if (ctn) {
      const marksTop = /CTN\s*-/i.test(handling) ? `CTN ${ctn[1]}` : `CTN ${ctn[1]}`;
      const marksUnder = `CTN - ${ctn[1]}`;
      wipe(10, 470, 120, 14, 8);
      wipe(12, 370, 120, 14, 8);
      drawSafeText(
        page,
        fonts,
        marksTop.slice(0, 24),
        12,
        474.4,
        8,
        false,
        rgb(0.05, 0.05, 0.08),
        'left',
        140,
        textRotateDeg,
      );
      drawSafeText(
        page,
        fonts,
        marksUnder.slice(0, 24),
        16,
        373.5,
        8,
        false,
        rgb(0.05, 0.05, 0.08),
        'left',
        140,
        textRotateDeg,
      );
    } else if (handling && !/^FREIGHT/i.test(handling) && !/^JOB/i.test(handling)) {
      wipe(10, 470, 140, 14, 8);
      drawSafeText(
        page,
        fonts,
        handling.slice(0, 28),
        12,
        474.4,
        8,
        false,
        rgb(0.05, 0.05, 0.08),
        'left',
        140,
        textRotateDeg,
      );
    }
  }

  // Bottom MAWB — pin digit run 17623456882 @521.8,38.3 (no hyphen, full serial).
  if (!isDraft2 && awbSource) {
    const digits = awbSource.replace(/\D/g, '');
    if (digits.length >= 8) {
      wipe(515, 34, 80, 14, 10);
      drawSafeText(
        page,
        fonts,
        digits.slice(0, 11),
        521.8,
        38.3,
        10,
        true,
        rgb(0.05, 0.05, 0.08),
        'left',
        72,
        textRotateDeg,
      );
    }
  }

  // Value / agent wipes nick section rules — restore internal grid, then
  // put cell labels back on top (HAWB has no branding-slot restroke path).
  strokeHawbDraftSectionGrid(page, face);

  // Restate pin cell labels after value wipes (Arimo + wipe pad was clipping tops).
  {
    const labelInk = rgb(0.05, 0.05, 0.08);
    const relabel = (text: string, x: number, y: number, size: number, maxW: number) => {
      const band = Math.max(size * 0.85, 4);
      wipe(x, y, Math.min(maxW, text.length * size * 0.52 + 4), band, size);
      drawSafeText(page, fonts, text, x, y, size, false, labelInk, 'left', maxW, textRotateDeg);
    };
    if (isDraft2) {
      // Pin Draft-2 coords (595×845).
      relabel("Issuing Carrier's Agent Name and city", 12, 628.5, 8, 275);
      relabel('Declared Value for Carriage', 435.5, 534.5, 5, 80);
      relabel('Declared Value for Customs', 517.3, 534.5, 5, 72);
      relabel('Airport of Destination', 50.7, 511.4, 8, 145);
      relabel('Signature of Issuing Carrier or its Agent', 448.6, 53.6, 6, 140);
    } else {
      relabel("Issuing Carrier's Agent Name and city", 13, 628.5, 8, 275);
      relabel('Declared Value for Carriage', 436.5, 534.5, 5, 80);
      relabel('Declared Value for Customs', 518.3, 534.5, 5, 72);
      relabel('Airport of Destination', 51.7, 511.5, 8, 145);
    }
  }

  // Draft-2 HAWB ref beside "HAWB NO." (pin @ 458,829.9 / 458,37.9)
  if (isDraft2 && hawbRaw && !/^JB/i.test(hawbRaw)) {
    const ref = hawbRaw.slice(0, 28);
    wipe(456, 827, 120, 12, 9);
    wipe(456, 35, 120, 12, 9);
    drawSafeText(page, fonts, ref, 458, 829.9, 9, true, rgb(0.05, 0.05, 0.08), 'left', 110, textRotateDeg);
    drawSafeText(page, fonts, ref, 458, 37.9, 9, true, rgb(0.05, 0.05, 0.08), 'left', 110, textRotateDeg);
  }
}

/**
 * Re-stroke measured HAWB section rules after white wipes.
 * Never invent / re-paint a second outer page box on Draft-1/2 — the pin page
 * already has a complete outer wall; re-stroking extract coords (often ±0.5pt
 * off the embedded vectors) draws a visible double frame.
 * Bare Draft pin (10→585 / 845h) has extract gaps on the outer wall; close those
 * only for `HAWB_DRAFT_REPORT_FORMAT` after restroking internals + outers.
 */
function strokeHawbDraftSectionGrid(page: PDFPage, face: OfficialMeasuredFace): void {
  const facePage = face.pages[0];
  if (!facePage?.lines?.length) return;
  const isBareDraft = /^HAWB_DRAFT_REPORT_FORMAT$/i.test(face.code);
  // Draft-1 / Draft-2: skip perimeter walls (pin already drew them once).
  const skipOuter = !isBareDraft;
  const leftEdge = 18;
  const rightEdge = face.widthPt - 18;
  const bottomEdge = 22;
  const topEdge = face.heightPt - 28;
  for (const line of facePage.lines) {
    const [x1, y1, x2, y2, r, g, b, width] = line;
    const minX = Math.min(x1, x2);
    const maxX = Math.max(x1, x2);
    const minY = Math.min(y1, y2);
    const maxY = Math.max(y1, y2);
    if (maxX < -4 || minX > face.widthPt + 4 || maxY < -4 || minY > face.heightPt + 4) continue;
    const dx = Math.abs(x2 - x1);
    const dy = Math.abs(y2 - y1);
    if (skipOuter) {
      const midX = (x1 + x2) / 2;
      const midY = (y1 + y2) / 2;
      const tall = dy > face.heightPt * 0.7;
      const wide = dx > face.widthPt * 0.7;
      if (tall && (midX < leftEdge + 6 || midX > rightEdge - 6)) continue;
      if (wide && (midY < bottomEdge + 8 || midY > topEdge - 8)) continue;
    }
    page.drawLine({
      start: { x: x1, y: y1 },
      end: { x: x2, y: y2 },
      thickness: Math.max(0.4, Math.min(width || 0.55, 2)),
      color: ink(r, g, b),
    });
  }
  // Bare Draft only — close extract gaps. Do NOT run for Draft-1 / Draft-2.
  if (!isBareDraft) return;
  const color = ink(0, 0, 0);
  const th = 0.55;
  page.drawLine({
    start: { x: 584.5, y: 49.5 },
    end: { x: 584.5, y: 825.5 },
    thickness: th,
    color,
  });
  page.drawLine({
    start: { x: 10.5, y: 34 },
    end: { x: 10.5, y: 825.5 },
    thickness: th,
    color,
  });
  page.drawLine({
    start: { x: 10, y: 825.5 },
    end: { x: 585, y: 825.5 },
    thickness: th,
    color,
  });
  page.drawLine({
    start: { x: 10, y: 49.5 },
    end: { x: 585, y: 49.5 },
    thickness: th,
    color,
  });
}

/** Column clip widths for HAWB measured fieldSlots (keeps neighbors from colliding). */
function hawbFieldSlotMaxWidth(key: string, x: number, pageWidth: number): number {
  const pageCap = Math.max(40, pageWidth - x - 12);
  const byKey: Record<string, number> = {
    // Pin: "DUBAI INTERNATIONAL AIRPORT," / "EK9876EK9876 20-FEB-19" must not clip.
    destination: 200,
    flightDate: 170,
    byCarrier: 72,
    toCode: 36,
    insurance: 70,
    currency: 36,
    total: 72,
    rateCharge: 72,
    departure: 160,
    executedOn: 72,
    executedAt: 90,
    pieces: 36,
    grossWeight: 48,
    chargeableWeight: 48,
    declaredCarriage: 70,
    declaredCustoms: 80,
    handling: 140,
    accounting: 140,
    packagesLine: 200,
    jobNumber: 160,
    carrier: 150,
    companyName: 180,
    companyPhone: 160,
  };
  const preferred = byKey[key] ?? 200;
  return Math.min(preferred, pageCap);
}

/** Word-wrap HAWB party/nature text to a measured advance — never drop the tail. */
function wrapHawbLinesToWidth(
  fonts: FaceFonts,
  lines: string[],
  size: number,
  maxWidth: number,
): string[] {
  const out: string[] = [];
  for (const raw of lines) {
    const row = String(raw || '').trim();
    if (!row || isFresaIdentityText(row)) continue;
    let left = row;
    while (left.length) {
      if (fonts.latin.widthOfTextAtSize(left, size) <= maxWidth - 2) {
        out.push(left);
        break;
      }
      // Binary-ish cut by character, then snap to last space.
      let lo = 1;
      let hi = left.length;
      while (lo < hi) {
        const mid = Math.ceil((lo + hi) / 2);
        if (fonts.latin.widthOfTextAtSize(left.slice(0, mid), size) <= maxWidth - 2) lo = mid;
        else hi = mid - 1;
      }
      let cut = lo;
      const space = left.lastIndexOf(' ', cut);
      if (space >= Math.floor(cut * 0.4)) cut = space;
      if (cut < 1) cut = Math.max(1, lo);
      out.push(left.slice(0, cut).trimEnd());
      left = left.slice(cut).trimStart();
    }
  }
  return out;
}

/** Stamp successive HAWB party/nature lines onto measured fieldSlots (top→bottom). */
function stampHawbMultiLine(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  key: string,
  lines: string[] | undefined,
  textRotateDeg: number,
  frame: PageFrame | null,
): void {
  const rows = (lines || []).map((l) => String(l || '').trim()).filter(Boolean);
  if (!rows.length) return;
  const slots = face.fieldSlots
    .filter((s) => s.key === key)
    .sort((a, b) => b.y - a.y);
  if (!slots.length) return;
  const top = slots[0]!;
  const size = top.size || 8;
  const x = top.x;
  // Left party column must not spill into legal band (≈ x 280–295).
  // Nature stays inside the goods column and must never exit the page.
  const isParty = key === 'shipper' || key === 'consignee' || key === 'notify';
  const maxWidth = isParty
    ? Math.min(270, Math.max(80, 280 - x - 2))
    : key === 'nature'
      ? Math.min(190, Math.max(80, face.widthPt - x - 14))
      : 280;

  // Pin party cells have room below the 3 measured slots — wrap fully and fill
  // the band instead of slicing mid-address (was truncating Shipper/Consignee/Notify).
  const bandFloor =
    key === 'shipper'
      ? 708
      : key === 'consignee'
        ? 622
        : key === 'notify'
          ? 558
          : key === 'nature'
            ? Math.max(40, top.y - size * 1.15 * 4)
            : slots[slots.length - 1]!.y - 2;
  const lineStep = size * 1.15;
  const maxRows = isParty || key === 'nature'
    ? Math.max(1, Math.floor((top.y - bandFloor) / lineStep) + 1)
    : slots.length;

  const allWrapped = wrapHawbLinesToWidth(fonts, rows, size, maxWidth);
  // Draw only what fits the pin band; remainder is continued before Airway T&C.
  const wrapped = allWrapped.slice(0, maxRows);
  wrapped.forEach((draw, index) => {
    const y =
      index < slots.length
        ? slots[index]!.y
        : top.y - index * lineStep;
    if (y < bandFloor - 1) return;
    const advance = Math.min(maxWidth, Math.max(40, fonts.latin.widthOfTextAtSize(draw, size) + 6));
    wipeTextSlot(
      page,
      { x, y: y - 0.5, width: advance, height: Math.max(size, 7), size },
      textRotateDeg,
      1,
      frame,
    );
    drawSafeText(
      page,
      fonts,
      draw,
      x,
      y,
      size,
      false,
      rgb(0.05, 0.05, 0.08),
      'left',
      maxWidth,
      textRotateDeg,
    );
  });
}

type HblPartyBand = { topY: number; bottomY: number };

const HBL_PARTY_KEYS = ['shipper', 'consignee', 'notify'] as const;

/**
 * True party section headers only. Do NOT match cargo disclaimer
 * "SHIPPER'S LOAD, STOW…" — that false anchor stretched Notify's wipe band
 * through routing + Place/Date of Issue on FORMAT_20 (rpm_ref_613).
 */
function isHblPartySectionLabel(text: string): boolean {
  // Format-29 (and peers) pin "Consignor:" / "Consignee:" with a trailing colon.
  // Without stripping, the section-label regex fails, stampHblPartyBlock falls
  // through to the mis-extracted consignee fieldSlot @791.8 (title band) and the
  // live wipe erases the Consignor top rule at y=787.
  const t = String(text || '')
    .trim()
    .replace(/:\s*$/, '');
  if (!t || /^Shipper'?s?\s+Load/i.test(t)) return false;
  // FORMAT_26 uses "Consignor" for the shipper cell.
  // FORMAT_40 uses "Consignee Address" / "Notify address".
  // FORMAT_50 uses "CONSIGNEE OR ORDER" / "NOTIFY ADDRESS & PARTY".
  // FORMAT_51 uses "Shipper / Consignor".
  // FORMAT_52 / 53 / 55 / 59 use "Consignee ( or order)" / "Notify Address".
  // FORMAT_53 / 55 use "Consignor / Shipper".
  // FORMAT_56 uses "Consignor/Shipper" / "Consignee (if 'To order'…)" / "Notify Party".
  // FORMAT_59 uses "Consignor" / "Consignee (or Order)" / long "Notify Address :(…)".
  // FORMAT_66 uses numbered "1. Exporter (…)" / "2. CONSIGNEE" / "3. NOTIFY PARTY/…".
  // FORMAT_72 uses "SHIPPER/EXPORTER (…)" / "CONSIGNEE (…)" / "NOTIFY PARTY (…)".
  // FORMAT_75 uses "SHIPPER:" / "CONSIGNEE OR ORDER:" / "NOTIFY ADDRESS/PARTY:".
  // FORMAT_29 uses "Consignor:" / "Consignee:" / "Notify Party:" (trailing colon).
  // FORMAT_85 uses "(1) SHIPPER / EXPORTER" / "(2) CONSIGNEE or ORDER" / "(3) NOTIFY PARTY".
  // Trailing ":" must be allowed — without it FORMAT_29 falls through to a mis-extracted
  // consignee fieldSlot on the title band (y≈791.8) and wipes the Consignor top rule @787.
  return /^(?:\(\d+\)\s*|\d+\.\s*)?(Exporter\b.*|SHIPPER\s*\/\s*EXPORTER\b.*|SHIPPER\/EXPORTER\b.*|SHIPPER:?|Shipper(?:\s*\/\s*Consignor)?:?|Consignor(?:\s*\/\s*Shipper)?:?|CONSIGNED\s+TO\b.*|Consignee(?:\s*\([^)]*\))?:?|Consignee(?:\s+(?:Address|or\s+ORDER|OR\s+ORDER))?:?|CONSIGNEE(?:\s+or\s+ORDER|\s+OR\s+ORDER)?:?|NOTIFY\s+PARTY(?:\s*\/.*)?:?|NOTIFY ADDRESS\/PARTY:?|Notify Address(?:\s*&\s*PARTY)?(?:\s*[:\(].*)?|Notify Party:?|Notify:?)\s*$/i.test(
    t,
  );
}

/** Left-column party value bands — labels and/or measured fieldSlots (MAGIC has no Shipper label). */
function collectHblPartyBands(
  facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
): HblPartyBand[] {
  const anchors: number[] = [];
  for (const run of facePage.texts) {
    if (
      isHblPartySectionLabel(String(run[0] || '')) &&
      (run[1] || 0) < face.widthPt * 0.45
    ) {
      anchors.push(run[2] || 0);
    }
  }
  for (const slot of face.fieldSlots || []) {
    if (HBL_PARTY_KEYS.includes(slot.key as (typeof HBL_PARTY_KEYS)[number])) {
      // Mis-extracted slots on legal/footer text must not stretch the party-skip
      // band through freight (FORMAT_66 "shipper" on Received clause @192.4).
      if (slot.y < face.heightPt * 0.35) continue;
      anchors.push(slot.y);
    }
  }
  // DEMO-* sample party lines with no nearby label (MAGIC shipper cell).
  for (const run of facePage.texts) {
    if (
      (run[1] || 0) < face.widthPt * 0.48 &&
      /^(DEMO[- ]|LIVE )/i.test(String(run[0] || ''))
    ) {
      anchors.push((run[2] || 0) + 12);
    }
  }
  const tops = [...new Set(anchors.map((y) => Math.round(y * 10) / 10))].sort(
    (a, b) => b - a,
  );
  const bands: HblPartyBand[] = [];
  for (let i = 0; i < tops.length; i++) {
    const topY = tops[i] + 2;
    const next = tops[i + 1];
    // Cap depth so last party (Notify) cannot swallow routing / Place of Issue.
    const bottomY = next != null ? next + 2 : tops[i] - 72;
    bands.push({ topY, bottomY: Math.min(bottomY, tops[i] - 8) });
  }
  return bands;
}

function isInsideHblPartyBand(
  x: number,
  y: number,
  text: string,
  pageWidth: number,
  bands: HblPartyBand[],
): boolean {
  if (x >= pageWidth * 0.48) return false;
  if (
    isHblPartySectionLabel(text) ||
    /^(Shipper|Consignor|Consignee|Notify)\b/i.test(text)
  ) {
    if (!/^Shipper'?s?\s+Load/i.test(text)) return false;
  }
  // HAWB Agent band sits under Consignee; Consignee party floor (~label−95)
  // would otherwise swallow "Issuing Carrier' Agent…" / IATA / Account No.
  if (
    /Issuing\s*Carrier'?s?\s*Agent|Agent'?s?\s*IATA\s*Code|^Account\s*No\.?$/i.test(
      text,
    )
  ) {
    return false;
  }
  // Ocean HBL charges / issue grid + routing labels must never be treated as
  // party sample (FORMAT_20 Place/Date of Issue sat inside a false Notify band;
  // FORMAT_25 FREIGHT PAYABLE / PLACE AND DATE OF ISSUE share the legal floor).
  if (
    /^(?:\(?\d+\)?\s*)?(Type of Service|Place of Issue|Date of Issue|Place and Date of Issue|Place and date of issue|Number\s*&|Number of Original|No\.?\s*of\s*Original|No OF ORIGINAL|Freight Terms|Freight Payable|Freight and Charges|Freight amount|Freight payable|Shipped on Board|Pre-Carriage|Place of Receipt|Place of acceptance|Place of Delivery|FINAL DESTINATION|Vessel\s*-?\s*Voy|VESSEL\s*\/\s*VOYAGE|Vessel Name|Vessel & Voyage|Port of|PORT OF|Charges Name|Marks and|Marks &|Delivery Agent|Loaded into|Container No|PARTICULARS OF GOODS|For and behalf|For delivery of the goods|FOR DELIVERY OF GOODS|\*\*\*\s*TOTAL No)/i.test(
      text,
    )
  ) {
    return false;
  }
  return bands.some((b) => y < b.topY && y > b.bottomY);
}

function hblPartyFieldKey(labelWord: string): (typeof HBL_PARTY_KEYS)[number] | null {
  const lower = labelWord.toLowerCase();
  if (lower.startsWith('ship') || lower.startsWith('consignor')) return 'shipper';
  // "Consignee" must win over a bare "consign" prefix before Consignor.
  if (lower.startsWith('consignee') || lower.startsWith('consign ')) return 'consignee';
  if (lower.startsWith('consign')) return 'consignee';
  if (lower.startsWith('notify')) return 'notify';
  return null;
}

/** Draw live multi-line party text under a HBL label (sample glyphs already skipped). */
function stampHblPartyBlock(
  page: PDFPage,
  fonts: FaceFonts,
  facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  labelWord: string,
  lines: string[] | undefined,
  frame?: PageFrame | null,
): void {
  const live = (lines || []).map((l) => String(l || '').trim()).filter(Boolean);
  if (!live.length) return;
  const labelRe = new RegExp(`^${labelWord}`, 'i');
  let label = facePage.texts.find((run) => {
    const raw = String(run[0] || '');
    if ((run[1] || 0) >= face.widthPt * 0.45) return false;
    if (!labelRe.test(raw)) return false;
    // Prefer true section headers over "SHIPPER'S LOAD…" cargo disclaimer.
    if (/^Shipper$/i.test(labelWord) && !isHblPartySectionLabel(raw)) return false;
    // FORMAT_85 cargo body has "CONSIGNEE'S ACCOUNT" — must not win over
    // "(2) CONSIGNEE or ORDER" (bare ^Consignee matches the charge line).
    if (/^Consignee$/i.test(labelWord) && !isHblPartySectionLabel(raw)) return false;
    return true;
  });
  // Pins that title the shipper cell "Consignor" (FORMAT_59 etc.) when caller asked for Shipper.
  if (!label && /^Shipper$/i.test(labelWord)) {
    label = facePage.texts.find((run) => {
      const raw = String(run[0] || '');
      if ((run[1] || 0) >= face.widthPt * 0.45) return false;
      return /^Consignor\b/i.test(raw) && isHblPartySectionLabel(raw);
    });
  }
  // FORMAT_66 titles the shipper cell "1. Exporter (…)".
  // FORMAT_100 / 120 title the shipper cell "EXPORTER/SHIPPER".
  if (!label && /^Shipper$/i.test(labelWord)) {
    label = facePage.texts.find((run) => {
      const raw = String(run[0] || '');
      if ((run[1] || 0) >= face.widthPt * 0.45) return false;
      return (
        (/^(?:\d+\.\s*)?Exporter\b/i.test(raw) || /^EXPORTER\s*\/\s*SHIPPER\b/i.test(raw)) &&
        isHblPartySectionLabel(raw)
      );
    });
  }
  // FORMAT_72 titles the shipper cell "SHIPPER/EXPORTER (…)".
  if (!label && /^Shipper$/i.test(labelWord)) {
    label = facePage.texts.find((run) => {
      const raw = String(run[0] || '');
      if ((run[1] || 0) >= face.widthPt * 0.45) return false;
      return /^SHIPPER\/EXPORTER\b/i.test(raw) && isHblPartySectionLabel(raw);
    });
  }
  // FORMAT_85 titles the shipper cell "(1) SHIPPER / EXPORTER".
  if (!label && /^Shipper$/i.test(labelWord)) {
    label = facePage.texts.find((run) => {
      const raw = String(run[0] || '');
      if ((run[1] || 0) >= face.widthPt * 0.45) return false;
      return (
        /^\(?\d+\)?\s*SHIPPER\s*\/\s*EXPORTER\b/i.test(raw) &&
        isHblPartySectionLabel(raw)
      );
    });
  }
  // FORMAT_66 / 85 numbered Consignee / Notify Party labels.
  if (!label && /^Consignee$/i.test(labelWord)) {
    label = facePage.texts.find((run) => {
      const raw = String(run[0] || '');
      if ((run[1] || 0) >= face.widthPt * 0.45) return false;
      if (!/^(?:\(\d+\)\s*|\d+\.\s*)?CONSIGNEE\b/i.test(raw)) return false;
      // Reject cargo "CONSIGNEE'S ACCOUNT" / demurrage lines.
      return isHblPartySectionLabel(raw) || /^(?:\(\d+\)\s*|\d+\.\s*)CONSIGNEE\b/i.test(raw);
    });
  }
  // FORMAT_100 titles the consignee cell "CONSIGNED TO".
  // FORMAT_109 uses numbered "3. CONSIGNED TO".
  if (!label && /^Consignee$/i.test(labelWord)) {
    label = facePage.texts.find((run) => {
      const raw = String(run[0] || '');
      if ((run[1] || 0) >= face.widthPt * 0.45) return false;
      return (
        /^(?:\d+\.\s*)?CONSIGNED\s+TO\b/i.test(raw) && isHblPartySectionLabel(raw)
      );
    });
  }
  if (!label && /^Notify$/i.test(labelWord)) {
    label = facePage.texts.find((run) => {
      const raw = String(run[0] || '');
      if ((run[1] || 0) >= face.widthPt * 0.45) return false;
      return /^(?:\(\d+\)\s*|\d+\.\s*)?NOTIFY\b/i.test(raw);
    });
  }
  const slotKey = hblPartyFieldKey(labelWord);
  let slot = slotKey
    ? face.fieldSlots.find((f) => f.key === slotKey)
    : undefined;
  // FORMAT_29: measured consignee fieldSlot sits on "NOT NEGOTIABLE…" @791.8 (title band).
  // Never use that as a party value anchor — it wipes the Consignor top rule @787.
  if (
    slot &&
    /^HBL_DRAFT_REPORT_FORMAT_29$/i.test(face.code) &&
    (slot.y > 750 || (label && slot.y > (label[2] || 0) + 20))
  ) {
    slot = undefined;
  }
  // MAGIC has no "Shipper" label — fall back to the measured fieldSlot / DEMO sample.
  const labelY = label?.[2] ?? (slot ? slot.y + 12 : 0);
  if (!labelY && !slot) return;
  const isFmt66 = /^HBL_DRAFT_REPORT_FORMAT_66$/i.test(face.code);
  const sampleLines = facePage.texts
    .filter((run) => {
      const raw = String(run[0] || '');
      if ((run[1] || 0) >= face.widthPt * 0.48) return false;
      if ((run[2] || 0) > labelY - 1) return false;
      if ((run[2] || 0) <= labelY - 95) return false;
      if (
        /^(?:\(\d+\)\s*)?(Shipper|Consignor|Consignee|Notify|Place of|Vessel|Port|Container|Job|PRE-?CARRIAGE|LOADING PIER|CO-LOADED|FORWARDING AGENT|DESTINATION AGENT|BOOKING NUMBER|BILL OF LADING NUMBER)/i.test(
          raw,
        )
      ) {
        return false;
      }
      // FORMAT_66: never treat routing / Point State rows as Notify sample crumbs.
      if (
        isFmt66 &&
        (/^\d+\.\s/.test(raw) ||
          /PRE\.?\s*CARRIER|EXPORTING CARRIER|PORT OF|PLACE OF|LOADING PIER|TYPE OF MOVE|ORIGINALS|POINT STATE|ALSO NOTIFY|FINAL DESTINATION/i.test(
            raw,
          ))
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => (b[2] || 0) - (a[2] || 0));
  // FORMAT_100 notify cell is empty on the pin; routing rows under H 523.5 must
  // not become sample anchors (y0 would land below the party floor and skip draw).
  // FORMAT_101 notify cell is also empty; Place of Acceptance / INMAA under H 576.5
  // must not become Notify sample anchors.
  // FORMAT_102 notify cell is also empty; Place of Receipt / INMAA under H 576.5
  // must not become Notify sample anchors.
  // FORMAT_107 notify cell is also empty; Vessel / CAP SAN JUAN under H 569.5
  // must not become Notify sample anchors.
  // FORMAT_109 notify has pin demo; routing under H 572.5 must not become anchors.
  // FORMAT_114 notify cell is empty; Place of Receipt / INMAA under H 597.5
  // must not become Notify sample anchors.
  // FORMAT_116 notify cell is also empty; Place of Receipt / INMAA under H 576.5
  // must not become Notify sample anchors.
  // FORMAT_117 notify cell is empty; Ocean Vessel / CAP SAN JUAN under H 599.5
  // must not become Notify sample anchors.
  // FORMAT_118 notify cell is empty; Place of acceptance under H 624.2
  // must not become Notify sample anchors.
  // FORMAT_120 notify cell is empty; PRE-CARRIAGE / PLACE OF RECEIPT under H 646.5
  // must not become Notify sample anchors.
  // FORMAT_122 notify cell is empty; Vessel / CAP SAN JUAN under H 560
  // must not become Notify sample anchors.
  const usableSamples =
    (/^HBL_DRAFT_REPORT_FORMAT_100$/i.test(face.code) && /^Notify/i.test(labelWord)
      ? sampleLines.filter((run) => (run[2] || 0) > 530)
      : /^HBL_DRAFT_REPORT_FORMAT_101$/i.test(face.code) && /^Notify/i.test(labelWord)
        ? sampleLines.filter((run) => (run[2] || 0) > 580)
        : /^HBL_DRAFT_REPORT_FORMAT_102$/i.test(face.code) && /^Notify/i.test(labelWord)
          ? sampleLines.filter((run) => (run[2] || 0) > 580)
          : /^HBL_DRAFT_REPORT_FORMAT_107$/i.test(face.code) && /^Notify/i.test(labelWord)
            ? sampleLines.filter((run) => (run[2] || 0) > 575)
            : /^HBL_DRAFT_REPORT_FORMAT_109$/i.test(face.code) && /^Notify/i.test(labelWord)
              ? sampleLines.filter((run) => (run[2] || 0) > 575)
              : /^HBL_DRAFT_REPORT_FORMAT_114$/i.test(face.code) && /^Notify/i.test(labelWord)
                ? sampleLines.filter((run) => (run[2] || 0) > 600)
                : /^HBL_DRAFT_REPORT_FORMAT_116$/i.test(face.code) && /^Notify/i.test(labelWord)
                  ? sampleLines.filter((run) => (run[2] || 0) > 580)
                  : /^HBL_DRAFT_REPORT_FORMAT_117$/i.test(face.code) && /^Notify/i.test(labelWord)
                    ? sampleLines.filter((run) => (run[2] || 0) > 605)
                    : /^HBL_DRAFT_REPORT_FORMAT_118$/i.test(face.code) && /^Notify/i.test(labelWord)
                      ? sampleLines.filter((run) => (run[2] || 0) > 590)
                      : /^HBL_DRAFT_REPORT_FORMAT_120$/i.test(face.code) && /^Notify/i.test(labelWord)
                        ? sampleLines.filter((run) => (run[2] || 0) > 650)
                        : /^HBL_DRAFT_REPORT_FORMAT_122$/i.test(face.code) && /^Notify/i.test(labelWord)
                          ? sampleLines.filter((run) => (run[2] || 0) > 575)
                          : sampleLines);
  const top = usableSamples[0];
  // Prefer sample anchors. If the measured fieldSlot sits on the label row
  // (FORMAT_100 notify/consignee both @590.5), fall back below the label.
  const slotOnLabel =
    Boolean(slot) && labelY > 0 && Math.abs((slot?.y || 0) - labelY) <= 4;
  const x =
    top?.[1] ??
    (slot && !slotOnLabel ? slot.x : undefined) ??
    (label?.[1] ?? 20) + 1;
  let y0 =
    top?.[2] ??
    (slot && !slotOnLabel ? slot.y : undefined) ??
    labelY - 14;
  // FORMAT_100: NOTIFY values sit under H 586.5 (label @590.5 is in the header strip).
  if (
    /^HBL_DRAFT_REPORT_FORMAT_100$/i.test(face.code) &&
    /^Notify/i.test(labelWord)
  ) {
    y0 = Math.min(y0, 575);
    if (y0 < 540) y0 = 575;
  }
  // FORMAT_101: Notify Address values sit under label @645.5 / above H 576.5.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_101$/i.test(face.code) &&
    /^Notify/i.test(labelWord)
  ) {
    y0 = Math.min(y0, 632);
    if (y0 < 590) y0 = 632;
  }
  // FORMAT_102: Notify values sit under label @645.5 / above H 576.5.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_102$/i.test(face.code) &&
    /^Notify/i.test(labelWord)
  ) {
    y0 = Math.min(y0, 632);
    if (y0 < 590) y0 = 632;
  }
  // FORMAT_107: Notify values sit under label @644.5 / above H 569.5.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_107$/i.test(face.code) &&
    /^Notify/i.test(labelWord)
  ) {
    y0 = Math.min(y0, 632);
    if (y0 < 580) y0 = 632;
  }
  // FORMAT_109: Notify values sit under label @621.2 / above H 572.5.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_109$/i.test(face.code) &&
    /^Notify/i.test(labelWord)
  ) {
    y0 = Math.min(y0, 611.5);
    if (y0 < 580) y0 = 611.5;
  }
  // FORMAT_114: Notify values sit under label @665.5 / above H 597.5.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_114$/i.test(face.code) &&
    /^Notify/i.test(labelWord)
  ) {
    y0 = Math.min(y0, 651);
    if (y0 < 610) y0 = 651;
  }
  // FORMAT_116: Notify values sit under label @645.5 / above H 576.5.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_116$/i.test(face.code) &&
    /^Notify/i.test(labelWord)
  ) {
    y0 = Math.min(y0, 632);
    if (y0 < 590) y0 = 632;
  }
  // FORMAT_117: Notify values sit under label @668.5 / above H 599.5.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_117$/i.test(face.code) &&
    /^Notify/i.test(labelWord)
  ) {
    y0 = Math.min(y0, 655);
    if (y0 < 610) y0 = 655;
  }
  // FORMAT_118: Notify values sit under label band / above H 586.3.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_118$/i.test(face.code) &&
    /^Notify/i.test(labelWord)
  ) {
    y0 = Math.min(y0, 610);
    if (y0 < 590) y0 = 610;
  }
  // FORMAT_120: Notify values sit under label @706.5 / above H 646.5.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_120$/i.test(face.code) &&
    /^Notify/i.test(labelWord)
  ) {
    y0 = Math.min(y0, 694);
    if (y0 < 660) y0 = 694;
  }
  // FORMAT_122: Notify values sit under Consignee / above routing H 560.
  if (
    /^HBL_DRAFT_REPORT_FORMAT_122$/i.test(face.code) &&
    /^Notify/i.test(labelWord)
  ) {
    y0 = Math.min(y0, 620);
    if (y0 < 575) y0 = 620;
  }
  const size = top?.[3] || slot?.size || 8;
  // FORMAT_66 left party cells are ~275pt wide (V 296.5); keep a small inset.
  const maxW = isFmt66
    ? Math.min(268, face.widthPt * 0.45)
    : Math.min(face.widthPt * 0.42, 210);
  const lineStep = size + 2;
  // Stay inside the party band so Shipper lines never collide with Consignee.
  let bandFloor = Math.max(labelY - 92, y0 - lineStep * 5);
  // FORMAT_66 pin floors: Exporter above H 735.5; Consignee above H 669.5;
  // Notify above left routing H 605.5 (H 635.5 is right-only).
  if (isFmt66) {
    if (/^Notify$/i.test(labelWord)) bandFloor = Math.max(bandFloor, 608);
    else if (/^Consignee$/i.test(labelWord)) bandFloor = Math.max(bandFloor, 672);
    else bandFloor = Math.max(bandFloor, 738);
  }
  // FORMAT_29: Consignor above H 718.3; Consignee above H 649.6; Notify above H 581.
  if (/^HBL_DRAFT_REPORT_FORMAT_29$/i.test(face.code)) {
    if (/^Notify/i.test(labelWord)) bandFloor = Math.max(bandFloor, 584);
    else if (/^Consignee/i.test(labelWord)) bandFloor = Math.max(bandFloor, 652);
    else bandFloor = Math.max(bandFloor, 721);
  }
  // FORMAT_29: Consignor above H 718.3; Consignee above H 649.6; Notify above H 581.
  // Values must stay under section labels (never climb into the title band above H 787).
  if (/^HBL_DRAFT_REPORT_FORMAT_29$/i.test(face.code)) {
    if (/^Notify$/i.test(labelWord)) {
      bandFloor = Math.max(bandFloor, 584);
      y0 = Math.min(y0, 630);
    } else if (/^Consignee$/i.test(labelWord)) {
      bandFloor = Math.max(bandFloor, 652);
      y0 = Math.min(y0, 702);
      if (y0 < 655) y0 = 702;
    } else {
      bandFloor = Math.max(bandFloor, 721);
      y0 = Math.min(y0, 771);
      if (y0 < 725) y0 = 771;
    }
  }
  // FORMAT_67: Consignor above H 730.5; Consignee above H 653.5; Notify above H 576.5.
  if (/^HBL_DRAFT_REPORT_FORMAT_67$/i.test(face.code)) {
    if (/^Notify$/i.test(labelWord)) bandFloor = Math.max(bandFloor, 580);
    else if (/^Consignee$/i.test(labelWord)) bandFloor = Math.max(bandFloor, 656);
    else bandFloor = Math.max(bandFloor, 734);
  }
  // FORMAT_69: Consignor above H 716.5; Consignee above H 640.5; Notify above H 562.5.
  if (/^HBL_DRAFT_REPORT_FORMAT_69$/i.test(face.code)) {
    if (/^Notify$/i.test(labelWord)) bandFloor = Math.max(bandFloor, 565);
    else if (/^Consignee$/i.test(labelWord)) bandFloor = Math.max(bandFloor, 643);
    else bandFloor = Math.max(bandFloor, 719);
  }
  // FORMAT_70: Shipper above H 730.5; Consignee above H 658.5; Notify above H 576.5.
  if (/^HBL_DRAFT_REPORT_FORMAT_70$/i.test(face.code)) {
    if (/^Notify$/i.test(labelWord)) bandFloor = Math.max(bandFloor, 580);
    else if (/^Consignee$/i.test(labelWord)) bandFloor = Math.max(bandFloor, 661);
    else bandFloor = Math.max(bandFloor, 733);
  }
  // FORMAT_72: Shipper above H 717.5; Consignee above H 642.5; Notify above H 564.5.
  if (/^HBL_DRAFT_REPORT_FORMAT_72$/i.test(face.code)) {
    if (/^Notify$/i.test(labelWord)) bandFloor = Math.max(bandFloor, 567);
    else if (/^Consignee$/i.test(labelWord)) bandFloor = Math.max(bandFloor, 645);
    else bandFloor = Math.max(bandFloor, 719);
  }
  // FORMAT_75: Shipper above H 727.5; Consignee above H 645.5; Notify above H 574.5.
  if (/^HBL_DRAFT_REPORT_FORMAT_75$/i.test(face.code)) {
    if (/^Notify$/i.test(labelWord)) bandFloor = Math.max(bandFloor, 577);
    else if (/^Consignee$/i.test(labelWord)) bandFloor = Math.max(bandFloor, 648);
    else bandFloor = Math.max(bandFloor, 729);
  }
  // FORMAT_77: Consignor/Shipper above H 730.5; Consignee above H 653.5; Notify above H 576.5.
  if (/^HBL_DRAFT_REPORT_FORMAT_77$/i.test(face.code)) {
    if (/^Notify$/i.test(labelWord)) bandFloor = Math.max(bandFloor, 580);
    else if (/^Consignee$/i.test(labelWord)) bandFloor = Math.max(bandFloor, 656);
    else bandFloor = Math.max(bandFloor, 734);
  }
  // FORMAT_83: Consignor above H 730.5; Consignee above H 654.5; Notify above H 576.5.
  if (/^HBL_DRAFT_REPORT_FORMAT_83$/i.test(face.code)) {
    if (/^Notify$/i.test(labelWord)) bandFloor = Math.max(bandFloor, 580);
    else if (/^Consignee$/i.test(labelWord)) bandFloor = Math.max(bandFloor, 657);
    else bandFloor = Math.max(bandFloor, 734);
  }
  // FORMAT_84: Shipper above H 730.5; Consignee above H 654.5; Notify above H 576.5.
  if (/^HBL_DRAFT_REPORT_FORMAT_84$/i.test(face.code)) {
    if (/^Notify$/i.test(labelWord)) bandFloor = Math.max(bandFloor, 580);
    else if (/^Consignee$/i.test(labelWord)) bandFloor = Math.max(bandFloor, 657);
    else bandFloor = Math.max(bandFloor, 734);
  }
  // FORMAT_85: Shipper above H 658.5; Consignee above H 583.5; Notify above H 540.5.
  if (/^HBL_DRAFT_REPORT_FORMAT_85$/i.test(face.code)) {
    if (/^Notify$/i.test(labelWord)) bandFloor = Math.max(bandFloor, 543);
    else if (/^Consignee$/i.test(labelWord)) bandFloor = Math.max(bandFloor, 586);
    else bandFloor = Math.max(bandFloor, 661);
  }
  // FORMAT_86: Shipper above H 733.5; Consignee above H 660.5; Notify Address above H 586.5.
  if (/^HBL_DRAFT_REPORT_FORMAT_86$/i.test(face.code)) {
    if (/^Notify/i.test(labelWord)) bandFloor = Math.max(bandFloor, 588);
    else if (/^Consignee$/i.test(labelWord)) bandFloor = Math.max(bandFloor, 662);
    else bandFloor = Math.max(bandFloor, 735);
  }
  // FORMAT_87: Shipper above H 727.5; Consignee above H 637.5; Notify above H 550.5.
  if (/^HBL_DRAFT_REPORT_FORMAT_87$/i.test(face.code)) {
    if (/^Notify/i.test(labelWord)) bandFloor = Math.max(bandFloor, 555);
    else if (/^Consignee$/i.test(labelWord)) bandFloor = Math.max(bandFloor, 642);
    else bandFloor = Math.max(bandFloor, 735);
  }
  // FORMAT_88: Shipper above H 749.5; Consignee above H 676.5; Notify above H 602.5.
  if (/^HBL_DRAFT_REPORT_FORMAT_88$/i.test(face.code)) {
    if (/^Notify/i.test(labelWord)) bandFloor = Math.max(bandFloor, 605);
    else if (/^Consignee$/i.test(labelWord)) bandFloor = Math.max(bandFloor, 678);
    else bandFloor = Math.max(bandFloor, 752);
  }
  // FORMAT_89: Consignor above H 730.5; Consignee above H 654.5; Notify above H 576.5.
  if (/^HBL_DRAFT_REPORT_FORMAT_89$/i.test(face.code)) {
    if (/^Notify/i.test(labelWord)) bandFloor = Math.max(bandFloor, 580);
    else if (/^Consignee$/i.test(labelWord)) bandFloor = Math.max(bandFloor, 657);
    else bandFloor = Math.max(bandFloor, 734);
  }
  // FORMAT_90: Consignor above H 730.5; Consignee above H 654.5; Notify above H 576.5.
  if (/^HBL_DRAFT_REPORT_FORMAT_90$/i.test(face.code)) {
    if (/^Notify/i.test(labelWord)) bandFloor = Math.max(bandFloor, 580);
    else if (/^Consignee$/i.test(labelWord)) bandFloor = Math.max(bandFloor, 657);
    else bandFloor = Math.max(bandFloor, 734);
  }
  // FORMAT_95: Consignor above H 730.5; Consignee above H 654.5; Notify above H 576.5.
  if (/^HBL_DRAFT_REPORT_FORMAT_95$/i.test(face.code)) {
    if (/^Notify$/i.test(labelWord)) bandFloor = Math.max(bandFloor, 580);
    else if (/^Consignee$/i.test(labelWord)) bandFloor = Math.max(bandFloor, 656);
    else bandFloor = Math.max(bandFloor, 734);
  }
  // FORMAT_96: Shipper above H 730.5; Consignee above H 654.5; Notify above H 576.5.
  if (/^HBL_DRAFT_REPORT_FORMAT_96$/i.test(face.code)) {
    if (/^Notify/i.test(labelWord)) bandFloor = Math.max(bandFloor, 580);
    else if (/^Consignee/i.test(labelWord)) bandFloor = Math.max(bandFloor, 656);
    else bandFloor = Math.max(bandFloor, 734);
  }
  // FORMAT_97: Shipper above H 730.5; Consignee above H 654.5; Notify above H 548.5.
  if (/^HBL_DRAFT_REPORT_FORMAT_97$/i.test(face.code)) {
    if (/^Notify/i.test(labelWord)) bandFloor = Math.max(bandFloor, 552);
    else if (/^Consignee/i.test(labelWord)) bandFloor = Math.max(bandFloor, 656);
    else bandFloor = Math.max(bandFloor, 734);
  }
  // FORMAT_99: Shipper above H 700.5; Consignee above H 624.5; Notify above H 552.5.
  if (/^HBL_DRAFT_REPORT_FORMAT_99$/i.test(face.code)) {
    if (/^Notify/i.test(labelWord)) bandFloor = Math.max(bandFloor, 556);
    else if (/^Consignee/i.test(labelWord)) bandFloor = Math.max(bandFloor, 628);
    else bandFloor = Math.max(bandFloor, 704);
  }
  // FORMAT_100: EXPORTER above H 677.5; CONSIGNED TO above H 599.5;
  // NOTIFY values sit below H 586.5 / above H 523.5.
  if (/^HBL_DRAFT_REPORT_FORMAT_100$/i.test(face.code)) {
    if (/^Notify/i.test(labelWord)) bandFloor = Math.max(bandFloor, 527);
    else if (/^Consignee/i.test(labelWord)) bandFloor = Math.max(bandFloor, 603);
    else bandFloor = Math.max(bandFloor, 681);
  }
  // FORMAT_101: Consignor above H 730.5; Consignee above H 654.5; Notify above H 576.5.
  if (/^HBL_DRAFT_REPORT_FORMAT_101$/i.test(face.code)) {
    if (/^Notify/i.test(labelWord)) bandFloor = Math.max(bandFloor, 580);
    else if (/^Consignee/i.test(labelWord)) bandFloor = Math.max(bandFloor, 656);
    else bandFloor = Math.max(bandFloor, 734);
  }
  // FORMAT_102: Consignor above H 730.5; Consignee above H 654.5; Notify above H 576.5.
  if (/^HBL_DRAFT_REPORT_FORMAT_102$/i.test(face.code)) {
    if (/^Notify/i.test(labelWord)) bandFloor = Math.max(bandFloor, 580);
    else if (/^Consignee/i.test(labelWord)) bandFloor = Math.max(bandFloor, 656);
    else bandFloor = Math.max(bandFloor, 734);
  }
  // FORMAT_107: Shipper above H 736.5; Consignee above H 652.5; Notify above H 569.5.
  if (/^HBL_DRAFT_REPORT_FORMAT_107$/i.test(face.code)) {
    if (/^Notify/i.test(labelWord)) bandFloor = Math.max(bandFloor, 575);
    else if (/^Consignee/i.test(labelWord)) bandFloor = Math.max(bandFloor, 656);
    else bandFloor = Math.max(bandFloor, 740);
  }
  // FORMAT_109: Exporter above H 703.5; CONSIGNED TO above H 629.5;
  // NOTIFY values sit below label @621.2 / above H 572.5.
  if (/^HBL_DRAFT_REPORT_FORMAT_109$/i.test(face.code)) {
    if (/^Notify/i.test(labelWord)) bandFloor = Math.max(bandFloor, 576);
    else if (/^Consignee/i.test(labelWord)) bandFloor = Math.max(bandFloor, 633);
    else bandFloor = Math.max(bandFloor, 707);
  }
  // FORMAT_114: Shipper above H 747.5; Consignee above H 674.5; Notify above H 597.5.
  if (/^HBL_DRAFT_REPORT_FORMAT_114$/i.test(face.code)) {
    if (/^Notify/i.test(labelWord)) bandFloor = Math.max(bandFloor, 601);
    else if (/^Consignee/i.test(labelWord)) bandFloor = Math.max(bandFloor, 678);
    else bandFloor = Math.max(bandFloor, 751);
  }
  // FORMAT_116: Consignor above H 730.5; Consignee above H 654.5; Notify above H 576.5.
  if (/^HBL_DRAFT_REPORT_FORMAT_116$/i.test(face.code)) {
    if (/^Notify/i.test(labelWord)) bandFloor = Math.max(bandFloor, 580);
    else if (/^Consignee/i.test(labelWord)) bandFloor = Math.max(bandFloor, 656);
    else bandFloor = Math.max(bandFloor, 734);
  }
  // FORMAT_117: Exporter above H 751.5; Consignee above H 678.5; Notify above H 599.5.
  if (/^HBL_DRAFT_REPORT_FORMAT_117$/i.test(face.code)) {
    if (/^Notify/i.test(labelWord)) bandFloor = Math.max(bandFloor, 605);
    else if (/^Consignee/i.test(labelWord)) bandFloor = Math.max(bandFloor, 682);
    else bandFloor = Math.max(bandFloor, 755);
  }
  // FORMAT_118: Consignor above H 711; Consignee above H 624.2; Notify above H 586.3.
  if (/^HBL_DRAFT_REPORT_FORMAT_118$/i.test(face.code)) {
    if (/^Notify/i.test(labelWord)) bandFloor = Math.max(bandFloor, 590);
    else if (/^Consignee/i.test(labelWord)) bandFloor = Math.max(bandFloor, 628);
    else bandFloor = Math.max(bandFloor, 714);
  }
  // FORMAT_120: EXPORTER above H 784.5; CONSIGNED TO above H 714.5;
  // NOTIFY values sit below label @706.5 / above H 646.5.
  if (/^HBL_DRAFT_REPORT_FORMAT_120$/i.test(face.code)) {
    if (/^Notify/i.test(labelWord)) bandFloor = Math.max(bandFloor, 650);
    else if (/^Consignee/i.test(labelWord)) bandFloor = Math.max(bandFloor, 718);
    else bandFloor = Math.max(bandFloor, 788);
  }
  // FORMAT_122: Shipper above Consignee; Consignee above Notify; Notify above H 560.
  if (/^HBL_DRAFT_REPORT_FORMAT_122$/i.test(face.code)) {
    if (/^Notify/i.test(labelWord)) bandFloor = Math.max(bandFloor, 575);
    else if (/^Consignee/i.test(labelWord)) bandFloor = Math.max(bandFloor, 648);
    else bandFloor = Math.max(bandFloor, 740);
  }
  // FORMAT_92: Shipper above H 699.5; Consignee above H 626.5; Notify above H 554.5.
  if (/^HBL_DRAFT_REPORT_FORMAT_92$/i.test(face.code)) {
    if (/^Notify/i.test(labelWord)) bandFloor = Math.max(bandFloor, 557);
    else if (/^Consignee/i.test(labelWord)) bandFloor = Math.max(bandFloor, 630);
    else bandFloor = Math.max(bandFloor, 702);
  }
  const maxLines = Math.max(1, Math.min(5, Math.floor((y0 - bandFloor) / lineStep) + 1));
  const wrapped: string[] = [];
  for (const line of live) {
    if (wrapped.length >= maxLines) break;
    wrapped.push(
      ...wrapTextToWidth(fonts.latin, line, size, maxW, maxLines - wrapped.length),
    );
  }
  const drawn = wrapped.slice(0, maxLines);
  // Clear residual ink across the party cell before redrawing live lines.
  wipeTextSlot(
    page,
    {
      x: Math.max(14, x - 1),
      y: Math.max(bandFloor - 2, y0 - lineStep * drawn.length - 2),
      width: maxW + 4,
      height: lineStep * drawn.length + 6,
      size,
    },
    0,
    1,
    frame,
  );
  drawn.forEach((line, index) => {
    const drawY = y0 - index * lineStep;
    if (drawY < bandFloor) return;
    // wrapTextToWidth already fitted to maxW — do not hard-cut job party values.
    drawSafeText(
      page,
      fonts,
      line,
      x,
      drawY,
      size,
      false,
      rgb(0.05, 0.05, 0.08),
      'left',
      maxW,
      0,
    );
  });
}

function invoiceHasOrgChrome(data: OfficialFaceData): boolean {
  const company = officialCompanyName(data.companyName);
  return Boolean(company && company !== 'Company');
}

/**
 * Shipper cell: prefer live shipperLines. When missing (or only the bare org
 * name from tenant enrich), fill from letterhead company + address. Format-5
 * pin keeps Shipper on one row above Job No — compact name + short address.
 */
function invoiceShipperStampText(data: OfficialFaceData, faceCode: string): string {
  const explicit = (data.shipperLines || [])
    .map((line) => String(line || '').trim())
    .filter(Boolean);
  const company = officialCompanyName(data.companyName);
  const orgName = company && company !== 'Company' ? company : '';
  const addrParts = String(data.companyAddress || '')
    .split(/[,\n]/)
    .map((part) => part.trim().replace(/\s+/g, ' '))
    .filter(Boolean);
  const bareOrgName =
    Boolean(orgName) &&
    explicit.length === 1 &&
    explicit[0]!.localeCompare(orgName, undefined, { sensitivity: 'accent' }) === 0;
  if (explicit.length && !bareOrgName) {
    return explicit.join('\n');
  }
  if (!orgName) return explicit.join('\n');
  // Format-5 pin Shipper is one row above Job No. Prefer name; keep a short
  // address fragment so the value column does not mid-word-clip ("Airpo").
  if (/^INVOICE_REPORT_FORMAT_5_/i.test(faceCode)) {
    const shortAddr = addrParts[0] || '';
    return shortAddr ? `${orgName}, ${shortAddr}` : orgName;
  }
  return [orgName, ...addrParts].join('\n');
}

function isInvoiceSampleNearLabel(
  lx: number,
  ly: number,
  tx: number,
  ty: number,
  labelText: string,
  faceCode?: string,
): boolean {
  // Format-14 "CUSTOMER ID" is a meta-grid label — never a party header.
  const partyHeader =
    /^(?:\d+\.?\s*)?(Shipper(?:\/Bill\s*To)?|Consignee(?:\s*\/\s*Notify)?|Notify\d*|Bill\s*To|Bill\s*T|Invoice\s*To|Client|Customer(?!\s*ID))\b/i.test(
      labelText,
    );
  // Bill To / Customer / Shipper-Bill To pin wraps name + addr + Phone + GSTIN.
  // Shipper/Consignee on Format-5 are single-row — a wide belowPad eats Job No.
  // Proforma Format-1 parties are multi-line (~3 addr rows under Bill To/Shipper/
  // Consignee/Notify1) — use the Bill To pad so leftovers do not survive.
  const isProformaFmt1Party =
    /^PROFORMA_INVOICE_REPORT_FORMAT_1_PROFORMA_INVOICE_ALL_CHARGES$|^PROFORMA_INVOICE_ALL_CHARGES_REPORT_FORMAT$/i.test(
      faceCode || '',
    );
  const belowPad =
    /^(?:\d+\.?\s*)?(Bill\s*To|Invoice\s*To|Client|Customer(?!\s*ID)|Shipper\/Bill\s*To|Consignee\s*\/\s*Notify)\b/i.test(
      labelText,
    ) ||
    (isProformaFmt1Party &&
      /^(?:\d+\.?\s*)?(Shipper|Consignee|Notify\d*)\b/i.test(labelText))
      ? 52
      : /^(?:\d+\.?\s*)?(Narration|Remarks|Reference|Description\s*of\s*Packages)\b/i.test(
            labelText,
          )
        ? 36
        : partyHeader
          ? 6
          : 10;
  // Same row, value to the right of the label (stop before the other column).
  // Description of Packages is full-width — allow values across the page.
  const sameRowMaxX = /Description\s*of\s*Packages/i.test(labelText)
    ? lx + 560
    : lx + 170;
  if (tx > lx + 8 && tx < sameRowMaxX && Math.abs(ty - ly) <= 3) return true;
  // Value block under the label (multi-line Bill To / Client / Customer).
  if (tx > lx + 8 && tx < sameRowMaxX && ty < ly - 2 && ty > ly - belowPad) return true;
  // Format-8 Customer: mirrored English column @x≈300 beside Arabic العميل.
  if (
    /^Customer\b/i.test(labelText) &&
    tx >= 280 &&
    tx < 450 &&
    ty <= ly + 3 &&
    ty > ly - belowPad
  ) {
    return true;
  }
  // Same-column party block under SHIPPER / CONSIGNEE headers (Format 14 family).
  if (
    partyHeader &&
    Math.abs(tx - lx) <= 6 &&
    ty < ly - 2 &&
    ty > ly - 56
  ) {
    return true;
  }
  // Format-2 /Rotate 90: label + value share X; value advances along +Y (visual right).
  // Portrait same-row (tx > lx) never matches — Invoice No @302 → MAAINV @380.
  if (
    /^INVOICE_REPORT_FORMAT_2_/i.test(faceCode || '') &&
    Math.abs(tx - lx) <= 8 &&
    ty > ly + 4 &&
    ty < ly + 220
  ) {
    return true;
  }
  return false;
}

/** Face labels that must never be treated as replaceable samples (value column
 *  may still start with Phone/GSTIN — those are Bill To pin content to drop).
 *  Include AWB/CONTR/CUSTOMS — Format-13 Bill To same-column pad (56pt) reaches
 *  the AWB row @664 and would otherwise treat that static label as a sample. */
const invoiceDetailStructureRe =
  /^(Bill\s*To|Client|Customer(?:\s*ID)?|Shipper|Consignee|Invoice\s*No\.?|Invoice#|Job\s*No\.?|MBL|MAWB|HAWB|HBL|AWB|CONTR\.?\s*NO|CUSTOMS\s*ENTRY|Shipment\s*No\.?|SHIPMENT|Place of|Port of|Vessel|Narration|Reference|IGM|INCO|Currency|Exchange|ETD|ETA|Remarks|Due\s*Date|Department|Notify|Final destination|Number of Packs|Weight in|Volume in|Paymet Due|Payment Due|TERMS|BALANCE|Charges|Qty|Amount)\b/i;

function collectInvoiceSampleValueRuns(
  facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  opts?: { partiesOnly?: boolean },
): Set<string> {
  const keys = new Set<string>();
  // Customer(?!\s*ID): Format-14 meta "CUSTOMER ID" must not act as a party label
  // (52pt belowPad was eating SHIPMENT / DUE DATE / TERMS values).
  // Entity-bound (finance → invoice → format): drop pin samples for the full
  // meta grid, not only parties / Invoice No / Job No — otherwise NHAVA SHEVA /
  // JEBEL ALI / NORTHERN GENERAL / pin narration stay as dummy data.
  // Format-7 pin splits "Bill T" + "o" — treat "Bill T" as a party label so
  // demo party values are collected/wiped before the Format-7 party restamp.
  const labelRe = opts?.partiesOnly
    ? /^(?:\d+\.?\s*)?(Bill\s*To|Bill\s*T|Client|Customer(?!\s*ID)|Shipper(?:\/Bill\s*To)?|Consignee(?:\s*\/\s*Notify)?|Notify\d*)\b/i
    : /^(?:\d+\.?\s*)?(Bill\s*To|Bill\s*T|Invoice\s*To|Client|Customer(?!\s*ID)|Shipper(?:\/Bill\s*To)?|Consignee(?:\s*\/\s*Notify)?|Notify\d*|Invoice\s*No|Job\s*No|MBL|MAWB|HAWB|HBL(?:\s*\/\s*AWB)?|Shipment\s*No|Payable\s*to|Due\s*Date|Place of Receipt|Place of Delivery|Port of Loading|Port of Discharge|Vessel|Voyage|Flight|ETD|ETA|Currency|INCO|Narration|Remarks|Reference|BOE|IGM|PO\s*No|Exchange|Tracking|Description\s*of\s*Packages|Booking\s*No|BL\s*No|HBL\s*No|File\s*No|Carrier|Origin Vessel|Final Dest|Pieces|Gross\s*weight|Chargeable\s*unit|No\.?\s*of\s*Pkgs|No\.?\s*of\s*Pcs|Weight in)\b/i;
  const labels = facePage.texts.filter(
    (run) => labelRe.test(String(run[0] || '')) && (run[1] || 0) < face.widthPt * 0.92,
  );
  for (const label of labels) {
    const lx = label[1] || 0;
    const ly = label[2] || 0;
    const labelText = String(label[0] || '');
    for (const run of facePage.texts) {
      const tx = run[1] || 0;
      const ty = run[2] || 0;
      const text = String(run[0] || '').trim();
      if (!text || /^[:.\-–—]$/.test(text)) continue;
      if (labelRe.test(text) || invoiceDetailStructureRe.test(text)) continue;
      if (!isInvoiceSampleNearLabel(lx, ly, tx, ty, labelText, face.code)) continue;
      keys.add(`${Math.round(tx * 10)}:${Math.round(ty * 10)}:${text.slice(0, 40)}`);
    }
  }
  return keys;
}

/**
 * Format-3 Summary Invoice: pin bank block is 2-column — left org address
 * (@16.6, baselines 355→326.1) beside SWIFT/ACCOUNT (@155.9). Measure strips
 * FRESA company; address crumbs (473A / BUR DUBAI / DUBAI UAE) are skipped in
 * the face loop. Restamp org name + address with maxW clear of the SWIFT column.
 */
function stampInvoiceFormat3BankLeft(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  stampInvoiceBankLeftColumn(page, fonts, face, data, {
    codeRe: /^INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE$/i,
    x: 16.6,
    size: 7.9,
    maxW: 136,
    pinYs: [355, 345.4, 335.8, 326.1],
  });
}

/**
 * Format-21 Warehouse Invoice: bank left org @16.6 beside ACCOUNT @155.9
 * (baselines 392.3→363.5). Same 2-column restamp as Format-3.
 */
function stampInvoiceFormat21BankLeft(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  stampInvoiceBankLeftColumn(page, fonts, face, data, {
    codeRe: /^INVOICE_REPORT_FORMAT_21_WAREHOUSE_INVOICE$/i,
    x: 16.6,
    size: 7.9,
    maxW: 135,
    pinYs: [392.3, 382.7, 373.1, 363.5],
  });
}

/**
 * Format-4 Standard Tax Invoice: bank left column @25 beside SWIFT @185
 * (baselines 395.4→371.6). Same restamp pattern as Format-3.
 */
function stampInvoiceFormat4BankLeft(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  stampInvoiceBankLeftColumn(page, fonts, face, data, {
    codeRe: /^INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE$/i,
    x: 25,
    size: 7,
    // SWIFT starts at 185. 152 keeps "Dubai, AE" on one line and clear of the label.
    maxW: 152,
    pinYs: [395.4, 387.5, 379.5, 371.6],
  });
}

/**
 * Format-8 Standard Invoice Arabic: pin wire/bank left org name + address
 * (@25, baselines ≈273→249) under ELECTRONIC & WIRE TRANSFER INFORMATION.
 */
function stampInvoiceFormat7BankLeft(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  stampInvoiceBankLeftColumn(page, fonts, face, data, {
    codeRe: /^INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE$/i,
    x: 16.6,
    size: 7.9,
    maxW: 136,
    pinYs: [382.7, 373.1, 363.5, 353.8],
  });
}

function stampInvoiceFormat8BankLeft(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  if (!/^INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC$/i.test(face.code)) return;
  stampInvoiceBankLeftColumn(page, fonts, face, data, {
    codeRe: /^INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC$/i,
    x: 25,
    size: 7,
    // ACCOUNT label starts @185 — stay clear so "ACCOUNT" is never clipped.
    // 152 keeps a trailing country token with the city phrase instead of orphaning it.
    maxW: 152,
    pinYs: [273.4, 265.5, 257.5, 249.6],
  });
  const yShift = invoiceFooterShiftAmount(page, 'y');
  // Wipe+restamp bank labels so earlier left-column wipes cannot leave "CCOUNT".
  page.drawRectangle({
    x: 183,
    y: 247.5 - yShift,
    width: 120,
    height: 30,
    color: rgb(1, 1, 1),
    borderWidth: 0,
  });
  for (const label of [
    { text: 'ACCOUNT', x: 185, y: 273.4 },
    { text: 'SWIFT ID', x: 185, y: 265.5 },
    { text: 'WIRE TRANSFER ROUTING', x: 185, y: 257.5 },
    { text: 'ACH/DOMESTIC/ABA ROUTING', x: 185, y: 249.6 },
  ]) {
    drawSafeText(
      page,
      fonts,
      label.text,
      label.x,
      label.y - yShift,
      7,
      false,
      rgb(0.05, 0.05, 0.08),
      'left',
      118,
    );
  }
}

/** Format-9 USA: wire block left org name + address (@26, ≈270→246). */
function stampInvoiceFormat9BankLeft(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  stampInvoiceBankLeftColumn(page, fonts, face, data, {
    codeRe: /^INVOICE_REPORT_FORMAT_9_STANDARD_INVOICE_USA$/i,
    x: 26,
    size: 7,
    // Stay clear of ACCOUNT label @186.
    maxW: 155,
    pinYs: [270.4, 262.4, 254.4, 246.4],
  });
}

/** Format-10 Standard Invoice: wire block left org (@25, ≈382→358) beside SWIFT @185. */
function stampInvoiceFormat10BankLeft(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  stampInvoiceBankLeftColumn(page, fonts, face, data, {
    codeRe: /^INVOICE_REPORT_FORMAT_10_STANDARD_INVOICE$/i,
    x: 25,
    size: 7,
    maxW: 152,
    pinYs: [382.4, 374.4, 366.5, 358.6],
  });
}

/**
 * Format-11 Standard Invoice Land: bank left org @16.6 beside SWIFT/ACCOUNT @155.9
 * (baselines 269.1→240.2). Same 2-column restamp as Format-3/8/9.
 */
function stampInvoiceFormat11BankLeft(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  stampInvoiceBankLeftColumn(page, fonts, face, data, {
    codeRe: /^INVOICE_REPORT_FORMAT_11_STANDARD_INVOICE_LAND$/i,
    x: 16.6,
    size: 7.9,
    maxW: 135,
    pinYs: [269.1, 259.4, 249.8, 240.2],
  });
}

/**
 * Format-19 Debit Note Vietnam: pin messrs value sits after "Kính Gủi (messrs)"
 * colon @157.4,725.8. Wipe 4G sample and restamp ": {billTo}" on that baseline.
 */
function stampInvoiceFormat19Messrs(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  if (!/^INVOICE_REPORT_FORMAT_19_DEBIT_NOTE_VIETNAM$/i.test(face.code)) return;
  const lines = (data.billToLines || []).filter(Boolean);
  const name =
    lines[0]?.replace(/\s+/g, ' ').trim() ||
    officialCompanyName(data.companyName);
  if (!name || name === 'Company') return;
  const x = 157.4;
  const y = 725.8;
  const size = 7.9;
  const maxW = 280;
  page.drawRectangle({
    x: x - 0.5,
    y: y - 1.5,
    width: maxW + 1,
    height: size + 2.5,
    color: rgb(1, 1, 1),
    borderWidth: 0,
  });
  let drawSize = size;
  const drawn = `: ${name}`;
  while (
    drawSize > 5 &&
    fonts.latin.widthOfTextAtSize(drawn, drawSize) > maxW
  ) {
    drawSize -= 0.25;
  }
  drawSafeText(
    page,
    fonts,
    drawn,
    x,
    y,
    drawSize,
    false,
    rgb(0.05, 0.05, 0.08),
    'left',
    maxW,
  );
}

/**
 * Format-12 Preprinted: bank left org @20 beside ACCOUNT @220 / SWIFT @180
 * (baselines 115.9→78.2).
 */
function stampInvoiceFormat12BankLeft(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  stampInvoiceBankLeftColumn(page, fonts, face, data, {
    codeRe: /^INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED$/i,
    x: 20,
    size: 7.2,
    maxW: 155,
    pinYs: [122.4, 112.2, 102.0, 91.8],
  });
}

/**
 * Format-16 Preprinted: bank left org @25 beside ACCOUNT @185 / SWIFT @185
 * (baselines 364.4→340.6).
 */
function stampInvoiceFormat16BankLeft(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  stampInvoiceBankLeftColumn(page, fonts, face, data, {
    codeRe: /^INVOICE_REPORT_FORMAT_16_STANDARD_TAX_INVOICE_PREPRINTED$/i,
    x: 25,
    size: 7,
    maxW: 155,
    pinYs: [364.4, 356.4, 348.5, 340.6],
  });
}

/**
 * Format-12: left party block has no extractable Bill To label (preprinted colon
 * @91.8). Wipe pin FRESA/AL NABHA/Phone samples and restamp billTo at pin Ys.
 */
function stampInvoiceFormat12PartyBlock(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  if (!/^INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED$/i.test(face.code)) return;
  const lines = (data.billToLines || []).filter(Boolean);
  if (!lines.length) return;
  const x = 97;
  const size = 7.2;
  const maxW = 195;
  const pinYs = [675.6, 665.4, 655.2];
  const joined = lines.map((line) => line.replace(/\s+/g, ' ').trim()).filter(Boolean).join(', ');
  const fitted: string[] = [];
  let cur = '';
  for (const word of joined.split(/\s+/).filter(Boolean)) {
    const next = cur ? `${cur} ${word}` : word;
    if (!cur || fonts.latin.widthOfTextAtSize(next, size) <= maxW) cur = next;
    else {
      fitted.push(cur);
      cur = word;
    }
  }
  if (cur) fitted.push(cur);
  for (let i = 0; i < pinYs.length; i += 1) {
    const y = pinYs[i]!;
    page.drawRectangle({
      x: x - 0.5,
      y: y - 1.5,
      width: maxW + 1,
      height: size + 2.5,
      color: rgb(1, 1, 1),
      borderWidth: 0,
    });
    const raw = fitted[i];
    if (!raw) continue;
    drawSafeText(page, fonts, raw, x, y, size, i === 0, rgb(0.05, 0.05, 0.08), 'left', maxW);
  }
}

/**
 * Format-7 Simple Invoice: pin splits "Bill T" + "o" so `Bill\s*To` never matches
 * and live Bill To is never stamped (demo dropped → empty cell). Wipe the party
 * value column and restamp billToLines at pin baselines.
 */
function stampInvoiceFormat7PartyBlock(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  if (!/^INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE$/i.test(face.code)) return;
  const lines = (
    data.billToLines?.length
      ? data.billToLines
      : data.consigneeLines?.length
        ? data.consigneeLines
        : []
  )
    .map((line) => String(line || '').replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  if (!lines.length) return;
  const x = 133.6;
  const size = 7.9;
  // Stop before Invoice No. @358.8 so party never eats the R of Reference.
  const maxW = 214;
  const pinYs = [703.8, 694.7, 685.7, 676.6];
  // Full wipe of pin party column (name/address/phone/credit).
  page.drawRectangle({
    x: x - 1,
    y: 674,
    width: maxW + 4,
    height: 36,
    color: rgb(1, 1, 1),
    borderWidth: 0,
  });
  const partyText = lines.join(' ');
  let partySize = size;
  let wrapped = wrapTextToWidth(fonts.latin, partyText, partySize, maxW, pinYs.length);
  while (
    partySize > 6.1 &&
    wrapped.join(' ').replace(/\s+/g, ' ').trim().length < partyText.replace(/\s+/g, ' ').trim().length
  ) {
    partySize -= 0.2;
    wrapped = wrapTextToWidth(fonts.latin, partyText, partySize, maxW, pinYs.length + 1);
  }
  // wrapTextToWidth fits the last line and can drop the tail — rebuild without clipping.
  {
    const words = partyText.split(/\s+/).filter(Boolean);
    const rebuilt: string[] = [];
    let current = '';
    for (const word of words) {
      const next = current ? `${current} ${word}` : word;
      if (fonts.latin.widthOfTextAtSize(next, partySize) <= maxW) {
        current = next;
        continue;
      }
      if (current) rebuilt.push(current);
      current = word;
    }
    if (current) rebuilt.push(current);
    wrapped = rebuilt;
  }
  for (let i = 0; i < wrapped.length; i += 1) {
    const y = pinYs[i] ?? (pinYs[pinYs.length - 1]! - (i - pinYs.length + 1) * (partySize + 1.1));
    const raw = wrapped[i]!;
    drawSafeText(
      page,
      fonts,
      raw,
      x,
      y,
      partySize,
      i === 0,
      rgb(0.05, 0.05, 0.08),
      'left',
      maxW,
    );
  }
  // Party / Invoice wipes can nick "Reference No." — restore the full label.
  drawSafeText(
    page,
    fonts,
    'Reference No.',
    347.8,
    661.9,
    7.9,
    false,
    rgb(0.05, 0.05, 0.08),
    'left',
    72,
  );
}

/**
 * Format-14/15: pin disclaimer @175.9,31.6 sits between Transfer-Funds floor H 38
 * and Printed By @22.1. Footer strip wipe / Powered-By wipe can nick it — restamp
 * last so the full line stays readable.
 */
function stampInvoiceFormat14ComputerGenerated(
  page: PDFPage,
  fonts: FaceFonts,
  code: string,
): void {
  if (
    !/^INVOICE_REPORT_FORMAT_14_INVOICE$|^INVOICE_REPORT_FORMAT_15_INVOICE_FCY$|^INVOICE_REPORT_FORMAT_17_INVOICE_JASPER$|^FG_INVOICE_FORMAT(?:1_RPM_REF_443|2_FCY_RPM_REF_490|3_FCY_RPM_REF_1012|3_RPM_REF_478|4_FCY_RPM_REF_1433|8_RPM_REF_1011|9_RPM_REF_1055)$/i.test(
      code,
    )
  ) {
    return;
  }
  const text =
    'This is a computer generated document and does not require a signature';
  const x = 175.9;
  const y = 31.6;
  const size = 7;
  const maxW = 250;
  page.drawRectangle({
    x: x - 0.5,
    y: y - 1.2,
    width: maxW + 1,
    height: size + 1.5,
    color: rgb(1, 1, 1),
    borderWidth: 0,
  });
  drawSafeText(
    page,
    fonts,
    text,
    x,
    y,
    size,
    false,
    rgb(0.05, 0.05, 0.08),
    'left',
    maxW,
  );
}

/**
 * Format-14/15: pin terms 1/2/7 cite FRESA DEMO INDIA PVT LTD and were stripped from
 * the measured face. Restamp with org name at pin baselines.
 */
function stampInvoiceFormat14Terms(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  if (
    !/^INVOICE_REPORT_FORMAT_14_INVOICE$|^INVOICE_REPORT_FORMAT_15_INVOICE_FCY$|^INVOICE_REPORT_FORMAT_17_INVOICE_JASPER$/i.test(
      face.code,
    )
  ) {
    return;
  }
  const org = officialCompanyName(data.companyName);
  if (!org || org === 'Company') return;
  const size = 7;
  const x = 25;
  const maxW = 545;
  const lines: Array<{ y: number; text: string }> = [
    {
      y: 191.2,
      text: `1. Kindly arrange DD, Cheques, Online payments favouring "${org}".`,
    },
    {
      y: 183.3,
      text: `2. Any discrepancies in the invoices to be notified to "${org}" within 7 working days from the date of invoice`,
    },
    {
      y: 127.8,
      text: `7. All transactions are governed under ${org}., terms and conditions.`,
    },
  ];
  for (const row of lines) {
    page.drawRectangle({
      x: x - 0.5,
      y: row.y - 1.5,
      width: maxW + 1,
      height: size + 2.5,
      color: rgb(1, 1, 1),
      borderWidth: 0,
    });
    drawSafeText(
      page,
      fonts,
      row.text,
      x,
      row.y,
      size,
      false,
      rgb(0.05, 0.05, 0.08),
      'left',
      maxW,
    );
  }
}

/**
 * Format-14/15: unlabeled left customer block under title (@24, 703.5→666). Wipe pin
 * 4G/DBS/Phone/GSTIN samples and restamp billTo (stop left of meta grid ~330).
 */
function stampInvoiceFormat14PartyBlock(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  if (
    !/^INVOICE_REPORT_FORMAT_14_INVOICE$|^INVOICE_REPORT_FORMAT_15_INVOICE_FCY$|^INVOICE_REPORT_FORMAT_17_INVOICE_JASPER$|^FG_INVOICE_FORMAT(?:1_RPM_REF_443|2_FCY_RPM_REF_490|3_FCY_RPM_REF_1012|3_RPM_REF_478|4_FCY_RPM_REF_1433|8_RPM_REF_1011|9_RPM_REF_1055)$/i.test(
      face.code,
    )
  ) {
    return;
  }
  const lines = (data.billToLines || []).filter(Boolean);
  if (!lines.length) return;
  const x = 24;
  const size = 7;
  // Stay clear of meta-grid left edge (~332).
  const maxW = 300;
  const pinYs = [703.5, 694.1, 684.8, 675.4, 666];
  page.drawRectangle({
    x: x - 0.5,
    y: 664,
    width: Math.min(maxW, 305) + 1,
    height: 48,
    color: rgb(1, 1, 1),
    borderWidth: 0,
  });
  const fitted = lines
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .slice(0, pinYs.length);
  for (let i = 0; i < fitted.length; i += 1) {
    const y = pinYs[i]!;
    const raw = fitted[i];
    if (!raw) continue;
    drawSafeText(
      page,
      fonts,
      raw,
      x,
      y,
      size,
      i === 0,
      rgb(0.05, 0.05, 0.08),
      'left',
      maxW,
    );
  }
}

/** Format-9: measured face truncates Telex terms at 120 glyphs — restamp pin string. */
function stampInvoiceFormat9TelexTerms(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
): void {
  if (!/^INVOICE_REPORT_FORMAT_9_STANDARD_INVOICE_USA$/i.test(face.code)) return;
  const pin =
    'Telex Released issued in USA: Please note that a local service charge of $50 applies, in addition to any carrier fees for telex release.';
  const x = 26;
  const size = 7;
  const inkColor = rgb(0.05, 0.05, 0.08);
  page.drawRectangle({
    x: 22,
    y: 176,
    width: 548,
    height: 50,
    color: rgb(1, 1, 1),
    borderWidth: 0,
  });
  const lines = [
    [221.3, 'Payment shall be made for full amount on or prior to due date, free of charges, without any deductions'],
    [213.4, 'All bank charges are for the account of the paying remitter'],
    [205.5, pin.slice(0, 108)],
    [197.5, pin.slice(108).trim()],
    [189.6, 'Payment before Delivery of Bill of Lading (Export) or containers (Import)'],
    [181.7, 'Please use Invoice Number or BL number for reference during payment'],
  ] as const;
  for (const [y, text] of lines) {
    if (!text) continue;
    drawSafeText(page, fonts, text, x, y, size, false, inkColor, 'left', 545);
  }
}

/** Format-11: measured face truncates Telex @120 — restamp full pin string @16.6,195. */
function stampInvoiceFormat11TelexTerms(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
): void {
  if (!/^INVOICE_REPORT_FORMAT_11_STANDARD_INVOICE_LAND$/i.test(face.code)) return;
  const pin =
    'Telex Released issued in USA: Please note that a local service charge of $50 applies, in addition to any carrier fees for telex release.';
  const x = 16.6;
  const y = 195;
  const size = 7.9;
  page.drawRectangle({
    x: x - 0.5,
    y: y - 1.5,
    width: 560,
    height: size + 2.5,
    color: rgb(1, 1, 1),
    borderWidth: 0,
  });
  drawSafeText(page, fonts, pin, x, y, size, false, rgb(0.05, 0.05, 0.08), 'left', 560);
}

/** Format-16: measured face truncates Telex @120 — restamp pin line @25,300.9. */
function stampInvoiceFormat16TelexTerms(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
): void {
  if (
    !/^INVOICE_REPORT_FORMAT_16_STANDARD_TAX_INVOICE_PREPRINTED$/i.test(face.code)
  ) {
    return;
  }
  const pin =
    'Telex Released issued in USA: Please note that a local service charge of $50 applies, in addition to any carrier fees for telex';
  const x = 25;
  const y = 300.9;
  const size = 7;
  page.drawRectangle({
    x: x - 0.5,
    y: y - 1.5,
    width: 545,
    height: size + 2.5,
    color: rgb(1, 1, 1),
    borderWidth: 0,
  });
  drawSafeText(page, fonts, pin, x, y, size, false, rgb(0.05, 0.05, 0.08), 'left', 545);
}

function stampInvoiceBankLeftColumn(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  opts: {
    codeRe: RegExp;
    x: number;
    size: number;
    maxW: number;
    pinYs: number[];
  },
): void {
  if (!opts.codeRe.test(face.code)) return;
  const company = officialCompanyName(data.companyName);
  if (!company || company === 'Company') return;
  const { x, size, maxW, pinYs } = opts;
  const addressParts = String(data.companyAddress || '')
    .split(/[,\n]/)
    .map((p) => p.trim().replace(/\s+/g, ' '))
    .filter(Boolean);
  const addressLines =
    addressParts.length <= 3
      ? addressParts
      : [
          addressParts[0]!,
          addressParts[1]!,
          addressParts.slice(2).join(', '),
        ];
  const fitBankLine = (raw: string): string => raw.replace(/\s+/g, ' ').trim();
  const packedAddress: string[] = [];
  let bankLine = '';
  const bankSlots = Math.max(1, pinYs.length - 1);
  for (const phrase of addressParts) {
    const next = bankLine ? `${bankLine}, ${phrase}` : phrase;
    if (bankLine && fonts.latin.widthOfTextAtSize(next, size) > maxW) {
      packedAddress.push(bankLine);
      bankLine = phrase;
    } else {
      bankLine = next;
    }
  }
  if (bankLine) packedAddress.push(bankLine);
  if (packedAddress.length > bankSlots) {
    const tail = packedAddress.splice(bankSlots - 1).join(', ');
    packedAddress.push(tail);
  }
  const lines = [fitBankLine(company), ...packedAddress.map((p) => fitBankLine(p))]
    .filter(Boolean)
    .slice(0, pinYs.length);
  const shift = invoiceFooterShiftAmount(page, 'y');
  const topY = Math.max(...pinYs) - shift;
  const bottomY = Math.min(...pinYs) - shift;
  page.drawRectangle({
    x: x - 1,
    y: bottomY - 1,
    width: maxW + 2,
    height: Math.max(10, topY - bottomY + 10),
    color: rgb(1, 1, 1),
    borderWidth: 0,
  });
  if (lines.length < 2 && addressParts.length === 0) {
    lines.push('—');
  }
  for (let i = 0; i < lines.length; i += 1) {
    const pinY = pinYs[i];
    if (pinY == null) break;
    const y = pinY - invoiceFooterShiftAmount(page, 'y');
    const raw = lines[i] || '';
    let drawSize = size;
    while (drawSize > 5.2 && fonts.latin.widthOfTextAtSize(raw, drawSize) > maxW) {
      drawSize -= 0.2;
    }
    drawSafeText(page, fonts, raw, x, y, drawSize, i === 0, rgb(0.05, 0.05, 0.08), 'left', maxW);
  }
}

/**
 * India-style / dense invoice charge grids: wipe pin demo rows under Charges/Charge
 * and restamp live `data.lines` with wrapped descriptions. Empty lines leave the
 * band blank (no Fresa demo restore). Format-1 Tax Invoice uses referenceAccurate.
 */
function shouldStampMeasuredInvoiceCharges(code: string): boolean {
  // All invoice-family measured faces when opened from a live invoice.
  // FG RPM pins use FG_STANDARD_ / FG_TAX_ / FG_SIMPLE_ / LAND_FREIGHT_ — not only FG_INVOICE_.
  return (
    /^(INVOICE_REPORT_FORMAT_|PURCHASE_INVOICE_|PROFORMA_INVOICE_|LEFTOVER_INVOICE_|LEFTOVER_PROFORMA_INVOICE_)/i.test(
      code,
    ) || isRpmInvoiceMeasuredCode(code)
  );
}

/** Container / cargo demo band between Container No header and Terms/Remarks/Bank. */
function resolveInvoiceMeasuredCargoBand(
  facePage: OfficialMeasuredFace['pages'][number],
): {
  top: number;
  bottom: number;
  headerY: number;
  /** Pin value baseline under the header (Format-3 TEMU @419.4). */
  valueY?: number;
  containerX: number;
  descriptionX: number;
  pcsX: number;
  weightX: number;
  volumeX: number;
  volumeWeightX?: number;
  size: number;
  pinUsesStc?: boolean;
  typeX?: number;
} | null {
  const texts = facePage.texts;
  // Accept "31.Container No", "Container No :", "Container Number", "Truck No.".
  const header =
    texts.find((run) =>
      /^(?:\d+\.?\s*)?(Container\s*No\.?|Container\s*Number)(?:\s*:)?$/i.test(
        String(run[0] || '').trim(),
      ),
    ) ||
    texts.find((run) =>
      /^(?:\d+\.?\s*)?Truck\s*No\.?(?:\s*:)?$/i.test(String(run[0] || '').trim()),
    );
  if (!header) return null;
  const headerY = header[2] || 0;
  const near = texts.filter((run) => Math.abs((run[2] || 0) - headerY) <= 4);
  const find = (re: RegExp) =>
    near.find((run) => re.test(String(run[0] || '').trim()));
  // Pin often splits "Weight" → "W"+"eight" and "Volume Weight" → "V"+"olume W"+"eight".
  const typeH = find(/^Type$/i);
  const descH = find(/^Description$/i);
  const pcsH = find(
    /^(Pcs|Pkgs?|Packages?|No\.?\s*of\s*(?:Pcs|Pkgs?|Packages?)(?:\s*Pack\s*Type)?)$/i,
  );
  const weightH =
    find(/^(Weight|G\.?\s*Weight(?:\s*Unit)?|Gross\s*Weight)$/i) ||
    near.find(
      (run) => /^W$/i.test(String(run[0] || '').trim()) && (run[1] || 0) < 480,
    ) ||
    near.find(
      (run) => /^eight$/i.test(String(run[0] || '').trim()) && (run[1] || 0) < 480,
    );
  const volumeWeightH =
    find(/^Volume\s*Weight$/i) ||
    near.find((run) => /^olume\s*W/i.test(String(run[0] || '').trim()));
  const volumeH =
    find(/^(Volume(?:\s*\(?\s*CBM\)?)?|CBM|Measurement)$/i) ||
    near.find(
      (run) =>
        /^V$/i.test(String(run[0] || '').trim()) &&
        (run[1] || 0) >= 480 &&
        !volumeWeightH,
    ) ||
    near.find((run) => /^olume\b/i.test(String(run[0] || '').trim()) && !/weight/i.test(String(run[0] || '')));
  const footer = texts
    .filter((run) => {
      const y = run[2] || 0;
      if (y >= headerY - 4) return false;
      return /^(Terms|Remarks|Bank Details|Beneficiary|ELECTRONIC|Payment shall)/i.test(
        String(run[0] || '').trim(),
      );
    })
    .sort((a, b) => (b[2] || 0) - (a[2] || 0))[0];
  // Stay above Remarks/Terms — never let cargo wipe eat the next section label.
  const bottom = (footer?.[2] ?? Math.max(80, headerY - 120)) + 10;
  // Keep well clear of header baselines so Container No / Description stay legible.
  // Cover pin cargo value glyphs (Format-3 TEMU @419.4 sits under header @430.2).
  // headerY-10 left those glyphs above the skip/wipe band.
  const top = headerY - 2.4;
  if (top <= bottom + 6) return null;
  // Pin value row sits under headers (Format-3 TEMU @17.2 under Container No @42).
  const valueRow = texts
    .filter((run) => {
      const y = run[2] || 0;
      const raw = String(run[0] || '').trim();
      if (!raw || raw.length < 2) return false;
      return y < headerY - 4 && y > bottom + 2;
    })
    .sort((a, b) => (b[2] || 0) - (a[2] || 0))[0];
  const valueY = valueRow?.[2];
  const pinVals =
    valueY != null
      ? texts
          .filter((run) => {
            const raw = String(run[0] || '').trim();
            return (
              Math.abs((run[2] || 0) - valueY) <= 2 &&
              raw.length > 1 &&
              !/^[:.\-–—]$/.test(raw)
            );
          })
          .sort((a, b) => (a[1] || 0) - (b[1] || 0))
      : [];
  const leftmostVal = pinVals[0];
  // Prefer pin value column X when present so Pcs/Weight land under their headers
  // (header X alone was putting "1" under Description when Weight was glyph-split).
  const pcsHeaderX = pcsH?.[1];
  const weightHeaderX =
    weightH && /^eight$/i.test(String(weightH[0] || ''))
      ? (weightH[1] || 0) - 14
      : weightH?.[1];
  const volumeHeaderX =
    volumeH && /^olume/i.test(String(volumeH[0] || ''))
      ? (volumeH[1] || 0) - 8
      : volumeH?.[1];
  const pinNear = (targetX: number | undefined, fallback: number) => {
    if (targetX == null) return fallback;
    const hit = pinVals.find((run) => Math.abs((run[1] || 0) - targetX) <= 28);
    return hit?.[1] ?? targetX;
  };
  const containerHeaderX = header[1] || 17;
  const containerPin = pinVals.find(
    (run) => Math.abs((run[1] || 0) - containerHeaderX) <= 24,
  );
  const containerX =
    containerPin?.[1] ??
    leftmostVal?.[1] ??
    Math.max(14, containerHeaderX - 4);
  const typeX = typeH?.[1];
  const pcsX = pinNear(pcsHeaderX, pcsHeaderX ?? 380);
  const weightX = pinNear(weightHeaderX, weightHeaderX ?? 430);
  const volumeX = volumeH ? pinNear(volumeHeaderX, volumeHeaderX ?? 500) : -1;
  const volumeWeightHeaderX = volumeWeightH?.[1];
  const volumeWeightX =
    volumeWeightHeaderX != null
      ? pinNear(volumeWeightHeaderX, volumeWeightHeaderX)
      : undefined;
  // Description values often start left of the Description header (Format-3 STC @115).
  const descHeaderX = descH?.[1] ?? 220;
  const descPin =
    pinVals.find(
      (run) =>
        Math.abs((run[1] || 0) - descHeaderX) <= 56 &&
        (/^STC:/i.test(String(run[0] || '').trim()) ||
          Math.abs((run[1] || 0) - descHeaderX) <= 20) &&
        !/^\d[\d,.]*$/.test(String(run[0] || '').trim()),
    ) ||
    pinVals.find(
      (run) =>
        (run[1] || 0) > containerX + 20 &&
        (run[1] || 0) < pcsX - 10 &&
        (typeH?.[1] == null || Math.abs((run[1] || 0) - (typeH[1] || 0)) > 20) &&
        !/^\d[\d,.]*$/.test(String(run[0] || '').trim()),
    );
  const descriptionX = descPin?.[1] ?? Math.min(descHeaderX, Math.max(containerX + 90, 110));
  return {
    top,
    bottom,
    headerY,
    valueY,
    containerX,
    descriptionX,
    pcsX,
    weightX,
    volumeX,
    volumeWeightX,
    size: (valueRow?.[3] as number | undefined) || (header[3] as number | undefined) || 7.9,
    pinUsesStc: pinVals.some((run) => /^STC:/i.test(String(run[0] || '').trim())),
    typeX,
  };
}

type InvoiceMeasuredTaxSummary = {
  headerY: number;
  bottom: number;
  left: number;
  amountRightX: number;
  amountX: number;
  codeX: number;
  size: number;
  amountYs: number[];
};

/** Separate Tax | Amount box under the charge grid (Format-3 / 1 / 11). */
function resolveInvoiceMeasuredTaxSummary(
  facePage: OfficialMeasuredFace['pages'][number],
  chargeHeaderY: number,
): InvoiceMeasuredTaxSummary | null {
  const texts = facePage.texts;
  const taxHeader = texts
    .filter((run) => {
      const y = run[2] || 0;
      const x = run[1] || 0;
      return (
        y < chargeHeaderY - 18 &&
        y > 80 &&
        x > 280 &&
        /^Tax$/i.test(String(run[0] || '').trim())
      );
    })
    .sort((a, b) => (b[2] || 0) - (a[2] || 0))[0];
  if (!taxHeader) return null;
  const headerY = taxHeader[2] || 0;
  const size = (taxHeader[3] as number | undefined) || 7.9;
  const wordsY =
    texts
      .filter((run) => {
        const y = run[2] || 0;
        return (
          y < headerY - 4 &&
          /(?:Dirham|Rupee|Dollar|Only)$/i.test(String(run[0] || '').trim())
        );
      })
      .map((run) => run[2] || 0)
      .sort((a, b) => b - a)[0] ?? headerY - 28;
  const valueRuns = texts.filter((run) => {
    const y = run[2] || 0;
    const x = run[1] || 0;
    const raw = String(run[0] || '').trim();
    return y < headerY - 2 && y > wordsY + 2 && x > 280 && raw.length > 0;
  });
  const amountRuns = valueRuns.filter((run) =>
    /^\d{1,3}(?:,\d{3})*(?:\.\d{2,3})$/.test(String(run[0] || '').trim()),
  );
  const codeRun = valueRuns
    .filter((run) => !/^\d/.test(String(run[0] || '').trim()))
    .sort((a, b) => (a[1] || 0) - (b[1] || 0))[0];
  const amountHeader = texts.find(
    (run) =>
      Math.abs((run[2] || 0) - headerY) <= 3 &&
      /Amount/i.test(String(run[0] || '').trim()),
  );
  const amountYs = [
    ...new Set(amountRuns.map((run) => Math.round((run[2] || 0) * 10) / 10)),
  ].sort((a, b) => b - a);
  const amountRightX = amountRuns.length
    ? Math.max(
        ...amountRuns.map(
          (run) =>
            (run[1] || 0) +
            fontsWidthApprox(String(run[0] || ''), (run[3] as number | undefined) || size),
        ),
      )
    : (amountHeader?.[1] || 520) + 52;
  return {
    headerY,
    bottom: wordsY + 4,
    left: Math.min(taxHeader[1] || 480, codeRun?.[1] || taxHeader[1] || 480) - 8,
    amountRightX,
    amountX: amountRuns[0]?.[1] || amountHeader?.[1] || 520,
    codeX: codeRun?.[1] || taxHeader[1] || 482,
    size,
    amountYs: amountYs.length ? amountYs : [headerY - 10.7],
  };
}

type InvoiceMeasuredChargeBand = {
  top: number;
  bottom: number;
  headerY: number;
  headerX: number;
  sacX?: number;
  /** Format-7 "Unit" column (PER / SHIPMENT) — distinct from Qty. */
  unitX?: number;
  qtyX?: number;
  rateX?: number;
  totalX?: number;
  taxX?: number;
  currencyX?: number;
  exRateX?: number;
  fcyX?: number;
  /** Right edge for amount figures (pin amounts are right-aligned). */
  amountRightX?: number;
  descX: number;
  descMaxW: number;
  pinDescRuns: OfficialMeasuredFace['pages'][number]['texts'];
  size: number;
};

/**
 * Restroke charge-table rules erased by the value wipe.
 * `bandBottom` is the floor of the *used* charge rows so empty pin rows stay
 * wiped (table height follows live charge count).
 */
/** Live charge rows that outgrew the pin pitch. Restroke uses these bottoms. */
type InvoiceLiveChargeGrid = {
  headerBottom: number;
  rowBottoms: number[];
  left: number;
  right: number;
  shift: number;
};

const invoiceLiveChargeGrid = new WeakMap<PDFPage, InvoiceLiveChargeGrid>();

function restrokeInvoiceChargeGrid(
  page: PDFPage,
  facePage: OfficialMeasuredFace['pages'][number],
  bandTop: number,
  bandBottom: number,
  yShift = 0,
): void {
  // Charge pins (Format-3) split each row into 3 H segments and leave short
  // Total-cell stubs below the data rows. Snap to outer V edges and ignore
  // stub-only H runs so joins and floating boxes do not reappear.
  const live = invoiceLiveChargeGrid.get(page);
  const liveShift = live ? live.shift : yShift;
  console.log(
    'live-grid',
    JSON.stringify({
      hasLive: Boolean(live),
      yShift,
      liveShift,
      headerBottom: live?.headerBottom,
      rowBottoms: live?.rowBottoms,
      bandTop,
      bandBottom,
    }),
  );
  restrokeInvoiceTableGrid(page, facePage, bandTop, bandBottom, {
    snapFullWidth: true,
    yShift: liveShift,
    skipInteriorH: live
      ? {
          below: Math.min(...live.rowBottoms, bandBottom) - liveShift - 1.2,
          above: live.headerBottom - liveShift - 0.4,
        }
      : undefined,
  });
  if (!live) return;
  const color = ink(0, 0, 0);
  const drawnBottom = bandBottom - liveShift;
  const drawnTop = bandTop - liveShift;
  for (const rowBottom of live.rowBottoms) {
    const y = rowBottom - liveShift;
    if (y < drawnBottom - 1.5 || y > drawnTop + 1) continue;
    page.drawLine({
      start: { x: live.left, y },
      end: { x: live.right, y },
      thickness: 0.55,
      color,
    });
  }
}

/** Restroke Container/Pcs/Weight cargo cell rules after the value wipe. */
function restrokeInvoiceCargoGrid(
  page: PDFPage,
  facePage: OfficialMeasuredFace['pages'][number],
  bandTop: number,
  bandBottom: number,
): void {
  restrokeInvoiceTableGrid(page, facePage, bandTop, bandBottom, {
    snapFullWidth: true,
  });
}

/** Vertical rules that cross a table band, merged when the pin split one rule. */
function invoiceVerticalRuleXs(
  facePage: OfficialMeasuredFace['pages'][number],
  bandBottom: number,
  bandTop: number,
): number[] {
  const xs: number[] = [];
  for (const line of facePage.lines || []) {
    const x1 = line[0];
    const y1 = line[1];
    const x2 = line[2];
    const y2 = line[3];
    if (Math.abs(x1 - x2) > 0.8) continue;
    const minY = Math.min(y1, y2);
    const maxY = Math.max(y1, y2);
    if (maxY < bandBottom - 2 || minY > bandTop + 2) continue;
    if (maxY - minY < 6) continue;
    xs.push(x1);
  }
  const sorted = xs.sort((a, b) => a - b);
  const merged: number[] = [];
  for (const x of sorted) {
    const prev = merged[merged.length - 1];
    if (prev == null || x - prev > 0.8) merged.push(x);
    else merged[merged.length - 1] = (prev + x) / 2;
  }
  return merged;
}

/** Cell that contains a header x, using the pin vertical rules as the edges. */
function invoiceCellForHeaderX(
  rules: number[],
  colX: number,
  fallbackW: number,
): { left: number; right: number; width: number } {
  const leftRule = [...rules].reverse().find((x) => x <= colX + 1.5);
  const rightRule = rules.find((x) => x > colX + 1.5);
  const left = leftRule != null ? leftRule + 2.2 : colX;
  const right = rightRule != null ? rightRule - 2.2 : colX + fallbackW;
  return { left, right, width: Math.max(16, right - left) };
}

function restrokeInvoiceTableGrid(
  page: PDFPage,
  facePage: OfficialMeasuredFace['pages'][number],
  bandTop: number,
  bandBottom: number,
  opts?: {
    snapFullWidth?: boolean;
    minSpanRatio?: number;
    yShift?: number;
    /** Drop pin row rules that would cut wrapped live charge text. */
    skipInteriorH?: { below: number; above: number };
  },
): void {
  const color = ink(0, 0, 0);
  const yShift = opts?.yShift || 0;
  // Pin charge grids are often fragmented (Format-3: 3 H segments per row).
  // Merge same-baseline H runs into one stroke and draw V rules as a single
  // continuous clip so gaps at column joins do not look like broken borders.
  const hBuckets = new Map<number, { x1: number; x2: number; width: number }>();
  const vBuckets = new Map<
    number,
    { y1: number; y2: number; width: number }
  >();
  const bucketKey = (value: number, keys: number[], tol: number) => {
    const hit = keys.find((key) => Math.abs(key - value) <= tol);
    return hit ?? Math.round(value * 10) / 10;
  };
  for (const line of facePage.lines || []) {
    const [x1, rawY1, x2, rawY2, , , , width] = line;
    const y1 = rawY1 - yShift;
    const y2 = rawY2 - yShift;
    const minY = Math.min(y1, y2);
    const maxY = Math.max(y1, y2);
    const minX = Math.min(x1, x2);
    const maxX = Math.max(x1, x2);
    const thick = Math.max(0.4, Math.min(width || 0.5, 1.2));
    const isH = Math.abs(y1 - y2) <= 0.75 && maxX - minX > 20;
    const isV = Math.abs(x1 - x2) <= 0.75 && maxY - minY > 4;
    if (isH) {
      if (y1 < bandBottom - 1 || y1 > bandTop + 2) continue;
      if (
        opts?.skipInteriorH &&
        y1 > opts.skipInteriorH.below &&
        y1 < opts.skipInteriorH.above
      ) {
        continue;
      }
      const key = bucketKey(y1, [...hBuckets.keys()], 0.6);
      const prev = hBuckets.get(key);
      if (!prev) hBuckets.set(key, { x1: minX, x2: maxX, width: thick });
      else {
        prev.x1 = Math.min(prev.x1, minX);
        prev.x2 = Math.max(prev.x2, maxX);
        prev.width = Math.max(prev.width, thick);
      }
      continue;
    }
    if (isV) {
      if (maxY < bandBottom - 1 || minY > bandTop + 1) continue;
      const key = bucketKey(x1, [...vBuckets.keys()], 0.7);
      const top = Math.min(maxY, bandTop + 2);
      const bottom = Math.max(minY, bandBottom - 1);
      if (top - bottom < 2) continue;
      const prev = vBuckets.get(key);
      if (!prev) vBuckets.set(key, { y1: bottom, y2: top, width: thick });
      else {
        prev.y1 = Math.min(prev.y1, bottom);
        prev.y2 = Math.max(prev.y2, top);
        prev.width = Math.max(prev.width, thick);
      }
    }
  }
  let outerLeft = Infinity;
  let outerRight = -Infinity;
  for (const [x] of vBuckets) {
    outerLeft = Math.min(outerLeft, x);
    outerRight = Math.max(outerRight, x);
  }
  for (const run of hBuckets.values()) {
    outerLeft = Math.min(outerLeft, run.x1);
    outerRight = Math.max(outerRight, run.x2);
  }
  const tableWidth =
    Number.isFinite(outerLeft) && Number.isFinite(outerRight)
      ? outerRight - outerLeft
      : 0;
  const minSpan =
    opts?.minSpanRatio != null && tableWidth > 40
      ? tableWidth * opts.minSpanRatio
      : 0;
  const snap = Boolean(opts?.snapFullWidth) && tableWidth > 40;
  for (const [y, run] of hBuckets) {
    if (minSpan > 0 && run.x2 - run.x1 < minSpan) continue;
    const x1 = snap ? outerLeft : run.x1;
    const x2 = snap ? outerRight : run.x2;
    page.drawLine({
      start: { x: x1, y },
      end: { x: x2, y },
      thickness: run.width,
      color,
    });
  }
  for (const [x, run] of vBuckets) {
    // Format-3: outer/column Vs stop at the last pin demo row (~483) while the
    // Total amount sits lower — stretch main charge Vs through usedBottom so the
    // empty rows and total stay boxed. Leave short Total-only stubs (y2≪bandTop).
    if (opts?.snapFullWidth && run.y2 >= bandTop - 15) {
      run.y1 = Math.min(run.y1, bandBottom - 1);
      run.y2 = Math.max(run.y2, bandTop + 2);
    }
    page.drawLine({
      start: { x, y: run.y2 },
      end: { x, y: run.y1 },
      thickness: run.width,
      color,
    });
  }
}

function invoiceLiveChargeTotal(data: OfficialFaceData): string {
  // Prefer sum of charge lines when the face includes them; fall back to explicit total.
  let sum = 0;
  let any = false;
  for (const line of data.lines || []) {
    const raw = String(line.amount || '')
      .replace(/,/g, '')
      .replace(/[^\d.-]/g, '')
      .trim();
    if (!raw) {
      const qty = Number(String(line.qty || '').replace(/,/g, ''));
      const rate = Number(
        String((line as { rate?: string }).rate || '')
          .replace(/,/g, '')
          .replace(/[^\d.-]/g, ''),
      );
      if (Number.isFinite(qty) && Number.isFinite(rate) && String(line.qty || '').trim()) {
        sum += qty * rate;
        any = true;
      }
      continue;
    }
    const n = Number(raw);
    if (!Number.isFinite(n)) continue;
    sum += n;
    any = true;
  }
  if (any) {
    return sum.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }
  return String(data.total || '').trim();
}

/** Footer shift after a charge table grows past the pin Total row. */
const invoiceChargeFooterShift = new WeakMap<
  PDFPage,
  { axis: 'x' | 'y'; shift: number }
>();

function invoiceFooterShiftAmount(
  page: PDFPage,
  axis: 'x' | 'y',
): number {
  const hit = invoiceChargeFooterShift.get(page);
  return hit && hit.axis === axis ? hit.shift : 0;
}

const invoiceMetaShift = new WeakMap<PDFPage, Array<{ belowY: number; extra: number }>>();
/** Charge grid + footer moved down so wrapped party rows stay above Charges. */
const invoiceChargeBlockShift = new WeakMap<PDFPage, number>();

function invoiceChargeBlockShiftAmount(page: PDFPage): number {
  return invoiceChargeBlockShift.get(page) || 0;
}

function invoiceMetaShiftAt(page: PDFPage, y: number): number {
  const steps = invoiceMetaShift.get(page);
  if (!steps?.length) return 0;
  return steps.reduce((sum, step) => (y < step.belowY ? sum + step.extra : sum), 0);
}

function invoiceWrapLineCount(
  fonts: FaceFonts,
  text: string,
  size: number,
  maxW: number,
): number {
  const words = String(text || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (!words.length) return 0;
  let lines = 1;
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (current && fonts.latin.widthOfTextAtSize(next, size) > maxW) {
      lines += 1;
      current = word;
    } else {
      current = next;
    }
  }
  return lines;
}

/** Make room under wrapped Shipper/Consignee so the next meta row is not overwritten. */
function prepareInvoicePartyMetaShift(
  page: PDFPage,
  fonts: FaceFonts,
  facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  if (!data.entityBound) return;
  if ((Number(face.rotateDeg) || 0) === 90) return;
  if (!/^INVOICE_REPORT_FORMAT_(3|4|5|8)_/i.test(face.code)) return;
  const shipper = (data.shipperLines || []).filter(Boolean).join(', ');
  const consignee = (data.consigneeLines || []).filter(Boolean).join(', ');
  const partyLabels = facePage.texts
    .filter((run) => /^(Shipper|Consignee)\b/i.test(String(run[0] || '').trim()))
    .sort((a, b) => (b[2] || 0) - (a[2] || 0));
  if (!partyLabels.length) return;
  const chargeHeader = facePage.texts
    .filter((run) => /^(Charges?|Charge Description)\b/i.test(String(run[0] || '').trim()))
    .map((run) => run[2] || 0)
    .sort((a, b) => b - a)[0];
  const steps: Array<{ belowY: number; extra: number }> = [];
  let carried = 0;
  const seenPartyY: number[] = [];
  for (const label of partyLabels) {
    const pinY = label[2] || 0;
    // Shipper and Consignee share one baseline on Format-3/5. Count that row once.
    if (seenPartyY.some((y) => Math.abs(y - pinY) <= 2)) continue;
    seenPartyY.push(pinY);
    const rowLabels = partyLabels.filter((run) => Math.abs((run[2] || 0) - pinY) <= 2);
    let extra = 0;
    for (const rowLabel of rowLabels) {
      const ly = (rowLabel[2] || 0) - carried;
      const lx = rowLabel[1] || 0;
      const value =
        /^Shipper\b/i.test(String(rowLabel[0] || '')) ? shipper : consignee;
      if (!value) continue;
      const nextOnRow = facePage.texts
        .filter((run) => {
          const raw = String(run[0] || '').trim();
          return (
            Math.abs((run[2] || 0) - (rowLabel[2] || 0)) <= 2 &&
            (run[1] || 0) > lx + 40 &&
            /^(Job|Shipment|Consignee|Shipper|Origin|Destination|Place|Port|HBL|MBL)/i.test(raw)
          );
        })
        .map((run) => run[1] || 0)
        .sort((a, b) => a - b)[0];
      const valueX = lx + 88;
      const maxW = Math.max(90, (nextOnRow ?? face.widthPt - 16) - valueX - 8);
      const lines = invoiceWrapLineCount(fonts, value, 7.2, maxW);
      const nextBelow = facePage.texts
        .filter((run) => {
          const y = run[2] || 0;
          const raw = String(run[0] || '').trim();
          return y < (rowLabel[2] || 0) - 2 && /^(Job|Shipment|Consignee|Notify|Shipper|ETD|MBL|HBL|Place|Port)\b/i.test(raw);
        })
        .map((run) => run[2] || 0)
        .sort((a, b) => b - a)[0];
      const gap = nextBelow != null ? ly - (nextBelow - carried) : 12;
      const need = lines <= 1 ? 10 : 6 + lines * 10.2;
      extra = Math.max(extra, Math.max(0, need - gap));
    }
    if (extra > 0.6) {
      steps.push({ belowY: pinY - 1.5, extra });
      carried += extra;
    }
  }
  function topSafe(labels: typeof partyLabels): number {
    return Math.max(...labels.map((run) => run[2] || 0));
  }
  if (!steps.length) return;
  const chargeY = chargeHeader ?? 520;
  const lowestMeta = facePage.texts
    .filter((run) => {
      const y = run[2] || 0;
      const raw = String(run[0] || '').trim();
      return (
        y > chargeY + 8 &&
        y < topSafe(partyLabels) &&
        /^(Job|Shipment|Notify|MBL|HBL|Place|Port|Vessel|ETD|ETA|Narration|Reference|Currency|INCO|IGM|PO|Remarks|Total No)/i.test(
          raw,
        )
      );
    })
    .map((run) => run[2] || 0)
    .sort((a, b) => a - b)[0];
  const room = Math.max(0, (lowestMeta ?? chargeY + 28) - (chargeY + 16));
  let overflow = Math.max(0, carried - room);
  const remarksPin = facePage.texts.find((run) =>
    /^Remarks\b/i.test(String(run[0] || '').trim()),
  );
  // Only Remarks that sit above Charges can collide with the charge header.
  // Format-3 Remarks sit under cargo — using that Y shoved the charge table off the page.
  if (remarksPin && (remarksPin[2] || 0) > chargeY + 4) {
    const remarksDraw = (remarksPin[2] || 0) - carried;
    overflow = Math.max(overflow, chargeY + 18 - remarksDraw);
  }
  if (overflow > 0.6) {
    shiftInvoicePinFooter(page, fonts, facePage, face, 'y', chargeY + 10, overflow);
    invoiceChargeBlockShift.set(page, overflow);
    wipeBox(
      page,
      { x: 12, y: chargeY - 8, width: face.widthPt - 24, height: 24 },
      0.4,
      null,
    );
  }
  invoiceMetaShift.set(page, steps);
  const floor = chargeY + 6;
  const top = Math.max(...partyLabels.map((run) => (run[2] || 0) - 2));
  wipeBox(
    page,
    { x: 14, y: floor, width: face.widthPt - 28, height: Math.max(8, top - floor) },
    0.4,
    null,
  );
  for (const rect of facePage.rects || []) {
    const ry = Number(rect[1] || 0);
    const rh = Number(rect[3] || 0);
    const rw = Number(rect[2] || 0);
    if (Number(rect[7] || 0) !== 1 || rw < 180) continue;
    if (ry < chargeY + 14) continue;
    if (ry + rh < floor || ry > top) continue;
    page.drawRectangle({
      x: Number(rect[0] || 0),
      y: ry,
      width: rw,
      height: rh,
      color: ink(Number(rect[4] || 0), Number(rect[5] || 0), Number(rect[6] || 0)),
      borderWidth: 0,
    });
  }
  // Format-3 pin meta panel is a light-blue wash the extractor does not store as a rect.
  if (/^INVOICE_REPORT_FORMAT_3_/i.test(face.code)) {
    const panelBottom = 537 - invoiceChargeBlockShiftAmount(page);
    const panelColor = rgb(177 / 255, 224 / 255, 1);
    invoicePanelWipe.set(page, { y0: panelBottom, y1: 716.6, color: panelColor });
    page.drawRectangle({
      x: 16,
      y: panelBottom,
      width: 562,
      height: Math.max(24, 716.6 - panelBottom),
      color: panelColor,
      borderWidth: 0,
    });
  }
  for (const run of facePage.texts) {
    const raw = String(run[0] || '').trim();
    const y = run[2] || 0;
    const inFormat3Panel =
      /^INVOICE_REPORT_FORMAT_3_/i.test(face.code) && y <= 716.6 && y >= floor;
    if (!inFormat3Panel && (y >= top || y <= floor)) continue;
    if (inFormat3Panel && y <= floor) continue;
    const shift = invoiceMetaShiftAt(page, y);
    const keep =
      raw === ':' ||
      /^(Bill\s*To|Job|Shipment|Consignee|Shipper|Notify|MBL|HBL|MAWB|HAWB|Place|Port|Vessel|Voyage|ETD|ETA|Narration|Reference|Currency|INCO|IGM|PO|BOE|Origin|Destination|Department|TRN|Date|House|Master|Number|Weight|Volume|Final|Customer|Remarks)/i.test(
        raw,
      );
    if (!keep) continue;
    drawSafeText(
      page,
      fonts,
      raw,
      run[1] || 0,
      y - shift,
      (run[3] as number | undefined) || 8,
      false,
      rgb(0.05, 0.05, 0.08),
      'left',
      180,
    );
  }
}

function restoreInvoiceWireHeading(
  page: PDFPage,
  fonts: FaceFonts,
  facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  if (!data.entityBound) return;
  if ((Number(face.rotateDeg) || 0) === 90) return;
  const heading = facePage.texts.find((run) =>
    /^ELECTRONIC\s*&\s*WIRE TRANSFER INFORMATION$/i.test(String(run[0] || '').trim()),
  );
  if (!heading) return;
  const y = (heading[2] || 0) - invoiceFooterShiftAmount(page, 'y');
  wipeBox(page, { x: (heading[1] || 16) - 1, y: y - 1.5, width: 280, height: 12 }, 0.3, null);
  drawSafeText(
    page,
    fonts,
    'ELECTRONIC & WIRE TRANSFER INFORMATION',
    heading[1] || 16.6,
    y,
    (heading[3] as number | undefined) || 7.9,
    true,
    rgb(0.05, 0.05, 0.08),
    'left',
    280,
  );
}

function restoreInvoiceFormat8MetaLabels(
  page: PDFPage,
  fonts: FaceFonts,
  facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  if (!/^INVOICE_REPORT_FORMAT_8_/i.test(face.code) || !data.entityBound) return;
  const labels = [
    'Invoice Date',
    'Paymet Due Date',
    'Job Number',
    'Job Date',
    'Master Number',
    'House No.',
    'Number of Packs',
    'Weight in Kgs',
    'Voyage / Flight No.',
    'Volume in CBM',
      'Vessel / Flight',
    ];
  for (const name of labels) {
    const run = facePage.texts.find((item) => String(item[0] || '').trim() === name);
    if (!run) continue;
    const y = (run[2] || 0) - invoiceMetaShiftAt(page, run[2] || 0);
    const labelW = Math.min(
      name.startsWith('Voyage') || name.startsWith('Vessel') ? 96 : 88,
      Math.max(36, fonts.latin.widthOfTextAtSize(name, (run[3] as number | undefined) || 8) + 4),
    );
    wipeBox(page, { x: (run[1] || 0) - 1, y: y - 1.4, width: labelW, height: 10 }, 0.2, null);
    drawSafeText(
      page,
      fonts,
      name,
      run[1] || 0,
      y,
      (run[3] as number | undefined) || 8,
      false,
      rgb(0.05, 0.05, 0.08),
      'left',
      labelW,
    );
  }
}

const invoiceFooterPinSkipRe =
  /FRESA|4G\s*LOGISTICS|YOUR COMPANY NAME|HDFC|ABA:XXXXXX|^:?\s*CHENNAI\.?$|X{5,}|GST18-|TCNU\d+|TEMU\d+|THC\s*CHARGES|DOCUMENTATION\s*CHARGES|DELIVERY\s*ORDER\s*CHARGES|HANDLING\s*CHARGES|BOE\s*\d+|473A|BUR DUBAI|500138|125\s*PACKAGES|18,?000|FREIGHT\s*CHARGE|LOCAL\s*CHARGES|SEA\s*FREIGHT\s*CHARGE|TERMINAL\s*HANDLING|EMAIL\s*SERVICE\s*CHARGE|CONTAINER\s*CLEANING|SEAL\s*FEE|^BILL OF LADING$|17,?384\.00|4,?776\.00|10,?510\.00|756\.16|Dirham\s+Seven|Rupee\s+(?:Seventeen|Four)|(?:Dirham|Rupee|Dollar|INR|USD|AED).+\bOnly$/i;

/**
 * Wipe pin footer chrome from the Total row downward/outward and redraw it
 * shifted so a grown charge table does not collide with Total / Terms / Bank.
 */
function shiftInvoicePinFooter(
  page: PDFPage,
  fonts: FaceFonts,
  facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  axis: 'x' | 'y',
  pinAnchor: number,
  shift: number,
): void {
  if (!(shift > 0.4)) return;
  const prev = invoiceChargeFooterShift.get(page);
  const totalShift = (prev && prev.axis === axis ? prev.shift : 0) + shift;
  invoiceChargeFooterShift.set(page, { axis, shift: totalShift });
  shift = totalShift;
  const rot = Number(face.rotateDeg) || 0;
  const keepFrom =
    axis === 'x'
      ? Math.min(
          face.widthPt - 8,
          facePage.texts
            .filter((run) => /^Printed By\b/i.test(String(run[0] || '').trim()))
            .map((run) => run[1] || face.widthPt)[0] ?? face.widthPt - 8,
        )
      : 40;
  if (axis === 'x') {
    wipeBox(
      page,
      {
        x: pinAnchor - 2,
        y: 14,
        width: Math.max(8, keepFrom - pinAnchor + 1),
        height: face.heightPt - 28,
      },
      0.5,
      null,
    );
  } else {
    wipeBox(
      page,
      {
        x: 12,
        y: Math.max(36, 36),
        width: face.widthPt - 24,
        height: Math.max(8, pinAnchor + 8 - 36),
      },
      0.5,
      null,
    );
  }
  for (const line of facePage.lines || []) {
    const [x1, y1, x2, y2, r, g, b, width] = line;
    const minA = axis === 'x' ? Math.min(x1, x2) : Math.min(y1, y2);
    const maxA = axis === 'x' ? Math.max(x1, x2) : Math.max(y1, y2);
    if (minA < pinAnchor - 3) continue;
    if (axis === 'x' && minA >= keepFrom - 1) continue;
    if (axis === 'y' && maxA > pinAnchor + 10) continue;
    page.drawLine({
      start: {
        x: axis === 'x' ? x1 + shift : x1,
        y: axis === 'y' ? y1 - shift : y1,
      },
      end: {
        x: axis === 'x' ? x2 + shift : x2,
        y: axis === 'y' ? y2 - shift : y2,
      },
      thickness: Math.max(0.4, Math.min(width || 0.6, 2)),
      color: ink(r, g, b),
    });
  }
  for (const rect of facePage.rects || []) {
    const x = Number(rect[0] || 0);
    const y = Number(rect[1] || 0);
    const w = Number(rect[2] || 0);
    const h = Number(rect[3] || 0);
    const anchor = axis === 'x' ? x : y;
    if (anchor < pinAnchor - 3) continue;
    if (axis === 'x' && x >= keepFrom - 1) continue;
    if (axis === 'y' && y + h > pinAnchor + 10) continue;
    page.drawRectangle({
      x: axis === 'x' ? x + shift : x,
      y: axis === 'y' ? y - shift : y,
      width: w,
      height: h,
      borderWidth: 0.5,
      borderColor: ink(
        Number(rect[4] || 0),
        Number(rect[5] || 0),
        Number(rect[6] || 0),
      ),
    });
  }
  for (const run of facePage.texts || []) {
    const text = plainLabel(String(run[0] || '')).trim();
    if (!text) continue;
    const x = run[1] || 0;
    const y = run[2] || 0;
    const size = (run[3] as number | undefined) || 8;
    const bold = Boolean(run[4]);
    if (axis === 'x') {
      if (x < pinAnchor - 1 || x >= keepFrom - 1) continue;
    } else if (y > pinAnchor + 6 || y < 42) {
      continue;
    }
    if (
      invoiceFooterPinSkipRe.test(text) ||
      isFresaIdentityText(text) ||
      /NSA\.JEA|PLMAAJEA|HBL NO|SHIPMENT FROM INDIA|128\s*\/\s*12|987898|XXXXXXXX|0198766|9877777|9876666|^(?:\.\s*){2,}|^…+$|^(ACCOUNT|SWIFT ID|WIRE TRANSFER ROUTING|ACH\/DOMESTIC)/i.test(
        text,
      )
    ) {
      continue;
    }
    if (/^\d{1,3}(?:,\d{3})*(?:\.\d{2,3})$/.test(text)) continue;
    drawSafeText(
      page,
      fonts,
      text,
      axis === 'x' ? x + shift : x,
      axis === 'y' ? y - shift : y,
      size,
      bold,
      rgb(0.05, 0.05, 0.08),
      'left',
      undefined,
      rot,
    );
  }
}

function invoiceAmountInWords(amountText: string, currency: string): string {
  const number = Number(String(amountText || '').replace(/,/g, ''));
  if (!Number.isFinite(number)) return '';
  const abs = Math.abs(number);
  const whole = Math.floor(abs + 1e-8);
  const minor = Math.round((abs - whole) * 100);
  const code = String(currency || '').toUpperCase();
  const under100 = (value: number): string => {
    const small = [
      'Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
      'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen',
    ];
    const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    if (value < 20) return small[value] || 'Zero';
    const ten = Math.floor(value / 10);
    const rest = value % 10;
    return rest ? `${tens[ten]}-${small[rest]}` : tens[ten] || '';
  };
  const under1000 = (value: number): string => {
    if (value < 100) return under100(value);
    const hundred = Math.floor(value / 100);
    const rest = value % 100;
    return rest ? `${under100(hundred)} Hundred ${under100(rest)}` : `${under100(hundred)} Hundred`;
  };
  const english = (value: number): string => {
    if (value === 0) return 'Zero';
    const scales: Array<[number, string]> = [
      [1_000_000_000, 'Billion'],
      [1_000_000, 'Million'],
      [1_000, 'Thousand'],
    ];
    const parts: string[] = [];
    let left = value;
    for (const [size, name] of scales) {
      if (left >= size) {
        parts.push(`${under1000(Math.floor(left / size))} ${name}`);
        left %= size;
      }
    }
    if (left) parts.push(under1000(left));
    return parts.join(' ');
  };
  const units: Record<string, [string, string]> = {
    INR: ['Rupees', 'Paise'],
    USD: ['Dollars', 'Cents'],
    AED: ['Dirhams', 'Fils'],
    EUR: ['Euros', 'Cents'],
    GBP: ['Pounds', 'Pence'],
  };
  const [major, minorName] = units[code] || ['Units', 'Cents'];
  const words = english(whole);
  if (!minor) return `${major} ${words} Only`;
  return `${major} ${words} and ${english(minor)} ${minorName} Only`;
}

function stampInvoiceCombinedInvNo(
  page: PDFPage,
  fonts: FaceFonts,
  facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  liveNo: string,
  frame?: PageFrame | null,
): void {
  const live = String(liveNo || '').trim();
  if (!live) return;
  const rot = Number(face.rotateDeg) || 0;
  for (const run of facePage.texts) {
    const raw = String(run[0] || '').trim();
    if (!/^INV\s*No\.?\s*:/i.test(raw)) continue;
    const x = run[1] || 0;
    const y = run[2] || 0;
    const size = (run[3] as number | undefined) || 8;
    wipeBox(
      page,
      { x: x - 1, y: y - 1.5, width: Math.max(120, raw.length * size * 0.52), height: size + 4 },
      1,
      frame,
    );
    drawSafeText(
      page,
      fonts,
      `INV No. : ${live}`,
      x,
      y,
      size,
      true,
      rgb(0.05, 0.05, 0.08),
      'left',
      180,
      rot,
    );
  }
}

function stampInvoiceAmountInWords(
  page: PDFPage,
  fonts: FaceFonts,
  facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  drawSize: number,
  inkColor: ReturnType<typeof rgb>,
): void {
  if (!data.entityBound) return;
  const liveTotal = invoiceLiveChargeTotal(data);
  if (!liveTotal) return;
  const words = invoiceAmountInWords(
    liveTotal,
    String(data.currencyCode || data.currency || 'USD'),
  );
  if (!words) return;
  const rot = Number(face.rotateDeg) || 0;
  const pinWords = facePage.texts.filter((run) =>
    /^(?:UAE\s+)?(?:Dirhams?|Rupees?|Dollars?|USD|AED)\b.+\bOnly$/i.test(
      String(run[0] || '').trim(),
    ) || /(?:Dirham|Rupee|Dollar).+Only$/i.test(String(run[0] || '').trim()),
  );
  const wordsRuns =
    /^INVOICE_REPORT_FORMAT_7_/i.test(face.code) && !String(data.tax || '').trim()
      ? pinWords.slice().sort((a, b) => (a[2] || 0) - (b[2] || 0)).slice(0, 1)
      : pinWords;
  for (const run of wordsRuns) {
    const x = (run[1] || 24) + invoiceFooterShiftAmount(page, 'x');
    let y = (run[2] || 0) - invoiceFooterShiftAmount(page, 'y');
    const cargoHeaderPin = facePage.texts
      .filter((item) => /^(?:\d+\.?\s*)?Container\s*No/i.test(String(item[0] || '').trim()))
      .map((item) => item[2] || 0)
      .sort((a, b) => b - a)[0];
    const cargoShift =
      cargoHeaderPin != null && /^INVOICE_REPORT_FORMAT_3_/i.test(face.code)
        ? Math.min(
            invoiceFooterShiftAmount(page, 'y'),
            Math.max(0, (cargoHeaderPin - 12) - 402),
          )
        : invoiceFooterShiftAmount(page, 'y');
    const cargoHeader = cargoHeaderPin != null ? cargoHeaderPin - cargoShift : null;
    // Words sit above the cargo header. A larger footer shift than the cargo
    // shift was painting "Dirhams … Only" through Pcs / Weight.
    // Only lift words that already belong just under that cargo header.
    // Faces with cargo above Charges keep their pin words baseline lower down.
    if (
      cargoHeader != null &&
      y < cargoHeader + 14 &&
      y > cargoHeader - 36
    ) {
      y = cargoHeader + 14;
    }
    if (/^INVOICE_REPORT_FORMAT_3_/i.test(face.code) && cargoHeader != null) {
      y = Math.max(y, cargoHeader + 14);
    }
    const size = Math.min(drawSize, (run[3] as number | undefined) || drawSize);
    wipeBox(
      page,
      {
        x: Math.max(14, x - 2),
        y: y - 2,
        // Stop before the grand-total amount column (Format-3 756.160 @546.7).
        width: Math.min(face.widthPt - x - 118, 360),
        height: Math.min(size + 5, cargoHeader != null ? Math.max(8, y - cargoHeader - 3) : size + 5),
      },
      1,
      null,
    );
    drawSafeText(
      page,
      fonts,
      words,
      x,
      y,
      size,
      false,
      inkColor,
      'left',
      Math.min(340, face.widthPt - x - 120),
      rot,
    );
  }
}

function stampInvoiceMeasuredChargeTotal(
  page: PDFPage,
  fonts: FaceFonts,
  facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  band: InvoiceMeasuredChargeBand,
  drawSize: number,
  inkColor: ReturnType<typeof rgb>,
  liveTotalY?: number | null,
): void {
  const liveTotal = invoiceLiveChargeTotal(data);
  if (!liveTotal) return;
  // Match bare Total, Total :, Total Amount (INR), Total Price, Sub Total, Grand Total.
  const totalLabelRe =
    /^(?:\d+\.?\s*)?(?:Grand\s+)?(?:Sub\s*)?Total(?:\s*(?:Amount(?:\s*Due)?|Price|in\s*:?\s*[A-Z]{3})?(?:\s*\([^)]*\))?)?\s*:?\s*$/i;
  const totalLabels = facePage.texts
    .filter((run) => {
      const y = run[2] || 0;
      const x = run[1] || 0;
      // Column header "Total" sits on the Charges row — never treat it as the
      // grand-total label (Format-1/11/16/20).
      if (y >= band.headerY - 22) return false;
      const raw = String(run[0] || '').trim();
      const combinedTotal =
        /^(?:T\s*)?otal\s*\(\s*(?:INR|AED|USD)\s*\)/i.test(raw) ||
        /^Net\s*Payable/i.test(raw);
      // Bare column "Total" stays left of the amount figures. Combined
      // "otal (INR) 4,776.00" / "Net Payable" sit on the right (Format-6).
      if (!combinedTotal && x > face.widthPt * 0.82) return false;
      return (
        combinedTotal ||
        totalLabelRe.test(raw) ||
        /^(?:T\s*)?otal\s*:?\s*$/i.test(raw)
      );
    })
    .sort((a, b) => (b[2] || 0) - (a[2] || 0));
  const cargoBand = resolveInvoiceMeasuredCargoBand(facePage);
  const cargoValueY = cargoBand?.valueY;
  const taxSummary = resolveInvoiceMeasuredTaxSummary(facePage, band.headerY);
  const amountCaption = facePage.texts.find((run) => {
    const y = run[2] || 0;
    const raw = String(run[0] || '').trim();
    if (taxSummary && Math.abs(y - taxSummary.headerY) <= 4) return false;
    return (
      y < band.headerY - 16 &&
      /^(?:Amount|Total)\s*\(\s*(?:AED|INR|USD)\s*\)$/i.test(raw)
    );
  });
  const lastPinChargeY = Math.min(
    band.headerY - 28,
    ...facePage.texts
      .filter((run) => {
        const y = run[2] || 0;
        const x = run[1] || 0;
        const s = String(run[0] || '').trim();
        return (
          y < band.headerY - 10 &&
          y > 80 &&
          x < 220 &&
          s.length < 48 &&
          /CHARGE|FREIGHT|FEE|HANDLING|THC|DOCUMENT|LOCAL|BILL OF LADING/i.test(s)
        );
      })
      .map((run) => run[2] || band.headerY),
  );
  // Bare grand-total figures (Format-3 756.160, Format-1 17,384.00, Format-11/21
  // 756.160). Cargo Container/Truck bands often sit BETWEEN charges and the
  // total (Format-11 Truck @491 / total @317) — never require y > cargo header.
  // Never treat charge-line amounts (1,500.00) as the grand total.
  const pinBareTotals = facePage.texts
    .filter((run) => {
      const y = run[2] || 0;
      const x = run[1] || 0;
      const s = String(run[0] || '').trim();
      if (y >= band.headerY - 28 || y < 80) return false;
      if (x < Math.min(face.widthPt * 0.55, (band.totalX ?? 360) - 40)) return false;
      if (!/^\d{1,3}(?:,\d{3})*(?:\.\d{2,3})$/.test(s)) return false;
      if (cargoValueY != null && Math.abs(y - cargoValueY) <= 5) return false;
      // Tax-box amounts (Format-3 36.010) are not the grand total.
      if (
        taxSummary &&
        y < taxSummary.headerY + 1 &&
        y > taxSummary.bottom - 1
      ) {
        return false;
      }
      // Only exclude cargo-row figures when Container/Truck sits BELOW charges
      // (Format-3). Format-21 warehouse puts Container No ABOVE the charge grid.
      if (
        cargoBand &&
        cargoBand.headerY < band.headerY - 8 &&
        y <= cargoBand.headerY + 2 &&
        y >= cargoBand.bottom
      ) {
        return false;
      }
      const nearCaption =
        amountCaption != null && Math.abs(y - (amountCaption[2] || 0)) <= 18;
      if (!nearCaption && y > lastPinChargeY - 2) return false;
      return true;
    })
    .sort((a, b) => {
      if (amountCaption) {
        const da = Math.abs((a[2] || 0) - (amountCaption[2] || 0));
        const db = Math.abs((b[2] || 0) - (amountCaption[2] || 0));
        if (da !== db) return da - db;
      }
      return (b[2] || 0) - (a[2] || 0);
    });
  const stampYs: number[] = [];
  if (totalLabels.length) {
    stampYs.push(...totalLabels.slice(0, 2).map((run) => run[2] || 0));
  }
  for (const run of pinBareTotals.slice(0, 3)) {
    const y = run[2] || 0;
    if (!stampYs.some((existing) => Math.abs(existing - y) <= 3)) stampYs.push(y);
  }
  if (!stampYs.length && amountCaption) {
    stampYs.push(amountCaption[2] || 0);
  }
  if (!stampYs.length) return;
  if (liveTotalY != null && Number.isFinite(liveTotalY)) {
    for (let i = 0; i < stampYs.length; i += 1) {
      stampYs[i] = Math.min(stampYs[i]!, liveTotalY);
    }
  }
  const currency = String(data.currencyCode || data.currency || '').trim();
  const rot = Number(face.rotateDeg) || 0;
  // Pin total amount sits under Amount (AED) on Format-9 (@~548).
  const right = Math.min(
    face.widthPt - 18,
    band.amountRightX ?? face.widthPt - 18,
  );
  const totalX = Math.min(band.totalX ?? right - 56, right - 48);
  const boxW = Math.max(48, right - totalX);
  const yShift = invoiceFooterShiftAmount(page, 'y');
  for (const pinTy of stampYs) {
    const ty = pinTy - yShift;
    // Wipe pin demo amount so live sum is not overlapped.
    const wipe = {
      x: right - boxW - 2,
      y: ty - 1.5,
      width: boxW + 4,
      height: drawSize + 4,
      size: drawSize,
    };
    if (rot === 90 || rot === 270) wipeTextSlot(page, wipe, rot, 1, null);
    else wipeBox(page, wipe, 1, null);
    drawSafeText(
      page,
      fonts,
      liveTotal,
      right - boxW,
      ty,
      drawSize,
      true,
      inkColor,
      'right',
      boxW,
      rot,
    );
    // Currency chip left of Total amount only when the pin has one (Format-9).
    // Format-3 total/tax rows have no AED chip — inventing one made the tax box rough.
    if (currency) {
      const pinCurrency = facePage.texts.find((run) => {
        const y = run[2] || 0;
        const x = run[1] || 0;
        return (
          Math.abs(y - ty) <= 3 &&
          x > 400 &&
          x < totalX - 4 &&
          /^[A-Z]{3}$/i.test(String(run[0] || '').trim())
        );
      });
      if (!pinCurrency) continue;
      drawSafeText(
        page,
        fonts,
        currency,
        pinCurrency[1] || Math.max(400, totalX - 60),
        ty,
        drawSize,
        false,
        inkColor,
        'left',
        36,
        rot,
      );
    }
  }
}

function resolveInvoiceMeasuredChargeBand(
  facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
): InvoiceMeasuredChargeBand | null {
  const texts = facePage.texts;
  // Format-9: "30.PARTICULARS"; Format-8: "Charge Description" (+ bilingual tail);
  // Format-18: "DETAILS OF CHARGES/ SHIPMENTS"; Format-19: "DESCRIPTION" + NO/QTY.
  // leftovers: "Description of Charges" / "Charge Name".
  const chargeHeaderRe =
    /^(?:\d+\.?\s*)?(Charges?(?:\s*Name)?|Charge(?:\s*Description)?|PARTICULARS(?:\s+of\s+Charges)?|Description\s+of\s+Charges|DETAILS?\s+OF\s+CHARGES(?:\s*\/\s*SHIPMENTS)?|AILS\s+OF\s+CHARGES(?:\s*\/\s*SHIPMENTS)?|Charges?\s*Details|Line\s*Items)\s*:?(?:\s*\/.*)?$/i;
  const chargeHeaderCandidates = texts
    .filter((run) => chargeHeaderRe.test(String(run[0] || '').trim()))
    // Prefer left / section headers over Amount-column "Charges" (Format-18 @537).
    .sort(
      (a, b) =>
        (a[1] || 0) - (b[1] || 0) || (b[2] || 0) - (a[2] || 0),
    );
  let chargesHeader = chargeHeaderCandidates[0];
  // Format-19 Debit Note / FG Format-7: DESCRIPTION or Description + Qty/Unit/Rate.
  if (!chargesHeader) {
    chargesHeader = texts.find((run) => {
      const raw = String(run[0] || '').trim();
      if (!/^DESCRIPTION$/i.test(raw)) return false;
      const y = run[2] || 0;
      const near = texts.filter((t) => Math.abs((t[2] || 0) - y) <= 6);
      return near.some((t) =>
        /^(NO|QTY|UNIT|CUR|PRICE|TAX|TOTAL|Rate|Amount)/i.test(
          String(t[0] || '').trim(),
        ),
      );
    });
  }
  // Format-12/16 / Purchase: no Charges label — Amount/Qty · Amount(AED/INR) header row.
  if (!chargesHeader) {
    const amountHdr = texts
      .filter((run) =>
        /^(?:\d+\.?\s*)?(Amount\s*\/\s*Qty|Amount\s*\(?\s*(?:AED|INR|USD)\)?|Amount\((?:AED|INR|USD)\)|FCY\s*Amount|Total\s*Amount|Unit\s*price|Taxable)/i.test(
          String(run[0] || '').trim(),
        ),
      )
      .sort((a, b) => (b[2] || 0) - (a[2] || 0) || (a[1] || 0) - (b[1] || 0))[0];
    if (amountHdr) {
      const y = amountHdr[2] || 0;
      const leftOnRow = texts
        .filter(
          (run) =>
            Math.abs((run[2] || 0) - y) <= 6 &&
            (run[1] || 0) < 220 &&
            String(run[0] || '').trim().length > 0,
        )
        .sort((a, b) => (a[1] || 0) - (b[1] || 0))[0];
      chargesHeader = leftOnRow || amountHdr;
    }
  }
  if (!chargesHeader) return null;
  let headerY = chargesHeader[2] || 0;
  // Format-18 section title sits above the real column header row (Amount/Charges).
  if (/DETAILS\s+OF\s+CHARGES|AILS\s+OF\s+CHARGES/i.test(String(chargesHeader[0] || '').trim())) {
    const colRow = texts
      .filter((run) => {
        const y = run[2] || 0;
        const raw = String(run[0] || '').trim();
        return (
          y < headerY - 4 &&
          y > headerY - 55 &&
          /^(Amount|Charges|Unit\s*Rate|TAX|Total|VAT|otal\s*Charges)$/i.test(raw)
        );
      })
      .sort((a, b) => (b[2] || 0) - (a[2] || 0))[0];
    if (colRow) headerY = colRow[2] || headerY;
  }
  const headerX = Math.min(
    24,
    chargesHeader[1] || 24,
    ...(chargeHeaderCandidates.length
      ? chargeHeaderCandidates.map((r) => r[1] || 24)
      : [24]),
  );
  const nearHeader = texts.filter((run) => Math.abs((run[2] || 0) - headerY) <= 14);
  const findCol = (re: RegExp) =>
    nearHeader.find((run) => re.test(String(run[0] || '').trim()));
  const sacCol = findCol(/^SAC/i);
  // Format-7 has both Unit and Qty — never treat Unit as Qty (that jammed qty
  // into the PER/SHIPMENT column and widened description into Currency).
  const unitCol = findCol(/^(?:\d+\.?\s*)?Unit$/i);
  const qtyCol =
    findCol(/^(?:\d+\.?\s*)?(Qty|QUANTITY)$/i) ||
    (!unitCol ? findCol(/^(?:\d+\.?\s*)?Unit$/i) : undefined);
  const amountCols = nearHeader
    .filter((run) =>
      /^(?:\d+\.?\s*)?(Amount|AMOUNT|Total\s*\(?\s*AED|Total\s*AED|Curr\.?\s*Amount)/i.test(
        String(run[0] || '').trim(),
      ),
    )
    .sort((a, b) => (a[1] || 0) - (b[1] || 0));
  // Format-3 Summary has a single Amount column — never treat it as Rate too
  // (that double-stamped rate+amount on one cell and broke the table).
  // Format-9: AMOUNT IN USD is a foreign-amount col (treat as rate when 2 Amounts).
  const rateCol =
    findCol(/^Amount\s*\/\s*Qty/i) ||
    findCol(/^Amount\s*\/$/i) ||
    findCol(/^(?:Rate(?:\s*Per\s*Unit)?|Unit\s*Price)$/i) ||
    findCol(/^(?:\d+\.?\s*)?AMOUNT\s*IN\s*USD/i) ||
    (amountCols.length >= 2 ? amountCols[0] : undefined);
  const totalHeaderCol =
    findCol(/^Total\s*Amount/i) ||
    findCol(/^Total\s*\(?\s*(?:INR|AED|USD)/i) ||
    findCol(/^Amount\s*\((?:INR|AED|USD)\)/i) ||
    findCol(/^Total$/i);
  const amountValueCols = amountCols.filter((run) => {
    const raw = String(run[0] || '').trim();
    return !/^Amount\s*\//i.test(raw) && !/^Amount\s*\/\s*Qty/i.test(raw);
  });
  const totalCol =
    totalHeaderCol ||
    (amountValueCols.length
      ? amountValueCols[amountValueCols.length - 1]
      : amountCols.length >= 2
        ? amountCols[amountCols.length - 1]
        : amountCols[0] ||
          findCol(/^(?:\d+\.?\s*)?(Amount|Total\s*\(?\s*AED|Total\s*AED)/i));
  // Prefer "Tax Amount" / "VAT" value columns — never the "Tax %" header.
  const taxCol =
    findCol(/^Tax\s*Amount$/i) ||
    findCol(/^VAT$/i) ||
    (findCol(/^Tax$/i) && !findCol(/^Tax\s*%$/i) ? findCol(/^Tax$/i) : undefined);
  const currencyCol =
    findCol(/^(?:\d+\.?\s*)?(Currency|Curr\.?|Cur\.?|\.Curr)$/i) ||
    findCol(/^Currency$/i);
  const exRateCol = findCol(/^(?:Ex\.?\s*Rate|Exchange\s*Rate)$/i);
  const fcyCol = findCol(/^(?:FCY(?:\s*Amount)?|Foreign(?:\s*Amount)?)$/i);

  // Include glyph-split footers (Format-7 "erms…", "Sub T"/"otal", Dirham words)
  // so the charge wipe stops above amount-in-words / subtotal instead of
  // falling back to headerY-220 and erasing the totals band.
  const footerCandidates = texts
    .filter((run) => {
      const y = run[2] || 0;
      if (y >= headerY - 8) return false;
      const raw = String(run[0] || '').trim();
      return /^(?:\d+\.?\s*)?(Terms|erms\b|Bank Details|Beneficiary|Container No\.?|Total(?:\s*Amount)?|Sub\s*T|otal\s*:?|Payment shall|Telex|THANK|Dirham|US\s*Dollar|Rupees?)\b/i.test(
        raw,
      ) || /(?:Fils|Cents)?\s*Only$/i.test(raw);
    })
    .sort((a, b) => (b[2] || 0) - (a[2] || 0));
  // Prefer the highest footer still below the last pin charge data row.
  const pinDataFloor = texts
    .filter((run) => {
      const y = run[2] || 0;
      const x = run[1] || 0;
      const s = String(run[0] || '').trim();
      return (
        y < headerY - 12 &&
        y > headerY - 160 &&
        x < 200 &&
        s.length > 3 &&
        /CHARGES?|FREIGHT|FEE|HANDLING|THC|DOCUMENT|DELIVER|OCEAN|AIR|LOCAL/i.test(s)
      );
    })
    .map((run) => run[2] || 0);
  const lastPinChargeY = pinDataFloor.length
    ? Math.min(...pinDataFloor)
    : headerY - 90;
  const footerRun =
    footerCandidates.find((run) => (run[2] || 0) < lastPinChargeY - 4) ||
    footerCandidates[0];
  const footerY = footerRun?.[2] ?? Math.max(120, lastPinChargeY - 18);
  const footerIsTotal = /^(?:\d+\.?\s*)?(Total|Sub\s*T|otal)\b/i.test(
    String(footerRun?.[0] || '').trim(),
  );
  const footerIsWords = /Dirham|Dollar|Rupee|Only$/i.test(
    String(footerRun?.[0] || '').trim(),
  );
  // When the footer is the Total row, wipe through its pin amount (Format-9
  // left 756.16 below PARTICULARS). Amount-in-words / Sub total stay ABOVE the
  // wipe (Format-7). Otherwise stay above Terms/Bank/Telex.
  let bottom = footerIsTotal
    ? Math.max(80, footerY - 14)
    : footerIsWords
      ? Math.max(80, footerY + 6)
      : footerY + 10;
  // Stay below the lowest header baseline. Format-11 headers span 3 lines
  // (Total / Amount / (AED) @462–444); headerY-10 wiped those labels.
  const headerLabelRuns = texts.filter((run) => {
    const raw = String(run[0] || '').trim();
    const y = run[2] || 0;
    return (
      y <= headerY + 3 &&
      y >= headerY - 18 &&
      isInvoiceChargeHeaderLabel(raw)
    );
  });
  let lowestHeaderY = headerLabelRuns.length
    ? Math.min(...headerLabelRuns.map((run) => run[2] || headerY))
    : headerY;
  // Bilingual and two-line headers (Format-8 Arabic, FG "Charge Details") sit
  // below headerY-8. The header underline is the lowest rule still above the
  // first pin charge name, so those continuation labels are not treated as data.
  const chargeHeaderLabelRe =
    /^(?:\d+\.?\s*)?(charges?(?:\s*(?:details|name))?|charge(?:\s*(?:description|details))?|description(?:\s+of\s+charges)?|particulars\b.*)$/i;
  const firstChargeDataY = texts
    .filter((run) => {
      const y = run[2] || 0;
      const x = run[1] || 0;
      const raw = String(run[0] || '').trim();
      return (
        y < headerY - 6 &&
        y > headerY - 90 &&
        x < 200 &&
        raw.length > 3 &&
        !chargeHeaderLabelRe.test(raw) &&
        /(?:\bCHARGES?\b|FREIGHT|\bTHC\b|FEE|HANDLING|DOCUMENT|DELIVER|OCEAN|LOCAL|SEA FREIGHT|AIR )/i.test(
          raw,
        )
      );
    })
    .map((run) => run[2] || 0)
    .sort((a, b) => b - a)[0];
  const headerUnderlineY =
    firstChargeDataY != null
      ? (facePage.lines || [])
          .filter(
            (line) =>
              Math.abs((line[1] || 0) - (line[3] || 0)) <= 0.8 &&
              Math.abs((line[0] || 0) - (line[2] || 0)) > 40,
          )
          .map((line) => Math.min(line[1] || 0, line[3] || 0))
          .filter(
            (y) =>
              y < headerY - 1 &&
              y > firstChargeDataY + 1.2 &&
              y > headerY - 70,
          )
          .sort((a, b) => a - b)[0]
      : undefined;
  if (headerUnderlineY != null) {
    const headerStackYs = texts
      .filter((run) => {
        const y = run[2] || 0;
        return (
          y > headerUnderlineY + 0.8 &&
          y <= headerY + 3 &&
          String(run[0] || '').trim().length > 0
        );
      })
      .map((run) => run[2] || 0);
    if (headerStackYs.length) {
      lowestHeaderY = Math.min(lowestHeaderY, ...headerStackYs);
    }
  }
  const top =
    headerUnderlineY != null
      ? Math.max(headerUnderlineY + 0.5, lowestHeaderY - 2.6)
      : lowestHeaderY - 2.6;
  // Keep a separate Tax | Amount box out of the charge wipe (Format-3 Tax @468.6).
  // Wiping through amount-in-words erased Tax headers and left a rough nested grid.
  const taxSummary = resolveInvoiceMeasuredTaxSummary(facePage, headerY);
  if (taxSummary) {
    // Tax header bar sits ~10.7pt above its baseline (Format-3 bar top @477).
    bottom = Math.max(bottom, taxSummary.headerY + 10.5);
  }
  if (top <= bottom + 8) return null;

  const sacX = sacCol?.[1];
  const unitX = unitCol?.[1];
  const qtyX = qtyCol?.[1];
  const currencyX = currencyCol?.[1];
  const rateX = rateCol?.[1];
  const totalX = totalCol?.[1];
  const exRateX = exRateCol?.[1];
  const fcyX = fcyCol?.[1];
  // Description ends at Unit (Format-7) or SAC/Qty/Currency — never at Amount.
  const descRightEdge =
    unitX ?? sacX ?? qtyX ?? rateX ?? currencyX ?? totalX ?? headerX + 180;
  const pinDescCeiling =
    headerUnderlineY != null &&
    (firstChargeDataY == null || firstChargeDataY < headerUnderlineY - 1.2)
      ? headerUnderlineY - 1.2
      : headerY - 8;
  const pinDescRuns = texts.filter((run) => {
    const y = run[2] || 0;
    const x = run[1] || 0;
    const s = String(run[0] || '').trim();
    return (
      y < pinDescCeiling &&
      y > bottom &&
      x < descRightEdge - 4 &&
      s.length > 2 &&
      !chargeHeaderLabelRe.test(s) &&
      !/^(Terms|Bank|Container|Tax|GST|Rupee|SHIPMENT|PER|CONTAINER|Currency|Amount|Total|Telex|THANK)/i.test(
        s,
      )
    );
  });
  // Format-9 pin charge names sit at x≈23 even when PARTICULARS header is mid-table.
  const isParticulars = /PARTICULARS/i.test(String(chargesHeader[0] || ''));
  const descX = isParticulars
    ? Math.min(23, ...(pinDescRuns.length ? pinDescRuns.map((r) => r[1] || 23) : [23]))
    : pinDescRuns.length
      ? Math.min(...pinDescRuns.map((r) => r[1] || headerX))
      : Math.max(14, Math.min(headerX, 30));
  const descMaxW = Math.max(48, descRightEdge - descX - 6);
  const size = (pinDescRuns[0]?.[3] as number | undefined) || 7.9;
  // Pin amount figures are right-aligned under Amount (Format-3 @~548–553).
  const pinAmountRuns = texts.filter((run) => {
    const y = run[2] || 0;
    const x = run[1] || 0;
    const s = String(run[0] || '').trim();
    return (
      y < headerY - 8 &&
      y > bottom &&
      totalX != null &&
      x >= (totalX as number) - 4 &&
      /^\d[\d,]*\.?\d*$/.test(s)
    );
  });
  const outerAmountRule = (facePage.lines || [])
    .filter((line) => Math.abs(line[0] - line[2]) <= 0.8)
    .map((line) => line[0])
    .filter((x) => totalX != null && x > (totalX as number) + 4)
    .sort((a, b) => a - b)[0];
  const amountRightX = Math.min(
    face.widthPt - 18,
    outerAmountRule != null ? outerAmountRule - 3 : face.widthPt - 18,
    pinAmountRuns.length > 0
      ? Math.max(
          ...pinAmountRuns.map(
            (r) =>
              (r[1] || 0) +
              fontsWidthApprox(String(r[0] || ''), (r[3] as number | undefined) || size),
          ),
          (totalX ?? 500) + 8,
        )
      : outerAmountRule != null
        ? outerAmountRule - 3
        : face.widthPt - 18,
  );
  return {
    top,
    bottom,
    headerY,
    headerX,
    sacX,
    unitX,
    qtyX,
    rateX,
    totalX,
    taxX: taxCol?.[1],
    currencyX,
    exRateX,
    fcyX,
    amountRightX,
    descX,
    descMaxW,
    pinDescRuns,
    size,
  };
}

/** Rough advance for pin amount right-edge (no PDFFont in band resolve). */
function fontsWidthApprox(text: string, size: number): number {
  return Math.max(8, String(text || '').length * size * 0.52);
}

function isInvoiceChargeHeaderLabel(raw: string): boolean {
  return /^(?:\d+\.?\s*)?(Charges?(?:\s*Description)?|Charge(?:\s*Description)?|Unit|Qty|QUANTITY|\/\s*Qty|Amount(?:\s*\/\s*Qty|\s*\/|\s*\([^)]*\))?|Currency|Curr\.?|Cur\.?|\.Curr|Ex\.?\s*Rate|FCY(?:\s*Amount)?|Taxable|Non(?:\s*Taxable)?|Tax\s*%?|Tax%|%|Total(?:\s*(?:Amount|Price))?(?:\s*\([^)]*\))?|SAC(?:\s*Code)?|Code|Rate(?:\s*Per\s*Unit)?|Particulars|Description|VAT%?|Curr\.?\s*Amount|\/ROE|excl\.?\s*VAT|\(AED\)|\(INR\)|\(USD\))$/i.test(
    String(raw || '').trim(),
  );
}

function isInvoiceCargoHeaderLabel(raw: string): boolean {
  return /^(?:\d+\.?\s*)?(Truck\s*No\.?|Container\s*No\.?|Type|Description|Pcs|Pkgs?|No\.?\s*of\s*(?:Pcs|Pkgs?)(?:\s*Pack\s*Type)?|Pack\s*Type|Weight|Gross\s*Weight|G\.?\s*Weight(?:\s*Unit)?|V\.?\s*Weight|C\.?\s*Weight|Volume(?:\s*\(?\s*CBM\)?|\s*Weight)?|Unit)$/i.test(
    String(raw || '').trim(),
  );
}

/** Live unit price: explicit rate, else amount ÷ qty from the same charge line. */
function invoiceChargeUnitRate(line: {
  rate?: string;
  qty?: string;
  amount?: string;
}): string {
  const rate = String(line.rate || '').trim();
  if (rate) return rate;
  const qty = Number(String(line.qty || '').replace(/,/g, ''));
  const amount = Number(String(line.amount || '').replace(/,/g, ''));
  if (!Number.isFinite(qty) || qty === 0 || !Number.isFinite(amount)) return '';
  return (amount / qty).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function invoiceChargeExchangeRate(
  line: { exchangeRate?: string; currency?: string },
  data: OfficialFaceData,
): string {
  const explicit = String(line.exchangeRate || '').trim();
  if (explicit) return explicit;
  const lineCur = String(line.currency || data.currencyCode || data.currency || '')
    .trim()
    .toUpperCase();
  const invCur = String(data.currencyCode || data.currency || '')
    .trim()
    .toUpperCase();
  return lineCur && invCur && lineCur === invCur ? '1.00000' : '';
}

function invoiceChargeFcyAmount(
  line: { fcyAmount?: string; amount?: string; currency?: string; exchangeRate?: string },
  data: OfficialFaceData,
): string {
  const explicit = String(line.fcyAmount || '').trim();
  if (explicit) return explicit;
  return invoiceChargeExchangeRate(line, data) ? String(line.amount || '').trim() : '';
}

function invoiceChargeHeaderBandYs(
  facePage: OfficialMeasuredFace['pages'][number],
  headerY: number,
): { top: number; bottom: number } {
  const ys = facePage.texts
    .filter((run) => {
      const y = run[2] || 0;
      return (
        y <= headerY + 16 &&
        y >= headerY - 20 &&
        isInvoiceChargeHeaderLabel(String(run[0] || '').trim())
      );
    })
    .map((run) => run[2] || headerY);
  const topLabel = ys.length ? Math.max(...ys) : headerY;
  const bottomLabel = ys.length ? Math.min(...ys) : headerY;
  let barTop = topLabel + 8.4;
  for (const rect of facePage.rects || []) {
    const y = Number(rect[1] || 0);
    const w = Number(rect[2] || 0);
    const h = Number(rect[3] || 0);
    if (Number(rect[7] || 0) !== 1) continue;
    // Page rails are 1pt filled strips nearly as tall as the sheet. They are
    // not the charge header bar; using their top shoved the footer by ~360pt.
    if (w < 8 || h > 36) continue;
    if (headerY < y - 2 || headerY > y + h + 2) continue;
    barTop = Math.max(barTop, y + h);
  }
  return { top: barTop, bottom: bottomLabel };
}

/** Pin cargo figures use thousands separators and 3 decimals (Format-3 1,116.000). */
function formatInvoiceCargoMeasure(raw: string, decimals: number): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  const n = Number(trimmed.replace(/,/g, ''));
  if (!Number.isFinite(n)) return trimmed;
  return n.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function stampInvoiceMeasuredTaxSummary(
  page: PDFPage,
  fonts: FaceFonts,
  facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  band: InvoiceMeasuredChargeBand,
  inkColor: ReturnType<typeof rgb>,
): void {
  if (!data.entityBound) return;
  const taxBand = resolveInvoiceMeasuredTaxSummary(facePage, band.headerY);
  if (!taxBand) return;
  const yShift = invoiceFooterShiftAmount(page, 'y');
  const headerY = taxBand.headerY - yShift;
  const amountY = (taxBand.amountYs[0] ?? taxBand.headerY - 10.7) - yShift;
  // Wipe only the tax value row. The Tax | Amount header is a blue bar with
  // white labels — a tall white wipe erased those labels and the grand total.
  const wipeTop = headerY - 2.6;
  const wipeBottom = amountY - 2.4;
  wipeBox(
    page,
    {
      x: taxBand.left,
      y: wipeBottom,
      width: Math.min(face.widthPt - taxBand.left - 12, taxBand.amountRightX - taxBand.left + 10),
      height: Math.max(8, wipeTop - wipeBottom),
    },
    0.4,
    null,
  );
  // Value-row rules only — headerY+6 reached the Tax blue bar and charge Vs.
  restrokeInvoiceTableGrid(
    page,
    facePage,
    taxBand.headerY - 1.6 - yShift,
    wipeBottom - 1,
  );
  restoreInvoiceTaxHeaderChrome(page, fonts, facePage, taxBand, yShift, true);
  const liveTax = String(data.tax || '').trim();
  if (!liveTax) return;
  const boxW = Math.max(40, taxBand.amountRightX - taxBand.amountX);
  drawSafeText(
    page,
    fonts,
    liveTax,
    taxBand.amountRightX - boxW,
    amountY,
    taxBand.size,
    false,
    inkColor,
    'right',
    boxW,
  );
}

function restoreInvoiceTaxHeaderChrome(
  page: PDFPage,
  fonts: FaceFonts,
  facePage: OfficialMeasuredFace['pages'][number],
  taxBand: InvoiceMeasuredTaxSummary,
  yShift: number,
  restampLabels = true,
): void {
  const headerY = taxBand.headerY - yShift;
  for (const rect of facePage.rects || []) {
    const [x, y, w, h, r, g, b, kind] = rect;
    if (kind !== 1) continue;
    if (Math.abs(y - (taxBand.headerY - 2.3)) > 3 && Math.abs(y + h - (taxBand.headerY + 8.4)) > 4) {
      continue;
    }
    if (x < taxBand.left - 4) continue;
    page.drawRectangle({
      x,
      y: y - yShift,
      width: w,
      height: h,
      color: ink(r, g, b),
    });
  }
  if (!restampLabels) return;
  for (const run of facePage.texts) {
    const y = run[2] || 0;
    const raw = String(run[0] || '').trim();
    if (Math.abs(y - taxBand.headerY) > 1.2) continue;
    if (!/^(Tax|Amount(?:\s*\([^)]*\))?)$/i.test(raw)) continue;
    drawSafeText(
      page,
      fonts,
      raw,
      run[1] || 0,
      headerY,
      (run[3] as number | undefined) || taxBand.size,
      false,
      rgb(1, 1, 1),
      'left',
    );
  }
}

/**
 * Pin TAX INVOICE / INVOICE title bars are filled blue/cyan. A white wipeBox
 * over the live restamp left a visible white patch on Formats 3/5/others.
 */
function resolveInvoiceTitleBandFill(
  facePage: OfficialMeasuredFace['pages'][number],
  titleY: number,
): { x: number; y: number; width: number; height: number; color: ReturnType<typeof rgb> } | null {
  let best: {
    x: number;
    y: number;
    width: number;
    height: number;
    color: ReturnType<typeof rgb>;
    score: number;
  } | null = null;
  for (const rect of facePage.rects || []) {
    const x = Number(rect[0] || 0);
    const y = Number(rect[1] || 0);
    const width = Number(rect[2] || 0);
    const height = Number(rect[3] || 0);
    const r = Number(rect[4] || 0);
    const g = Number(rect[5] || 0);
    const b = Number(rect[6] || 0);
    if (width < 200 || height < 12 || height > 60) continue;
    if (titleY < y - 2 || titleY > y + height + 2) continue;
    // Prefer cool title fills (blue/cyan/teal), not pale greys.
    if (b < 120 || g < 80 || r > 220) continue;
    const score = width * height + (b + g - r);
    if (!best || score > best.score) {
      best = {
        x,
        y,
        width,
        height,
        color: ink(r, g, b),
        score,
      };
    }
  }
  return best
    ? { x: best.x, y: best.y, width: best.width, height: best.height, color: best.color }
    : null;
}

/** Reject ISO currency codes mistaken for invoice numbers (job-bound AED/USD/…). */
function invoiceTitleDocNumber(data: OfficialFaceData): string {
  const raw = String(data.invoiceNumber || '').trim();
  const job = String(data.jobNumber || '').trim();
  const looksLikeCurrency = /^[A-Z]{3}$/i.test(raw) && !/\d/.test(raw);
  // Party/customer codes (CUST-001) are not invoice numbers — prefer job no.
  const looksLikePartyCode = /^CUST[-_]?\w*$/i.test(raw);
  if (raw && !looksLikeCurrency && !looksLikePartyCode) return raw;
  if (job && !/^[A-Z]{3}$/i.test(job)) return job;
  if (raw && !looksLikeCurrency) return raw;
  return '';
}

/** Invoice No. / Date / To / Receiver — labels, never the document title bar. */
function isInvoiceMetaFieldLabel(text: string): boolean {
  const t = String(text || '').trim();
  return (
    /^(?:TAX\s*)?INVOICE\s*(?:NO\.?|#|NUMBER|DATE|TO\b|RECEIVER|PERIOD|REF(?:\s*NO)?|ISSUE)/i.test(
      t,
    ) ||
    /^Invoice\s+(?:No\.?|Number|#|Date|To\b|Receiver|Period|ref|Issue|T\b)/i.test(t) ||
    /^INVOICE#/i.test(t)
  );
}

/** Demo document numbers on pin titles (INV1800564 / MAAINV… / BOMINV…). */
function invoicePinTitleHasDemoDocNo(text: string): boolean {
  const t = String(text || '').trim();
  if (!t || isInvoiceMetaFieldLabel(t)) return false;
  return /(?:BOM)?INV[-/]?\d{3,}|MAAINV\d{3,}|MAAPI\d{3,}|(?:CAE|CSI)\d{3,}/i.test(t);
}

/**
 * True document-title runs on invoice pins. Field labels that merely start with
 * Invoice (Invoice No., INVOICE DATE) must return false.
 */
function isInvoiceDocumentTitleRun(
  text: string,
  size: number,
  face?: OfficialMeasuredFace | null,
): boolean {
  const t = String(text || '').trim();
  if (!t || isInvoiceMetaFieldLabel(t)) return false;
  if (/^Invoive/i.test(t)) return true;
  const rotated = face?.rotateDeg === 90 || face?.rotateDeg === 270;
  const titleSize = size >= 10.5 || (rotated && size >= 7.5);
  if (
    (/^(?:T?AX\s+)?INVOICE$/i.test(t) ||
      /^TAX\s+DISBURSEMENT\s+INVOICE$/i.test(t) ||
      /^(?:PURCHASE|EXPORT)\s+INVOICE$/i.test(t) ||
      /^DEBIT\s+NOTE$/i.test(t) ||
      /^REIMBURSEMENT\s+BILL$/i.test(t) ||
      /^PROFORMA(?:\s+INVOICE)?$/i.test(t)) &&
    titleSize
  ) {
    return true;
  }
  if (/^REIMBURSEMENT\s+BILL\b/i.test(t) && titleSize) return true;
  if (/^TAX\s+INVOICE\s*\/\s*RECEIPT$/i.test(t)) return true;
  if (/^INVOICE\s*\/\s*DEBIT\s+NOTE$/i.test(t)) return true;
  if (/^TAX\s+INVOICE\s+OMAN$/i.test(t)) return true;
  if (/^TAX\s+INVOICE\s+\S/i.test(t) && titleSize) return true;
  if (
    /^(?:TAX\s+DISBURSEMENT\s+INVOICE|TAX\s+INVOICE|T?AX\s+INVOICE|INVOICE|DEBIT\s+NOTE|PROFORMA\s+INVOICE|Proforma\s+Invoice|PURCHASE\s+INVOICE|Purchase\s+Invoice|EXPORT\s+INVOICE|Standard\s+Invoice)\b/i.test(
      t,
    ) &&
    invoicePinTitleHasDemoDocNo(t) &&
    titleSize
  ) {
    return true;
  }
  return false;
}

/** Restamp TAX INVOICE / INVOICE title with the live invoice number (or bare title). */
/** Format-9 title sits between long H rules; wipe must stay inside them. */
function resolveInvoiceTitleHairlineBand(
  facePage: OfficialMeasuredFace['pages'][number],
  titleY: number,
  faceWidth: number,
): { left: number; right: number; top: number; bottom: number } | null {
  const hRules = (facePage.lines || [])
    .map((line) => {
      const [x1, y1, x2, y2] = line;
      if (Math.abs(y1 - y2) > 0.75) return null;
      const span = Math.abs(x2 - x1);
      if (span < faceWidth * 0.45) return null;
      if (Math.abs(y1 - titleY) > 28) return null;
      return {
        y: y1,
        left: Math.min(x1, x2),
        right: Math.max(x1, x2),
      };
    })
    .filter((r): r is { y: number; left: number; right: number } => r != null)
    .sort((a, b) => b.y - a.y);
  const above = hRules.find((r) => r.y > titleY + 1);
  const below = hRules.find((r) => r.y < titleY - 1);
  if (!above || !below) return null;
  return {
    left: Math.min(above.left, below.left),
    right: Math.max(above.right, below.right),
    top: above.y,
    bottom: below.y,
  };
}

function strokeInvoiceTitleHairlineBand(
  page: PDFPage,
  band: { left: number; right: number; top: number; bottom: number },
  thickness = 0.55,
): void {
  const color = ink(0, 0, 0);
  page.drawLine({
    start: { x: band.left, y: band.top },
    end: { x: band.right, y: band.top },
    thickness,
    color,
  });
  page.drawLine({
    start: { x: band.left, y: band.bottom },
    end: { x: band.right, y: band.bottom },
    thickness,
    color,
  });
  page.drawLine({
    start: { x: band.left, y: band.bottom },
    end: { x: band.left, y: band.top },
    thickness,
    color,
  });
  page.drawLine({
    start: { x: band.right, y: band.bottom },
    end: { x: band.right, y: band.top },
    thickness,
    color,
  });
}

function stampInvoiceBoundDocTitle(
  page: PDFPage,
  fonts: FaceFonts,
  facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  frame?: PageFrame | null,
): void {
  if (!data.entityBound) return;
  const liveNo = invoiceTitleDocNumber(data);
  // Prefer the real title band (TAX INVOICE - … / INVOICE MAAINV… / DEBIT NOTE - …).
  // Skip pin "Invoive-…" filename crumbs.
  const titleRuns = facePage.texts.filter((run) => {
    const text = plainLabel(String(run[0] || ''));
    if (/^Invoive/i.test(text)) return false;
    return isInvoiceDocumentTitleRun(text, Number(run[3]) || 0, face);
  });
  for (const titleRun of titleRuns) {
    const x = titleRun[1] || 0;
    const y = titleRun[2] || 0;
    const size = (titleRun[3] as number | undefined) || 11;
    const pin = plainLabel(String(titleRun[0] || ''));
    const prefix = /^DEBIT\s*NOTE/i.test(pin)
      ? 'DEBIT NOTE'
      : /^PROFORMA/i.test(pin)
        ? 'PROFORMA INVOICE'
        : /^TAX\s+DISBURSEMENT\s+INVOICE/i.test(pin)
          ? 'TAX DISBURSEMENT INVOICE'
          : /^PURCHASE\s+INVOICE/i.test(pin)
            ? 'PURCHASE INVOICE'
            : /^EXPORT\s+INVOICE/i.test(pin)
              ? 'EXPORT INVOICE'
              : /^REIMBURSEMENT\s+BILL/i.test(pin)
        ? 'REIMBURSEMENT BILL'
        : /^TAX\s*INVOICE/i.test(pin)
                ? 'TAX INVOICE'
                : /^T?AX\s+INVOICE/i.test(pin)
                  ? 'TAX INVOICE'
                  : 'INVOICE';
    // Bare pin titles (Format-1 TAX INVOICE / TAX INVOICE OMAN) stay as the pin
    // printed them. Pins that already carry a demo number keep their spacing
    // ("INVOICE MAAINV…" / "TAX INVOICE - INV…") with the live number swapped in.
    const pinHasDocNo = invoicePinTitleHasDemoDocNo(pin);
    const demoDocRe =
      /(?:BOM)?INV[-/]?\d{3,}|MAAINV\d{3,}|MAAPI\d{3,}|(?:CAE|CSI)\d{3,}/i;
    const next = pinHasDocNo
      ? liveNo
        ? pin.replace(demoDocRe, liveNo)
        : prefix
      : pin;
    const rot = Number(face.rotateDeg) || 0;
    const band = resolveInvoiceTitleBandFill(facePage, y);
    const hairline = resolveInvoiceTitleHairlineBand(facePage, y, face.widthPt);
    const textW = Math.min(
      hairline ? hairline.right - x - 8 : 360,
      face.widthPt - x - 20,
      fonts.latinBold.widthOfTextAtSize(next, size) + 10,
    );
    if (band) {
      // Repaint the full blue title strip so later rules cannot cut the bar.
      page.drawRectangle({
        x: band.x,
        y: band.y,
        width: band.width,
        height: band.height,
        color: band.color,
      });
      drawSafeText(
        page,
        fonts,
        next,
        x,
        y,
        size,
        true,
        rgb(1, 1, 1),
        'left',
        Math.min(360, face.widthPt - x - 20),
        rot,
      );
    } else {
      // Keep wipe inside title hairlines so the top/bottom box rules stay intact.
      const wipeY = hairline ? hairline.bottom + 0.75 : y - 2;
      const wipeH = hairline
        ? Math.max(8, hairline.top - hairline.bottom - 1.5)
        : size + 4;
      wipeBox(
        page,
        { x: x - 2, y: wipeY, width: Math.max(textW, 80), height: wipeH },
        0.5,
        frame,
      );
      drawSafeText(
        page,
        fonts,
        next,
        x,
        y,
        size,
        true,
        rgb(0.05, 0.05, 0.08),
        'left',
        Math.min(hairline ? hairline.right - x - 6 : 360, face.widthPt - x - 20),
        rot,
      );
      if (hairline) strokeInvoiceTitleHairlineBand(page, hairline);
    }
  }
}

/** Wipe pin container/cargo demo rows; restamp live container when present. */
function stampInvoiceFormat4CargoMeta(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  if (!/^INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE$/i.test(face.code)) return;
  if (!data.entityBound) return;
  const pcs = String(data.pieces || '').trim();
  const weight = String(data.grossWeight || '').trim();
  const volume = String(data.measurement || '').trim();
  const metaShift = invoiceMetaShiftAt(page, 567.2);
  page.drawRectangle({
    x: 22,
    y: 564.4 - metaShift,
    width: 520,
    height: 12,
    color: rgb(1, 1, 1),
    borderWidth: 0,
  });
  const line = [
    'Total No. of Pcs :',
    pcs,
    ', G.Weight :',
    weight,
    ', Volume :',
    volume,
    ', V.Weight :',
  ]
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
  drawSafeText(
    page,
    fonts,
    line,
    24,
    567.2 - metaShift,
    7.4,
    false,
    rgb(0.05, 0.05, 0.08),
    'left',
    276,
  );
}

function stampInvoiceFormat2RotatedCargo(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  frame?: PageFrame | null,
): boolean {
  if ((Number(face.rotateDeg) || 0) !== 90) return false;
  if (!/^INVOICE_REPORT_FORMAT_2_/i.test(face.code)) return false;
  const inkColor = rgb(0.05, 0.05, 0.08);
  const rot = 90;
  const rowX = 366.3;
  const drawSize = 7.4;
  wipeBox(
    page,
    { x: 361.5, y: 18, width: 22, height: 790 },
    0.6,
    frame,
  );
  const containers = String(data.containerNo || '')
    .split(/[,;|/]+/)
    .map((part) => part.replace(/^SEAL\s*NO\.?\s*:?\s*/i, '').trim())
    .filter((part) => part && !/^SEAL\b/i.test(part));
  const stamp = (value: string, colY: number, colW: number, rowOffset = 0) => {
    const v = String(value || '').trim();
    if (!v) return;
    drawSafeText(
      page,
      fonts,
      v,
      rowX + rowOffset,
      colY,
      drawSize,
      false,
      inkColor,
      'left',
      colW,
      rot,
    );
  };
  containers.forEach((ctn, index) => {
    stamp(ctn, 22, 110, index * 6.6);
  });
  // Close the cargo box under the last container. Terms are owned by the finish pass.
  const cargoBottom =
    rowX + Math.max(0, containers.length - 1) * 6.6 + (containers.length > 1 ? 16.5 : 7.4);
  page.drawLine({
    start: { x: cargoBottom, y: 16 },
    end: { x: cargoBottom, y: 590 },
    thickness: 0.6,
    color: rgb(0.15, 0.15, 0.18),
  });
  // Cargo wipe can cover the Container No. header. Put the pin label back.
  drawSafeText(page, fonts, 'Container No.', 353.3, 22, 7.2, false, inkColor, 'left', 70, rot);
  stamp(String(data.containerType || ''), 142, 70);
  const pcs = String(data.pieces || '').trim();
  if (pcs) stamp(pcs, 228.9, 52);
  const weight = String(data.grossWeight || '').trim();
  if (weight) stamp(weight, 392.9, 80);
  const volume = String(data.measurement || '').trim();
  if (volume) stamp(volume, 533.3, 60);
  return true;
}

function stampInvoiceMeasuredCargo(
  page: PDFPage,
  fonts: FaceFonts,
  facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  frame?: PageFrame | null,
): void {
  if (!data.entityBound) return;
  if (stampInvoiceFormat2RotatedCargo(page, fonts, face, data, frame)) return;
  const band = resolveInvoiceMeasuredCargoBand(facePage);
  if (!band) return;
  const chargeBand = resolveInvoiceMeasuredChargeBand(facePage, face);
  // Format-21 warehouse: Container No sits above Charges — keep cargo wipe
  // above the charge header so live charge rows are not erased.
  const chargeShift =
    chargeBand && band.headerY > chargeBand.headerY + 8
      ? invoiceFooterShiftAmount(page, 'y')
      : invoiceChargeBlockShiftAmount(page);
  const cargoFloor =
    chargeBand && band.headerY > chargeBand.headerY + 8
      ? Math.max(
          band.bottom,
          invoiceChargeHeaderBandYs(facePage, chargeBand.headerY).top + 2 - chargeShift,
        )
      : band.bottom;
  const containerNo = String(data.containerNo || '').trim();
  const description = String(data.commodity || data.marks || '').trim();
  const pieces = String(data.pieces || '').trim();
  const weight = String(data.grossWeight || '').trim();
  const measurement = String(data.measurement || '').trim();
  const size = band.size;
  // One container number per line (comma/semicolon/slash separated lists).
  const containerLines = containerNo
    ? [
        ...new Set(
          containerNo
            .split(/[,;|/]+/)
            .map((part) => part.replace(/^SEAL\s*NO\.?\s*:?\s*/i, '').trim())
            .filter((part) => part && !/^SEAL\b/i.test(part)),
        ),
      ]
    : [];
  const rowCount = Math.max(1, containerLines.length || 1);
  // Prefer the pin value baseline so Pcs/Weight/Volume sit inside the cell
  // (Format-3 cell ≈416.9→427.6, pin values @419.4). Heuristic headerY-12 sat
  // too low and collided with Total stamps / bottom rules.
  const cargoShiftRaw =
    chargeBand && band.headerY < chargeBand.headerY - 8
      ? invoiceFooterShiftAmount(page, 'y')
      : 0;
  // Format-3 cargo values must stay inside the pin band (container y > 400).
  const cargoShift =
    /^INVOICE_REPORT_FORMAT_3_/i.test(face.code) && band.valueY != null
      ? Math.min(cargoShiftRaw, Math.max(0, band.valueY - 402))
      : cargoShiftRaw;
  // Format-8 multi-container: pin value row is tight under the header — start
  // slightly higher so the second container clears the bottom H rule.
  const pinValueY =
    band.valueY != null && band.valueY < band.headerY - 4
      ? band.valueY
      : Math.min(band.headerY - 12, band.top - 1);
  const y0 = pinValueY - cargoShift;
  const remarksRun = facePage.texts.find((run) =>
    /^(?:\d+\.?\s*)?Remarks\b/i.test(String(run[0] || '').trim()),
  );
  const remarksY = remarksRun?.[2];
  // Prefer staying above Remarks; only dip for multi-container stacks.
  const softFloor = cargoFloor;
  // Format-11 Remarks sits ABOVE the cargo header. Using that Y as a floor
  // pushed wipeBottom above the value row and skipped every live container stamp.
  const remarksBelowCargo =
    remarksY != null && remarksY < band.headerY - 4 ? remarksY : null;
  const leadingNeed = Math.max(size + 1.2, 9.2);
  const extraCargo = Math.max(0, rowCount - 1) * leadingNeed;
  // Extra containers need a taller value row. Shift Remarks/Terms down so
  // container numbers stay inside the Container No cell (pin is one row).
  const cargoExpand =
    extraCargo > 0.4 ? extraCargo + 8 : 0;
  if (cargoExpand > 0.4 && remarksBelowCargo != null) {
    shiftInvoicePinFooter(page, fonts, facePage, face, 'y', remarksBelowCargo + 8, cargoExpand);
  } else if (
    cargoExpand > 0.4 &&
    chargeBand &&
    band.headerY < chargeBand.headerY - 8
  ) {
    // Format-5/8: cargo sits under Charges and Terms sit under cargo. Open a
    // gap so the second container is not painted through Terms / Bank.
    shiftInvoicePinFooter(page, fonts, facePage, face, 'y', band.bottom + 2, cargoExpand);
  }
  // Only drop Remarks when that label sits under the cargo table (Format-3).
  // Format-11 Remarks are above cargo — shifting them down erased the header row.
  const cargoShiftLive =
    cargoExpand > 0.4 &&
    (remarksBelowCargo != null ||
      Boolean(chargeBand && band.headerY < chargeBand.headerY - 8))
      ? cargoExpand
      : 0;
  const hardFloor =
    (remarksBelowCargo != null
      ? Math.max(60, remarksBelowCargo + 2 - cargoShiftLive)
      : Math.max(60, softFloor - 36 - cargoShiftLive)) - cargoShift;
  const leading = rowCount > 1 ? Math.max(size + 1.1, 8.4) : Math.max(size + 0.6, 7.5);
  // Keep drawSize inside the value cell: above bottom H-rule / Remarks, below header.
  const cellTop = band.headerY - 8 - cargoShift;
  let drawSize = Math.min(size, Math.max(5.5, cellTop - y0 - 0.5));
  const neededBottom = y0 - (rowCount - 1) * leading - drawSize - 2;
  const rowFloor = y0 - (rowCount - 1) * leading - 4.2;
  const expandedFloor = softFloor - cargoShiftLive;
  // Close the cargo box under the last live container. Stretching to the charge
  // header left an empty Format-11 row under the second container.
  const wipeBottom = Math.max(
    hardFloor,
    Math.min(rowFloor, neededBottom),
  );
  // Wipe value cells through the pin glyph tops (Format-3 TEMU @419.4, size 7.9).
  // headerY-12 left those leftovers sitting on the blue Container header.
  const wipeTop =
    Math.min(band.headerY - 2.2, Math.max(band.top, (band.valueY ?? band.headerY - 12) + size + 1.2)) -
    cargoShift;
  wipeBox(
    page,
    {
      x: 14,
      y: wipeBottom - (rowCount > 1 ? 1.5 : 0),
      width: Math.min(face.widthPt - 28, 560),
      height: Math.max(10, wipeTop - wipeBottom + (rowCount > 1 ? 2.5 : 0)),
    },
    0.8,
    frame,
  );
  // Restroke cargo grid erased by the value wipe (keeps Pcs/Weight cell rules).
  // Pin charge-header rules sit just under Format-11 cargo. Restroke must not
  // redraw those original rules after the charge table has shifted down.
  const cargoRestrokeBottom =
    chargeBand && band.headerY > chargeBand.headerY + 8
      ? Math.max(
          wipeBottom,
          invoiceChargeHeaderBandYs(facePage, chargeBand.headerY).top + 1.2,
        )
      : wipeBottom - 1;
  // Multi-container rows sit below the pin floor. Restroke only the header band
  // so the old one-row bottom rule is not redrawn through the second container.
  restrokeInvoiceCargoGrid(
    page,
    facePage,
    wipeTop + 2,
    rowCount > 1 ? Math.max(wipeBottom, band.headerY - 14 - cargoShift) : cargoRestrokeBottom,
  );
  let liveGridBottom = wipeBottom;
  if (chargeBand && band.headerY < chargeBand.headerY - 8) {
    const terms = facePage.texts.find((run) =>
      /^Terms\b/i.test(String(run[0] || '').trim()),
    );
    if (terms) {
      const termsY =
        (terms[2] || 0) -
        invoiceFooterShiftAmount(page, 'y');
      // Keep the live cargo box above Terms so column rules do not run through the footer.
      liveGridBottom = Math.max(liveGridBottom, termsY + 12);
    } else if (/^INVOICE_REPORT_FORMAT_(5|8)_/i.test(face.code)) {
      const termsLoose = facePage.texts.find((run) =>
        /^Terms\b/i.test(String(run[0] || '').trim()),
      );
      if (termsLoose) {
        liveGridBottom = Math.max(
          liveGridBottom,
          (termsLoose[2] || 0) - invoiceFooterShiftAmount(page, 'y') + 12,
        );
      }
    }
  }
  // strokeInvoiceCargoLiveGrid already subtracts cargoShift from the floor.
  strokeInvoiceCargoLiveGrid(page, facePage, band, liveGridBottom, cargoShift);
  restoreInvoiceCargoHeaderChrome(page, fonts, facePage, band, cargoShift);
  // Remarks wipe is a single line. A tall band erased the second container row.
  if (remarksY != null) {
    const remarksDrawY =
      remarksY -
      (remarksBelowCargo != null ? cargoShiftLive : 0) -
      (remarksBelowCargo != null ? cargoShift : 0);
    for (const wipeY of new Set([remarksY, remarksDrawY])) {
      // A full-width remarks wipe on the cargo header baseline erased Container No.
      if (Math.abs(wipeY - (band.headerY - cargoShift)) < 11) continue;
      wipeBox(
        page,
        {
          x: 14,
          y: wipeY - 1.6,
          width: Math.min(face.widthPt - 28, 560),
          height: 8.2,
        },
        0.6,
        frame,
      );
    }
  }
  if (!containerNo && !description && !pieces && !weight && !measurement) {
    if (remarksY != null) {
      const remarksDrawY =
      remarksY -
      (remarksBelowCargo != null ? cargoShiftLive : 0) -
      (remarksBelowCargo != null ? cargoShift : 0);
      drawSafeText(
        page,
        fonts,
        'Remarks :',
        remarksRun?.[1] || 88.9,
        remarksDrawY,
        (remarksRun?.[3] as number | undefined) || 7.9,
        false,
        rgb(0.05, 0.05, 0.08),
        'left',
      );
    }
    return;
  }
  const inkColor = rgb(0.05, 0.05, 0.08);
  const cargoRules = invoiceVerticalRuleXs(facePage, wipeBottom, band.headerY + 2);
  const cargoCell = (colX: number, fallbackW: number) => {
    const cell = invoiceCellForHeaderX(cargoRules, colX, fallbackW);
    const x = colX >= cell.left - 1 && colX <= cell.right - 8 ? colX : cell.left;
    return { x, width: Math.max(16, cell.right - x) };
  };
  const colW = (nextX: number, curX: number) => Math.max(28, nextX - curX - 6);
  for (let i = 0; i < rowCount; i += 1) {
    const y = y0 - i * leading;
    if (y < wipeBottom + 1) break;
    const ctn = containerLines[i];
    if (ctn) {
      const containerCell = cargoCell(
        band.containerX,
        colW(band.typeX ?? band.descriptionX, band.containerX),
      );
      drawSafeText(
        page,
        fonts,
        ctn,
        containerCell.x,
        y,
        drawSize,
        false,
        inkColor,
        'left',
        containerCell.width,
      );
    }
    // Description / pcs / weight / measurement on the first cargo row only.
    if (i !== 0) continue;
    if (data.containerType && band.typeX != null) {
      const typeCell = cargoCell(band.typeX, colW(band.descriptionX, band.typeX));
      drawSafeText(
        page,
        fonts,
        String(data.containerType),
        typeCell.x,
        y,
        drawSize,
        false,
        inkColor,
        'left',
        typeCell.width,
      );
    }
    const hasDescriptionCol = facePage.texts.some(
      (run) =>
        Math.abs((run[2] || 0) - band.headerY) <= 2.2 &&
        /^Description$/i.test(String(run[0] || '').trim()),
    );
    if (hasDescriptionCol && (description || (data.containerType && band.typeX == null))) {
      const labeled =
        description && band.pinUsesStc && !/^STC:/i.test(description)
          ? `STC: ${description}`
          : description;
      const desc = [
        labeled,
        band.typeX == null ? data.containerType : '',
      ]
        .filter(Boolean)
        .join(' · ');
      const descCell = cargoCell(band.descriptionX, colW(band.pcsX, band.descriptionX));
      drawSafeText(
        page,
        fonts,
        desc,
        descCell.x,
        y,
        drawSize,
        false,
        inkColor,
        'left',
        descCell.width,
      );
    }
    if (pieces) {
      const pcsCell = cargoCell(band.pcsX, colW(band.weightX, band.pcsX));
      drawSafeText(
        page,
        fonts,
        formatInvoiceCargoMeasure(pieces, 3),
        pcsCell.x,
        y,
        drawSize,
        false,
        inkColor,
        'left',
        pcsCell.width,
      );
    }
    if (weight) {
      const weightCell = cargoCell(
        band.weightX,
        colW(band.volumeX >= 0 ? band.volumeX : band.volumeWeightX ?? face.widthPt - 18, band.weightX),
      );
      drawSafeText(
        page,
        fonts,
        formatInvoiceCargoMeasure(weight, 3),
        weightCell.x,
        y,
        drawSize,
        false,
        inkColor,
        'left',
        weightCell.width,
      );
    }
    if (measurement && band.volumeX >= 0) {
      const volumeCell = cargoCell(
        band.volumeX,
        Math.max(36, face.widthPt - band.volumeX - 18),
      );
      drawSafeText(
        page,
        fonts,
        formatInvoiceCargoMeasure(measurement, 3),
        volumeCell.x,
        y,
        drawSize,
        false,
        inkColor,
        'left',
        volumeCell.width,
      );
    }
  }
  // Pin demo Remarks stay wiped. Never restamp the sample shipment note.
  if (remarksY != null) {
    const remarksDrawY =
      remarksY -
      (remarksBelowCargo != null ? cargoShiftLive : 0) -
      (remarksBelowCargo != null ? cargoShift : 0);
    drawSafeText(
      page,
      fonts,
      'Remarks :',
      remarksRun?.[1] || 88.9,
      remarksDrawY,
      (remarksRun?.[3] as number | undefined) || 7.9,
      false,
      rgb(0.05, 0.05, 0.08),
      'left',
    );
    const liveRemarks = String(data.remarks || '').trim();
    if (liveRemarks) {
      drawSafeText(
        page,
        fonts,
        liveRemarks,
        (remarksRun?.[1] || 88.9) + 46,
        remarksDrawY,
        7.9,
        false,
        rgb(0.05, 0.05, 0.08),
        'left',
        Math.max(80, face.widthPt - (remarksRun?.[1] || 88.9) - 64),
      );
    }
  }
}

/** Re-draw charge column headers after wipe/restroke nicks multi-line titles. */
function restoreInvoiceChargeHeaderChrome(
  page: PDFPage,
  fonts: FaceFonts,
  facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  band: InvoiceMeasuredChargeBand,
  yShift = 0,
): void {
  const rot = Number(face.rotateDeg) || 0;
  const headerBand = invoiceChargeHeaderBandYs(facePage, band.headerY);
  const headerFill = (facePage.rects || []).find((rect) => {
    const y = Number(rect[1] || 0);
    const h = Number(rect[3] || 0);
    const w = Number(rect[2] || 0);
    const b = Number(rect[6] || 0);
    return (
      Number(rect[7] || 0) === 1 &&
      w >= 40 &&
      h <= 36 &&
      b >= 120 &&
      band.headerY >= y - 1 &&
      band.headerY <= y + h + 2
    );
  });
  const headerFillDark =
    headerFill &&
    Number(headerFill[4] || 0) + Number(headerFill[5] || 0) + Number(headerFill[6] || 0) < 420;
  const labelColor = headerFillDark ? rgb(1, 1, 1) : rgb(0.05, 0.05, 0.08);
  // Never repaint a tall header fill that covers the first charge data row
  // (Format-8 grey bar @418 h=40 swallows Ocean Freight @431.8).
  if (headerFill) {
    for (const rect of facePage.rects || []) {
      const y = Number(rect[1] || 0);
      const h = Number(rect[3] || 0);
      if (Number(rect[7] || 0) !== 1) continue;
      if (band.headerY < y - 2 || band.headerY > y + h + 8) continue;
      if (Number(rect[6] || 0) < 120) continue;
      if (Number(rect[2] || 0) < 8 || h > 36) continue;
      page.drawRectangle({
        x: Number(rect[0] || 0),
        y: y - yShift,
        width: Number(rect[2] || 0),
        height: h,
        color: ink(Number(rect[4] || 0), Number(rect[5] || 0), Number(rect[6] || 0)),
      });
    }
  }
  const headerRuns = facePage.texts
    .filter((run) => {
      const y = run[2] || 0;
      const raw = String(run[0] || '').trim();
      return Boolean(raw) && y <= headerBand.top + 1 && y >= headerBand.bottom - 1.2 && isInvoiceChargeHeaderLabel(raw);
    })
    .sort((a, b) => (a[1] || 0) - (b[1] || 0) || (b[2] || 0) - (a[2] || 0));
  for (let i = 0; i < headerRuns.length; i += 1) {
    const run = headerRuns[i]!;
    const y = run[2] || 0;
    const raw = String(run[0] || '').trim();
    const x = run[1] || 0;
    const next = headerRuns
      .slice(i + 1)
      .find((item) => Math.abs((item[2] || 0) - y) <= 2.4 && (item[1] || 0) > x + 2);
    const colW =
      rot === 90 || rot === 270
        ? Math.max(14, ((next?.[2] || y + 64) as number) - y - 2)
        : Math.max(12, (next?.[1] || x + 72) - x - 2);
    let size = (run[3] as number | undefined) || 7.9;
    const font = fonts.latin;
    while (size > 4.8 && font.widthOfTextAtSize(raw, size) > colW) size -= 0.15;
    drawSafeText(
      page,
      fonts,
      raw,
      x,
      y - yShift,
      size,
      Boolean(run[4]),
      labelColor,
      'left',
      colW,
      rot,
    );
  }
}

/** Stretch cargo column rules through every live container row. */
function strokeInvoiceCargoLiveGrid(
  page: PDFPage,
  facePage: OfficialMeasuredFace['pages'][number],
  band: {
    headerY: number;
    containerX: number;
    descriptionX: number;
    pcsX: number;
    weightX: number;
    volumeX: number;
    volumeWeightX?: number;
    typeX?: number;
  },
  bottom: number,
  cargoShift: number,
): void {
  const headerBottom = band.headerY - 2.3 - cargoShift;
  const floor = bottom - cargoShift;
  if (headerBottom - floor < 8) return;
  const xs = new Set<number>();
  for (const line of facePage.lines || []) {
    const [x1, y1, x2, y2] = line;
    if (Math.abs(x1 - x2) > 0.75) continue;
    const minY = Math.min(y1, y2);
    const maxY = Math.max(y1, y2);
    if (maxY < band.headerY - 16 || minY > band.headerY + 4) continue;
    if (maxY - minY < 6) continue;
    xs.add(Math.round(Math.min(x1, x2) * 10) / 10);
  }
  const cols = [...xs].sort((a, b) => a - b);
  if (cols.length < 2) {
    cols.push(
      16,
      band.typeX ?? band.descriptionX - 8,
      band.pcsX - 8,
      band.weightX - 8,
      (band.volumeX >= 0 ? band.volumeX : band.volumeWeightX ?? 500) - 8,
      578,
    );
  }
  const left = cols[0]!;
  const right = cols[cols.length - 1]!;
  const color = ink(0, 0, 0);
  page.drawLine({
    start: { x: left, y: floor },
    end: { x: right, y: floor },
    thickness: 0.6,
    color,
  });
  for (const x of cols) {
    page.drawLine({
      start: { x, y: headerBottom },
      end: { x, y: floor },
      thickness: 0.6,
      color,
    });
  }
}

/** Re-draw cargo header labels after the value wipe nicks Weight / Volume Weight. */
function restoreInvoiceCargoHeaderChrome(
  page: PDFPage,
  fonts: FaceFonts,
  facePage: OfficialMeasuredFace['pages'][number],
  band: {
    headerY: number;
    size: number;
  },
  cargoShift: number,
): void {
  const headerY = band.headerY - cargoShift;
  for (const rect of facePage.rects || []) {
    const [x, y, w, h, r, g, b, kind] = rect;
    if (kind !== 1) continue;
    if (Math.abs(y - (band.headerY - 2.3)) > 3 && Math.abs(y + h - (band.headerY + 8.4)) > 4) {
      continue;
    }
    page.drawRectangle({
      x,
      y: y - cargoShift,
      width: w,
      height: h,
      color: ink(r, g, b),
    });
  }
  for (const run of facePage.texts) {
    const y = run[2] || 0;
    const raw = String(run[0] || '').trim();
    if (Math.abs(y - band.headerY) > 2.2) continue;
    if (!isInvoiceCargoHeaderLabel(raw)) {
      continue;
    }
    const headerFill = (facePage.rects || []).some((rect) => {
      const y0 = Number(rect[1] || 0);
      const h = Number(rect[3] || 0);
      return (
        Number(rect[7] || 0) === 1 &&
        Number(rect[6] || 0) >= 120 &&
        Number(rect[4] || 0) < 90 &&
        band.headerY >= y0 - 1 &&
        band.headerY <= y0 + h + 2
      );
    });
    drawSafeText(
      page,
      fonts,
      raw,
      run[1] || 0,
      headerY,
      (run[3] as number | undefined) || band.size,
      false,
      headerFill ? rgb(1, 1, 1) : rgb(0.05, 0.05, 0.08),
      'left',
    );
  }
}

/**
 * Format-2 Tax Invoice India (/Rotate 90): charge table rows advance along media
 * +X and column values along +Y. Portrait charge-band wipe/stamp cannot bind it.
 */
function stampInvoiceFormat2RotatedCharges(
  page: PDFPage,
  fonts: FaceFonts,
  facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  frame?: PageFrame | null,
): boolean {
  if ((Number(face.rotateDeg) || 0) !== 90 && (Number(face.rotateDeg) || 0) !== 270) {
    return false;
  }
  if (
    !/^(INVOICE_REPORT_FORMAT_|PURCHASE_INVOICE_|PROFORMA_INVOICE_)/i.test(face.code) &&
    !isRpmInvoiceMeasuredCode(face.code)
  ) {
    return false;
  }
  const chargesHeader = facePage.texts.find((run) =>
    /^Charges$/i.test(String(run[0] || '').trim()),
  );
  if (!chargesHeader) return false;
  const headerX = chargesHeader[1] || 0;
  const rot = Number(face.rotateDeg) || 90;
  const inkColor = rgb(0.05, 0.05, 0.08);
  const drawSize = 7;
  // Pin data rows sit just past the header strip (@≈226.9 → 238.3, gap 11).
  const pinRowXs = [
    ...new Set(
      facePage.texts
        .filter((run) => {
          const x = run[1] || 0;
          const y = run[2] || 0;
          const s = String(run[0] || '').trim();
          return (
            x > headerX + 4 &&
            x < headerX + 60 &&
            y < 80 &&
            s.length > 3 &&
            /CHARGE|FREIGHT|FEE|HANDLING|THC|DOCUMENT|DELIVER|OCEAN|AIR|TERMINAL/i.test(
              s,
            )
          );
        })
        .map((run) => Math.round((run[1] || 0) * 10) / 10),
    ),
  ].sort((a, b) => a - b);
  // Keep the first live row below the header glyphs. Pin row @238.3 sat on the
  // header rule once Helvetica headers were restamped at full size.
  const firstRowX = (pinRowXs[0] ?? headerX + 11.4) + 3.4;
  const pinGap =
    pinRowXs.length >= 2
      ? Math.max(10, Math.min(14, pinRowXs[1]! - pinRowXs[0]!))
      : 11;
  const totalLabel = facePage.texts.find((run) =>
    /^Total\s*:?\s*$/i.test(String(run[0] || '').trim()),
  );
  const pinTotalX = totalLabel?.[1] ?? firstRowX + pinGap * 4;
  const liveLines = (data.lines || []).filter(
    (line) =>
      String(line.description || '').trim() ||
      String(line.amount || '').trim() ||
      String(line.qty || '').trim(),
  );
  const liveCount = liveLines.length;
  // Keep 7pt charge rows readable; grow the table and shift Total/Terms/Bank
  // along media +X when live lines no longer fit above the pin Total row.
  const minGap = 7.2;
  const lastLiveX = firstRowX + Math.max(0, liveCount - 1) * minGap;
  let footerShift = 0;
  if (liveCount && lastLiveX + minGap > pinTotalX - 0.4) {
    footerShift = lastLiveX + minGap - pinTotalX;
  }
  const printedByX = facePage.texts.find((run) =>
    /^Printed By\b/i.test(String(run[0] || '').trim()),
  )?.[1];
  if (printedByX != null) {
    footerShift = Math.min(
      footerShift,
      Math.max(0, (printedByX as number) - pinTotalX - 8),
    );
  }
  const totalRowX = pinTotalX + footerShift;
  const rowGap =
    liveCount <= 1
      ? pinGap
      : Math.max(
          6.8,
          Math.min(pinGap, (totalRowX - firstRowX - 4) / liveCount),
        );
  // Column Y anchors from first pin data row (more accurate than headers).
  const firstRowRuns = facePage.texts
    .filter((run) => Math.abs((run[1] || 0) - firstRowX) <= 1.5)
    .sort((a, b) => (a[2] || 0) - (b[2] || 0));
  const descY = firstRowRuns.find((r) => /[A-Za-z]{3,}/.test(String(r[0] || '')))?.[2] ?? 22;
  const qtyY =
    firstRowRuns.find((r) => /^\d+$/.test(String(r[0] || '').trim()))?.[2] ?? 243.1;
  const rateY =
    firstRowRuns.find(
      (r) =>
        /^\d[\d,]*\.\d+$/.test(String(r[0] || '').trim()) &&
        (r[2] || 0) > qtyY + 4,
    )?.[2] ?? 280.6;
  const currencyY =
    firstRowRuns.find((r) => /^[A-Z]{3}$/i.test(String(r[0] || '').trim()))?.[2] ??
    310.6;
  const amountY =
    [...firstRowRuns]
      .reverse()
      .find((r) => /^\d[\d,]*\.\d+$/.test(String(r[0] || '').trim()))?.[2] ?? 792.8;
  const totalAmountY =
    facePage.texts.find(
      (run) =>
        Math.abs((run[1] || 0) - pinTotalX) <= 1.5 &&
        /^\d[\d,]*\.\d+$/.test(String(run[0] || '').trim()) &&
        (run[2] || 0) > 700,
    )?.[2] ?? amountY;

  // Wipe pin data rows across the grown table (text advances along +Y).
  const wipeBottomY = 18;
  const wipeTopY = Math.min(face.heightPt - 20, 810);
  wipeBox(
    page,
    {
      x: firstRowX - 2,
      y: wipeBottomY,
      width: Math.max(12, totalRowX - firstRowX + 4),
      height: wipeTopY - wipeBottomY,
    },
    1,
    frame,
  );
  if (footerShift > 0.4) {
    shiftInvoicePinFooter(page, fonts, facePage, face, 'x', pinTotalX, footerShift);
  }

  liveLines.forEach((line, index) => {
    const rowX = firstRowX + index * rowGap;
    const desc = String(line.description || '').trim();
    if (desc) {
      // Column width along +Y before Qty; wrap lines step +X (visual down).
      const descMaxW = Math.max(40, qtyY - descY - 8);
      const wrapped = wrapTextToWidth(fonts.latin, desc, drawSize, descMaxW, 2);
      wrapped.forEach((part, wi) => {
        drawSafeText(
          page,
          fonts,
          part,
          rowX + wi * (drawSize + 1.2),
          descY,
          drawSize,
          false,
          inkColor,
          'left',
          descMaxW,
          rot,
        );
      });
    }
    const stampAt = (
      value: string | undefined,
      colY: number,
      colW = 48,
      align: 'left' | 'right' = 'left',
    ) => {
      const v = String(value || '').trim();
      if (!v) return;
      let size = drawSize;
      while (size > 5.2 && fonts.latin.widthOfTextAtSize(v, size) > colW) {
        size -= 0.2;
      }
      drawSafeText(
        page,
        fonts,
        v,
        rowX,
        colY,
        size,
        false,
        inkColor,
        align,
        colW,
        rot,
      );
    };
    // Pin Format-2 columns are media-Y, not the first-row glyph guesses.
    const f2QtyY = 243.1;
    const f2RateY = 280.6;
    const f2CurrY = 310.6;
    wipeBox(page, { x: rowX - 1.2, y: f2QtyY - 2, width: 10, height: 28 }, 0.2, frame);
    stampAt(line.qty, f2QtyY, 18);
    stampAt(invoiceChargeUnitRate(line), f2RateY, 26, 'right');
    stampAt(data.currencyCode || data.currency || line.currency, f2CurrY, 22);
    stampAt(invoiceChargeExchangeRate(line, data), 336.7, 30, 'right');
    stampAt(invoiceChargeFcyAmount(line, data), 398.6, 40, 'right');
    stampAt(line.amount, 746.0, 44, 'right');
  });

  const liveTotal = invoiceLiveChargeTotal(data);
  if (liveTotal) {
    wipeBox(
      page,
      {
        x: totalRowX - 1.5,
        y: totalAmountY - 2,
        width: Math.max(9, rowGap - 1),
        height: drawSize + 6,
      },
      1,
      frame,
    );
    // Total label stays; restamp amount under Total Amount (INR).
    drawSafeText(
      page,
      fonts,
      liveTotal,
      totalRowX,
      746,
      drawSize,
      true,
      inkColor,
      'right',
      44,
      rot,
    );
  }
  return true;
}

function stampInvoiceMeasuredCharges(
  page: PDFPage,
  fonts: FaceFonts,
  facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  frame?: PageFrame | null,
): void {
  if (!shouldStampMeasuredInvoiceCharges(face.code)) return;
  if (stampInvoiceFormat2RotatedCharges(page, fonts, facePage, face, data, frame)) {
    return;
  }
  const band = resolveInvoiceMeasuredChargeBand(facePage, face);
  if (!band) return;
  const {
    top: bandTop,
    bottom: bandBottom,
    headerY,
    sacX,
    unitX,
    qtyX,
    rateX,
    totalX,
    taxX,
    currencyX,
    exRateX,
    fcyX,
    amountRightX,
    descX,
    descMaxW,
    pinDescRuns,
    size,
  } = band;

  const liveLines = (data.lines || []).filter(
    (line) =>
      String(line.description || '').trim() ||
      String(line.amount || '').trim() ||
      String(line.qty || '').trim(),
  );
  const inkColor = rgb(0.05, 0.05, 0.08);
  const drawSize = Math.max(7, Math.min(size || 7.9, 9));
  const rot = Number(face.rotateDeg) || 0;
  const cargoBandForShift = resolveInvoiceMeasuredCargoBand(facePage);
  const yShift =
    cargoBandForShift && cargoBandForShift.headerY > headerY + 8
      ? invoiceFooterShiftAmount(page, 'y')
      : invoiceChargeBlockShiftAmount(page);
  // Outer charge-table V (Format-3 @16.3) — wipe must clear left H stubs, not
  // start at descX, or restroked rules leave a visible gap at the left border.
  let wipeLeft = Math.max(10, descX - 4);
  for (const line of facePage.lines || []) {
    const [x1, y1, x2, y2] = line;
    if (Math.abs(x1 - x2) > 0.75) continue;
    const minY = Math.min(y1, y2);
    const maxY = Math.max(y1, y2);
    if (maxY < bandBottom - 1 || minY > bandTop + 1) continue;
    if (maxY - minY < 8) continue;
    const x = Math.min(x1, x2);
    if (x >= 8 && x < wipeLeft) wipeLeft = x;
  }
  // Full-width wipe of the charge value band (headers stay above bandTop).
  // Clears pin demo rows AND empty pin grid so the table can shrink to live lines.
  // /Rotate 90: pin charge rows share X bands with +Y advance — keep media wipeBox
  // (not wipeTextSlot) so the whole grid rectangle clears in media coordinates.
  // Some faces report bandBottom at the header rule, with data-row rules below it.
  let chargeWipeBottom = bandBottom;
  for (const line of facePage.lines || []) {
    const [x1, y1, x2, y2] = line;
    if (Math.abs(y1 - y2) > 0.8 || Math.abs(x1 - x2) < 40) continue;
    const y = Math.min(y1, y2);
    if (y < headerY - 2 && y > Math.max(72, bandBottom - 96)) {
      chargeWipeBottom = Math.min(chargeWipeBottom, y);
    }
  }
  if (/FORMAT_8_/i.test(face.code)) {
    console.log('f8-wipe', JSON.stringify({ headerY, bandTop, bandBottom, chargeWipeBottom, yShift }));
  }
  wipeBox(
    page,
    {
      x: wipeLeft - 0.5,
      y: chargeWipeBottom - yShift,
      width: Math.min(face.widthPt - 12, face.widthPt - wipeLeft + 2),
      height: bandTop - chargeWipeBottom,
    },
    1,
    frame,
  );
  // A shifted wipe leaves the pin row rules in place. Clear those rules too so
  // wrapped live text is not cut by the original pitch.
  if (yShift > 0.4) {
    wipeBox(
      page,
      {
        x: wipeLeft - 0.5,
        y: chargeWipeBottom,
        width: Math.min(face.widthPt - 12, face.widthPt - wipeLeft + 2),
        height: bandTop - chargeWipeBottom,
      },
      1,
      frame,
    );
  }
  // Prefer a floor through the bare Total amount (Format-3 @~443) so V/H rules
  // continue under empty pin rows; snapFullWidth turns right-only Total stubs
  // into full table rules instead of floating boxes.
  let usedBottom = bandBottom;
  let shiftedTotalY: number | null = null;
  if (liveLines.length) {
    const pinRowYs = [
      ...new Set(
        pinDescRuns
          .map((r) => Math.round((r[2] || 0) * 10) / 10)
          .filter((y) => y < headerY - 10 && y > bandBottom + 20),
      ),
    ].sort((a, b) => b - a);
    // Keep first data row on the pin baseline (Format-3 THC @517.8). headerY-20
    // dropped live text into the second pin row and left a blank first row.
    // Format-8 grey charge header fill is ~40pt tall (@418→458) — pin data @410.5.
    const headerFillBottom = (facePage.rects || [])
      .filter((rect) => {
        const y = Number(rect[1] || 0);
        const h = Number(rect[3] || 0);
        const w = Number(rect[2] || 0);
        return (
          Number(rect[7] || 0) === 1 &&
          w >= 8 &&
          h > 10 &&
          h <= 36 &&
          band.headerY >= y - 1 &&
          band.headerY <= y + h + 2
        );
      })
      .map((rect) => Number(rect[1] || 0))
      .sort((a, b) => a - b)[0];
    const belowHeader =
      headerFillBottom != null
        ? Math.min(headerY - 18, headerFillBottom - 6)
        : headerY - 12;
    let firstRowY = Math.min(
      pinRowYs[0] ?? belowHeader,
      belowHeader,
    );
    if (/^INVOICE_REPORT_FORMAT_4_/i.test(face.code)) {
      firstRowY = Math.max(firstRowY, 524.4);
    }
    // Keep the live charge baseline off the row rules (Format-4 pin H @519 / @532).
    const chargeRuleYs = (facePage.lines || [])
      .filter((line) => Math.abs(line[1] - line[3]) <= 0.8 && Math.abs(line[0] - line[2]) > 40)
      .map((line) => line[1])
      .filter((y) => y < headerY - 2 && y > headerY - 40);
    const struck = chargeRuleYs.find((y) => Math.abs(y - firstRowY) < 1.8);
    if (struck != null) firstRowY = Math.min(belowHeader, struck + 3.6);
    const pinGap =
      pinRowYs.length >= 2
        ? Math.max(10.4, Math.min(22, pinRowYs[0]! - pinRowYs[1]!))
        : 10.7;
    const termsFloorY = facePage.texts
      .filter((run) => {
        const y = run[2] || 0;
        const raw = String(run[0] || '').trim();
        return (
          y < headerY - 20 &&
          /^(?:\.?\s*)?(Terms|Bank Details|Beneficiary Name)\b/i.test(raw)
        );
      })
      .map((run) => run[2] || 0)
      .sort((a, b) => b - a)[0];
    const pinTotalY = facePage.texts
      .filter((run) => {
        const y = run[2] || 0;
        const raw = String(run[0] || '').trim();
        return (
          y < firstRowY - 4 &&
          y > 80 &&
          /^(?:\d+\.?\s*)?(?:Grand\s+)?(?:Sub\s*)?Total(?:\s*Amount)?\s*:?\s*$/i.test(
            raw,
          )
        );
      })
      .map((run) => run[2] || 0)
      .sort((a, b) => b - a)[0];
    const minGap = 8;
    const pinFits =
      pinTotalY == null ||
      firstRowY - Math.max(0, liveLines.length - 1) * minGap - 12 >= pinTotalY;
    const plannedGap = pinFits
      ? Math.max(minGap, Math.min(pinGap, 14))
      : minGap;
    const wrapExtra = liveLines.reduce((sum, line) => {
      const desc = String(line.description || '').trim();
      if (!desc) return sum;
      const descFont = pickFont(fonts, desc, false);
      const lines = wrapTextToWidth(descFont, desc, drawSize, Math.max(24, descMaxW), 8);
      return sum + Math.max(0, lines.length - 1) * (drawSize + 1.4);
    }, 0);
    const lastNeededY =
      firstRowY - Math.max(0, liveLines.length - 1) * plannedGap - wrapExtra;
    let footerShift = 0;
    if (pinTotalY != null && lastNeededY - 12 < pinTotalY + 1) {
      footerShift = pinTotalY + 1 - (lastNeededY - 12);
      const lowestFooterY = facePage.texts
        .filter((run) => {
          const y = run[2] || 0;
          const raw = String(run[0] || '').trim();
          return (
            y <= pinTotalY + 4 &&
            y > 56 &&
            !/considered correct|computer generated|Printed By/i.test(raw)
          );
        })
        .map((run) => run[2] || 0)
        .sort((a, b) => a - b)[0];
      const pageFooterY =
        facePage.texts
          .filter((run) =>
            /considered correct|computer generated|Printed By/i.test(
              String(run[0] || '').trim(),
            ),
          )
          .map((run) => run[2] || 0)
          .sort((a, b) => b - a)[0] ?? 36;
      if (lowestFooterY != null) {
        footerShift = Math.min(
          footerShift,
          Math.max(0, lowestFooterY - pageFooterY - 12),
        );
      }
    }
    const floor = Math.max(
      48,
      Math.min(bandBottom, (termsFloorY ?? 140) + 8) - footerShift,
    );
    const readableGap = plannedGap;
    let drawBottom = bandBottom - footerShift;
    const neededBottom = firstRowY - liveLines.length * plannedGap - 12 - wrapExtra;
    if (neededBottom < drawBottom) {
      drawBottom = Math.max(floor, neededBottom);
    }
    if (drawBottom < bandBottom - 0.5) {
      wipeBox(
        page,
        {
          x: wipeLeft - 0.5,
          y: drawBottom - yShift,
          width: Math.min(face.widthPt - 12, face.widthPt - wipeLeft + 2),
          height: bandBottom - drawBottom + 1,
        },
        1,
        frame,
      );
    }
    if (footerShift > 0.4 && pinTotalY != null) {
      shiftInvoicePinFooter(
        page,
        fonts,
        facePage,
        face,
        'y',
        pinTotalY,
        footerShift,
      );
    }
    const available = Math.max(24, firstRowY - drawBottom - 8);
    // Keep a readable pitch; footer shift above makes room for extra live rows.
    const rowGap = pinFits
      ? Math.max(
          minGap,
          Math.min(readableGap, available / Math.max(1, liveLines.length)),
        )
      : plannedGap;
    const leading = Math.max(Math.min(drawSize + 1.4, rowGap - 0.4), 7.2);
    // Charge names wrap at the pin size. Row height follows the wrapped lines.
    let cursorY = firstRowY;
    let lastBaseline = firstRowY;
    const liveRowFloors: Array<{ baseline: number; textBottom: number; usedLines: number }> = [];
    for (const line of liveLines) {
      if (cursorY < 48) break;
      const desc = String(line.description || '').trim();
      const descCell = invoiceCellForHeaderX(
        invoiceVerticalRuleXs(facePage, bandBottom, headerY + 4),
        descX,
        descMaxW,
      );
      const descWidth = Math.max(24, Math.min(descMaxW, descCell.width));
      const descSize = drawSize;
      const descFont = pickFont(fonts, desc, false);
      const wrapped = desc
        ? wrapTextToWidth(descFont, desc, descSize, descWidth, 8)
        : [];
      wrapped.forEach((part, index) => {
        drawSafeText(
          page,
          fonts,
          part,
          descCell.left,
          cursorY - yShift - index * leading,
          descSize,
          false,
          inkColor,
          'left',
          descWidth,
          rot,
        );
      });
      // Wrapped rows center Qty, rate, currency and amount between the lines.
      const usedPreview = Math.max(1, wrapped.length);
      const numY = cursorY - ((usedPreview - 1) * leading) / 2;
      lastBaseline = cursorY - (Math.max(1, wrapped.length) - 1) * leading;
      const chargeRuleXs = invoiceVerticalRuleXs(facePage, bandBottom, headerY + 4);
      const columnBox = (colX: number, fallbackW: number) =>
        invoiceCellForHeaderX(chargeRuleXs, colX, fallbackW);
      const stampNumFit = (
        value: string | undefined,
        colX: number | undefined,
        fallbackW = 42,
        align: 'left' | 'right' = 'left',
      ) => {
        const v = String(value || '').trim();
        if (!v || colX == null) return;
        const box = columnBox(colX, fallbackW);
        let size = drawSize;
        let valueWidth = fonts.latin.widthOfTextAtSize(v, size);
        const fitPad = 4.2;
        const fitW = Math.max(12, box.width - fitPad);
        while (size > 5.2 && valueWidth > fitW) {
          size -= 0.15;
          valueWidth = fonts.latin.widthOfTextAtSize(v, size);
        }
        const drawX =
          align === 'right'
            ? Math.max(box.left + 1.6, box.right - valueWidth - 2.2)
            : Math.max(colX, box.left);
        drawSafeText(
          page,
          fonts,
          v,
          drawX,
          numY - yShift,
          size,
          false,
          inkColor,
          'left',
          undefined,
          rot,
        );
      };
      stampNumFit(line.sac, sacX, 36);
      // Format-7 Unit column — only when the charge line carries an explicit unit.
      if (unitX != null) {
        const explicitUnit = String((line as { unit?: string }).unit || '').trim();
        if (explicitUnit) {
          const unitMaxW = Math.max(28, columnBox(unitX, 50).width);
          const unitLines = wrapTextToWidth(
            fonts.latin,
            explicitUnit,
            drawSize,
            unitMaxW,
            2,
          );
          unitLines.forEach((part, index) => {
            drawSafeText(
              page,
              fonts,
              part,
              unitX,
              numY - yShift - index * Math.max(drawSize + 0.4, 8),
              drawSize,
              false,
              inkColor,
              'left',
              unitMaxW,
              rot,
            );
          });
        }
      }
      stampNumFit(line.qty, qtyX, 28);
      // Only when a real Rate / Amount/Qty column exists (not the sole Amount col).
      stampNumFit(invoiceChargeUnitRate(line), rateX, 48, 'right');
      stampNumFit(data.currencyCode || data.currency || line.currency, currencyX, 28);
      stampNumFit(invoiceChargeExchangeRate(line, data), exRateX, 36, 'right');
      stampNumFit(invoiceChargeFcyAmount(line, data), fcyX, 48, 'right');
      if (fcyX == null && /^INVOICE_REPORT_FORMAT_8_/i.test(face.code)) {
        const currAmount = facePage.texts.find((run) =>
          /^Curr\.?\s*Amount$/i.test(String(run[0] || '').trim()),
        );
        stampNumFit(String(line.amount || '').trim(), currAmount?.[1], 42, 'right');
      }
      stampNumFit(line.taxAmount, taxX, 48, 'right');
      if (totalX != null && String(line.amount || '').trim()) {
        const amt = String(line.amount || '').trim();
        // drawSafeText right-align: x is the LEFT of the box, text hugs the right edge.
        const amountBox = columnBox(totalX, 56);
        const right = Math.min(
          face.widthPt - 16,
          amountBox.right,
          amountRightX ?? amountBox.right,
        );
        let size = drawSize;
        let amountWidth = fonts.latin.widthOfTextAtSize(amt, size);
        const fitW = Math.max(12, amountBox.width - 1.6);
        while (size > 6.2 && amountWidth > fitW) {
          size -= 0.15;
          amountWidth = fonts.latin.widthOfTextAtSize(amt, size);
        }
        drawSafeText(
          page,
          fonts,
          amt,
          Math.max(amountBox.left, right - amountWidth - 1.2),
          numY - yShift,
          size,
          false,
          inkColor,
          'left',
          undefined,
          rot,
        );
      }
      const usedLines = Math.max(1, wrapped.length);
      const rowAdvance = Math.max(rowGap, usedLines * leading + 2.2);
      liveRowFloors.push({
        baseline: cursorY,
        textBottom: cursorY - (usedLines - 1) * leading - drawSize * 0.28,
        usedLines,
      });
      cursorY -= rowAdvance;
    }
    const pinRowFloors = [
      ...new Set(
        (facePage.lines || [])
          .filter((line) => Math.abs((line[1] || 0) - (line[3] || 0)) <= 0.8)
          .filter((line) => Math.abs((line[0] || 0) - (line[2] || 0)) > 40)
          .map((line) => Math.round((line[1] || 0) * 10) / 10)
          .filter((y) => y < headerY + 2 && y > bandBottom - 1),
      ),
    ].sort((a, b) => b - a);
    const firstBaseline = liveRowFloors[0]?.baseline ?? firstRowY;
    // The header underline is the top rule above the first live baseline.
    // A lower pin row rule can sit through that baseline and must not be kept.
    const headerBottom =
      pinRowFloors.find((y) => y >= firstBaseline - 0.4) ??
      pinRowFloors[0] ??
      headerY - 8;
    const dataFloors = pinRowFloors.filter((y) => y < headerBottom - 1.2);
    const overflow = liveRowFloors.some((row, index) => {
      const pinFloor = dataFloors[index];
      return row.usedLines > 1 || (pinFloor != null && row.textBottom < pinFloor + 1.4);
    });
    if (overflow && liveRowFloors.length) {
      const ruleXs = invoiceVerticalRuleXs(facePage, bandBottom, headerY + 4);
      const left = ruleXs[0] ?? wipeLeft;
      const right = ruleXs[ruleXs.length - 1] ?? face.widthPt - 16;
      const rowBottoms = liveRowFloors.map((row, index) => {
        const pinFloor = dataFloors[index];
        const opened = row.textBottom - 2.6;
        if (pinFloor != null && row.usedLines === 1 && row.textBottom >= pinFloor + 1.4) {
          return pinFloor;
        }
        return pinFloor != null ? Math.min(pinFloor, opened) : opened;
      });
      invoiceLiveChargeGrid.set(page, {
        headerBottom,
        rowBottoms,
        left,
        right,
        shift: yShift,
      });
    } else {
      invoiceLiveChargeGrid.delete(page);
    }
    const liveGrid = invoiceLiveChargeGrid.get(page);
    const lastRowFloor = liveGrid
      ? Math.min(lastBaseline - 4.5, ...liveGrid.rowBottoms)
      : lastBaseline - 4.5;
    // Charge grid stops at the last live row. bandTop-12 kept one extra empty
    // pin row under a single live charge (Format-3 H @504.5).
    usedBottom = lastRowFloor;
    const taxFloor = resolveInvoiceMeasuredTaxSummary(facePage, headerY);
    if (taxFloor) {
      usedBottom = Math.max(usedBottom, taxFloor.headerY + 10.5);
    }
    const pinTotalBaseline =
      facePage.texts
        .filter((run) => {
          const y = run[2] || 0;
          const raw = String(run[0] || '').trim();
          return (
            y < headerY - 22 &&
            /^(?:\d+\.?\s*)?(?:Grand\s+)?(?:Sub\s*)?Total\b/i.test(raw)
          );
        })
        .map((run) => run[2] || 0)
        .sort((a, b) => b - a)[0] ?? lastBaseline;
    const shiftedPinTotal =
      pinTotalBaseline - invoiceFooterShiftAmount(page, 'y');
    shiftedTotalY =
      lastBaseline - 14 < shiftedPinTotal ? lastBaseline - 14 : shiftedPinTotal < pinTotalBaseline
        ? shiftedPinTotal
        : null;
  }

  // Restroke above wipe bandTop so the H rule under the blue Charges header
  // (Format-3 @526) is redrawn; wipe itself stays below the header glyphs.
  const gridTop = Math.max(bandTop, headerY + 2);
  restrokeInvoiceChargeGrid(page, facePage, gridTop, usedBottom, yShift);

  // Restamp Total row (Format-9 pin left 756.16 / AED after wipe).
  stampInvoiceAmountInWords(page, fonts, facePage, face, data, drawSize, inkColor);
  stampInvoiceMeasuredChargeTotal(
    page,
    fonts,
    facePage,
    face,
    data,
    band,
    drawSize,
    inkColor,
    shiftedTotalY,
  );
  // Format-7: pin amount-in-words / Sub total sit below the charge wipe — restamp
  // live total figures so the band is not left blank after demo Dirham skip.
  stampInvoiceFormat7TotalsBand(page, fonts, facePage, face, data, drawSize, inkColor);
  // Total/currency wipes can nick grid joins — restroke once more after amounts.
  restrokeInvoiceChargeGrid(page, facePage, gridTop, usedBottom, yShift);
  stampInvoiceMeasuredTaxSummary(page, fonts, facePage, face, data, band, inkColor);
  restoreInvoiceChargeHeaderChrome(page, fonts, facePage, face, band, yShift);
}

/** Format-7 Sub total / grand-total amount cells under the charges grid. */
function stampInvoiceFormat7TotalsBand(
  page: PDFPage,
  fonts: FaceFonts,
  facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  drawSize: number,
  inkColor: ReturnType<typeof rgb>,
): void {
  if (!/^INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE$/i.test(face.code)) return;
  const liveTotal = invoiceLiveChargeTotal(data);
  if (!liveTotal) return;
  const amountAnchors = facePage.texts
    .filter((run) => {
      const y = run[2] || 0;
      const x = run[1] || 0;
      const s = String(run[0] || '').trim();
      return y < 500 && y > 420 && x > 500 && /^\d[\d,]*\.?\d*$/.test(s);
    })
    .sort((a, b) => (b[2] || 0) - (a[2] || 0));
  const yShift = invoiceFooterShiftAmount(page, 'y');
  const rightEdge = 575;
  const amountBoxW = 62;
  for (const y of [484.4, 430.7]) {
    const drawY = y - yShift;
    page.drawRectangle({
      x: rightEdge - amountBoxW - 2,
      y: drawY - 2,
      width: amountBoxW + 4,
      height: drawSize + 5,
      color: rgb(1, 1, 1),
      borderWidth: 0,
    });
    drawSafeText(
      page,
      fonts,
      liveTotal,
      rightEdge - amountBoxW,
      drawY,
      Math.min(drawSize, 8.5),
      true,
      inkColor,
      'right',
      amountBoxW,
    );
  }
  {
    const drawY = 470.9 - yShift;
    page.drawRectangle({
      x: 498,
      y: drawY - 2,
      width: 80,
      height: 11,
      color: rgb(1, 1, 1),
      borderWidth: 0,
    });
    drawSafeText(
      page,
      fonts,
      `Sub Total : ${liveTotal}`,
      501.2,
      drawY,
      8,
      true,
      inkColor,
      'left',
      74,
    );
  }
  void amountAnchors;
}

/** Match invoice labels with optional "12." / "12 " numeric prefixes (Format-9 USA). */
function invoiceLabelMatchRe(labelWord: string): RegExp {
  // Caller already anchored a leading number class — keep as-is.
  if (
    labelWord.startsWith('^') ||
    labelWord.startsWith('\\d') ||
    labelWord.startsWith('(?:\\d') ||
    labelWord.startsWith('(\\d')
  ) {
    return new RegExp(labelWord.startsWith('^') ? labelWord : `^${labelWord}`, 'i');
  }
  return new RegExp(`^(?:\\d+\\.?\\s*)?${labelWord}`, 'i');
}

function packInvoiceLetterheadLines(
  parts: Array<string | undefined>,
  maxChars: number,
  maxLines: number,
): string[] {
  const source = parts
    .map((part) => String(part || '').replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join(', ');
  const phrases = source
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  const lines: string[] = [];
  let current = '';
  const pushWords = (text: string) => {
    const words = text.split(' ').filter(Boolean);
    for (const word of words) {
      const next = current ? `${current} ${word}` : word;
      if (current && next.length > maxChars) {
        lines.push(current);
        current = word;
      } else {
        current = next;
      }
    }
  };
  for (const phrase of phrases) {
    const next = current ? `${current}, ${phrase}` : phrase;
    if (current && next.length > maxChars) {
      lines.push(current);
      current = '';
      if (phrase.length > maxChars) pushWords(phrase);
      else current = phrase;
    } else if (!current && phrase.length > maxChars) {
      pushWords(phrase);
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  if (lines.length <= maxLines) return lines;
  // Keep every word. Extra wrap rows stay on the last slot only when the caller
  // has no further baseline; the drawer then shrinks that line to the slot width.
  const kept = lines.slice(0, maxLines - 1);
  kept.push(lines.slice(maxLines - 1).join(' '));
  return kept;
}

/** Final invoice pass after footer restamps, which can revive pin branch leftovers. */
function cleanupInvoiceFinalPass(
  page: PDFPage,
  fonts: FaceFonts,
  facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  frame?: PageFrame | null,
): void {
  if (!data.entityBound) return;
  if (!/^INVOICE_REPORT_FORMAT_(3|4|5|7|8)_/i.test(face.code)) return;
  const inkColor = rgb(0.05, 0.05, 0.08);
  if (/^INVOICE_REPORT_FORMAT_(3|7)_/i.test(face.code)) {
    for (const run of facePage.texts) {
      const raw = String(run[0] || '').trim();
      if (!/^DUBAI(?:\s*\(DXB\))?,?$/i.test(raw) && !/^DUBAI,\s*DUBAI$/i.test(raw) && !/^DUBAI UAE$/i.test(raw)) {
        continue;
      }
      const shift = invoiceFooterShiftAmount(page, 'y');
      for (const drop of [0, shift]) {
        wipeBox(
          page,
          { x: (run[1] || 16) - 1, y: (run[2] || 0) - drop - 2, width: 140, height: 12 },
          0.25,
          frame,
        );
      }
    }
  }
  if (/^INVOICE_REPORT_FORMAT_5_/i.test(face.code)) {
    for (const run of facePage.texts) {
      const raw = String(run[0] || '').trim();
      if (!/PLMAAJEA|CEXP1|128\s*\/\s*12|HBL NO\./i.test(raw)) continue;
      const meta = invoiceMetaShiftAt(page, run[2] || 0);
      for (const drop of [0, meta]) {
        wipeBox(
          page,
          {
            x: (run[1] || 0) - 2,
            y: (run[2] || 0) - drop - 2,
            width: Math.max(36, raw.length * 4.4),
            height: 12,
          },
          0.25,
          frame,
        );
      }
    }
    for (const name of ['Job No.', 'Place of Receipt', 'Port of Discharge']) {
      const run = facePage.texts.find((item) => String(item[0] || '').trim() === name);
      if (!run) continue;
      const y = (run[2] || 0) - invoiceMetaShiftAt(page, run[2] || 0);
      drawSafeText(page, fonts, name, run[1] || 20.6, y, 7.9, false, inkColor, 'left', 88);
    }
    stampInvoiceLabeledValue(page, fonts, facePage, face, 'Port of Discharge', data.portOfDischarge || data.pod, frame, {
      clearWhenEmpty: true,
    });
    stampInvoiceLabeledValue(page, fonts, facePage, face, 'Job\\s*No', data.jobNumber, frame, {
      clearWhenEmpty: true,
    });
    stampInvoiceLabeledValue(page, fonts, facePage, face, 'HBL\\s*/\\s*HAWB', data.hblNo || data.hawbNo, frame, {
      clearWhenEmpty: true,
    });
    const shipper = (data.shipperLines || []).filter(Boolean).join(', ');
    const consignee = (data.consigneeLines || []).filter(Boolean).join(', ');
    if (shipper) {
      wipeBox(page, { x: 132, y: 676, width: 164, height: 16 }, 0.2, frame);
      const shipLines: string[] = [];
      let shipCur = '';
      for (const word of shipper.split(/\s+/)) {
        const next = shipCur ? `${shipCur} ${word}` : word;
        if (fonts.latin.widthOfTextAtSize(next, 6.3) <= 158) shipCur = next;
        else {
          if (shipCur) shipLines.push(shipCur);
          shipCur = word;
        }
      }
      if (shipCur) shipLines.push(shipCur);
      shipLines.forEach((line, index) => {
        drawSafeText(page, fonts, line, 133.6, 687.4 - index * 6.4, 6.3, false, inkColor, 'left', 160);
      });
    }
    if (consignee) {
      wipeBox(page, { x: 412, y: 668, width: 168, height: 24 }, 0.2, frame);
      const parts = consignee.split(', ');
      const cLines = [
        parts.slice(0, 2).join(', '),
        parts.slice(2, 4).join(', '),
        parts.slice(4).join(', '),
      ].filter(Boolean);
      cLines.forEach((line, index) => {
        drawSafeText(page, fonts, line, 415.7, 687.4 - index * 6.3, 6.2, false, inkColor, 'left', 164);
      });
    }
    // Pin demo qty rows stay under the live charge line after the header restamp.
    for (const run of facePage.texts) {
      const raw = String(run[0] || '').trim();
      const y = run[2] || 0;
      if (raw !== '1' || y > 496 || y < 410) continue;
      wipeBox(page, { x: 238, y: y - 2.4, width: 14, height: 12 }, 0.25, frame);
    }
    if (data.lines?.[0]?.qty) {
      drawSafeText(page, fonts, String(data.lines[0].qty), 224, 498.2, 7.2, false, inkColor, 'left', 16);
    }
    // ETA is owned by the polish pass so a fixed baseline cannot double the label.
    // Lower meta must stay above the charge-header rule. A shifted Remarks
    // baseline was sitting inside that rule, and the pin "1X20" note left a stray 1.
    wipeBox(page, { x: 16, y: 536, width: 560, height: 46 }, 0.35, frame);
    const metaRows: Array<[string, string, number, number]> = [
      ['Reference No.', String(data.referenceNo || ''), 20.6, 576],
      ['IGM No.', String(data.igmNo || ''), 20.6, 566],
      ['INCO Terms', String(data.incoterm || ''), 20.6, 556],
      ['Remarks', String(data.remarks || ''), 20.6, 550],
      ['Currency', String(data.currencyCode || data.currency || ''), 302.1, 576],
      ['Line / Subline No.', '', 302.1, 566],
      ['PO No.', '', 302.1, 546],
    ];
    wipeBox(page, { x: 230, y: 548, width: 140, height: 16 }, 0.3, frame);
    // Pin remarks "1X20" left a stray 1 between ETA and Reference.
    wipeBox(page, { x: 250, y: 580, width: 90, height: 16 }, 0.25, frame);
    for (const [label, value, x, y] of metaRows) {
      drawSafeText(page, fonts, label, x, y, 7.2, false, inkColor, 'left', 96);
      drawSafeText(page, fonts, ':', x + 100, y, 7.9, false, inkColor, 'left', 10);
      if (value) {
        drawSafeText(page, fonts, value, x + 112, y, 7.6, false, inkColor, 'left', 150);
      }
    }
    const charge = (data.lines || [])[0];
    if (charge) {
      const rate = invoiceChargeUnitRate(charge);
      if (rate) {
        wipeBox(page, { x: 246, y: 494, width: 48, height: 11 }, 0.2, frame);
        drawSafeText(page, fonts, rate, 248, 498.2, 6.6, false, inkColor, 'left', 44);
      }
      const cur5 = String(charge.currency || data.currencyCode || data.currency || '').trim();
      if (cur5) {
        // The Currency rule was covering the first letter of AED.
        wipeBox(page, { x: 286, y: 494.5, width: 28, height: 11 }, 0.15, frame);
        drawSafeText(page, fonts, cur5, 293.5, 498.2, 7.2, false, inkColor, 'left', 24);
      }
    }
    // Close the cargo box above Terms and put bank colons back.
    page.drawLine({
      start: { x: 16, y: 312 },
      end: { x: 578, y: 312 },
      thickness: 0.7,
      color: rgb(0.05, 0.05, 0.08),
    });
    wipeBox(page, { x: 16, y: 292, width: 562, height: 18 }, 0.2, frame);
    drawSafeText(page, fonts, 'Terms', 15.5, 300.1, 7.9, true, inkColor, 'left', 60);
    for (const [label, y] of [
      ['Bank', 222.6],
      ['A/c No', 213],
      ['IBAN Code', 203.4],
      ['Swift Code', 193.8],
      ['Address', 184.2],
    ] as const) {
      drawSafeText(page, fonts, label, 15.5, y, 7.6, false, inkColor, 'left', 70);
      drawSafeText(page, fonts, ':', 78, y, 7.6, false, inkColor, 'left', 10);
    }
    const createdBy = String(data.printedBy || data.companyEmail || '').trim();
    if (createdBy) {
      drawSafeText(page, fonts, createdBy, 78, 143.5, 7.6, false, inkColor, 'left', 220);
    }
    const words5 = invoiceAmountInWords(
      invoiceLiveChargeTotal(data),
      String(data.currencyCode || data.currency || 'AED'),
    );
    if (words5) {
      drawSafeText(page, fonts, words5, 254.3, 356.2, 8, false, inkColor, 'left', 250);
    }
  }
  if (/^INVOICE_REPORT_FORMAT_3_/i.test(face.code)) {
    restoreInvoiceWireHeading(page, fonts, facePage, face, data);
    const jobLabel = facePage.texts.find((run) => /^Job\s*No/i.test(String(run[0] || '').trim()));
    if (jobLabel) {
      const y = (jobLabel[2] || 0) - invoiceMetaShiftAt(page, jobLabel[2] || 0);
      drawSafeText(
        page,
        fonts,
        'Job No. :',
        jobLabel[1] || 374.8,
        y,
        7.9,
        false,
        inkColor,
        'left',
        52,
      );
    }
    stampInvoiceFormat3BankLeft(page, fonts, face, data);
    const cargoBand = resolveInvoiceMeasuredCargoBand(facePage);
    if (cargoBand) {
      const cargoShift =
        cargoBand.valueY != null
          ? Math.min(
              invoiceFooterShiftAmount(page, 'y'),
              Math.max(0, cargoBand.valueY - 402),
            )
          : invoiceFooterShiftAmount(page, 'y');
      const headerY = cargoBand.headerY - cargoShift;
      // Earlier words stamps can land on the shifted cargo header. Clear that
      // band, put the header labels back, then draw each cargo value once.
      wipeBox(page, { x: 250, y: headerY - 3, width: 280, height: 14 }, 0.3, frame);
      wipeBox(page, { x: 16, y: headerY - 28, width: 560, height: 24 }, 0.2, frame);
      restoreInvoiceCargoHeaderChrome(page, fonts, facePage, cargoBand, cargoShift);
      const valueY = (cargoBand.valueY ?? cargoBand.headerY - 12) - cargoShift;
      const containers = String(data.containerNo || '')
        .split(/[,;|/]+/)
        .map((part) => part.trim())
        .filter(Boolean);
      containers.forEach((ctn, index) => {
        drawSafeText(page, fonts, ctn, cargoBand.containerX, valueY - index * 9, 7.2, false, inkColor, 'left', 80);
      });
      if (data.commodity) {
        drawSafeText(page, fonts, String(data.commodity), cargoBand.descriptionX, valueY, 7.2, false, inkColor, 'left', 140);
      }
      if (data.pieces) {
        drawSafeText(page, fonts, String(data.pieces), cargoBand.pcsX, valueY, 7.2, false, inkColor, 'left', 36);
      }
      if (data.grossWeight) {
        drawSafeText(page, fonts, String(data.grossWeight), cargoBand.weightX, valueY, 7.2, false, inkColor, 'left', 48);
      }
      // Format-3 pin cargo column is Volume Weight. Live CBM is not volume weight.
      const volumeWeight = String(data.chargeableWeight || '').trim();
      const volumeWeightX = cargoBand.volumeWeightX ?? cargoBand.volumeX;
      if (
        volumeWeight &&
        volumeWeight !== String(data.measurement || '').trim() &&
        volumeWeightX >= 0
      ) {
        drawSafeText(page, fonts, volumeWeight, volumeWeightX, valueY, 7.2, false, inkColor, 'left', 40);
      }
      const words = invoiceAmountInWords(
        invoiceLiveChargeTotal(data),
        String(data.currencyCode || data.currency || 'AED'),
      );
      if (words) {
        // Earlier stamps at header+11 and +14 both sat on the tax-box rule.
        wipeBox(page, { x: 180, y: headerY + 2, width: 320, height: 28 }, 0.2, frame);
        drawSafeText(page, fonts, words, 210, headerY + 16.5, 7.6, false, inkColor, 'left', 270);
        restoreInvoiceCargoHeaderChrome(page, fonts, facePage, cargoBand, cargoShift);
      }
      const gridBottom = valueY - Math.max(0, containers.length - 1) * 9 - 6;
      for (const x of [16, 108, 360, 420, 488, 578]) {
        page.drawLine({
          start: { x, y: headerY - 2 },
          end: { x, y: gridBottom },
          thickness: 0.5,
          color: rgb(0.2, 0.2, 0.22),
        });
      }
      page.drawLine({
        start: { x: 16, y: gridBottom },
        end: { x: 578, y: gridBottom },
        thickness: 0.6,
        color: rgb(0.15, 0.15, 0.18),
      });
      // Close any rule that continued below the cargo floor.
      wipeBox(page, { x: 16, y: gridBottom - 16, width: 562, height: 14 }, 0.05, frame);
      page.drawLine({
        start: { x: 16, y: gridBottom },
        end: { x: 578, y: gridBottom },
        thickness: 0.6,
        color: rgb(0.15, 0.15, 0.18),
      });
    } else {
      stampInvoiceAmountInWords(page, fonts, facePage, face, data, 8, inkColor);
    }
    // Remarks belong under the cargo rows. Do not wipe the cargo value baseline —
    // that band is the Description cell (pin STC @115 / live commodity).
    for (const y of [376.5, 368.4, 359.3]) {
      wipeBox(page, { x: 16, y: y - 2, width: 200, height: 11 }, 0.2, frame);
    }
    drawSafeText(page, fonts, 'Remarks :', 16.5, 368.4, 7.9, false, inkColor, 'left', 70);
    if (data.remarks) {
      drawSafeText(
        page,
        fonts,
        String(data.remarks),
        78,
        368.4,
        7.4,
        false,
        inkColor,
        'left',
        280,
      );
    }
    if (cargoBand && data.commodity) {
      const cargoShift =
        cargoBand.valueY != null
          ? Math.min(
              invoiceFooterShiftAmount(page, 'y'),
              Math.max(0, cargoBand.valueY - 402),
            )
          : invoiceFooterShiftAmount(page, 'y');
      const valueY = (cargoBand.valueY ?? cargoBand.headerY - 12) - cargoShift;
      drawSafeText(
        page,
        fonts,
        String(data.commodity),
        Math.max(cargoBand.descriptionX, 115),
        valueY,
        7.2,
        false,
        inkColor,
        'left',
        200,
      );
    }
    // No tax split on the live invoice: keep the Tax box empty. The grand total
    // belongs on the words row under that box, not inside the Amount cell.
  }
  if (/^INVOICE_REPORT_FORMAT_7_/i.test(face.code)) {
    for (const run of facePage.texts) {
      const raw = String(run[0] || '').trim();
      if (!/^Only$/i.test(raw)) continue;
      const shift = invoiceFooterShiftAmount(page, 'y');
      for (const drop of [0, shift]) {
        wipeBox(
          page,
          { x: (run[1] || 0) - 2, y: (run[2] || 0) - drop - 2, width: 36, height: 12 },
          0.25,
          frame,
        );
      }
    }
    stampInvoiceFormat7BankLeft(page, fonts, face, data);
    restampInvoiceShiftedFooterLines(page, fonts, facePage, face, data);
    const office = String(data.companyAddress || '').trim();
    if (office) {
      // Office address belongs under its label. y 248 sat on the disclaimer.
      wipeBox(page, { x: 14, y: 242, width: 560, height: 12 }, 0.2, frame);
      const officeLines: string[] = [];
      let officeCur = '';
      for (const word of office.split(/\s+/)) {
        const next = officeCur ? `${officeCur} ${word}` : word;
        if (fonts.latin.widthOfTextAtSize(next, 7.2) <= 360) officeCur = next;
        else {
          if (officeCur) officeLines.push(officeCur);
          officeCur = word;
        }
      }
      if (officeCur) officeLines.push(officeCur);
      officeLines.slice(0, 2).forEach((line, index) => {
        drawSafeText(page, fonts, line, 16.6, 264 - index * 9, 7.2, false, inkColor, 'left', 370);
      });
    }
    const wordsY = facePage.texts
      .filter((run) => /Only$/i.test(String(run[0] || '').trim()) || /Dirham/i.test(String(run[0] || '')))
      .map((run) => (run[2] || 0) - invoiceFooterShiftAmount(page, 'y'));
    for (const y of wordsY) {
      wipeBox(page, { x: 430, y: y - 3, width: 70, height: 12 }, 0.2, frame);
    }
  }
  if (/^INVOICE_REPORT_FORMAT_4_/i.test(face.code)) {
    stampInvoiceFormat4BankLeft(page, fonts, face, data);
    const charge = (data.lines || [])[0];
    const rowY = 513.5;
    wipeBox(page, { x: 200, y: rowY - 3, width: 370, height: 12 }, 0.25, frame);
    if (charge) {
      const ink = rgb(0.05, 0.05, 0.08);
      const cur = String(charge.currency || data.currencyCode || data.currency || '').trim();
      drawSafeText(page, fonts, String(charge.qty || ''), 211.7, rowY, 7.4, false, ink, 'left', 16);
      if (cur) drawSafeText(page, fonts, cur, 230, rowY, 7.2, false, ink, 'left', 18);
      drawSafeText(page, fonts, invoiceChargeExchangeRate(charge, data), 252, rowY, 6.6, false, ink, 'left', 34);
      drawSafeText(page, fonts, invoiceChargeUnitRate(charge), 291.5, rowY, 7, false, ink, 'right', 52);
      drawSafeText(page, fonts, String(charge.amount || ''), 370, rowY, 7.2, false, ink, 'right', 52);
      drawSafeText(page, fonts, String(charge.amount || ''), 500, rowY, 7.2, false, ink, 'right', 62);
    }
    wipeBox(page, { x: 568, y: 508, width: 18, height: 14 }, 0.1, frame);
    const vslY = 607.7 - invoiceMetaShiftAt(page, 607.7);
    drawSafeText(page, fonts, 'Vsl / Voyage', 304, vslY, 7.9, false, inkColor, 'left', 78);
    drawSafeText(page, fonts, ':', 378, vslY, 7.9, false, inkColor, 'left', 10);
    if (data.vesselFlight) {
      drawSafeText(page, fonts, String(data.vesselFlight), 395.9, vslY, 7.6, false, inkColor, 'left', 150);
    }
    // Column rules were crossing Amount / Qty. Clear the header band and stamp
    // each label once, then redraw the header rules above and below the text.
    wipeBox(page, { x: 18, y: 520.5, width: 560, height: 16 }, 0.1, frame);
    const format4Headers: Array<[string, number, number]> = [
      ['Charge', 22, 80],
      ['Qty', 211.7, 22],
      ['Cur.', 230, 24],
      ['Ex.Rate', 257.7, 36],
      ['Amount / Qty', 293.8, 54],
      ['Tax %', 350.9, 32],
      ['FCY Amount', 386.6, 62],
      ['VAT', 457, 28],
      ['Amount (AED)', 500, 72],
    ];
    for (const [label, x, maxW] of format4Headers) {
      drawSafeText(page, fonts, label, x, 524.3, 7.2, false, inkColor, 'left', maxW);
    }
    page.drawLine({
      start: { x: 16, y: 533.2 },
      end: { x: 578, y: 533.2 },
      thickness: 0.6,
      color: rgb(0.15, 0.15, 0.18),
    });
    page.drawLine({
      start: { x: 16, y: 520.2 },
      end: { x: 578, y: 520.2 },
      thickness: 0.6,
      color: rgb(0.15, 0.15, 0.18),
    });
    if (charge) {
      const ink = rgb(0.05, 0.05, 0.08);
      const cur = String(charge.currency || data.currencyCode || data.currency || '').trim();
      drawSafeText(page, fonts, String(charge.qty || ''), 211.7, rowY, 7.4, false, ink, 'left', 16);
      if (cur) drawSafeText(page, fonts, cur, 230, rowY, 7.2, false, ink, 'left', 18);
      drawSafeText(page, fonts, invoiceChargeExchangeRate(charge, data), 252, rowY, 6.6, false, ink, 'left', 34);
      drawSafeText(page, fonts, invoiceChargeUnitRate(charge), 291.5, rowY, 7, false, ink, 'right', 52);
      drawSafeText(page, fonts, String(charge.amount || ''), 370, rowY, 7.2, false, ink, 'right', 52);
      drawSafeText(page, fonts, String(charge.amount || ''), 500, rowY, 7.2, false, ink, 'right', 62);
    }
    // Pin remarks leftovers print as ticks between Remarks and the charge header.
    wipeBox(page, { x: 88, y: 534, width: 490, height: 12 }, 0.15, frame);
    drawSafeText(page, fonts, 'Remarks', 24, 542.3, 7.6, false, inkColor, 'left', 52);
    drawSafeText(page, fonts, ':', 78, 542.3, 7.6, false, inkColor, 'left', 10);
    if (data.remarks) {
      drawSafeText(page, fonts, String(data.remarks), 92, 542.3, 7.2, false, inkColor, 'left', 190);
    }
    wipeBox(page, { x: 368, y: 536, width: 36, height: 12 }, 0.1, frame);
    drawSafeText(page, fonts, 'Narration', 304, 542.3, 7.6, false, inkColor, 'left', 62);
    drawSafeText(page, fonts, ':', 372, 542.3, 7.6, false, inkColor, 'left', 10);
    if (data.narration) {
      drawSafeText(page, fonts, String(data.narration), 394, 542.3, 7.2, false, inkColor, 'left', 170);
    }
    const shift4 = invoiceFooterShiftAmount(page, 'y');
    const termsY = 419.2 - shift4;
    const wireY = 403.3 - shift4;
    // Words sit just above Terms. A heading wipe that reached y 429 erased them.
    wipeBox(page, { x: 18, y: termsY - 2, width: 200, height: 12 }, 0.2, frame);
    wipeBox(page, { x: 18, y: wireY - 2, width: 250, height: 12 }, 0.2, frame);
    wipeBox(page, { x: 18, y: 406, width: 220, height: 14 }, 0.2, frame);
    wipeBox(page, { x: 18, y: 390, width: 260, height: 14 }, 0.2, frame);
    drawSafeText(page, fonts, 'Terms and conditions', 25, termsY, 8, true, inkColor, 'left', 180);
    drawSafeText(page, fonts, 'ELECTRONIC & WIRE TRANSFER INFORMATION', 25, wireY, 8, true, inkColor, 'left', 280);
    const words4 = invoiceAmountInWords(
      invoiceLiveChargeTotal(data),
      String(data.currencyCode || data.currency || 'AED'),
    );
    if (words4) {
      wipeBox(page, { x: 190, y: 420, width: 160, height: 12 }, 0.15, frame);
      wipeBox(page, { x: 300, y: 416, width: 40, height: 12 }, 0.15, frame);
      drawSafeText(page, fonts, words4, 204.6, 423.8, 8, false, inkColor, 'left', 250);
    }
    restampInvoiceShiftedFooterLines(page, fonts, facePage, face, data);
  }
  if (/^INVOICE_REPORT_FORMAT_8_/i.test(face.code)) {
    const shift = invoiceFooterShiftAmount(page, 'y');
    for (const run of facePage.texts) {
      const raw = String(run[0] || '').trim();
      if (!/^(40'\s*HC|KGS|12\.00 PACKAGES|DATE 14\/10\/2018)$/i.test(raw)) continue;
      for (const drop of [0, shift]) {
        wipeBox(
          page,
          {
            x: (run[1] || 0) - 1,
            y: (run[2] || 0) - drop - 2,
            width: Math.max(14, raw.length * 5.2),
            height: 11,
          },
          0.2,
          frame,
        );
      }
    }
    // Pin currency chip left beside the amount-in-words row.
    wipeBox(page, { x: 318, y: 326 - shift, width: 28, height: 14 }, 0.2, frame);
    wipeBox(page, { x: 318, y: 326, width: 28, height: 14 }, 0.2, frame);
    wipeBox(page, { x: 330, y: 328, width: 24, height: 14 }, 0.2, frame);
    // One amount-in-words row. Earlier stamps at 333 and 348 both stayed visible.
    wipeBox(page, { x: 16, y: 328, width: 300, height: 28 }, 0.2, frame);
    wipeBox(page, { x: 300, y: 326, width: 90, height: 28 }, 0.2, frame);
    const wordsY = 367.4 - shift;
    const words = invoiceAmountInWords(
      invoiceLiveChargeTotal(data),
      String(data.currencyCode || data.currency || 'AED'),
    );
    if (words) {
      drawSafeText(page, fonts, words, 22, wordsY, 8, false, inkColor, 'left', 260);
    }
    const total = invoiceLiveChargeTotal(data);
    if (total) {
      drawSafeText(page, fonts, 'Total in : AED', 338.7, wordsY, 7.6, true, inkColor, 'left', 90);
      drawSafeText(page, fonts, total, 500, wordsY, 7.6, false, inkColor, 'right', 70);
    }
    const charge = (data.lines || [])[0];
    if (charge?.qty) {
      drawSafeText(page, fonts, String(charge.qty), 266.8, 377.8, 7.4, false, inkColor, 'left', 18);
    }
    const roe = charge ? invoiceChargeExchangeRate(charge, data) : '';
    if (roe) {
      page.drawRectangle({ x: 362, y: 374.6, width: 36, height: 11, color: rgb(1, 1, 1) });
      drawSafeText(page, fonts, roe, 364, 377.8, 7, false, inkColor, 'right', 32);
    }
    // Charge grid rules were wiped with the pin row. Close the table around the live row.
    // Rules start under the Arabic header line so they do not cut the labels.
    for (const x of [16, 168, 208, 258, 292, 360, 400, 438, 478, 530, 578]) {
      page.drawLine({
        start: { x, y: 402.5 },
        end: { x, y: 370.2 },
        thickness: 0.45,
        color: rgb(0.2, 0.2, 0.22),
      });
    }
    page.drawLine({
      start: { x: 16, y: 370.2 },
      end: { x: 578, y: 370.2 },
      thickness: 0.6,
      color: rgb(0.15, 0.15, 0.18),
    });
    // Pin extract splits ".Curr"; the printed header is Curr. Stamp each label once.
    wipeBox(page, { x: 60, y: 414.2, width: 520, height: 10 }, 0.1, frame);
    const format8Headers: Array<[string, number, number]> = [
      ['Charge Description', 67.1, 108],
      ['Curr', 178.7, 28],
      ['Rate Per Unit', 213, 50],
      ['Unit', 266.8, 26],
      ['Curr. Amount', 295.4, 68],
      ['ROE', 372, 24],
      ['Total Price', 403.6, 38],
      ['VAT%', 444.2, 28],
      ['VAT', 490.4, 22],
      ['Total', 557.5, 28],
    ];
    for (const [label, x, maxW] of format8Headers) {
      drawSafeText(page, fonts, label, x, 416.3, 6.8, false, inkColor, 'left', maxW);
    }
    // Pin remarks demo stays in the text layer and shows as ticks on the Remarks row.
    wipeBox(page, { x: 100, y: 426, width: 200, height: 20 }, 0.2, frame);
    wipeBox(page, { x: 360, y: 426, width: 210, height: 20 }, 0.2, frame);
    wipeBox(page, { x: 20, y: 430, width: 90, height: 12 }, 0.1, frame);
    wipeBox(page, { x: 298, y: 430, width: 92, height: 12 }, 0.1, frame);
    drawSafeText(page, fonts, 'Remarks', 23, 434.3, 7.4, false, inkColor, 'left', 52);
    drawSafeText(page, fonts, ':', 78, 434.3, 7.4, false, inkColor, 'left', 10);
    if (data.remarks) {
      drawSafeText(page, fonts, String(data.remarks), 92, 434.3, 7.2, false, inkColor, 'left', 190);
    }
    drawSafeText(page, fonts, 'Narration', 302, 434.3, 7.4, false, inkColor, 'left', 70);
    drawSafeText(page, fonts, ':', 380.4, 434.3, 7.4, false, inkColor, 'left', 10);
    if (data.narration) {
      drawSafeText(page, fonts, String(data.narration), 388, 434.3, 7.2, false, inkColor, 'left', 180);
    }
    // Wipe the cargo value band so the earlier stamp cannot show through.
    wipeBox(page, { x: 300, y: 426, width: 40, height: 16 }, 0.25, frame);
    wipeBox(page, { x: 250, y: 466, width: 40, height: 14 }, 0.25, frame);
    const cargoHeaderY = 330.4 - shift;
    const cargoValueY = cargoHeaderY - 14;
    // A previous cargo header can remain one shift above the live header.
    wipeBox(page, { x: 16, y: cargoHeaderY + 10, width: 560, height: 16 }, 0.15, frame);
    wipeBox(page, { x: 16, y: cargoHeaderY - 28, width: 562, height: 36 }, 0.2, frame);
    for (const y of [376.3, 356.3, 346.3]) {
      wipeBox(page, { x: 276, y: y - shift - 2, width: 16, height: 11 }, 0.15, frame);
      wipeBox(page, { x: 276, y: y - 2, width: 16, height: 11 }, 0.15, frame);
    }
    // Earlier cargo stamps can sit above the shifted row. Clear both bands.
    wipeBox(page, { x: 16, y: 248, width: 560, height: 50 }, 0.15, frame);
    const cargoBand8 = resolveInvoiceMeasuredCargoBand(facePage);
    if (cargoBand8) {
      restoreInvoiceCargoHeaderChrome(page, fonts, facePage, cargoBand8, shift);
    }
    wipeBox(page, { x: 18, y: cargoHeaderY - 2.4, width: 556, height: 9.2 }, 0.1, frame);
    page.drawRectangle({
      x: 16,
      y: cargoHeaderY - 3.2,
      width: 562,
      height: 11.4,
      color: rgb(0.86, 0.88, 0.9),
    });
    const format8CargoHeaders: Array<[string, number, number]> = [
      ['Container No.', 22, 80],
      ['Type', 114, 28],
      ['No. of Pcs', 206, 52],
      ['Pack Type', 262, 58],
      ['G.Weight', 336, 48],
      ['Unit', 404, 28],
      ['Volume', 454, 40],
      ['V.Weight', 504, 32],
      ['C.Weight', 544, 32],
    ];
    for (const [label, x, maxW] of format8CargoHeaders) {
      drawSafeText(page, fonts, label, x, cargoHeaderY, 6.3, false, inkColor, 'left', maxW);
    }
    const containers = String(data.containerNo || '')
      .split(/[,;|/]+/)
      .map((part) => part.trim())
      .filter(Boolean);
    containers.forEach((ctn, index) => {
      drawSafeText(page, fonts, ctn, 22, cargoValueY - index * 9.1, 7.4, false, inkColor, 'left', 84);
    });
    if (data.pieces) {
      drawSafeText(page, fonts, String(data.pieces), 219, cargoValueY, 7.4, false, inkColor, 'left', 40);
    }
    if (data.grossWeight) {
      drawSafeText(page, fonts, String(data.grossWeight), 336.9, cargoValueY, 7.4, false, inkColor, 'left', 48);
    }
    if (data.measurement) {
      drawSafeText(page, fonts, String(data.measurement), 456, cargoValueY, 7.4, false, inkColor, 'left', 40);
    }
    const cargoFloor = cargoValueY - Math.max(0, containers.length - 1) * 9.1 - 6;
    for (const x of [16, 108, 250, 330, 400, 450, 500, 540, 578]) {
      page.drawLine({
        start: { x, y: cargoHeaderY + 8 },
        end: { x, y: cargoFloor },
        thickness: 0.45,
        color: rgb(0.2, 0.2, 0.22),
      });
    }
    page.drawLine({
      start: { x: 16, y: cargoFloor },
      end: { x: 578, y: cargoFloor },
      thickness: 0.6,
      color: rgb(0.15, 0.15, 0.18),
    });
    // Rule stubs below the cargo floor were showing as ticks above Terms.
    wipeBox(page, { x: 16, y: cargoFloor - 11, width: 562, height: 9 }, 0.05, frame);
    page.drawLine({
      start: { x: 16, y: cargoFloor },
      end: { x: 578, y: cargoFloor },
      thickness: 0.6,
      color: rgb(0.15, 0.15, 0.18),
    });
    // Terms were landing inside the cargo box and on the wire heading.
    const termsY8 = cargoFloor - 14;
    const wireY8 = cargoFloor - 28;
    wipeBox(page, { x: 16, y: wireY8 - 4, width: 562, height: cargoFloor - wireY8 + 2 }, 0.15, frame);
    drawSafeText(page, fonts, 'Terms and conditions', 25, termsY8, 8, true, inkColor, 'left', 180);
    drawSafeText(
      page,
      fonts,
      'ELECTRONIC & WIRE TRANSFER INFORMATION',
      25,
      wireY8,
      8,
      true,
      inkColor,
      'left',
      280,
    );
    // Bank block starts immediately under the wire heading. Drop it so the
    // heading cannot sit on ACCOUNT / the org address.
    const bankTop = 273.4 - shift;
    const bankDrop = Math.max(0, 14 - (wireY8 - bankTop));
    if (bankDrop > 0.5) {
      wipeBox(page, { x: 16, y: 128, width: 560, height: Math.max(12, wireY8 - 132) }, 0.15, frame);
      const bankLines = [
        String(data.companyName || '').trim(),
        ...String(data.companyAddress || '')
          .split(',')
          .map((part) => part.trim())
          .filter(Boolean),
      ].filter(Boolean);
      const packed: string[] = [];
      let cur = '';
      for (const part of bankLines) {
        const next = cur ? `${cur}, ${part}` : part;
        // 152 keeps "Dubai, AE" on the city line. 148 wrapped AE alone, and
        // drawing at 148 would clip the joined phrase.
        if (!cur || fonts.latin.widthOfTextAtSize(next, 7) <= 152) cur = next;
        else {
          packed.push(cur);
          cur = part;
        }
      }
      if (cur) packed.push(cur);
      packed.slice(0, 4).forEach((line, index) => {
        drawSafeText(page, fonts, line, 25, bankTop - bankDrop - index * 7.9, 7, false, inkColor, 'left', 152);
      });
      for (const label of [
        { text: 'ACCOUNT', y: 273.4 },
        { text: 'SWIFT ID', y: 265.5 },
        { text: 'WIRE TRANSFER ROUTING', y: 257.5 },
        { text: 'ACH/DOMESTIC/ABA ROUTING', y: 249.6 },
      ]) {
        drawSafeText(
          page,
          fonts,
          label.text,
          185,
          label.y - shift - bankDrop,
          7,
          false,
          inkColor,
          'left',
          118,
        );
      }
      const payLines = [
        'Payment shall be made for full amount on or prior to due date, free of charges, without any deductions',
        'All bank charges are for the account of the paying remitter',
        'Telex Released issued in USA: Please note that a local service charge of $50 applies, in addition to any carrier fees for telex release.',
        'Payment before Delivery of Bill of Lading (Export) or containers (Import)',
        'Please use Invoice Number or BL number for reference during payment',
      ];
      const payPin = facePage.texts.find((run) =>
        /^Payment shall be made/i.test(String(run[0] || '').trim()),
      );
      const payTop = (payPin?.[2] || 225.8) - shift - bankDrop;
      payLines.forEach((line, index) => {
        drawSafeText(page, fonts, line, 25, payTop - index * 8, 6.6, false, inkColor, 'left', 545);
      });
    } else {
      stampInvoiceFormat8BankLeft(page, fonts, face, data);
    }
  }
}

/** Pin Format-5 tax box stays closed when the live invoice has no tax split. */
function restrokeInvoiceFormat5TaxBox(page: PDFPage, fonts: FaceFonts, currency = 'INR'): void {
  const line = rgb(0.15, 0.15, 0.18);
  const blue = rgb(154 / 255, 215 / 255, 255 / 255);
  const white = rgb(1, 1, 1);
  // Pin box: header 423.1–433.8, two body rows down to 455.3. pdf y is bottom-up.
  page.drawRectangle({ x: 436.5, y: 385.8, width: 144.5, height: 34.2, color: white });
  page.drawRectangle({ x: 438.3, y: 408.1, width: 140.8, height: 10.7, color: blue });
  for (const y of [418.8, 408.1, 397.4, 386.6]) {
    page.drawLine({
      start: { x: 438.3, y },
      end: { x: 579.1, y },
      thickness: 0.55,
      color: line,
    });
  }
  for (const x of [438.3, 520.9, 579.1]) {
    page.drawLine({
      start: { x, y: 386.6 },
      end: { x, y: 418.8 },
      thickness: 0.55,
      color: line,
    });
  }
  const labelInk = rgb(0.05, 0.05, 0.08);
  drawSafeText(page, fonts, 'Tax', 473.3, 408.7, 7.6, true, labelInk, 'left', 40);
  const live = String(currency || 'INR').trim().toUpperCase() || 'INR';
  drawSafeText(page, fonts, `Amount (${live})`, 524.5, 408.7, 7.4, true, labelInk, 'left', 52);
}

/**
 * Format-3 live face: restore the empty tax box, put the grand total on the
 * words row under that box, and keep Volume Weight blank when the record has none.
 */
function finishInvoiceFormat3TaxAndCargo(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  const facePage = face.pages[0];
  if (!facePage) return;
  const ink = rgb(0.05, 0.05, 0.08);
  const line = rgb(0.15, 0.15, 0.18);
  const blue = rgb(34 / 255, 133 / 255, 200 / 255);
  const white = rgb(1, 1, 1);
  const shift = invoiceFooterShiftAmount(page, 'y');
  // Tax was stamped before the second container moved the footer. Keep the pin
  // tax baseline so a later shift cannot paint a second header into the cargo band.
  const headerY = 468.6;
  const headerTop = 477.1;
  const headerBottom = 466.4;
  const bodyBottom = 455.6;
  const wordsY = 443.7;
  // Party wrap moves the charge header down. Pin top 537 cuts Reference / BOE.
  const chargeDrop =
    invoiceChargeBlockShiftAmount(page) + invoiceFooterShiftAmount(page, 'y');
  const chargeTop = 537.0 - chargeDrop;
  const chargeHeaderRule = 526.2 - chargeDrop;
  // Live charge baseline sits on the pin floor. Drop the floor so the row clears the rule.
  const chargeFloor = 479.6;
  restrokeInvoicePortraitChargeGrid(
    page,
    [16, 434.4, 505.6, 577.4],
    chargeTop,
    chargeFloor,
    [chargeTop, chargeHeaderRule, chargeFloor],
  );
  page.drawRectangle({
    x: 14,
    y: 368,
    width: 566,
    height: chargeFloor - 370,
    color: white,
  });
  page.drawRectangle({
    x: 479,
    y: headerBottom,
    width: 99,
    height: headerTop - headerBottom,
    color: blue,
  });
  for (const y of [headerTop, headerBottom, bodyBottom]) {
    page.drawLine({
      start: { x: 479, y },
      end: { x: 578, y },
      thickness: 0.55,
      color: line,
    });
  }
  for (const x of [479, 512.4, 578]) {
    page.drawLine({
      start: { x, y: bodyBottom },
      end: { x, y: headerTop },
      thickness: 0.55,
      color: line,
    });
  }
  drawSafeText(page, fonts, 'Tax', 489, headerY, 7.4, true, white, 'left', 22);
  const liveCurrency = String(data.currencyCode || data.currency || 'AED').trim().toUpperCase() || 'AED';
  drawSafeText(page, fonts, `Amount (${liveCurrency})`, 519.7, headerY, 7.2, true, white, 'left', 54);

  const total = invoiceLiveChargeTotal(data);
  const words = invoiceAmountInWords(
    total,
    String(data.currencyCode || data.currency || 'AED'),
  );
  if (words) {
    drawSafeText(page, fonts, words, 210, wordsY, 7.6, false, ink, 'left', 280);
  }
  if (total) {
    drawSafeText(page, fonts, total, 516, wordsY, 7.6, true, ink, 'right', 56);
  }

  const cargoBand = resolveInvoiceMeasuredCargoBand(facePage);
  if (!cargoBand) return;
  const headerCargoY = cargoBand.headerY;
  const valueY = cargoBand.valueY ?? cargoBand.headerY - 10.8;
  const containers = String(data.containerNo || '')
    .split(/[,;|/]+/)
    .map((part) => part.trim())
    .filter(Boolean);
  const gridBottom = valueY - Math.max(0, containers.length - 1) * 9 - 6;
  page.drawRectangle({
    x: 16,
    y: headerCargoY - 2.2,
    width: 562,
    height: 11.2,
    color: blue,
  });
  const headers: Array<[string, number, number]> = [
    ['Container No.', cargoBand.containerX, 80],
    ['Description', cargoBand.descriptionX, 140],
    ['Pcs', cargoBand.pcsX, 40],
    ['Weight', cargoBand.weightX, 48],
    ['Volume Weight', cargoBand.volumeWeightX ?? cargoBand.volumeX, 70],
  ];
  for (const [label, x, maxW] of headers) {
    drawSafeText(page, fonts, label, x, headerCargoY, 7.1, true, white, 'left', maxW);
  }
  containers.forEach((ctn, index) => {
    drawSafeText(page, fonts, ctn, cargoBand.containerX, valueY - index * 9, 7.2, false, ink, 'left', 84);
  });
  if (data.commodity) {
    drawSafeText(page, fonts, String(data.commodity), cargoBand.descriptionX, valueY, 7.2, false, ink, 'left', 140);
  }
  if (data.pieces) {
    drawSafeText(page, fonts, String(data.pieces), cargoBand.pcsX, valueY, 7.2, false, ink, 'left', 36);
  }
  if (data.grossWeight) {
    drawSafeText(page, fonts, String(data.grossWeight), cargoBand.weightX, valueY, 7.2, false, ink, 'left', 48);
  }
  const volumeWeight = String(data.chargeableWeight || '').trim();
  const volumeWeightX = cargoBand.volumeWeightX ?? cargoBand.volumeX;
  if (
    volumeWeight &&
    volumeWeight !== String(data.measurement || '').trim() &&
    volumeWeightX >= 0
  ) {
    drawSafeText(page, fonts, volumeWeight, volumeWeightX, valueY, 7.2, false, ink, 'left', 48);
  }
  for (const x of [16, 114.4, 368.2, 414, 479, 578]) {
    page.drawLine({
      start: { x, y: headerCargoY + 8.4 },
      end: { x, y: gridBottom },
      thickness: 0.5,
      color: line,
    });
  }
  page.drawLine({
    start: { x: 16, y: headerCargoY + 8.4 },
    end: { x: 578, y: headerCargoY + 8.4 },
    thickness: 0.6,
    color: line,
  });
  page.drawLine({
    start: { x: 16, y: gridBottom },
    end: { x: 578, y: gridBottom },
    thickness: 0.6,
    color: line,
  });
  const termsRun = facePage.texts.find((run) =>
    /^Terms and conditions$/i.test(String(run[0] || '').trim()),
  );
  const wireRun = facePage.texts.find((run) =>
    /^ELECTRONIC\s*&\s*WIRE/i.test(String(run[0] || '').trim()),
  );
  let termsY = (termsRun?.[2] || 389.9) - shift;
  let wireY = (wireRun?.[2] || 376.2) - shift;
  let remarksY = gridBottom - 12;
  if (remarksY < termsY + 11) {
    const push = termsY + 11 - remarksY;
    termsY -= push;
    wireY -= push;
  }
  page.drawRectangle({ x: 14, y: Math.min(termsY, wireY) - 4, width: 560, height: gridBottom - Math.min(termsY, wireY) + 2, color: white });
  page.drawLine({
    start: { x: 16, y: gridBottom },
    end: { x: 578, y: gridBottom },
    thickness: 0.6,
    color: line,
  });
  drawSafeText(page, fonts, 'Remarks :', 16.5, remarksY, 7.9, false, ink, 'left', 70);
  if (data.remarks) {
    drawSafeText(page, fonts, String(data.remarks), 78, remarksY, 7.4, false, ink, 'left', 280);
  }
  drawSafeText(page, fonts, 'Terms and conditions', 16.6, termsY, 7.9, false, ink, 'left', 140);
  drawSafeText(page, fonts, 'ELECTRONIC & WIRE TRANSFER INFORMATION', 16.6, wireY, 8, true, ink, 'left', 280);
}

/** Pin tax box: Tax / Amount header plus two empty live rows, closed on media y 20. */
function restrokeInvoiceFormat2TaxBox(page: PDFPage): void {
  const inkLine = rgb(0.15, 0.15, 0.18);
  // pdf-lib y is bottom-up. Pin tax rules sit at media y 20 / 130 / 250.
  for (const mediaY of [20, 130, 250]) {
    const y = 842 - mediaY;
    page.drawLine({
      start: { x: 290, y },
      end: { x: 326, y },
      thickness: 0.55,
      color: inkLine,
    });
  }
  for (const x of [290, 302, 314, 326]) {
    page.drawLine({
      start: { x, y: 842 - 250 },
      end: { x, y: 842 - 20 },
      thickness: 0.55,
      color: inkLine,
    });
  }
}

function restrokeInvoiceFormat2ChargeGrid(page: PDFPage): void {
  const inkLine = rgb(0.15, 0.15, 0.18);
  const columns = [20, 88, 128, 161, 203, 235, 250, 277, 309, 364, 420, 475, 510, 538, 593, 628, 668, 822];
  for (const y of columns) {
    page.drawLine({
      start: { x: 216.8, y },
      end: { x: 290.2, y },
      thickness: 0.45,
      color: inkLine,
    });
  }
  for (const x of [216.8, 231.2, 242.2, 290.2]) {
    page.drawLine({
      start: { x, y: 20 },
      end: { x, y: 822 },
      thickness: 0.5,
      color: inkLine,
    });
  }
}

function restampInvoiceFormat2ChargeHeaders(
  page: PDFPage,
  fonts: FaceFonts,
  facePage: OfficialMeasuredFace['pages'][number],
  currency = 'INR',
): void {
  const inkColor = rgb(0.05, 0.05, 0.08);
  const live = String(currency || 'INR').trim().toUpperCase() || 'INR';
  const headers = facePage.texts
    .filter((run) => Math.abs((run[1] || 0) - 226.9) <= 1.6 && String(run[0] || '').trim())
    .sort((a, b) => (a[2] || 0) - (b[2] || 0));
  headers.forEach((run, index) => {
    const extracted = String(run[0] || '').trim();
    const raw = extracted.replace(/INR/gi, live);
    if (!raw || /^Rema/i.test(raw)) return;
    const y = run[2] || 0;
    const nextY = headers[index + 1]?.[2] ?? y + 64;
    const maxW = Math.max(14, nextY - y - 3);
    let size = 6.3;
    while (size > 4.8 && fonts.latin.widthOfTextAtSize(raw, size) > maxW) size -= 0.1;
    drawSafeText(page, fonts, raw, 227.6, y, size, false, inkColor, 'left', maxW, 90);
  });
}

function restampInvoiceFormat2ChargeValues(
  page: PDFPage,
  fonts: FaceFonts,
  data: OfficialFaceData,
): void {
  const inkColor = rgb(0.05, 0.05, 0.08);
  const line = (data.lines || [])[0];
  if (!line) return;
  // Row rule at media x 242.2 was crossing the charge baseline at 241.7.
  // Unrotated cargo glyphs land in the charge body after /Rotate 90. Clear the row.
  wipeBox(page, { x: 232.2, y: 22, width: 56, height: 796 }, 0.15, null);
  const rowX = 236.6;
  const put = (value: string, y: number, width: number, align: 'left' | 'right' = 'left') => {
    const raw = String(value || '').trim();
    if (!raw) return;
    let size = 7;
    while (size > 5.4 && fonts.latin.widthOfTextAtSize(raw, size) > width) size -= 0.15;
    drawSafeText(page, fonts, raw, rowX, y, size, false, inkColor, align, width, 90);
  };
  put(String(line.description || ''), 24, 140);
  put(String(line.qty || ''), 226, 18);
  put(invoiceChargeUnitRate(line), 254, 46);
  put(String(line.currency || data.currencyCode || data.currency || ''), 308, 20);
  put(invoiceChargeExchangeRate(line, data), 336, 28);
  put(String(line.amount || ''), 372, 46);
  const amount = String(line.amount || '').trim();
  if (amount) {
    drawSafeText(page, fonts, amount, rowX, 746, 7, false, inkColor, 'right', 44, 90);
  }
  // Earlier totals were stamped past the right rule and showed as "0.00".
  page.drawRectangle({ x: 232.4, y: 792, width: 10.2, height: 46, color: rgb(1, 1, 1) });
  page.drawRectangle({ x: 276.2, y: 792, width: 12.2, height: 46, color: rgb(1, 1, 1) });
  const total = invoiceLiveChargeTotal(data);
  if (total) {
    page.drawRectangle({ x: 276.2, y: 746, width: 12.4, height: 44, color: rgb(1, 1, 1) });
    drawSafeText(page, fonts, total, 282.4, 746, 7.2, true, inkColor, 'right', 44, 90);
  }
}

function restrokeInvoicePortraitChargeGrid(
  page: PDFPage,
  columns: number[],
  top: number,
  bottom: number,
  rules: number[],
): void {
  const inkLine = rgb(0.18, 0.18, 0.2);
  const left = columns[0]!;
  const right = columns[columns.length - 1]!;
  for (const y of rules) {
    page.drawLine({
      start: { x: left, y },
      end: { x: right, y },
      thickness: 0.45,
      color: inkLine,
    });
  }
  for (const x of columns) {
    page.drawLine({
      start: { x, y: bottom },
      end: { x, y: top },
      thickness: 0.45,
      color: inkLine,
    });
  }
}

function stampInvoicePaymentDisclaimerOnce(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  if (!data.entityBound) return;
  const specs: Record<string, { x: number; ys: number[]; size: number }> = {
    '3': { x: 16.6, ys: [299.0, 290.0, 280.9, 271.9, 262.8], size: 7.4 },
    '4': { x: 25, ys: [347.8, 339.9, 332.0, 316.1, 308.2], size: 7 },
    '7': { x: 16.6, ys: [326.7, 317.7, 308.6, 299.6, 290.5], size: 7.4 },
    '8': { x: 25, ys: [225.8, 217.9, 210.0, 194.1, 186.2], size: 7 },
  };
  const key = /^INVOICE_REPORT_FORMAT_([3478])_/i.exec(face.code)?.[1];
  const spec = key ? specs[key] : null;
  if (!spec) return;
  const shift = invoiceFooterShiftAmount(page, 'y');
  const lines = [
    'Payment shall be made for full amount on or prior to due date, free of charges, without any deductions',
    'All bank charges are for the account of the paying remitter',
    'Telex Released issued in USA: Please note that a local service charge of $50 applies, in addition to any carrier fees for telex release.',
    'Payment before Delivery of Bill of Lading (Export) or containers (Import)',
    'Please use Invoice Number or BL number for reference during payment',
  ];
  const top = Math.max(...spec.ys) + 4;
  const bottom = Math.min(...spec.ys) - shift - 5;
  page.drawRectangle({
    x: spec.x - 3,
    y: bottom - 2,
    width: 566,
    height: Math.max(14, top - bottom + 4),
    color: rgb(1, 1, 1),
  });
  const inkColor = rgb(0.05, 0.05, 0.08);
  lines.forEach((line, index) => {
    let size = spec.size;
    while (size > 6 && fonts.latin.widthOfTextAtSize(line, size) > 545) size -= 0.1;
    drawSafeText(page, fonts, line, spec.x, spec.ys[index]! - shift, size, false, inkColor, 'left', 548);
  });
}

function stampInvoiceComputerGeneratedLine(
  page: PDFPage,
  fonts: FaceFonts,
  x: number,
  y: number,
): void {
  const text = 'This is a computer generated document and does not require a signature';
  // A shifted copy can sit under Printed By, outside the page box.
  page.drawRectangle({ x: 120, y: 5, width: 360, height: 12, color: rgb(1, 1, 1) });
  page.drawRectangle({ x: x - 2, y: y - 2.2, width: 286, height: 12, color: rgb(1, 1, 1) });
  drawSafeText(page, fonts, text, x, y, 7.4, false, rgb(0.05, 0.05, 0.08), 'left', 278);
}

function invoicePartyPhone(data: OfficialFaceData): string {
  const explicit = String(data.billToPhone || '').trim();
  if (explicit) return explicit;
  const hit = (data.billToLines || []).find(
    (line) => /\+?\d[\d\s-]{6,}/.test(line) && !String(line).includes('@'),
  );
  return String(hit || '').trim();
}

function invoicePartyEmail(data: OfficialFaceData): string {
  const explicit = String(data.billToEmail || '').trim();
  if (explicit) return explicit;
  const hit = (data.billToLines || []).find((line) => String(line).includes('@'));
  return String(hit || '').trim();
}

function stampInvoicePartyLabelRows(
  page: PDFPage,
  fonts: FaceFonts,
  rows: Array<[string, string]>,
  x: number,
  startY: number,
  floorY: number,
  maxW: number,
  step = 9,
): void {
  const inkColor = rgb(0.05, 0.05, 0.08);
  rows.forEach(([label, value], index) => {
    const y = startY - index * step;
    if (y < floorY) return;
    const text = value ? `${label} ${value}` : label;
    drawSafeText(page, fonts, text, x, y, 7.2, false, inkColor, 'left', maxW);
  });
}

function invoicePartyAddressLines(data: OfficialFaceData): string[] {
  const phone = invoicePartyPhone(data);
  const email = invoicePartyEmail(data);
  const source = (data.billToLines || []).length
    ? data.billToLines || []
    : data.consigneeLines || [];
  return source
    .map((line) => String(line || '').replace(/\s+/g, ' ').trim())
    .filter((line) => line && line !== phone && line !== email && !line.includes('@'));
}

function wrapInvoicePartyLines(
  fonts: FaceFonts,
  lines: string[],
  size: number,
  maxW: number,
): string[] {
  const out: string[] = [];
  for (const line of lines) {
    const words = String(line || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
    let current = '';
    for (const word of words) {
      const next = current ? `${current} ${word}` : word;
      if (current && fonts.latin.widthOfTextAtSize(next, size) > maxW) {
        out.push(current);
        current = word;
      } else {
        current = next;
      }
    }
    if (current) out.push(current);
  }
  return out;
}

/** Stack the live bill block, then every pin party label, above the next section. */
function restackInvoiceBillParty(
  page: PDFPage,
  fonts: FaceFonts,
  data: OfficialFaceData,
  opts: {
    x: number;
    topY: number;
    floorY: number;
    maxW: number;
    rows: Array<[string, string]>;
  },
): void {
  const inkColor = rgb(0.05, 0.05, 0.08);
  const email = invoicePartyEmail(data);
  const address = wrapInvoicePartyLines(fonts, invoicePartyAddressLines(data), 7.2, opts.maxW);
  const block = [...address, email].filter(Boolean);
  // Stop above the next label. A wipe that reaches that baseline erases Consignee / Shipper.
  const labelFloor = opts.floorY + 9;
  const wipeBottom = opts.floorY + 8;
  wipeBox(
    page,
    {
      x: opts.x - 1,
      y: wipeBottom,
      width: opts.maxW + 2,
      height: Math.max(12, opts.topY - wipeBottom + 8),
    },
    0,
    null,
  );
  const slots = Math.max(1, block.length + opts.rows.length);
  const room = Math.max(8, opts.topY - labelFloor);
  // Keep every party label. A 6.6 floor dropped Credit Term when the live address wrapped.
  const step = Math.min(8.6, room / Math.max(1, slots - 1));
  block.forEach((line, index) => {
    drawSafeText(
      page,
      fonts,
      line,
      opts.x,
      opts.topY - index * step,
      7.2,
      false,
      inkColor,
      'left',
      opts.maxW,
    );
  });
  const labelStart = opts.topY - block.length * step;
  stampInvoicePartyLabelRows(
    page,
    fonts,
    opts.rows,
    opts.x,
    labelStart,
    labelFloor,
    opts.maxW,
    step,
  );
}

/** Redraw a bound Shipper/Consignee after a party wipe, wrapping the full live text. */
function restampInvoiceBoundParty(
  page: PDFPage,
  fonts: FaceFonts,
  facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  labelRe: RegExp,
  value: string,
  valueX: number,
  maxW: number,
  maxLines: number,
  wipeW = maxW,
): void {
  const live = String(value || '').replace(/\s+/g, ' ').trim();
  if (!live) return;
  const label = facePage.texts.find((run) => labelRe.test(String(run[0] || '').trim()));
  const pinY = label?.[2] || 0;
  if (!pinY) return;
  const y = pinY - invoiceMetaShiftAt(page, pinY);
  const lines = wrapInvoicePartyLines(fonts, [live], 6.8, maxW).slice(0, maxLines);
  const panel = invoicePanelWipe.get(page);
  const onPanel = Boolean(panel && y >= panel.y0 && y <= panel.y1);
  page.drawRectangle({
    x: valueX - 1,
    y: y - (Math.max(lines.length, maxLines) - 1) * 7.2 - 2,
    width: Math.max(maxW, wipeW) + 2,
    height: Math.max(lines.length, maxLines) * 7.2 + 6,
    color: onPanel && panel ? panel.color : rgb(1, 1, 1),
  });
  lines.forEach((line, index) => {
    drawSafeText(
      page,
      fonts,
      line,
      valueX,
      y - index * 7.2,
      6.8,
      false,
      rgb(0.05, 0.05, 0.08),
      'left',
      maxW,
    );
  });
  void face;
}

/** Pin party labels stay on the face. Live phone fills Phone; missing GSTIN and credit stay blank. */
function restoreInvoicePinPartyLabels(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  if (!data.entityBound) return;
  if (invoiceFaceIsRotated(face)) return;
  const code = face.code || '';
  const phone = invoicePartyPhone(data);
  const gstin = String(data.billToGstin || '').trim();
  const facePage = face.pages[0];
  if (!facePage) return;
  const labelY = (pattern: RegExp, fallback: number) => {
    const run = facePage.texts.find((item) => pattern.test(String(item[0] || '').trim()));
    const pinY = run?.[2] || fallback;
    return pinY - invoiceMetaShiftAt(page, pinY);
  };
  const rightLimit = (fallback: number) => {
    const hit = facePage.texts
      .filter((run) => {
        const raw = String(run[0] || '').trim();
        return (run[1] || 0) > 240 && /^(Invoice\s*No|Date|Job\s*No|Shipper|Consignee)\b/i.test(raw);
      })
      .map((run) => run[1] || 0)
      .sort((a, b) => a - b)[0];
    return hit != null ? hit - 8 : fallback;
  };
  if (/^INVOICE_REPORT_FORMAT_3_/i.test(code)) {
    const billY = labelY(/^Bill\s*To/i, 706);
    const consigneeY = labelY(/^Consignee/i, 650);
    const x = 128;
    restackInvoiceBillParty(page, fonts, data, {
      x,
      topY: billY,
      floorY: consigneeY,
      maxW: Math.max(160, rightLimit(350) - x),
      rows: [
        ['Phone :', phone],
        ['GSTIN No. :', gstin],
        ['TRN No :', ''],
        ['Credit Term :', ''],
      ],
    });
    return;
  }
  if (/^INVOICE_REPORT_FORMAT_4_/i.test(code)) {
    const clientY = labelY(/^Client\b/i, 711.7);
    const trnY = labelY(/^TRN\s*No/i, 646.7);
    const x = 99;
    restackInvoiceBillParty(page, fonts, data, {
      x,
      topY: clientY,
      floorY: trnY,
      maxW: Math.max(150, rightLimit(292) - x),
      rows: [
        ['Phone :', phone],
        ['GSTIN No. :', gstin],
        ['Credit Term :', ''],
      ],
    });
    return;
  }
  if (/^INVOICE_REPORT_FORMAT_5_/i.test(code)) {
    const billY = labelY(/^Bill\s*To/i, 742.8);
    const shipperY = labelY(/^Shipper\b/i, 687.4);
    const x = 133.6;
    restackInvoiceBillParty(page, fonts, data, {
      x,
      topY: billY,
      floorY: shipperY,
      maxW: Math.max(150, rightLimit(340) - x),
      rows: [
        ['Phone :', phone],
        ['GSTIN No. :', gstin],
      ],
    });
    const consigneeLabel = facePage.texts.find((run) =>
      /^Consignee\b/i.test(String(run[0] || '').trim()),
    );
    const shipperStop = (consigneeLabel?.[1] || 302) - 6;
    restampInvoiceBoundParty(
      page,
      fonts,
      facePage,
      face,
      /^Shipper\b/i,
      (data.shipperLines || []).filter(Boolean).join(', '),
      133.6,
      Math.max(120, shipperStop - 133.6),
      3,
      Math.max(120, 408 - 133.6),
    );
    if (consigneeLabel) {
      const consigneeY =
        (consigneeLabel[2] || 687.4) - invoiceMetaShiftAt(page, consigneeLabel[2] || 687.4);
      drawSafeText(
        page,
        fonts,
        'Consignee',
        consigneeLabel[1] || 302.1,
        consigneeY,
        consigneeLabel[3] || 7.9,
        false,
        rgb(0.05, 0.05, 0.08),
        'left',
        70,
      );
    }
    restampInvoiceBoundParty(
      page,
      fonts,
      facePage,
      face,
      /^Consignee\b/i,
      (data.consigneeLines || []).filter(Boolean).join(', '),
      415.7,
      Math.max(120, page.getWidth() - 415.7 - 14),
      3,
      Math.max(120, page.getWidth() - 415.7 - 8),
    );
    return;
  }
  if (/^INVOICE_REPORT_FORMAT_7_/i.test(code)) {
    const billY = labelY(/^Bill\s*To/i, 703.8);
    const narrationY = labelY(/^Narration/i, 661.9);
    const x = 133.6;
    restackInvoiceBillParty(page, fonts, data, {
      x,
      topY: billY,
      floorY: narrationY,
      maxW: 214,
      rows: [
        ['Phone :', phone],
        ['Credit Term :', ''],
      ],
    });
    // Restack already clears the bill column through x 348.6. A later crumb wipe
    // at x 332 cut the last letters of a full address line such as Pakistan.
    drawSafeText(page, fonts, 'Reference No.', 347.8, narrationY, 7.9, false, rgb(0.05, 0.05, 0.08), 'left', 72);
    return;
  }
  if (/^INVOICE_REPORT_FORMAT_8_/i.test(code)) {
    restoreInvoiceFormat8CustomerBlock(page, fonts, face, data);
  }
}

function restoreInvoiceFormat8CustomerBlock(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  const facePage = face.pages[0];
  if (!facePage) return;
  const inkColor = rgb(0.05, 0.05, 0.08);
  const customer = facePage.texts.find((run) => /^Customer\b/i.test(String(run[0] || '').trim()));
  const customerY = (customer?.[2] || 710.5) - invoiceMetaShiftAt(page, customer?.[2] || 710.5);
  const vat = facePage.texts.find((run) => /^Customer VAT/i.test(String(run[0] || '').trim()));
  const vatY = (vat?.[2] || 640) - invoiceMetaShiftAt(page, vat?.[2] || 640);
  const phone = invoicePartyPhone(data);
  const email = invoicePartyEmail(data);
  const gstin = String(data.billToGstin || '').trim();
  const address = invoicePartyAddressLines(data);
  // Arabic العميل starts near x 547. Keep both English columns clear of it.
  page.drawRectangle({
    x: 98,
    y: vatY + 11,
    width: 176,
    height: Math.max(22, customerY - vatY + 2),
    color: rgb(1, 1, 1),
  });
  page.drawRectangle({
    x: 276,
    y: vatY + 11,
    width: 260,
    height: Math.max(22, customerY - vatY + 2),
    color: rgb(1, 1, 1),
  });
  // Pin right customer has no colon. The leftover mark sits at x 275, left of the name.
  page.drawRectangle({
    x: 268,
    y: customerY - 3,
    width: 24,
    height: 14,
    color: rgb(1, 1, 1),
  });
  const leftLines = [...wrapInvoicePartyLines(fonts, address, 7, 176), email].filter(Boolean);
  const rightLines = wrapInvoicePartyLines(fonts, address, 7, 230);
  const floorY = vatY + 12;
  const leftStep = Math.min(
    8.4,
    Math.max(6.6, (customerY - floorY - 8) / Math.max(1, leftLines.length + 2)),
  );
  leftLines.forEach((line, index) => {
    drawSafeText(page, fonts, line, 103, customerY - index * leftStep, 7, false, inkColor, 'left', 176);
  });
  const rightStep = Math.min(
    8.6,
    Math.max(6.6, (customerY - floorY - 8) / Math.max(1, rightLines.length + 1)),
  );
  rightLines.forEach((line, index) => {
    drawSafeText(page, fonts, line, 292, customerY - index * rightStep, 7, false, inkColor, 'left', 230);
  });
  stampInvoicePartyLabelRows(
    page,
    fonts,
    [
      ['Phone :', phone],
      ['GSTIN No. :', gstin],
      ['Credit Term :', ''],
    ],
    103,
    customerY - leftLines.length * leftStep,
    floorY,
    176,
    leftStep,
  );
  stampInvoicePartyLabelRows(
    page,
    fonts,
    [
      ['Phone :', phone],
      ['GSTIN No. :', gstin],
    ],
    300,
    customerY - rightLines.length * rightStep,
    floorY,
    220,
    rightStep,
  );
}

function stampInvoiceBoundBankMarkers(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  if (invoiceFaceIsRotated(face)) return;
  const code = face.code || '';
  const inkColor = rgb(0.05, 0.05, 0.08);
  const values = [
    String(data.bankAccountNumber || '').trim(),
    String(data.bankSwift || '').trim(),
    '',
    '',
  ];
  const stampRows = (markerX: number, rows: number[]) => {
    rows.forEach((y, index) => {
      const value = values[index] || '';
      drawSafeText(
        page,
        fonts,
        value ? `#: ${value}` : '#:',
        markerX,
        y,
        7.2,
        false,
        inkColor,
        'left',
        120,
      );
    });
  };
  if (/^INVOICE_REPORT_FORMAT_3_/i.test(code)) {
    const shift = invoiceFooterShiftAmount(page, 'y');
    // ACH label ends past the pin marker, so keep #: clear of the label.
    stampRows(278, [355, 345.4, 335.8, 326.1].map((y) => y - shift));
    return;
  }
  if (/^INVOICE_REPORT_FORMAT_7_/i.test(code)) {
    const shift = invoiceFooterShiftAmount(page, 'y');
    stampRows(278, [382.7, 373.1, 363.5, 353.8].map((y) => y - shift));
    return;
  }
  if (/^INVOICE_REPORT_FORMAT_4_/i.test(code)) {
    const shift = invoiceFooterShiftAmount(page, 'y');
    stampRows(305, [395.4, 387.5, 379.5, 371.6].map((y) => y - shift));
    return;
  }
  if (/^INVOICE_REPORT_FORMAT_8_/i.test(code)) {
    const shift = invoiceFooterShiftAmount(page, 'y');
    const cargoBand8 = resolveInvoiceMeasuredCargoBand(face.pages[0]!);
    const containers = String(data.containerNo || '')
      .split(/[,;|/]+/)
      .map((part) => part.trim())
      .filter(Boolean);
    const cargoHeaderY = (cargoBand8?.headerY || 330.4) - shift;
    const cargoFloor = cargoHeaderY - 14 - Math.max(0, containers.length - 1) * 9.1 - 6;
    const bankY = cargoFloor - 28 - 12;
    stampRows(305, [0, 1, 2, 3].map((index) => bankY - index * 8));
  }
}

function stampInvoiceOfficeAddressFromOrg(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  if (!data.entityBound) return;
  if (invoiceFaceIsRotated(face)) return;
  const label = face.pages[0]?.texts.find((run) =>
    /^Office Address\b/i.test(String(run[0] || '').trim()),
  );
  if (!label) return;
  const shift = invoiceFooterShiftAmount(page, 'y');
  const labelY = (label[2] || 0) - shift;
  page.drawRectangle({
    x: 14,
    y: labelY - 36,
    width: 280,
    height: 34,
    color: rgb(1, 1, 1),
  });
  const address = String(data.companyAddress || '').trim();
  if (!address) return;
  const lines: string[] = [];
  let cur = '';
  for (const part of address.split(',').map((item) => item.trim()).filter(Boolean)) {
    const next = cur ? `${cur}, ${part}` : part;
    if (!cur || fonts.latin.widthOfTextAtSize(next, 7.2) <= 260) cur = next;
    else {
      lines.push(cur);
      cur = part;
    }
  }
  if (cur) lines.push(cur);
  lines.slice(0, 3).forEach((line, index) => {
    drawSafeText(
      page,
      fonts,
      line,
      label[1] || 16.6,
      labelY - 12 - index * 9,
      7.2,
      false,
      rgb(0.05, 0.05, 0.08),
      'left',
      268,
    );
  });
}

function invoiceFaceIsRotated(face: OfficialMeasuredFace): boolean {
  const rot = Number(face.rotateDeg) || 0;
  return rot === 90 || rot === 270;
}

function clearInvoiceEmptyMetaValues(
  page: PDFPage,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  if (!data.entityBound) return;
  // Face coordinates on /Rotate 90 are media space. A portrait wipe lands on Terms.
  if (invoiceFaceIsRotated(face)) return;
  const facePage = face.pages[0];
  if (!facePage) return;
  const clears: Array<[RegExp, string]> = [
    [/^Due\s*Date\b/i, String(data.dueDate || '').trim()],
    [/^INCO\s*Terms?\b/i, String(data.incoterm || '').trim()],
  ];
  for (const [labelRe, live] of clears) {
    if (live) continue;
    const label = facePage.texts.find((run) => labelRe.test(String(run[0] || '').trim()));
    if (!label) continue;
    const ly = (label[2] || 0) - invoiceMetaShiftAt(page, label[2] || 0);
    const lx = label[1] || 0;
    const colon = facePage.texts.find((run) => {
      const raw = String(run[0] || '').trim();
      const cx = run[1] || 0;
      const cy = run[2] || 0;
      return raw === ':' && Math.abs(cy - (label[2] || 0)) <= 2 && cx > lx + 4 && cx < lx + 140;
    });
    const valueX = colon ? (colon[1] || 0) + 8 : lx + 72;
    page.drawRectangle({
      x: valueX,
      y: ly - 2.4,
      width: Math.max(64, Math.min(150, face.widthPt - valueX - 16)),
      height: 11,
      color: rgb(1, 1, 1),
    });
  }
}

function clearInvoicePinTaxDemo(
  page: PDFPage,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  if (!data.entityBound) return;
  if (invoiceFaceIsRotated(face)) return;
  if (String(data.tax || '').trim()) return;
  const facePage = face.pages[0];
  if (!facePage) return;
  const shift = invoiceFooterShiftAmount(page, 'y') + invoiceChargeBlockShiftAmount(page);
  for (const run of facePage.texts) {
    const raw = String(run[0] || '').trim();
    if (!/^(GST\s*\d+%?|GST18(?:-.*)?)$/i.test(raw)) continue;
    const y = (run[2] || 0) - shift;
    page.drawRectangle({
      x: (run[1] || 0) - 2,
      y: y - 2.2,
      width: Math.max(36, raw.length * 5.2),
      height: 11,
      color: rgb(1, 1, 1),
    });
  }
}

function restampInvoiceNarrationThenReference(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  if (!data.entityBound) return;
  if (invoiceFaceIsRotated(face)) return;
  const facePage = face.pages[0];
  if (!facePage) return;
  const inkColor = rgb(0.05, 0.05, 0.08);
  const reference = facePage.texts.find((run) =>
    /^Reference\s*No/i.test(String(run[0] || '').trim()),
  );
  const narration = facePage.texts.find((run) =>
    /^Narration\b/i.test(String(run[0] || '').trim()),
  );
  const narrationSample = facePage.texts.find((run) =>
    /MBL\s*NO/i.test(String(run[0] || '')),
  );
  if (
    narration &&
    narrationSample &&
    Math.abs((narrationSample[2] || 0) - (narration[2] || 0)) <= 12 &&
    !(
      reference &&
      (narration[2] || 0) - (reference[2] || 0) > 4 &&
      (narration[2] || 0) - (reference[2] || 0) < 36
    )
  ) {
    const refs = [
      data.mblNo || data.mawbNo ? `MBL NO. ${data.mblNo || data.mawbNo}` : '',
      data.hblNo || data.hawbNo ? `HBL NO. ${data.hblNo || data.hawbNo}` : '',
      data.jobNumber ? `JOB NO. ${data.jobNumber}` : '',
    ].filter(Boolean);
    if (refs.length) {
      const y = (narration[2] || 0) - invoiceMetaShiftAt(page, narration[2] || 0);
      const x = narrationSample[1] || 128;
      const maxLines = 2;
      const joined = refs.join(' / ');
      const lines =
        fonts.latin.widthOfTextAtSize(joined, 7.2) <= 210
          ? [joined]
          : [refs.slice(0, 2).join(' / '), refs.slice(2).join(' / ')].filter(Boolean);
      const drawLines = lines.slice(0, maxLines);
      page.drawRectangle({
        x: x - 1,
        y: y - Math.max(12, drawLines.length * 9),
        width: Math.max(80, Math.min(230, (reference?.[1] || face.widthPt - 24) - x - 8)),
        height: Math.max(22, drawLines.length * 9 + 4),
        color: rgb(1, 1, 1),
      });
      drawLines.forEach((line, index) => {
        drawSafeText(page, fonts, line, x, y - index * 9, 7.2, false, inkColor, 'left', 220);
      });
    }
  }
  if (!reference) return;
  const y = (reference[2] || 0) - invoiceMetaShiftAt(page, reference[2] || 0);
  const label = String(reference[0] || '').trim();
  drawSafeText(page, fonts, label, reference[1] || 0, y, reference[3] || 7.9, false, inkColor, 'left', 90);
  const live = String(data.referenceNo || '').trim();
  const valueX = (reference[1] || 0) + fonts.latin.widthOfTextAtSize(label, reference[3] || 7.9) + 6;
  page.drawRectangle({
    x: valueX - 1,
    y: y - 2.4,
    width: Math.max(48, Math.min(160, face.widthPt - valueX - 16)),
    height: 11,
    color: rgb(1, 1, 1),
  });
  if (live) {
    drawSafeText(page, fonts, live, valueX, y, 7.4, false, inkColor, 'left', Math.max(72, face.widthPt - valueX - 18));
  }
}

function restampInvoiceLiveCurrencyLabels(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  if (!data.entityBound) return;
  if ((Number(face.rotateDeg) || 0) === 90 || (Number(face.rotateDeg) || 0) === 270) return;
  const live = String(data.currencyCode || data.currency || '').trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(live) || live === 'INR') return;
  const facePage = face.pages[0];
  if (!facePage) return;
  const inkColor = rgb(0.05, 0.05, 0.08);
  const format5 = /^INVOICE_REPORT_FORMAT_5_/i.test(face.code);
  const shift = format5
    ? invoiceChargeBlockShiftAmount(page)
    : invoiceChargeBlockShiftAmount(page) + invoiceFooterShiftAmount(page, 'y');
  const headerFill = (facePage.rects || []).find((rect) => {
    const h = Number(rect[3] || 0);
    const b = Number(rect[6] || 0);
    return Number(rect[7] || 0) === 1 && Number(rect[2] || 0) > 80 && h >= 12 && h <= 40 && b >= 120;
  });
  const headerBlue = headerFill
    ? ink(Number(headerFill[4] || 0), Number(headerFill[5] || 0), Number(headerFill[6] || 0))
    : rgb(0.15, 0.53, 0.79);
  const headerDark =
    headerFill &&
    Number(headerFill[4] || 0) + Number(headerFill[5] || 0) + Number(headerFill[6] || 0) < 420;
  const headerInk = headerDark ? rgb(1, 1, 1) : rgb(0.05, 0.05, 0.08);
  for (const run of facePage.texts) {
    const raw = String(run[0] || '').trim();
    const rawY = run[2] || 0;
    const y = rawY < 560 ? rawY - shift : rawY;
    const x = run[1] || 0;
    const size = (run[3] as number | undefined) || 7.4;
    if (format5 && /Amount\s*\(INR\)/i.test(raw)) continue;
    if (/Amount\s*\(INR\)/i.test(raw) || /Total\s*Amount\s*\(INR\)/i.test(raw) || /^\(INR\)$/i.test(raw)) {
      const next = raw.replace(/INR/i, live);
      page.drawRectangle({
        x: x - 1,
        y: y - 2,
        width: Math.max(36, raw.length * size * 0.55),
        height: size + 3,
        color: headerBlue,
      });
      drawSafeText(page, fonts, next, x, y, size, true, headerInk, 'left', 70);
      continue;
    }
    if (/Trnx\s*Cur\s*:?\s*INR/i.test(raw)) {
      const next = raw.replace(/INR/i, live);
      page.drawRectangle({
        x: x - 1,
        y: y - 2,
        width: Math.max(48, raw.length * size * 0.52),
        height: size + 3,
        color: rgb(1, 1, 1),
      });
      drawSafeText(page, fonts, next, x, y, size, false, inkColor, 'left', 90);
    }
  }
}

function stampInvoiceJobDescription(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  if (!data.entityBound) return;
  if (invoiceFaceIsRotated(face)) return;
  const label = face.pages[0]?.texts.find((run) =>
    /^Job Description$/i.test(String(run[0] || '').trim()),
  );
  const body = String(data.commodity || data.nature || '').trim();
  if (!label || !body) return;
  drawSafeText(
    page,
    fonts,
    body,
    label[1] || 16,
    (label[2] || 0) - 14,
    7.6,
    false,
    rgb(0.05, 0.05, 0.08),
    'left',
    280,
  );
}

function wipeInvoicePinDemoRuns(
  page: PDFPage,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  if (!data.entityBound || invoiceFaceIsRotated(face)) return;
  const facePage = face.pages[0];
  if (!facePage) return;
  const loadType = String(data.loadType || '').trim();
  const incoterm = String(data.incoterm || '').trim();
  for (const run of facePage.texts) {
    const raw = String(run[0] || '').trim();
    const demo =
      /^CASH$/i.test(raw) ||
      /^CASH\s*\/\s*0$/i.test(raw) ||
      /^:?\s*CASH$/i.test(raw) ||
      (!loadType && /^(?:LCL IMPORT|FCL EXPORT|LCL|FCL)$/i.test(raw)) ||
      (!incoterm && /^CFR$/i.test(raw)) ||
      /^125\s*PACKAGES$/i.test(raw) ||
      /^20\.000(?:\s*CBM)?$/i.test(raw) ||
      /^28-JAN-19\b/i.test(raw) ||
      /^17-JAN-19\b/i.test(raw) ||
      /^Nguyen Lien H[eệ]attn$/i.test(raw) ||
      /^18,?000\.000\s*KGS?$/i.test(raw) ||
      /^05-FEB-19$/i.test(raw) ||
      /^28-Jan-19\b/i.test(raw) ||
      /^:?\s*128\s*\/\s*12$/i.test(raw) ||
      /^:?\s*SB\s*-/i.test(raw) ||
      /ACCOUNT FREIGHT PREPAID/i.test(raw) ||
      /^Accounting department$/i.test(raw) ||
      /NSA\.JEA|BOE 987666|500138/i.test(raw);
    if (!demo) continue;
    const y = (run[2] || 0) - invoiceMetaShiftAt(page, run[2] || 0);
    page.drawRectangle({
      x: (run[1] || 0) - 1.5,
      y: y - 2.2,
      width: Math.max(36, raw.length * 6.2),
      height: 11,
      color: rgb(1, 1, 1),
    });
  }
}

function finishInvoiceFormat3MetaPanel(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  if (!/^INVOICE_REPORT_FORMAT_3_/i.test(face.code)) return;
  const facePage = face.pages[0];
  if (!facePage) return;
  const inkColor = rgb(0.05, 0.05, 0.08);
  const panel = rgb(177 / 255, 224 / 255, 1);
  const shift = invoiceChargeBlockShiftAmount(page);
  const panelBottom = 537 - shift;
  page.drawRectangle({
    x: 16,
    y: panelBottom,
    width: 562,
    height: Math.max(24, 716.6 - panelBottom),
    color: panel,
  });
  const labelY = (pattern: RegExp, fallback: number) => {
    const run = facePage.texts.find((item) => pattern.test(String(item[0] || '').trim()));
    const pinY = run?.[2] || fallback;
    return { x: run?.[1] || 0, y: pinY - invoiceMetaShiftAt(page, pinY), size: run?.[3] || 7.9 };
  };
  const stampLabel = (text: string, pattern: RegExp, fallbackX: number, fallbackY: number) => {
    const hit = labelY(pattern, fallbackY);
    drawSafeText(page, fonts, text, hit.x || fallbackX, hit.y, hit.size, false, inkColor, 'left', 120);
    return hit.y;
  };
  const stampValue = (value: string, x: number, y: number, width: number) => {
    const raw = String(value || '').trim();
    if (!raw) return;
    drawSafeText(page, fonts, raw, x, y, 7.2, false, inkColor, 'left', width);
  };
  const billY = stampLabel('Bill To :', /^Bill\s*To/i, 99.3, 705.3);
  stampLabel('Invoice No. :', /^Invoice\s*No/i, 361.6, 705.3);
  const bill = (data.billToLines || []).map((line) => String(line || '').trim()).filter(Boolean);
  bill.slice(0, 6).forEach((line, index) => {
    stampValue(line, 128, billY - index * 6.6, 220);
  });
  stampValue(String(data.invoiceNumber || data.jobNumber || ''), 408.9, billY, 160);
  const consY = stampLabel('Consignee :', /^Consignee/i, 82.4, 649.9);
  stampLabel('Shipper :', /^Shipper/i, 374.4, 649.9);
  const wrapParty = (raw: string, x: number, y: number, width: number) => {
    invoiceRepairWrap(fonts, raw, 6.4, width).slice(0, 2).forEach((line, index) => {
      stampValue(line, x, y - index * 7.2, width);
    });
  };
  wrapParty((data.consigneeLines || []).filter(Boolean).join(', '), 128, consY, 230);
  wrapParty((data.shipperLines || []).filter(Boolean).join(', '), 408.9, consY, 168);
  const rows: Array<[string, RegExp, number, number, string, number, number]> = [
    ['Shipment No. :', /^Shipment\s*No/i, 71.9, 621.2, String(data.shipmentNumber || data.jobNumber || ''), 128, 220],
    ['Job No. :', /^Job\s*No/i, 374.8, 621.2, String(data.jobNumber || ''), 408.9, 160],
    ['MBL / MAWB No. :', /^MBL/i, 59.1, 611, String(data.mblNo || data.mawbNo || ''), 128, 200],
    ['Place of Receipt :', /^Place of Receipt/i, 342.7, 611, String(data.placeOfReceipt || ''), 408.9, 160],
    ['Port of Loading :', /^Port of Loading/i, 64.4, 600.8, String(data.portOfLoading || data.pol || ''), 128, 200],
    ['Port of Discharge :', /^Port of Discharge/i, 337.9, 600.8, String(data.portOfDischarge || data.pod || ''), 408.9, 160],
    ['Vessel / Flight Name :', /^Vessel/i, 46.4, 581.6, String(data.vesselFlight || ''), 128, 200],
    ['Place of Delivery :', /^Place of Delivery/i, 340.5, 581.6, String(data.placeOfDelivery || ''), 408.9, 160],
    ['ETD :', /^ETD/i, 388, 571.4, String(data.etd || ''), 411.7, 150],
    ['ETA :', /^ETA/i, 388.6, 561.2, String(data.eta || ''), 411.9, 150],
    ['Reference No. :', /^Reference/i, 69.7, 533, String(data.referenceNo || data.mblNo || ''), 128, 180],
    ['Currency :', /^Currency/i, 369.1, 533, String(data.currencyCode || data.currency || ''), 408.9, 80],
    ['HBL/AWB No. :', /^HBL/i, 352, 522.8, String(data.hblNo || data.hawbNo || ''), 408.9, 150],
    ['Voyage / Flight No :', /^Voyage/i, 54.4, 571.4, String(data.voyageNo || data.voyage || ''), 128, 180],
  ];
  for (const [label, pattern, fallbackX, fallbackY, value, valueX, width] of rows) {
    const y = stampLabel(label, pattern, fallbackX, fallbackY);
    stampValue(value, valueX, y, width);
  }
  const narrY = stampLabel('Narration :', /^Narration/i, 87.7, 561.2);
  const narr = [
    data.shipmentNumber || data.jobNumber || '',
    data.mblNo || data.mawbNo ? `MBL NO. ${data.mblNo || data.mawbNo}` : '',
    data.hblNo || data.hawbNo ? `HBL NO. ${data.hblNo || data.hawbNo}` : '',
    data.jobNumber ? `JOB NO. ${data.jobNumber}` : '',
  ].filter(Boolean);
  narr.slice(0, 3).forEach((line, index) => {
    stampValue(line, 128, narrY - index * 8.4, 230);
  });
  stampLabel('BOE No :', /^BOE/i, 93, 522.8);
}

function finishInvoiceFormat14CargoAndCharges(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  const inkColor = rgb(0.05, 0.05, 0.08);
  const live = String(data.currencyCode || data.currency || '').trim().toUpperCase();
  const white = rgb(1, 1, 1);
  page.drawRectangle({ x: 388, y: 636, width: 90, height: 28, color: white });
  page.drawRectangle({ x: 388, y: 568, width: 80, height: 16, color: white });
  // Value rows only. Label baselines sit about 12pt above these bands.
  page.drawRectangle({ x: 22, y: 534, width: 552, height: 12, color: white });
  page.drawRectangle({ x: 22, y: 510, width: 552, height: 14, color: white });
  page.drawRectangle({ x: 22, y: 486, width: 552, height: 14, color: white });
  page.drawRectangle({ x: 22, y: 462, width: 552, height: 14, color: white });
  page.drawRectangle({ x: 22, y: 436, width: 552, height: 12, color: white });
  page.drawRectangle({ x: 20, y: 396, width: 556, height: 32, color: white });
  page.drawRectangle({ x: 20, y: 548, width: 556, height: 14, color: white });
  page.drawRectangle({ x: 200, y: 524, width: 376, height: 14, color: white });
  page.drawRectangle({ x: 20, y: 500, width: 556, height: 14, color: white });
  page.drawRectangle({ x: 20, y: 476, width: 556, height: 14, color: white });
  page.drawRectangle({ x: 20, y: 450, width: 556, height: 14, color: white });
  drawSafeText(page, fonts, 'GOODS DESCRIPTION', 24, 554.2, 7.2, true, inkColor, 'left', 140);
  drawSafeText(page, fonts, 'GROSS WEIGHT', 212, 529.2, 7.0, true, inkColor, 'left', 70);
  drawSafeText(page, fonts, 'PACKAGES', 392, 529.2, 7.0, true, inkColor, 'left', 56);
  drawSafeText(page, fonts, 'VOLUME', 482, 529.2, 7.0, true, inkColor, 'left', 48);
  drawSafeText(page, fonts, 'VESSEL / VOYAGE / IMO(LLOYDS)', 24, 505.2, 6.6, true, inkColor, 'left', 150);
  drawSafeText(page, fonts, 'OCEAN BILL OF LADING', 302, 505.2, 6.6, true, inkColor, 'left', 110);
  drawSafeText(page, fonts, 'HOUSE BILL OF LADING', 437, 505.2, 6.6, true, inkColor, 'left', 110);
  drawSafeText(page, fonts, 'ORIGIN', 24, 481.2, 7.0, true, inkColor, 'left', 48);
  drawSafeText(page, fonts, 'ETD', 207, 481.2, 7.0, true, inkColor, 'left', 28);
  drawSafeText(page, fonts, 'DESTINATION', 302, 481.2, 7.0, true, inkColor, 'left', 70);
  drawSafeText(page, fonts, 'ETA', 482, 481.2, 7.0, true, inkColor, 'left', 28);
  drawSafeText(page, fonts, 'CONTAINERS', 24, 456.2, 7.0, true, inkColor, 'left', 80);
  if (data.commodity) {
    drawSafeText(page, fonts, String(data.commodity), 25, 540.5, 7.2, false, inkColor, 'left', 520);
  }
  if (data.grossWeight) {
    drawSafeText(page, fonts, String(data.grossWeight), 212, 516.5, 7.2, false, inkColor, 'left', 80);
  }
  if (data.pieces) {
    drawSafeText(page, fonts, String(data.pieces), 392, 515.5, 7.2, false, inkColor, 'left', 70);
  }
  if (data.measurement) {
    drawSafeText(page, fonts, String(data.measurement), 483, 515.5, 7.2, false, inkColor, 'left', 70);
  }
  if (data.vesselFlight) {
    drawSafeText(page, fonts, String(data.vesselFlight), 24, 492.5, 7.2, false, inkColor, 'left', 160);
  }
  if (data.mblNo || data.mawbNo) {
    drawSafeText(page, fonts, String(data.mblNo || data.mawbNo), 302, 492.5, 7.2, false, inkColor, 'left', 120);
  }
  if (data.hblNo || data.hawbNo) {
    drawSafeText(page, fonts, String(data.hblNo || data.hawbNo), 437, 492.5, 7.2, false, inkColor, 'left', 120);
  }
  const origin = String(data.portOfLoading || data.placeOfReceipt || '').trim();
  if (origin) drawSafeText(page, fonts, origin, 24, 467.5, 7.2, false, inkColor, 'left', 170);
  if (data.etd) drawSafeText(page, fonts, String(data.etd), 207, 467.5, 7.2, false, inkColor, 'left', 80);
  const destination = String(data.portOfDischarge || data.placeOfDelivery || '').trim();
  if (destination) drawSafeText(page, fonts, destination, 302, 467.5, 7.2, false, inkColor, 'left', 160);
  if (data.eta) drawSafeText(page, fonts, String(data.eta), 482, 467.5, 7.2, false, inkColor, 'left', 80);
  const containers = String(data.containerNo || '')
    .split(/[,;|/]+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .join(', ');
  if (containers) {
    drawSafeText(page, fonts, containers, 24, 441.5, 7.2, false, inkColor, 'left', 520);
  }
  const rule = rgb(0.15, 0.15, 0.18);
  for (const y of [426.2, 412.4, 396.2]) {
    page.drawLine({ start: { x: 20, y }, end: { x: 576, y }, thickness: 0.5, color: rule });
  }
  for (const x of [20, 150, 180, 210, 248, 286, 330, 368, 408, 444, 484, 520, 576]) {
    page.drawLine({ start: { x, y: 396.2 }, end: { x, y: 426.2 }, thickness: 0.45, color: rule });
  }
  const headers: Array<[string, number, number]> = [
    ['Charge Details', 24, 120],
    ['SAC', 156, 22],
    ['Cur.', 186, 22],
    ['Rate/Unit', 214, 32],
    ['Qty', 252, 18],
    ['Cur Amount', 288, 40],
    ['Ex.Rate', 332, 34],
    ['Amount', 372, 32],
    ['SGST%', 408, 28],
    ['SGST', 444, 28],
    ['CGST %', 478, 30],
    ['CGST', 510, 22],
    ['Total Amt', 534, 40],
  ];
  for (const [label, x, maxW] of headers) {
    drawSafeText(page, fonts, label, x, 416.8, 6.0, true, inkColor, 'left', maxW);
  }
  if (live) {
    drawSafeText(page, fonts, `(${live})`, 548, 409.4, 5.6, false, inkColor, 'left', 36);
  }
  const line = (data.lines || [])[0];
  if (!line) return;
  drawSafeText(page, fonts, String(line.description || ''), 24, 400.4, 7.2, false, inkColor, 'left', 122);
  const cur = String(line.currency || live || '').trim();
  if (cur) drawSafeText(page, fonts, cur, 186, 400.4, 7.2, false, inkColor, 'left', 22);
  if (line.qty) drawSafeText(page, fonts, String(line.qty), 252, 400.4, 7.2, false, inkColor, 'left', 18);
  if (line.amount) {
    drawSafeText(page, fonts, String(line.amount), 288, 400.4, 7.0, false, inkColor, 'left', 40);
    drawSafeText(page, fonts, String(line.amount), 372, 400.4, 7.0, false, inkColor, 'left', 32);
    drawSafeText(page, fonts, String(line.amount), 518, 398.6, 7.0, false, inkColor, 'right', 54);
  }
  const rate = invoiceChargeUnitRate(line);
  if (rate) drawSafeText(page, fonts, rate, 214, 400.4, 6.6, false, inkColor, 'left', 32);
  drawSafeText(page, fonts, invoiceChargeExchangeRate(line, data), 332, 400.4, 6.4, false, inkColor, 'left', 32);
}

function finishInvoiceFormat20Face(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  if (!/^INVOICE_REPORT_FORMAT_20_/i.test(face.code)) return;
  const inkColor = rgb(0.05, 0.05, 0.08);
  const live = String(data.currencyCode || data.currency || '').trim().toUpperCase();
  const white = rgb(1, 1, 1);
  page.drawRectangle({ x: 400, y: 568, width: 170, height: 14, color: white });
  page.drawRectangle({ x: 400, y: 548, width: 170, height: 14, color: white });
  page.drawRectangle({ x: 16, y: 488, width: 562, height: 42, color: white });
  page.drawRectangle({ x: 16, y: 448, width: 562, height: 28, color: white });
  const containers = String(data.containerNo || '')
    .split(/[,;|/]+/)
    .map((part) => part.trim())
    .filter(Boolean);
  containers.forEach((ctn, index) => {
    drawSafeText(page, fonts, ctn, 22.6, 519.5 - index * 9, 7.2, false, inkColor, 'left', 60);
  });
  if (data.commodity) {
    drawSafeText(page, fonts, String(data.commodity), 203.4, 519.5, 7.2, false, inkColor, 'left', 140);
  }
  if (data.pieces) {
    drawSafeText(page, fonts, String(data.pieces), 356.5, 519.5, 7.2, false, inkColor, 'left', 48);
  }
  if (data.grossWeight) {
    drawSafeText(page, fonts, String(data.grossWeight), 416.1, 519.5, 7.2, false, inkColor, 'left', 52);
  }
  if (data.measurement) {
    drawSafeText(page, fonts, String(data.measurement), 476.6, 519.5, 7.2, false, inkColor, 'left', 36);
  }
  const line = (data.lines || [])[0];
  if (line) {
    drawSafeText(page, fonts, String(line.description || ''), 17.7, 458.4, 7.2, false, inkColor, 'left', 110);
    if (line.qty) drawSafeText(page, fonts, String(line.qty), 137.8, 458.4, 7.2, false, inkColor, 'left', 16);
    const rate = invoiceChargeUnitRate(line);
    if (rate) drawSafeText(page, fonts, rate, 160, 458.4, 6.6, false, inkColor, 'left', 36);
    const cur = String(line.currency || live).trim();
    if (cur) drawSafeText(page, fonts, cur, 199.9, 458.4, 7.0, false, inkColor, 'left', 28);
    drawSafeText(page, fonts, invoiceChargeExchangeRate(line, data), 239.8, 458.4, 6.4, false, inkColor, 'left', 36);
    if (line.amount) {
      drawSafeText(page, fonts, String(line.amount), 275, 458.4, 6.8, false, inkColor, 'left', 36);
      drawSafeText(page, fonts, String(line.amount), 528, 458.4, 7.0, false, inkColor, 'right', 42);
    }
  }
  page.drawRectangle({ x: 430, y: 376, width: 148, height: 28, color: white });
  page.drawRectangle({ x: 468, y: 386, width: 110, height: 14, color: rgb(177 / 255, 224 / 255, 1) });
  drawSafeText(page, fonts, 'Tax', 472.8, 389.6, 7.2, true, inkColor, 'left', 28);
  drawSafeText(page, fonts, live ? `Amount (${live})` : 'Amount', 512, 389.6, 7.0, true, inkColor, 'left', 62);
  if (live) {
    page.drawRectangle({ x: 530, y: 462, width: 48, height: 12, color: white });
    drawSafeText(page, fonts, `(${live})`, 538, 469.2, 6.4, true, inkColor, 'left', 36);
  }
  // Later white wipes left only the year digits of ETD / ETA.
  page.drawRectangle({ x: 412, y: 618, width: 160, height: 24, color: white });
  if (data.etd) drawSafeText(page, fonts, String(data.etd), 415.2, 626.4, 7.2, false, inkColor, 'left', 90);
  if (data.eta) drawSafeText(page, fonts, String(data.eta), 415.2, 616.2, 7.2, false, inkColor, 'left', 90);
  page.drawRectangle({ x: 16, y: 468, width: 562, height: 32, color: rgb(177 / 255, 224 / 255, 1) });
  const headers20: Array<[string, number, number]> = [
    ['Charges', 22, 70],
    ['SAC', 112, 28],
    ['Qty', 138, 18],
    ['Amount/Qty', 158, 42],
    ['Currency', 200, 36],
    ['Ex.Rate', 236, 34],
    ['FCY Amount', 272, 42],
    ['Taxable', 312, 36],
    ['Non Taxable', 348, 42],
    ['SGST %', 392, 28],
    ['SGST', 422, 26],
    ['CGST %', 450, 28],
    ['CGST', 480, 26],
    ['I/UGST %', 506, 28],
    ['Total', 548, 28],
  ];
  for (const [label, x, maxW] of headers20) {
    drawSafeText(page, fonts, label, x, 484.5, 5.6, true, inkColor, 'left', maxW);
  }
  if (live) {
    drawSafeText(page, fonts, `(${live})`, 548, 476.2, 5.6, true, inkColor, 'left', 28);
  }
  const grid = rgb(0.15, 0.15, 0.18);
  page.drawLine({ start: { x: 16, y: 498 }, end: { x: 578, y: 498 }, thickness: 0.45, color: grid });
  page.drawLine({ start: { x: 16, y: 470 }, end: { x: 578, y: 470 }, thickness: 0.45, color: grid });
  page.drawLine({ start: { x: 16, y: 448 }, end: { x: 578, y: 448 }, thickness: 0.45, color: grid });
}

function finishInvoiceFormat10Narration(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  if (!/^INVOICE_REPORT_FORMAT_10_/i.test(face.code)) return;
  const label = face.pages[0]?.texts.find((run) => /^Narration\b/i.test(String(run[0] || '').trim()));
  const y = label?.[2] || 538.4;
  page.drawRectangle({ x: 300, y: y - 16, width: 276, height: 28, color: rgb(1, 1, 1) });
  drawSafeText(page, fonts, 'Narration', label?.[1] || 304, y, 7.4, false, rgb(0.05, 0.05, 0.08), 'left', 62);
  drawSafeText(page, fonts, ':', 378, y, 7.4, false, rgb(0.05, 0.05, 0.08), 'left', 10);
  const narr = [
    data.mblNo || data.mawbNo ? String(data.mblNo || data.mawbNo) : '',
    data.hblNo || data.hawbNo ? String(data.hblNo || data.hawbNo) : '',
    data.jobNumber ? String(data.jobNumber) : '',
  ].filter(Boolean);
  narr.slice(0, 2).forEach((line, index) => {
    drawSafeText(page, fonts, line, 396, y - index * 9, 7.2, false, rgb(0.05, 0.05, 0.08), 'left', 176);
  });
}

function finishInvoiceFormat12Preprinted(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  if (!/^INVOICE_REPORT_FORMAT_12_/i.test(face.code)) return;
  const inkColor = rgb(0.05, 0.05, 0.08);
  const white = rgb(1, 1, 1);
  page.drawRectangle({ x: 94, y: 612, width: 70, height: 12, color: white });
  page.drawRectangle({ x: 18, y: 552, width: 270, height: 58, color: white });
  page.drawRectangle({ x: 248, y: 40, width: 170, height: 40, color: white });
  const printed = String(data.printedDate || '').trim();
  if (printed) {
    drawSafeText(page, fonts, 'Print Date :', 265, 64.2, 7, false, inkColor, 'left', 58);
    drawSafeText(page, fonts, printed, 324, 64.2, 6.6, false, inkColor, 'left', 80);
  }
  const rows: Array<[string, number, string]> = [
    ['MBL No.', 600.1, String(data.mblNo || data.mawbNo || '')],
    ['ETD', 586.9, String(data.etd || '')],
    ['ETA', 573.9, String(data.eta || '')],
    ['HBL No.', 560.9, String(data.hblNo || data.hawbNo || '')],
  ];
  for (const [label, y, value] of rows) {
    drawSafeText(page, fonts, label, 22, y, 7.4, false, inkColor, 'left', 68);
    drawSafeText(page, fonts, ':', 91.8, y, 7.4, false, inkColor, 'left', 8);
    if (value) drawSafeText(page, fonts, value, 98.5, y, 7.2, false, inkColor, 'left', 180);
  }
}

function finishInvoiceFormat16ChargeRow(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  if (!/^INVOICE_REPORT_FORMAT_16_/i.test(face.code)) return;
  const facePage = face.pages[0];
  if (!facePage) return;
  const headerY = 505.6;
  const rowY = 491.8;
  const line = (data.lines || [])[0];
  page.drawRectangle({ x: 18, y: 476, width: 560, height: 26, color: rgb(1, 1, 1) });
  page.drawRectangle({ x: 18, y: 532, width: 560, height: 12, color: rgb(1, 1, 1) });
  const inkColor = rgb(0.05, 0.05, 0.08);
  const pcs = String(data.pieces || '').trim();
  const weight = String(data.grossWeight || '').trim();
  const volume = String(data.measurement || '').trim();
  drawSafeText(page, fonts, 'Total No. of Pcs :', 24, 537.2, 7.2, false, inkColor, 'left', 80);
  if (pcs) drawSafeText(page, fonts, pcs, 108, 537.2, 7.2, false, inkColor, 'left', 28);
  drawSafeText(page, fonts, ', G.Weight :', 138, 537.2, 7.2, false, inkColor, 'left', 58);
  if (weight) drawSafeText(page, fonts, weight, 198, 537.2, 7.2, false, inkColor, 'left', 36);
  drawSafeText(page, fonts, ', Volume :', 236, 537.2, 7.2, false, inkColor, 'left', 52);
  if (volume) drawSafeText(page, fonts, volume, 290, 537.2, 7.2, false, inkColor, 'left', 36);
  drawSafeText(page, fonts, ', V.Weight :', 328, 537.2, 7.2, false, inkColor, 'left', 58);
  if (!line) return;
  drawSafeText(page, fonts, String(line.description || ''), 22, rowY, 7.2, false, inkColor, 'left', 170);
  if (line.qty) drawSafeText(page, fonts, String(line.qty), 211.4, rowY, 7.2, false, inkColor, 'left', 18);
  const cur = String(line.currency || data.currencyCode || data.currency || '').trim();
  if (cur) drawSafeText(page, fonts, cur, 230.8, rowY, 7.2, false, inkColor, 'left', 24);
  drawSafeText(page, fonts, invoiceChargeExchangeRate(line, data), 257.8, rowY, 6.6, false, inkColor, 'left', 40);
  const rate = invoiceChargeUnitRate(line);
  if (rate) drawSafeText(page, fonts, rate, 300, rowY, 6.8, false, inkColor, 'left', 42);
  if (line.amount) {
    drawSafeText(page, fonts, String(line.amount), 386, rowY, 7, false, inkColor, 'left', 52);
    drawSafeText(page, fonts, String(line.amount), 530, rowY, 7, false, inkColor, 'right', 46);
  }
  void headerY;
}

function invoiceRepairWrap(fonts: FaceFonts, text: string, size: number, maxW: number): string[] {
  const lines: string[] = [];
  let cur = '';
  for (const word of String(text || '').split(/\s+/).filter(Boolean)) {
    const next = cur ? `${cur} ${word}` : word;
    if (!cur || fonts.latin.widthOfTextAtSize(next, size) <= maxW) cur = next;
    else {
      lines.push(cur);
      cur = word;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function invoicePinPdfY(page: PDFPage, pymupdfY1: number): number {
  return page.getHeight() - pymupdfY1;
}

function invoiceBankLeftLines(
  fonts: FaceFonts,
  data: OfficialFaceData,
  size: number,
  maxW: number,
): string[] {
  const company = String(data.companyName || '').trim();
  const phrases = String(data.companyAddress || '')
    .split(/[,\n]/)
    .map((part) => part.trim())
    .filter(Boolean);
  const packed: string[] = [];
  let line = '';
  for (const phrase of phrases) {
    const next = line ? `${line}, ${phrase}` : phrase;
    if (line && fonts.latin.widthOfTextAtSize(next, size) > maxW) {
      packed.push(line);
      line = phrase;
    } else {
      line = next;
    }
  }
  if (line) packed.push(line);
  return [company, ...packed].filter(Boolean).slice(0, 4);
}

/**
 * Last live pass: keep wire-bank labels clear of the org address, and restore
 * pin labels/values that earlier wipes clipped. Empty bank and tax stay empty.
 */
function finishInvoiceLiveFaceCloser(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  if (!data.entityBound || invoiceFaceIsRotated(face)) return;
  const facePage = face.pages[0];
  if (!facePage) return;
  const ink = rgb(0.05, 0.05, 0.08);
  const white = rgb(1, 1, 1);
  const live = String(data.currencyCode || data.currency || '').trim().toUpperCase();
  const shift = invoiceFooterShiftAmount(page, 'y');
  const total = invoiceLiveChargeTotal(data);
  const words = total ? invoiceAmountInWords(total, live) : '';

  const heading = facePage.texts.find((run) =>
    /^ELECTRONIC\s*&\s*WIRE TRANSFER INFORMATION$/i.test(String(run[0] || '').trim()),
  );
  const account = facePage.texts.find((run) => /^ACCOUNT$/i.test(String(run[0] || '').trim()));
  const swift = facePage.texts.find((run) => /^SWIFT ID$/i.test(String(run[0] || '').trim()));
  const wire = facePage.texts.find((run) => /^WIRE TRANSFER ROUTING$/i.test(String(run[0] || '').trim()));
  const ach = facePage.texts.find((run) => /^ACH\/DOMESTIC/i.test(String(run[0] || '').trim()));
  if (
    heading &&
    account &&
    !/^INVOICE_REPORT_FORMAT_12_/i.test(face.code) &&
    !/^INVOICE_REPORT_FORMAT_(1|5|6|13|14|15|17|18|19|20)_/i.test(face.code)
  ) {
    const hy = (heading[2] || 0) - shift;
    const accountY = (account[2] || hy - 8) - shift;
    const swiftY = (swift?.[2] || accountY - 8) - shift;
    const wireY = (wire?.[2] || swiftY - 8) - shift;
    const achY = (ach?.[2] || wireY - 8) - shift;
    const leftX = heading[1] || 22;
    const labelX = Math.min(account[1] || 185, swift?.[1] || 185, wire?.[1] || 185, ach?.[1] || 185);
    const addrW = Math.max(96, labelX - leftX - 8);
    page.drawRectangle({
      x: leftX - 2,
      y: achY - 3,
      width: Math.min(page.getWidth() - leftX - 14, labelX + 150),
      height: hy - achY + 14,
      color: white,
    });
    drawSafeText(page, fonts, 'ELECTRONIC & WIRE TRANSFER INFORMATION', leftX, hy, 8, true, ink, 'left', 280);
    invoiceBankLeftLines(fonts, data, 7, addrW).forEach((line, index) => {
      const y = [accountY, swiftY, wireY, achY][index] ?? achY - index * 8;
      drawSafeText(page, fonts, line, leftX, y, index === 0 ? 7.4 : 7, index === 0, ink, 'left', addrW);
    });
    const labels: Array<[string, number, number]> = [
      ['ACCOUNT', account[1] || labelX, accountY],
      ['SWIFT ID', swift?.[1] || labelX, swiftY],
      ['WIRE TRANSFER ROUTING', wire?.[1] || labelX, wireY],
      ['ACH/DOMESTIC/ABA ROUTING', ach?.[1] || labelX, achY],
    ];
    for (const [label, x, y] of labels) {
      drawSafeText(page, fonts, label, x, y, 7, false, ink, 'left', 128);
    }
  }

  if (/^INVOICE_REPORT_FORMAT_12_/i.test(face.code)) {
    const wordsY = invoicePinPdfY(page, 621.2);
    const termsY = invoicePinPdfY(page, 642.5);
    const headY = invoicePinPdfY(page, 667.6);
    const wipeTop = invoicePinPdfY(page, 624.2);
    page.drawRectangle({
      x: 16,
      y: headY - 6,
      width: 580,
      height: wipeTop - (headY - 6),
      color: white,
    });
    if (words) drawSafeText(page, fonts, words, 123, wordsY, 8, false, ink, 'left', 280);
    drawSafeText(page, fonts, 'Total :', 416, wordsY, 8, true, ink, 'left', 48);
    if (total) drawSafeText(page, fonts, total, 500, wordsY, 8, true, ink, 'right', 80);
    drawSafeText(page, fonts, 'Terms and conditions', 20, termsY, 10, true, ink, 'left', 180);
    drawSafeText(page, fonts, 'ELECTRONIC & WIRE TRANSFER INFORMATION', 20, headY, 10, true, ink, 'left', 280);
    const rule12 = rgb(0.05, 0.05, 0.08);
    page.drawLine({
      start: { x: 20, y: invoicePinPdfY(page, 599) },
      end: { x: 595, y: invoicePinPdfY(page, 599) },
      thickness: 0.8,
      color: rule12,
    });
    page.drawLine({
      start: { x: 20, y: invoicePinPdfY(page, 629) },
      end: { x: 595, y: invoicePinPdfY(page, 629) },
      thickness: 0.8,
      color: rule12,
    });
    const accountY = invoicePinPdfY(page, 680.2);
    const swiftY = invoicePinPdfY(page, 692.8);
    const wireY = invoicePinPdfY(page, 705.3);
    const achY = invoicePinPdfY(page, 717.9);
    page.drawRectangle({ x: 16, y: achY - 3, width: 340, height: accountY - achY + 14, color: white });
    const bankLines = invoiceBankLeftLines(fonts, data, 7.2, 152);
    bankLines.forEach((line, index) => {
      const y = [accountY, swiftY, wireY, achY][index] ?? achY;
      const width = index === 0 ? 192 : 152;
      drawSafeText(page, fonts, line, 20, y, index === 0 ? 8 : 7.2, index === 0, ink, 'left', width);
    });
    drawSafeText(page, fonts, 'ACCOUNT', 220, accountY, 8, false, ink, 'left', 70);
    drawSafeText(page, fonts, 'SWIFT ID', 180, swiftY, 8, false, ink, 'left', 80);
    drawSafeText(page, fonts, 'WIRE TRANSFER ROUTING', 180, wireY, 8, false, ink, 'left', 140);
    drawSafeText(page, fonts, 'ACH/DOMESTIC/ABA ROUTING', 180, achY, 8, false, ink, 'left', 150);
  }

  if (/^INVOICE_REPORT_FORMAT_16_/i.test(face.code)) {
    const hblY = invoicePinPdfY(page, 224.8) - invoiceMetaShiftAt(page, invoicePinPdfY(page, 224.8));
    const vslY = invoicePinPdfY(page, 263.8) - invoiceMetaShiftAt(page, invoicePinPdfY(page, 263.8));
    page.drawRectangle({ x: 300, y: hblY - 2, width: 270, height: 12, color: white });
    page.drawRectangle({ x: 300, y: vslY - 2, width: 270, height: 12, color: white });
    drawSafeText(page, fonts, 'HBL No.', 304, hblY, 7.2, false, ink, 'left', 52);
    drawSafeText(page, fonts, ':', 384, hblY, 7.2, false, ink, 'left', 8);
    if (data.hblNo || data.hawbNo) {
      drawSafeText(page, fonts, String(data.hblNo || data.hawbNo), 394, hblY, 7.2, false, ink, 'left', 170);
    }
    drawSafeText(page, fonts, 'Vsl / Voyage', 304, vslY, 7.2, false, ink, 'left', 70);
    drawSafeText(page, fonts, ':', 384, vslY, 7.2, false, ink, 'left', 8);
    if (data.vesselFlight) {
      drawSafeText(page, fonts, String(data.vesselFlight), 394, vslY, 7.2, false, ink, 'left', 170);
    }
    const shipper = (data.shipperLines || []).filter(Boolean).join(', ');
    const consignee16 = (data.consigneeLines || []).filter(Boolean).join(', ');
    const shipY = invoicePinPdfY(page, 250.8);
    const consY16 = invoicePinPdfY(page, 263.8);
    const etdY16 = invoicePinPdfY(page, 276.8);
    page.drawRectangle({ x: 96, y: etdY16 + 9, width: 200, height: shipY - etdY16 + 4, color: white });
    if (shipper) {
      drawSafeText(page, fonts, shipper, 99, shipY, 5.8, false, ink, 'left', 196);
    }
    if (consignee16) {
      const consLines = invoiceRepairWrap(fonts, consignee16, 5.3, 196).slice(0, 2);
      consLines.forEach((line, index) => {
        const y = consY16 + (consLines.length - 1 - index) * 5.5;
        drawSafeText(page, fonts, line, 99, y, 5.3, false, ink, 'left', 196);
      });
    }
    page.drawRectangle({ x: 20, y: etdY16 - 2, width: 200, height: 11, color: white });
    drawSafeText(page, fonts, 'ETD', 24, etdY16, 7.2, false, ink, 'left', 40);
    drawSafeText(page, fonts, ':', 94, etdY16, 7.2, false, ink, 'left', 8);
    if (data.etd) drawSafeText(page, fonts, String(data.etd), 99, etdY16, 7.2, false, ink, 'left', 120);
    const rule = rgb(0.15, 0.15, 0.18);
    const headTop = invoicePinPdfY(page, 328);
    const headBot = invoicePinPdfY(page, 341);
    const rowBot = invoicePinPdfY(page, 354.2);
    page.drawRectangle({ x: 20, y: rowBot, width: 555, height: headTop - rowBot, color: white });
    const cols = [20, 187, 227, 249, 289, 346, 376, 437, 495, 575];
    for (const x of cols) {
      page.drawLine({ start: { x, y: rowBot }, end: { x, y: headTop }, thickness: 0.45, color: rule });
    }
    page.drawLine({ start: { x: 20, y: headTop }, end: { x: 575, y: headTop }, thickness: 0.5, color: rule });
    page.drawLine({ start: { x: 20, y: headBot }, end: { x: 575, y: headBot }, thickness: 0.45, color: rule });
    page.drawLine({ start: { x: 20, y: rowBot }, end: { x: 575, y: rowBot }, thickness: 0.45, color: rule });
    const headY = invoicePinPdfY(page, 340.2);
    const headers: Array<[string, number, number]> = [
      ['Charge', 24, 150],
      ['Qty', 198, 24],
      ['Cur.', 230, 18],
      ['Ex.Rate', 252, 34],
      ['Amount / Qty', 292, 50],
      ['Tax %', 350, 24],
      ['FCY Amount', 380, 52],
      ['VAT', 457, 28],
      [live ? `Amount (${live})` : 'Amount', 500, 70],
    ];
    for (const [label, x, w] of headers) {
      drawSafeText(page, fonts, label, x, headY, 6.4, true, ink, 'left', w);
    }
    const charge = (data.lines || [])[0];
    const rowY = invoicePinPdfY(page, 352.5);
    if (charge) {
      drawSafeText(page, fonts, String(charge.description || ''), 24, rowY, 7, false, ink, 'left', 158);
      if (charge.qty) drawSafeText(page, fonts, String(charge.qty), 198, rowY, 7, false, ink, 'left', 24);
      const cur = String(charge.currency || live || '').trim();
      if (cur) drawSafeText(page, fonts, cur, 230, rowY, 7, false, ink, 'left', 16);
      drawSafeText(page, fonts, invoiceChargeExchangeRate(charge, data), 252, rowY, 6.2, false, ink, 'left', 34);
      const rate = invoiceChargeUnitRate(charge);
      if (rate) drawSafeText(page, fonts, rate, 292, rowY, 6.4, false, ink, 'right', 50);
      const fcy = invoiceChargeFcyAmount(charge, data);
      if (fcy) drawSafeText(page, fonts, fcy, 380, rowY, 6.6, false, ink, 'right', 52);
      if (charge.amount) drawSafeText(page, fonts, String(charge.amount), 500, rowY, 7, false, ink, 'right', 70);
    }
    const subY = invoicePinPdfY(page, 408.2);
    page.drawRectangle({ x: 430, y: subY - 3, width: 146, height: 28, color: white });
    drawSafeText(page, fonts, 'Sub Total :', 448, subY, 7.2, false, ink, 'left', 70);
    if (total) drawSafeText(page, fonts, total, 500, subY, 7.2, false, ink, 'right', 70);
    page.drawLine({ start: { x: 450, y: subY - 4 }, end: { x: 572, y: subY - 4 }, thickness: 0.4, color: rule });
    const wordsY = invoicePinPdfY(page, 440.7);
    page.drawRectangle({ x: 400, y: wordsY - 3, width: 176, height: 14, color: white });
    drawSafeText(page, fonts, 'Total :', 421, wordsY, 8, true, ink, 'left', 42);
    if (live) drawSafeText(page, fonts, live, 468, wordsY, 8, true, ink, 'left', 28);
    if (total) drawSafeText(page, fonts, total, 500, wordsY, 8, true, ink, 'right', 72);
    const achY = invoicePinPdfY(page, 503.5);
    const termsTop = invoicePinPdfY(page, 505.2);
    const termsBot = invoicePinPdfY(page, 572);
    page.drawRectangle({ x: 20, y: termsBot, width: 556, height: termsTop - termsBot, color: white });
    const terms16 = [
      'Payment shall be made for full amount on or prior to due date, free of charges, without any deductions',
      'All bank charges are for the account of the paying remitter',
      'Telex Released issued in USA: Please note that a local service charge of $50 applies, in addition to any carrier fees for telex release.',
      'Payment before Delivery of Bill of Lading (Export) or containers (Import)',
      'Please use Invoice Number or BL number for reference during payment',
    ];
    let termY = invoicePinPdfY(page, 526.7);
    for (const term of terms16) {
      for (const line of invoiceRepairWrap(fonts, term, 6.6, 540)) {
        drawSafeText(page, fonts, line, 25, termY, 6.6, false, ink, 'left', 540);
        termY -= 8;
      }
    }
  }

  if (/^INVOICE_REPORT_FORMAT_13_/i.test(face.code)) {
    const metaY = invoicePinPdfY(page, 179.4);
    const jobY = invoicePinPdfY(page, 189.6);
    page.drawRectangle({ x: 126, y: metaY - 2, width: 188, height: 11, color: white });
    page.drawRectangle({ x: 314, y: metaY - 2, width: 150, height: 11, color: white });
    page.drawRectangle({ x: 126, y: jobY - 2, width: 180, height: 11, color: white });
    drawSafeText(page, fonts, 'CUSTOMS ENTRY NO. :', 319.4, metaY, 7.2, false, ink, 'left', 120);
    const awb = [data.hblNo || data.hawbNo, data.containerNo].filter(Boolean).join(' / ');
    if (awb) {
      invoiceRepairWrap(fonts, awb, 6.6, 186).slice(0, 1).forEach((line) => {
        drawSafeText(page, fonts, line, 127.4, metaY, 6.6, false, ink, 'left', 186);
      });
    }
    if (data.jobNumber) {
      drawSafeText(page, fonts, String(data.jobNumber), 127.4, jobY, 7.2, false, ink, 'left', 180);
    }
    const legalY = invoicePinPdfY(page, 343.3);
    page.drawRectangle({ x: 16, y: legalY - 22, width: 562, height: 36, color: white });
    const legal = [
      'If you are the importer of record, payment to the broker will not relieve you of liability for customs charges (duties, taxes, or other debts owed CBP) in the',
      'event the charges are not paid by the broker. Therefore, if you pay by check, customs charges may be paid with a separate check payable to the -U.S.',
      'Customs and Border Protection- which will be delivered to CBP by the broker.',
    ];
    legal.forEach((line, index) => {
      drawSafeText(page, fonts, line, 30, legalY - index * 9, 6.2, false, ink, 'left', 540);
    });
    const chipY = invoicePinPdfY(page, 447.7);
    const printed = String(data.printedDate || defaultPrintedDate()).trim();
    const printedBy = String(data.printedBy || data.companyEmail || '').trim();
    page.drawRectangle({ x: 56, y: chipY - 2, width: 160, height: 10, color: rgb(15 / 255, 77 / 255, 150 / 255) });
    page.drawRectangle({ x: 230, y: chipY - 2, width: 180, height: 10, color: rgb(247 / 255, 162 / 255, 28 / 255) });
    drawSafeText(page, fonts, 'Printed By :', 60, chipY, 6.2, false, white, 'left', 52);
    if (printedBy) drawSafeText(page, fonts, printedBy, 112, chipY, 5.8, false, white, 'left', 100);
    drawSafeText(page, fonts, 'Printed Date :', 236, chipY, 6.2, false, white, 'left', 62);
    if (printed) drawSafeText(page, fonts, printed, 300, chipY, 5.8, false, white, 'left', 100);
    page.drawRectangle({ x: 14, y: 8, width: 566, height: 36, color: white });
    drawSafeText(page, fonts, '1/1', 554, 16.2, 7, false, ink, 'left', 22);
    const createdY = invoicePinPdfY(page, 415.7);
    page.drawRectangle({ x: 70, y: createdY - 2, width: 200, height: 11, color: white });
    if (printedBy) drawSafeText(page, fonts, printedBy, 72, createdY, 6.6, false, ink, 'left', 190);
  }

  if (/^INVOICE_REPORT_FORMAT_21_/i.test(face.code)) {
    const consY = invoicePinPdfY(page, 174.9);
    const jobY = invoicePinPdfY(page, 185.1);
    const mblY21 = invoicePinPdfY(page, 195.2);
    const consignee = (data.consigneeLines || []).filter(Boolean).join(', ');
    page.drawRectangle({ x: 122, y: jobY - 8, width: 252, height: consY - jobY + 16, color: white });
    page.drawRectangle({ x: 70, y: jobY - 2, width: 500, height: 11, color: white });
    drawSafeText(page, fonts, 'Job No :', 96, jobY, 7.2, true, ink, 'left', 42);
    if (data.jobNumber) drawSafeText(page, fonts, String(data.jobNumber), 128, jobY, 7, false, ink, 'left', 210);
    drawSafeText(page, fonts, 'Shipment No :', 340, jobY, 7.2, true, ink, 'left', 68);
    if (data.shipmentNumber || data.jobNumber) {
      drawSafeText(page, fonts, String(data.shipmentNumber || data.jobNumber), 410, jobY, 7, false, ink, 'left', 160);
    }
    if (consignee) {
      drawSafeText(page, fonts, consignee, 124, consY, 6.4, false, ink, 'left', 252);
    }
    page.drawRectangle({ x: 124, y: mblY21 - 2, width: 180, height: 11, color: white });
    if (data.mblNo || data.mawbNo) {
      drawSafeText(page, fonts, String(data.mblNo || data.mawbNo), 128, mblY21, 7, false, ink, 'left', 170);
    }
    const headTop21 = invoicePinPdfY(page, 308.4);
    const headBot21 = invoicePinPdfY(page, 328.4);
    page.drawRectangle({
      x: 506,
      y: headBot21,
      width: 72,
      height: headTop21 - headBot21,
      color: rgb(15 / 255, 77 / 255, 150 / 255),
    });
    drawSafeText(page, fonts, 'Amount', 513.2, invoicePinPdfY(page, 319), 7.2, true, white, 'left', 28);
    drawSafeText(page, fonts, '/ Qty', 518.4, invoicePinPdfY(page, 328.1), 7.2, true, white, 'left', 24);
    drawSafeText(page, fonts, 'Amount', 547.1, invoicePinPdfY(page, 319), 7.2, true, white, 'left', 28);
    if (live) drawSafeText(page, fonts, `(${live})`, 549.9, invoicePinPdfY(page, 328.1), 7.2, true, white, 'left', 26);
  }

  if (/^INVOICE_REPORT_FORMAT_19_/i.test(face.code)) {
    const messrsY = invoicePinPdfY(page, 117.8);
    const attnY = invoicePinPdfY(page, 130.2);
    page.drawRectangle({ x: 16, y: attnY - 2, width: 142, height: messrsY - attnY + 14, color: white });
    drawSafeText(page, fonts, 'Kính Gủi (messrs)', 18.3, messrsY, 7.4, false, ink, 'left', 130);
    drawSafeText(page, fonts, ':', 157.4, messrsY, 7.4, false, ink, 'left', 8);
    drawSafeText(page, fonts, 'Người Liên Hệ/attn', 18.3, attnY, 7.4, false, ink, 'left', 136);
    drawSafeText(page, fonts, ':', 157.4, attnY, 7.4, false, ink, 'left', 8);
    const party = (data.billToLines || data.consigneeLines || []).filter(Boolean)[0] || '';
    page.drawRectangle({ x: 150, y: messrsY - 3, width: 300, height: 14, color: white });
    page.drawRectangle({ x: 150, y: attnY - 3, width: 240, height: 14, color: white });
    drawSafeText(page, fonts, ':', 157.4, messrsY, 7.4, false, ink, 'left', 8);
    drawSafeText(page, fonts, ':', 157.4, attnY, 7.4, false, ink, 'left', 8);
    if (party) drawSafeText(page, fonts, party, 168, messrsY, 7.2, false, ink, 'left', 250);
    const headTop = invoicePinPdfY(page, 196);
    const headBot = invoicePinPdfY(page, 212);
    page.drawRectangle({
      x: 16,
      y: headBot,
      width: 562,
      height: headTop - headBot,
      color: rgb(189 / 255, 215 / 255, 238 / 255),
    });
    const headY = invoicePinPdfY(page, 209.9);
    const heads: Array<[string, number, number]> = [
      ['NO', 20.6, 18],
      ['DESCRIPTION', 102.6, 80],
      ['QTY', 227.2, 24],
      ['UNIT', 288.6, 28],
      ['CUR', 352.6, 22],
      ['PRICE', 384.4, 28],
      ['TAX', 425.9, 22],
      ['TOTAL(USD)', 457.2, 50],
      ['TOTAL(VND)', 521.6, 50],
    ];
    for (const [label, x, w] of heads) {
      drawSafeText(page, fonts, label, x, headY, 6.6, true, ink, 'left', w);
    }
    const charge = (data.lines || [])[0];
    const rowY = invoicePinPdfY(page, 224.1);
    if (charge) {
      page.drawRectangle({ x: 18, y: rowY - 2, width: 556, height: 12, color: white });
      drawSafeText(page, fonts, '1', 22, rowY, 7, false, ink, 'left', 14);
      drawSafeText(page, fonts, String(charge.description || ''), 48, rowY, 7, false, ink, 'left', 160);
      if (charge.qty) drawSafeText(page, fonts, String(charge.qty), 227, rowY, 7, false, ink, 'left', 20);
      const cur = String(charge.currency || live || '').trim();
      if (cur) drawSafeText(page, fonts, cur, 352, rowY, 7, false, ink, 'left', 24);
      const rate = invoiceChargeUnitRate(charge);
      if (rate) drawSafeText(page, fonts, rate, 372, rowY, 6.4, false, ink, 'right', 36);
      if (charge.amount && cur === 'USD') {
        drawSafeText(page, fonts, String(charge.amount), 457, rowY, 6.6, false, ink, 'right', 46);
      }
      if (charge.amount && cur === 'VND') {
        drawSafeText(page, fonts, String(charge.amount), 521, rowY, 6.6, false, ink, 'right', 48);
      }
    }
  }

  if (/^INVOICE_REPORT_FORMAT_4_/i.test(face.code) && (data.mblNo || data.mawbNo)) {
    const mbl = facePage.texts.find((run) => /^MBL/i.test(String(run[0] || '').trim()));
    const mblY = (mbl?.[2] || invoicePinPdfY(page, 210)) - invoiceMetaShiftAt(page, mbl?.[2] || 0);
    page.drawRectangle({ x: 96, y: mblY - 2, width: 180, height: 12, color: white });
    drawSafeText(page, fonts, String(data.mblNo || data.mawbNo), 99, mblY, 7.2, false, ink, 'left', 170);
  }

  if (/^INVOICE_REPORT_FORMAT_8_/i.test(face.code)) {
    const vatY8 = invoicePinPdfY(page, 201.5);
    page.drawRectangle({ x: 18, y: vatY8 - 2, width: 92, height: 12, color: white });
    drawSafeText(page, fonts, 'Customer VAT No.', 21, vatY8, 8, false, ink, 'left', 78);
    const invY = invoicePinPdfY(page, 215.5);
    page.drawRectangle({ x: 66, y: invY - 2, width: 220, height: 12, color: white });
    if (data.invoiceNumber || data.jobNumber) {
      drawSafeText(page, fonts, String(data.invoiceNumber || data.jobNumber), 69, invY, 7.2, false, ink, 'left', 180);
    }
    const jobY8 = invoicePinPdfY(page, 253.3);
    page.drawRectangle({ x: 382, y: jobY8 - 2, width: 190, height: 12, color: white });
    if (data.jobNumber) {
      drawSafeText(page, fonts, String(data.jobNumber), 384, jobY8, 7.2, false, ink, 'left', 180);
    }
    const jobDateLabel = facePage.texts.find((run) => /^Job Date$/i.test(String(run[0] || '').trim()));
    const masterLabel = facePage.texts.find((run) => /^Master Number$/i.test(String(run[0] || '').trim()));
    const houseLabel = facePage.texts.find((run) => /^House No\.?$/i.test(String(run[0] || '').trim()));
    const jobDateY =
      (jobDateLabel?.[2] || invoicePinPdfY(page, 266.3)) -
      invoiceMetaShiftAt(page, jobDateLabel?.[2] || invoicePinPdfY(page, 266.3));
    const masterY =
      (masterLabel?.[2] || invoicePinPdfY(page, 279.3)) -
      invoiceMetaShiftAt(page, masterLabel?.[2] || invoicePinPdfY(page, 279.3));
    const houseY =
      (houseLabel?.[2] || invoicePinPdfY(page, 292.3)) -
      invoiceMetaShiftAt(page, houseLabel?.[2] || invoicePinPdfY(page, 292.3));
    page.drawRectangle({ x: 382, y: jobDateY - 2, width: 190, height: 12, color: white });
    page.drawRectangle({ x: 382, y: houseY - 2, width: 190, height: Math.max(12, masterY - houseY + 12), color: white });
    if (data.mblNo || data.mawbNo) {
      drawSafeText(page, fonts, String(data.mblNo || data.mawbNo), 384, masterY, 7.2, false, ink, 'left', 180);
    }
    if (data.hblNo || data.hawbNo) {
      drawSafeText(page, fonts, String(data.hblNo || data.hawbNo), 384, houseY, 7.2, false, ink, 'left', 180);
    }
    const shipper = (data.shipperLines || []).filter(Boolean).join(', ');
    if (shipper) {
      const shipY = invoicePinPdfY(page, 253.3);
      page.drawRectangle({ x: 96, y: shipY - 8, width: 196, height: 16, color: white });
      invoiceRepairWrap(fonts, shipper, 6.2, 190).slice(0, 2).forEach((line, index) => {
        drawSafeText(page, fonts, line, 105, shipY - index * 6.2, 6.2, false, ink, 'left', 190);
      });
    }
    const consignee8 = (data.consigneeLines || []).filter(Boolean).join(', ');
    const consLabel8 = facePage.texts.find((run) => /^Consignee$/i.test(String(run[0] || '').trim()));
    const notifyLabel8 = facePage.texts.find((run) => /^Notify Name$/i.test(String(run[0] || '').trim()));
    const consY8 =
      (consLabel8?.[2] || invoicePinPdfY(page, 266.3)) -
      invoiceMetaShiftAt(page, consLabel8?.[2] || invoicePinPdfY(page, 266.3));
    const notifyY8 =
      (notifyLabel8?.[2] || invoicePinPdfY(page, 279.3)) -
      invoiceMetaShiftAt(page, notifyLabel8?.[2] || invoicePinPdfY(page, 279.3));
    page.drawRectangle({
      x: 104,
      y: notifyY8 + 9,
      width: 190,
      height: Math.max(12, consY8 - notifyY8 + 2),
      color: white,
    });
    if (consignee8) {
      invoiceRepairWrap(fonts, consignee8, 6.1, 186).slice(0, 2).forEach((line, index) => {
        drawSafeText(page, fonts, line, 105, consY8 - index * 6.2, 6.1, false, ink, 'left', 186);
      });
    }
    page.drawRectangle({ x: 20, y: notifyY8 - 2, width: 78, height: 12, color: white });
    drawSafeText(page, fonts, 'Notify Name', 23, notifyY8, 8, false, ink, 'left', 72);
    drawSafeText(page, fonts, ':', 101.4, notifyY8, 8, false, ink, 'left', 8);
    const notify8 = (data.notifyLines || []).filter(Boolean).join(', ');
    if (notify8) {
      drawSafeText(page, fonts, notify8, 105, notifyY8, 6.4, false, ink, 'left', 186);
    }
    const terms = facePage.texts.find((run) => /^Terms and conditions$/i.test(String(run[0] || '').trim()));
    if (terms) {
      const ty = (terms[2] || 0) - shift;
      page.drawRectangle({ x: 20, y: ty - 2, width: 180, height: 12, color: white });
      drawSafeText(page, fonts, 'Terms and conditions', 22, ty, 8, true, ink, 'left', 170);
    }
  }

  if (/^INVOICE_REPORT_FORMAT_9_/i.test(face.code)) {
    const bl = facePage.texts.find((run) => /BL No/i.test(String(run[0] || '')));
    const hbl = facePage.texts.find((run) => /HBL No/i.test(String(run[0] || '')));
    if (bl && (data.mblNo || data.mawbNo)) {
      const y = (bl[2] || 0) - invoiceMetaShiftAt(page, bl[2] || 0);
      drawSafeText(page, fonts, String(data.mblNo || data.mawbNo), 404, y, 7, false, ink, 'left', 160);
    }
    if (hbl && (data.hblNo || data.hawbNo)) {
      const y = (hbl[2] || 0) - invoiceMetaShiftAt(page, hbl[2] || 0);
      drawSafeText(page, fonts, String(data.hblNo || data.hawbNo), 404, y, 7, false, ink, 'left', 160);
    }
  }

  if (/^INVOICE_REPORT_FORMAT_11_/i.test(face.code)) {
    const mblY = invoicePinPdfY(page, 226.9) - invoiceMetaShiftAt(page, invoicePinPdfY(page, 226.9));
    const hblY = invoicePinPdfY(page, 315.1) - invoiceMetaShiftAt(page, invoicePinPdfY(page, 315.1));
    page.drawRectangle({ x: 124, y: mblY - 2, width: 180, height: 12, color: white });
    page.drawRectangle({ x: 404, y: hblY - 2, width: 168, height: 12, color: white });
    if (data.mblNo || data.mawbNo) {
      drawSafeText(page, fonts, String(data.mblNo || data.mawbNo), 128, mblY, 7.2, false, ink, 'left', 170);
    }
    if (data.hblNo || data.hawbNo) {
      drawSafeText(page, fonts, String(data.hblNo || data.hawbNo), 409, hblY, 7.2, false, ink, 'left', 160);
    }
    const narr = [
      data.jobNumber ? `Job No. ${data.jobNumber}` : '',
      data.mblNo ? `MBL No. ${data.mblNo}` : '',
      data.hblNo ? `HBL No. ${data.hblNo}` : '',
    ]
      .filter(Boolean)
      .join(' / ');
    if (narr) {
      const narrY = invoicePinPdfY(page, 276.6);
      page.drawRectangle({ x: 124, y: narrY - 10, width: 220, height: 22, color: white });
      invoiceRepairWrap(fonts, narr, 6.4, 210).slice(0, 2).forEach((line, index) => {
        drawSafeText(page, fonts, line, 128, narrY - index * 7, 6.4, false, ink, 'left', 210);
      });
    }
    const consignee = (data.consigneeLines || []).filter(Boolean).join(', ');
    const shipper = (data.shipperLines || []).filter(Boolean).join(', ');
    const partyY = invoicePinPdfY(page, 206.5);
    const shipRowY = invoicePinPdfY(page, 216.7);
    if (consignee) {
      page.drawRectangle({ x: 124, y: partyY - 2, width: 240, height: 12, color: white });
      drawSafeText(page, fonts, consignee, 128, partyY, 5.8, false, ink, 'left', 236);
    }
    if (shipper) {
      page.drawRectangle({ x: 404, y: partyY - 2, width: 170, height: 12, color: white });
      drawSafeText(page, fonts, shipper, 409, partyY, 5.6, false, ink, 'left', 166);
    }
    page.drawRectangle({ x: 70, y: shipRowY - 2, width: 500, height: 12, color: white });
    drawSafeText(page, fonts, 'Shipment No. :', 72, shipRowY, 7.2, true, ink, 'left', 70);
    if (data.shipmentNumber || data.jobNumber) {
      drawSafeText(page, fonts, String(data.shipmentNumber || data.jobNumber), 128, shipRowY, 7, false, ink, 'left', 180);
    }
    drawSafeText(page, fonts, 'Job No. :', 360, shipRowY, 7.2, true, ink, 'left', 48);
    if (data.jobNumber) {
      drawSafeText(page, fonts, String(data.jobNumber), 410, shipRowY, 7, false, ink, 'left', 160);
    }
  }

  if (/^INVOICE_REPORT_FORMAT_20_/i.test(face.code)) {
    const shipper = (data.shipperLines || []).filter(Boolean).join(', ');
    const shipY = invoicePinPdfY(page, 168);
    if (shipper) {
      page.drawRectangle({ x: 130, y: shipY - 8, width: 168, height: 16, color: white });
      invoiceRepairWrap(fonts, shipper, 6.1, 160).slice(0, 2).forEach((line, index) => {
        drawSafeText(page, fonts, line, 134.2, shipY - index * 6.4, 6.1, false, ink, 'left', 160);
      });
    }
    const narr = [
      data.jobNumber || '',
      data.mblNo ? `MBL NO. ${data.mblNo}` : '',
      data.hblNo ? `HBL NO. ${data.hblNo}` : '',
    ].filter(Boolean);
    const narrY = invoicePinPdfY(page, 228);
    page.drawRectangle({ x: 130, y: narrY - 16, width: 164, height: 28, color: white });
    narr.slice(0, 3).forEach((line, index) => {
      drawSafeText(page, fonts, line, 134.2, narrY - index * 7, 6.4, false, ink, 'left', 156);
    });
  }

  if (/^INVOICE_REPORT_FORMAT_1_/i.test(face.code)) {
    const shipper = (data.shipperLines || []).filter(Boolean).join(', ');
    if (shipper) {
      const ship = facePage.texts.find((run) => /^Shipper$/i.test(String(run[0] || '').trim()));
      const shipY = (ship?.[2] || invoicePinPdfY(page, 178)) - invoiceMetaShiftAt(page, ship?.[2] || 0);
      page.drawRectangle({ x: 400, y: shipY - 8, width: 176, height: 18, color: white });
      invoiceRepairWrap(fonts, shipper, 6.2, 170).slice(0, 2).forEach((line, index) => {
        drawSafeText(page, fonts, line, 404, shipY - index * 6.6, 6.2, false, ink, 'left', 170);
      });
    }
    const narr = [
      data.jobNumber || '',
      data.mblNo ? `MBL NO. ${data.mblNo}` : '',
      data.hblNo ? `HBL NO. ${data.hblNo}` : '',
    ]
      .filter(Boolean)
      .join(' / ');
    if (narr) {
      const narrRun = facePage.texts.find((run) => /^Narration$/i.test(String(run[0] || '').trim()));
      const narrY = (narrRun?.[2] || invoicePinPdfY(page, 250)) - invoiceMetaShiftAt(page, narrRun?.[2] || 0);
      page.drawRectangle({ x: 128, y: narrY - 28, width: 172, height: 40, color: white });
      invoiceRepairWrap(fonts, narr, 6.3, 162).slice(0, 2).forEach((line, index) => {
        drawSafeText(page, fonts, line, 134, narrY - index * 7, 6.3, false, ink, 'left', 162);
      });
    }
  }

  if (/^INVOICE_REPORT_FORMAT_18_/i.test(face.code)) {
    const printed = String(data.printedDate || defaultPrintedDate()).trim();
    const printedBy = String(data.printedBy || data.companyEmail || '').trim();
    const base = 34.3;
    page.drawRectangle({ x: 14, y: base - 4, width: 400, height: 14, color: white });
    page.drawRectangle({ x: 16, y: base - 3.2, width: 206, height: 12, color: rgb(15 / 255, 77 / 255, 150 / 255) });
    page.drawRectangle({ x: 226, y: base - 3.2, width: 186, height: 12, color: rgb(247 / 255, 162 / 255, 28 / 255) });
    drawSafeText(page, fonts, 'Printed By :', 20, base, 6.4, false, white, 'left', 58);
    if (printedBy) drawSafeText(page, fonts, printedBy, 78, base, 6, false, white, 'left', 138);
    drawSafeText(page, fonts, 'Printed Date :', 232, base, 6.4, false, white, 'left', 68);
    if (printed) drawSafeText(page, fonts, printed, 300, base, 6.2, false, white, 'left', 104);
  }

  if (/^INVOICE_REPORT_FORMAT_5_/i.test(face.code)) {
    const barBottom = page.getHeight() - 813.1;
    page.drawRectangle({ x: 12, y: 10, width: 572, height: 38, color: white });
    page.drawRectangle({ x: 14.3, y: barBottom, width: 199.6, height: 16.9, color: rgb(15 / 255, 77 / 255, 150 / 255) });
    page.drawRectangle({ x: 213.9, y: barBottom, width: 186.6, height: 16.9, color: rgb(247 / 255, 162 / 255, 28 / 255) });
    page.drawRectangle({ x: 400.5, y: barBottom, width: 179.2, height: 16.9, color: rgb(222 / 255, 31 / 255, 38 / 255) });
    const footY = invoicePinPdfY(page, 808.3);
    const printedBy5 = String(data.printedBy || data.companyEmail || '').trim();
    const printed5 = String(data.printedDate || defaultPrintedDate()).trim();
    drawSafeText(page, fonts, 'Printed By :', 20, footY, 6.6, false, white, 'left', 58);
    if (printedBy5) drawSafeText(page, fonts, printedBy5, 78, footY, 6.2, false, white, 'left', 128);
    drawSafeText(page, fonts, 'Printed Date :', 220, footY, 6.6, false, white, 'left', 64);
    if (printed5) drawSafeText(page, fonts, printed5, 286, footY, 6.2, false, white, 'left', 108);
    drawSafeText(page, fonts, '1/1', 556.4, invoicePinPdfY(page, 826.7), 8, false, ink, 'left', 16);
  }

  if (/^INVOICE_REPORT_FORMAT_4_/i.test(face.code)) {
    const vslY = invoicePinPdfY(page, 236.8) - invoiceMetaShiftAt(page, invoicePinPdfY(page, 236.8));
    const refY = invoicePinPdfY(page, 249.8) - invoiceMetaShiftAt(page, invoicePinPdfY(page, 249.8));
    const curY = invoicePinPdfY(page, 262.8) - invoiceMetaShiftAt(page, invoicePinPdfY(page, 262.8));
    page.drawRectangle({ x: 300, y: curY - 3, width: 276, height: vslY - curY + 14, color: white });
    drawSafeText(page, fonts, 'Vsl / Voyage', 304, vslY, 7.2, false, ink, 'left', 72);
    drawSafeText(page, fonts, ':', 384, vslY, 7.2, false, ink, 'left', 8);
    if (data.vesselFlight) drawSafeText(page, fonts, String(data.vesselFlight), 394, vslY, 7.2, false, ink, 'left', 170);
    drawSafeText(page, fonts, 'Reference No.', 304, refY, 7.2, false, ink, 'left', 72);
    drawSafeText(page, fonts, ':', 384, refY, 7.2, false, ink, 'left', 8);
    if (data.referenceNo || data.mblNo) {
      drawSafeText(page, fonts, String(data.referenceNo || data.mblNo), 394, refY, 7.2, false, ink, 'left', 170);
    }
    drawSafeText(page, fonts, 'Currency', 304, curY, 7.2, false, ink, 'left', 56);
    drawSafeText(page, fonts, ':', 384, curY, 7.2, false, ink, 'left', 8);
    if (live) drawSafeText(page, fonts, live, 394, curY, 7.2, false, ink, 'left', 40);
    const etaY = invoicePinPdfY(page, 262.8);
    page.drawRectangle({ x: 96, y: etaY - 2, width: 180, height: 12, color: white });
    if (data.eta) drawSafeText(page, fonts, String(data.eta), 99, etaY, 7.2, false, ink, 'left', 120);
  }

  if (/^INVOICE_REPORT_FORMAT_9_/i.test(face.code)) {
    const pay = facePage.texts.find((run) => /^Payment shall be made/i.test(String(run[0] || '').trim()));
    if (pay) {
      const payY = (pay[2] || 0) - shift;
      page.drawRectangle({ x: 18, y: payY - 52, width: 556, height: 64, color: white });
      const terms9 = [
        'Payment shall be made for full amount on or prior to due date, free of charges, without any deductions',
        'All bank charges are for the account of the paying remitter',
        'Telex Released issued in USA: Please note that a local service charge of $50 applies, in addition to any carrier fees for telex release.',
        'Payment before Delivery of Bill of Lading (Export) or containers (Import)',
        'Please use Invoice Number or BL number for reference during payment',
      ];
      let termY = payY;
      for (const term of terms9) {
        for (const line of invoiceRepairWrap(fonts, term, 7, 545)) {
          drawSafeText(page, fonts, line, 25, termY, 7, false, ink, 'left', 545);
          termY -= 8.2;
        }
      }
    }
  }

  const wipeBand = (y0: number, y1: number, x = 14, width = page.getWidth() - 28) => {
    const top = invoicePinPdfY(page, y0);
    const bottom = invoicePinPdfY(page, y1);
    page.drawRectangle({ x, y: bottom, width, height: Math.max(1, top - bottom), color: white });
  };
  const stampAt = (text: string, x: number, y1: number, size: number, bold: boolean, width: number, align: 'left' | 'right' = 'left') => {
    if (!text) return;
    drawSafeText(page, fonts, text, x, invoicePinPdfY(page, y1), size, bold, ink, align, width);
  };

  if (/^PURCHASE_INVOICE_REPORT_FORMAT_1$/i.test(face.code)) {
    wipeBand(108, 172.5, 16, 564);
    const narr = [
      data.mblNo || data.mawbNo ? `MBL NO. ${data.mblNo || data.mawbNo}` : '',
      data.hblNo || data.hawbNo ? `HBL NO. ${data.hblNo || data.hawbNo}` : '',
      data.jobNumber ? `JOB NO. ${data.jobNumber}` : '',
    ].filter(Boolean).join(' / ');
    const client = (data.billToLines || []).filter(Boolean).join(', ');
    const meta: Array<[string, number, number, string]> = [
      ['PI No.', 22, 121.0, String(data.invoiceNumber || data.jobNumber || '')],
      ['GL Date', 301, 121.0, ''],
      ['A/C Name', 22, 133.0, ''],
      ['Date', 301, 133.0, ''],
      ['Narration', 22, 147.0, narr],
      ['Client', 301, 147.0, client],
      ['HAWB / HBL', 22, 159.0, String(data.hblNo || data.hawbNo || '')],
      ['MAWB / MBL No.', 301, 159.0, String(data.mblNo || data.mawbNo || '')],
      ['Ref No.', 22, 171.0, String(data.referenceNo || '')],
      ['Job No.', 301, 171.0, String(data.jobNumber || '')],
    ];
    for (const [label, x, y1, value] of meta) {
      const valueX = x < 200 ? 89 : 380;
      const width = x < 200 ? 200 : 190;
      stampAt(label, x, y1, 8, false, x < 200 ? 62 : 78);
      stampAt(':', x < 200 ? 81 : 373, y1, 8, false, 8);
      stampAt(value, valueX, y1, 7.2, false, width);
    }
    wipeBand(173, 186.5, 16, 564);
    const amountHead = live ? `Amount (${live})` : 'Amount';
    stampAt('A/c Name', 22, 184.8, 8, false, 80);
    stampAt('Narration', 200, 184.8, 8, false, 80);
    stampAt('Currency', 391.9, 184.8, 8, false, 56);
    stampAt('Dr / Cr', 442.3, 184.8, 8, false, 48);
    stampAt(amountHead, 500, 184.8, 8, false, 78, 'right');
    wipeBand(186.5, 264, 16, 564);
    const line = (data.lines || [])[0];
    if (line) {
      stampAt(String(line.description || ''), 22, 194.4, 7.4, false, 170);
      stampAt(String(line.currency || live || ''), 403.5, 194.4, 7.4, false, 36);
      stampAt(String(line.amount || ''), 500, 194.4, 7.4, false, 78, 'right');
    }
    stampAt(words, 208.1, 260.7, 8, false, 280);
    stampAt(total, 500, 260.7, 8, true, 78, 'right');
    const rule = rgb(0.05, 0.05, 0.08);
    const stroke = (x1: number, y1: number, x2: number, y2: number) => {
      page.drawLine({
        start: { x: x1, y: invoicePinPdfY(page, y1) },
        end: { x: x2, y: invoicePinPdfY(page, y2) },
        thickness: 0.7,
        color: rule,
      });
    };
    stroke(20, 174, 575, 174);
    stroke(20, 185, 575, 185);
    stroke(20, 248, 575, 248);
    stroke(20, 263, 575, 263);
    stroke(20, 174, 20, 263);
    stroke(575, 174, 575, 263);
    stroke(192, 174, 192, 248);
    stroke(384, 174, 384, 248);
    stroke(436, 174, 436, 248);
    stroke(508, 174, 508, 248);
  }

  if (/^PROFORMA_INVOICE_ALL_CHARGES_REPORT_FORMAT$|^PROFORMA_INVOICE_REPORT_FORMAT_1_PROFORMA_INVOICE_ALL_CHARGES$/i.test(face.code)) {
    wipeBand(158, 198, 16, 562);
    stampAt('Consignee', 79.6, 169.2, 7.4, false, 48);
    stampAt(':', 125.8, 169.2, 7.4, false, 8);
    const consignee = (data.consigneeLines || []).filter(Boolean).join(', ');
    invoiceRepairWrap(fonts, consignee, 7, 230).slice(0, 4).forEach((line, index) => {
      stampAt(line, 134.2, 169.2 + index * 9, 7, false, 230);
    });
    stampAt('Notify1', 374.2, 169.2, 7.4, false, 40);
    stampAt(':', 406.8, 169.2, 7.4, false, 8);
    const notify = (data.notifyLines || []).filter(Boolean).join(', ');
    invoiceRepairWrap(fonts, notify, 7, 160).slice(0, 4).forEach((line, index) => {
      stampAt(line, 415.1, 169.2 + index * 9, 7, false, 160);
    });
    wipeBand(199, 312, 16, 562);
    const job = String(data.jobNumber || '');
    const shipment = String(data.shipmentNumber || '');
    const rows: Array<[string, number, number, string, string, number, number, string]> = [
      ['Job No :', 96.1, 210.5, job, 'Shipment No :', 355, 210.5, shipment],
      ['MAWB / MBL No :', 61.3, 220.7, String(data.mblNo || data.mawbNo || ''), 'HAWB / HBL No :', 344.1, 220.7, String(data.hblNo || data.hawbNo || '')],
      ['Place of Receipt :', 61.8, 230.8, String(data.placeOfReceipt || ''), 'Port of Loading :', 345.4, 230.8, String(data.portOfLoading || data.pol || '')],
      ['Port of Discharge :', 56.9, 241.0, String(data.portOfDischarge || data.pod || ''), 'Port of Final Destination :', 312.4, 241.0, String(data.destination && data.destination !== (data.portOfDischarge || data.pod) ? data.destination : '')],
      ['Place of Delivery :', 59.5, 260.2, String(data.placeOfDelivery || ''), 'ETD :', 388, 260.2, String(data.etd || '')],
      ['ETA :', 107.7, 270.4, String(data.eta || ''), 'Airline / Carrier :', 346.7, 270.4, String(data.carrier && data.carrier !== data.vesselFlight ? data.carrier : '')],
      ['Vessel / Voyage / Flight Name :', 23.5, 280.6, String(data.vesselFlight || ''), 'Service Type :', 355.6, 280.6, String(data.loadType || '')],
      ['PP / CC :', 94.3, 299.8, String(data.freightTermsNote || ''), 'IGM No. :', 374, 299.8, ''],
      ['Line / Subline No. :', 56.5, 310.0, '', '', 0, 0, ''],
    ];
    for (const [left, lx, y1, lv, right, rx, ry, rv] of rows) {
      stampAt(left, lx, y1, 7.2, false, 110);
      stampAt(lv, 126.8, y1, 7.2, false, 175);
      if (right) {
        stampAt(right, rx, ry, 7.2, false, 90);
        stampAt(rv, 407.7, ry, 7.2, false, 160);
      }
    }
    wipeBand(332, 344, 16, 562);
    const containers = String(data.containerNo || '').split(/[,\s]+/).filter(Boolean);
    stampAt(containers[0] || '', 17.4, 342.2, 7, false, 80);
    stampAt(String(data.commodity || data.nature || ''), 164.7, 342.2, 7, false, 130);
    stampAt(String(data.pieces || ''), 320, 342.2, 7, false, 40, 'right');
    stampAt(String(data.grossWeight || ''), 350, 342.2, 7, false, 55, 'right');
    stampAt(String(data.measurement || ''), 410, 342.2, 7, false, 50, 'right');
    if (data.chargeableWeight) stampAt(String(data.chargeableWeight), 460, 342.2, 7, false, 55, 'right');
    if (data.netWeight) stampAt(String(data.netWeight), 520, 342.2, 7, false, 50, 'right');
    const headInk = rgb(1, 1, 1);
    const stampHead = (text: string, x: number, y1: number, width: number) => {
      drawSafeText(page, fonts, text, x, invoicePinPdfY(page, y1), 6.4, false, headInk, 'left', width);
    };
    page.drawRectangle({
      x: 16,
      y: invoicePinPdfY(page, 367),
      width: 562,
      height: invoicePinPdfY(page, 347) - invoicePinPdfY(page, 367),
      color: rgb(0.45, 0.72, 0.89),
    });
    stampHead('Charge', 43.7, 361.4, 50);
    stampHead('Unit', 112.1, 361.4, 30);
    stampHead('PP/CC', 148.4, 361.4, 32);
    stampHead('Currency', 181.3, 361.4, 70);
    stampHead('Amount/Unit', 210, 361.4, 50);
    stampHead('Qty', 271.5, 361.4, 20);
    stampHead('FCY', 299.5, 356.9, 24);
    stampHead('Amount', 292.5, 365.9, 36);
    stampHead('Ex.Rate', 330.3, 361.4, 36);
    stampHead('Amount', 375, 361.4, 36);
    stampHead('Taxable', 423.9, 356.9, 40);
    stampHead('Amount', 423.4, 365.9, 36);
    stampHead('Tax', 467.7, 356.9, 24);
    stampHead('Group', 462.4, 365.9, 32);
    stampHead('Tax', 501, 356.9, 24);
    stampHead('Amount', 492.6, 365.9, 36);
    stampHead('Local', 542.2, 356.9, 30);
    stampHead('Amount', 537.6, 365.9, 36);
    wipeBand(367.2, 492, 16, 562);
    const charge = (data.lines || [])[0];
    if (charge) {
      stampAt(String(charge.description || ''), 17.2, 376.7, 7.2, false, 78);
      stampAt(String(charge.currency || live || ''), 190.3, 376.7, 7.2, false, 40);
      stampAt(String(charge.qty || ''), 262, 376.7, 7.2, false, 22, 'right');
      stampAt(String(charge.amount || ''), 286, 376.7, 7.2, false, 48, 'right');
      stampAt(String(charge.amount || ''), 338, 376.7, 7.2, false, 64, 'right');
      stampAt(String(charge.amount || ''), 500, 376.7, 7.2, false, 74, 'right');
    }
    stampAt(total, 520, 468.1, 8, true, 58, 'right');
    stampAt(words, 180, 483.7, 8, false, 340);
    stampAt(total, 520, 483.7, 8, true, 58, 'right');
    wipeBand(520, 575, 14, 566);
    const payee = String(data.companyName || '').trim();
    const term1 = payee
      ? `1. Cheques should be in favour of ${payee} and crossed A/C payee. The company is not responsible for any cash settlement without an official receipt.`
      : '1. The company is not responsible for any cash settlement without an official receipt.';
    invoiceRepairWrap(fonts, term1, 7, 560).forEach((line, index) => stampAt(line, 16.6, 534 + index * 9, 7, false, 560));
    stampAt('2. Any discrepancy should be notified to us in writing within 15 days from the invoice date after which NONE will be accepted.', 16.6, 559.8, 7, false, 560);
  }

  if (/^TAX_INVOICE_INDIA_RPM_REF_351$|^LEFTOVER_TAX_INVOICE_INDIA$/i.test(face.code)) {
    wipeBand(256, 277.5, 128, 168);
    const narr = [
      data.mblNo || data.mawbNo ? `MBL NO. ${data.mblNo || data.mawbNo}` : '',
      data.hblNo || data.hawbNo ? `HBL NO. ${data.hblNo || data.hawbNo}` : '',
      data.jobNumber ? `JOB NO. ${data.jobNumber}` : '',
    ].filter(Boolean).join(' / ');
    stampAt(narr, 130.7, 267.6, 6.2, false, 164);
    const taxHead = rgb(1, 1, 1);
    page.drawRectangle({
      x: 14,
      y: invoicePinPdfY(page, 399),
      width: 566,
      height: invoicePinPdfY(page, 362) - invoicePinPdfY(page, 399),
      color: rgb(0.05, 0.35, 0.62),
    });
    const taxLabel = (text: string, x: number, y1: number, width: number) => {
      drawSafeText(page, fonts, text, x, invoicePinPdfY(page, y1), 6.2, false, taxHead, 'left', width);
    };
    taxLabel('Charges', 57.6, 381.2, 50);
    taxLabel('SAC', 131.5, 376.7, 28);
    taxLabel('Code', 130.1, 385.7, 28);
    taxLabel('Qty', 156.4, 381.2, 20);
    taxLabel('Amount /', 181, 376.7, 40);
    taxLabel('Qty', 190.7, 385.7, 24);
    taxLabel('Currency', 220.8, 381.2, 40);
    taxLabel('Ex.Rate', 248, 381.2, 36);
    taxLabel('FCY', 295.7, 376.7, 24);
    taxLabel('Amount', 290, 385.7, 36);
    taxLabel('Taxable', 324.3, 376.7, 36);
    taxLabel('Amount', 324.3, 385.7, 36);
    taxLabel('Non', 363.9, 372.2, 24);
    taxLabel('Taxable', 357.6, 381.2, 36);
    taxLabel('Amount', 357.6, 390.3, 36);
    taxLabel('SGST', 389.1, 376.7, 28);
    taxLabel('%', 396.3, 385.7, 12);
    taxLabel('CGST', 437.7, 376.7, 28);
    taxLabel('%', 445.1, 385.7, 12);
    taxLabel('I/UGST', 487.2, 376.7, 32);
    taxLabel('%', 496.8, 385.7, 12);
    taxLabel('Total', 552.5, 381.2, 28);
    taxLabel('Amount', 547.2, 390.3, 32);
    taxLabel(live ? `(${live})` : '', 551.4, 398.2, 28);
    wipeBand(399.2, 456, 14, 566);
    const charge = (data.lines || [])[0];
    if (charge) {
      stampAt(String(charge.description || ''), 17.7, 408.5, 7, false, 120);
      stampAt(String(charge.qty || ''), 150, 408.5, 7, false, 18, 'right');
      stampAt(String(charge.amount || ''), 176, 408.5, 7, false, 42, 'right');
      stampAt(String(charge.currency || live || ''), 230.1, 408.5, 7, false, 28);
      stampAt(String(charge.amount || ''), 286, 408.5, 7, false, 46, 'right');
      stampAt(String(charge.amount || ''), 530, 408.5, 7, false, 48, 'right');
    }
    stampAt(total, 300, 449.6, 7, true, 50, 'right');
    stampAt(total, 530, 449.6, 7, true, 48, 'right');
    wipeBand(468, 494, 430, 150);
    stampAt('Tax', 473.1, 467.1, 7.2, true, 40);
    stampAt(live ? `Amount (${live})` : 'Amount', 500, 467.1, 7.2, true, 78, 'right');
    wipeBand(480, 508, 16, 564);
    stampAt(words, 220, 492.1, 7.4, false, 300);
    stampAt(total, 500, 492.1, 7.4, true, 74, 'right');
    stampAt('Terms', 18.8, 505.0, 8, true, 60);
  }

  if (/^INVOICE_REPORT_FORMAT_10_/i.test(face.code)) {
    wipeBand(200, 216.2, 96, 200);
    const shipper = (data.shipperLines || []).filter(Boolean).join(', ');
    invoiceRepairWrap(fonts, shipper, 5.8, 196).slice(0, 2).forEach((line, index) => {
      stampAt(line, 100.9, 209.4 + index * 6.4, 5.8, false, 196);
    });
    wipeBand(216.4, 228.4, 96, 200);
    const consignee = (data.consigneeLines || []).filter(Boolean).join(', ');
    invoiceRepairWrap(fonts, consignee, 5.6, 196).slice(0, 2).forEach((line, index) => {
      stampAt(line, 100.9, 222.2 + index * 6.2, 5.6, false, 196);
    });
    stampAt(String(data.mblNo || data.mawbNo || ''), 100.9, 239.3, 7.2, false, 180);
    wipeBand(186, 198, 96, 190);
    if (data.loadType) stampAt(String(data.loadType), 99, 197.3, 7.2, false, 180);
    wipeBand(496, 552, 18, 560);
    const terms10 = [
      'Payment shall be made for full amount on or prior to due date, free of charges, without any deductions',
      'All bank charges are for the account of the paying remitter',
      'Telex Released issued in USA: Please note that a local service charge of $50 applies, in addition to any carrier fees for telex',
      'release.',
      'Payment before Delivery of Bill of Lading (Export) or containers (Import)',
      'Please use Invoice Number or BL number for reference during payment',
    ];
    terms10.forEach((line, index) => stampAt(line, 25, 509.3 + index * 7.9, 7, false, 545));
  }

  if (/^INVOICE_REPORT_FORMAT_3_/i.test(face.code)) {
    wipeBand(530, 790, 12, 570);
    const terms3: Array<[string, number]> = [
      ['Payment shall be made for full amount on or prior to due date, free of charges, without any deductions', 544.6],
      ['All bank charges are for the account of the paying remitter', 553.6],
      ['Telex Released issued in USA: Please note that a local service charge of $50 applies, in addition to any carrier fees for telex release.', 562.7],
      ['Payment before Delivery of Bill of Lading (Export) or containers (Import)', 571.7],
      ['Please use Invoice Number or BL number for reference during payment', 580.8],
    ];
    for (const [line, y1] of terms3) stampAt(line, 16.6, y1, 7, false, 560);
    stampAt('Terms and Conditions', 16, 607, 9, true, 150);
    stampAt('This is a computer generated document and does not require a signature', 159.6, 634.5, 7, false, 300);
    stampAt('Collection Branch Address', 107.1, 654.8, 7.2, false, 150);
    const branch = [data.companyName, data.companyAddress].filter(Boolean).join(', ');
    invoiceRepairWrap(fonts, branch, 7, 250).slice(0, 3).forEach((line, index) => {
      stampAt(line, 16.6, 665 + index * 9, 7, false, 250);
    });
  }

  if (/^INVOICE_REPORT_FORMAT_6_/i.test(face.code)) {
    wipeBand(594, 616, 14, 280);
    const office = String(data.companyAddress || '').trim();
    invoiceRepairWrap(fonts, office, 7, 260).slice(0, 2).forEach((line, index) => {
      stampAt(line, 16.6, 605.1 + index * 9, 7, false, 260);
    });
    wipeBand(618, 638, 140, 400);
    stampAt('This is a computer generated document and does not require a signature', 159.6, 633.3, 7, false, 300);
  }

  if (/^INVOICE_REPORT_FORMAT_9_/i.test(face.code)) {
    wipeBand(448, 462, 310, 90);
    stampAt('32.AMOUNT IN USD', 322.4, 460.5, 7, false, 80);
    wipeBand(464, 490, 18, 560);
    const charge = (data.lines || [])[0];
    if (charge) {
      stampAt(String(charge.description || ''), 23, 479.5, 7.2, false, 220);
      stampAt(String(charge.currency || live || ''), 271.3, 479.5, 7.2, false, 36);
      stampAt(String(charge.amount || ''), 330, 479.5, 7.2, false, 70, 'right');
      stampAt(String(charge.qty || ''), 430, 479.5, 7.2, false, 40, 'right');
      stampAt(String(charge.amount || ''), 500, 479.5, 7.2, false, 74, 'right');
    }
  }

  if (/^INVOICE_REPORT_FORMAT_13_/i.test(face.code)) {
    wipeBand(176, 192, 120, 200);
    stampAt(String(data.jobNumber || ''), 127.4, 189.5, 7.2, false, 160);
  }

  if (/^INVOICE_REPORT_FORMAT_11_/i.test(face.code)) {
    wipeBand(668, 716, 14, 560);
    stampAt('Office Address', 16.6, 682, 7.2, false, 90);
    invoiceRepairWrap(fonts, String(data.companyAddress || ''), 7, 250).slice(0, 2).forEach((line, index) => {
      stampAt(line, 16.6, 694 + index * 9, 7, false, 250);
    });
    wipeBand(708, 732, 150, 400);
    stampAt('This is a computer generated document and does not require a signature', 159.6, 720.5, 7, false, 300);
    wipeBand(728, 756, 14, 300);
    stampAt('Created By :', 16.6, 745.5, 7.2, false, 70);
    stampAt(String(data.printedBy || data.companyEmail || ''), 78, 745.5, 7.2, false, 180);
  }

  if (/^INVOICE_REPORT_FORMAT_20_/i.test(face.code)) {
    wipeBand(214, 246, 120, 170);
    const narr = [
      data.mblNo || data.mawbNo ? `MBL NO. ${data.mblNo || data.mawbNo}` : '',
      data.hblNo || data.hawbNo ? `HBL NO. ${data.hblNo || data.hawbNo}` : '',
      data.jobNumber ? `JOB NO. ${data.jobNumber}` : '',
    ].filter(Boolean).join(' / ');
    invoiceRepairWrap(fonts, narr, 6.2, 164).slice(0, 2).forEach((line, index) => {
      stampAt(line, 134.2, 228 + index * 8, 6.2, false, 164);
    });
    wipeBand(312, 328, 468, 40);
    if (data.measurement) stampAt(String(data.measurement), 476.6, 324.5, 7, false, 32);
  }

  if (/^INVOICE_REPORT_FORMAT_15_/i.test(face.code)) {
    wipeBand(748, 802, 18, 250);
    stampAt('Transfer Funds To :', 23.9, 755.5, 7, false, 120);
    stampAt('Terms', 24, 763.5, 7, true, 40);
    const terms15 = [
      '1. Payment to be made by cash. The company is not responsible for any cash settlement without an official receipt.',
      '2. Any discrepancy should be notified to us in writing within 15 days from the invoice date after which NONE will be accepted.',
    ];
    let termY = 771.5;
    for (const term of terms15) {
      for (const line of invoiceRepairWrap(fonts, term, 5.6, 230)) {
        stampAt(line, 24, termY, 5.6, false, 230);
        termY += 6.4;
      }
    }
    wipeBand(798, 812, 150, 280);
    stampAt('This is a computer generated document and does not require a signature', 150, 808, 6.4, false, 280);
  }

  if (/^INVOICE_REPORT_FORMAT_(3|6|7|11|20)_/i.test(face.code)) {
    const barY = invoicePinPdfY(page, 814);
    page.drawRectangle({ x: 14.3, y: barY, width: 199.6, height: 16.9, color: rgb(0.05, 0.28, 0.55) });
    page.drawRectangle({ x: 213.9, y: barY, width: 186.6, height: 16.9, color: rgb(0.93, 0.55, 0.12) });
    page.drawRectangle({ x: 400.5, y: barY, width: 179.2, height: 16.9, color: rgb(0.75, 0.12, 0.14) });
    const printedBy = String(data.printedBy || data.companyEmail || '').trim();
    const printed = String(data.printedDate || defaultPrintedDate()).trim();
    const whiteInk = rgb(1, 1, 1);
    drawSafeText(page, fonts, 'Printed By :', 18, invoicePinPdfY(page, 808.3), 7, false, whiteInk, 'left', 52);
    drawSafeText(page, fonts, printedBy, 70, invoicePinPdfY(page, 808.3), 7, false, whiteInk, 'left', 136);
    drawSafeText(page, fonts, 'Printed Date :', 220, invoicePinPdfY(page, 808.3), 7, false, whiteInk, 'left', 68);
    drawSafeText(page, fonts, printed, 288, invoicePinPdfY(page, 808.3), 7, false, whiteInk, 'left', 108);
    wipeBand(814, 832, 520, 70);
    stampAt('1/1', 548, 826.7, 7, false, 28, 'right');
  }
}

/**
 * One border pass after every invoice wipe and restamp. Later white rectangles
 * can erase table rules; this redraws the pin grid once, with nearby duplicate
 * rules merged so the stroke is not doubled at a second offset.
 */
/** Format-5 charge row. Pin rows are 23.2 pt and two-line names stay at 7.9 pt. */
function stampInvoiceFormat5ChargeRow(
  page: PDFPage,
  fonts: FaceFonts,
  data: OfficialFaceData,
): void {
  const inkColor = rgb(0.05, 0.05, 0.08);
  const columns = [15.2, 129.4, 180.8, 211.9, 249.2, 287.1, 327.2, 366.2, 402.4, 440.3, 476.5, 501.9, 538.1, 578.8];
  const headerTop = 534.8;
  const rowTop = 508.4;
  const charge = (data.lines || [])[0];
  const desc = String(charge?.description || '').trim();
  const descSize = 7.9;
  const descWidth = 108;
  const descLines = desc ? wrapTextToWidth(fonts.latin, desc, descSize, descWidth, 4) : [];
  const wrapped = descLines.length > 1;
  // Pin two-line rows keep the 23.2 pt reference height. A third line opens the row further.
  const rowHeight = wrapped ? 23.2 + Math.max(0, descLines.length - 2) * 9.05 : 19.8;
  const rowBottom = rowTop - rowHeight;
  page.drawRectangle({
    x: 15.5,
    y: rowBottom + 0.35,
    width: 563,
    height: rowTop - rowBottom - 0.55,
    color: rgb(1, 1, 1),
  });
  const leading = 9.05;
  const ascent = descSize * 0.9;
  const firstTopPad = wrapped ? 3.0 : 6.2;
  const firstBaseline = rowTop - firstTopPad - ascent;
  descLines.forEach((part, index) => {
    drawSafeText(
      page,
      fonts,
      part,
      17.7,
      firstBaseline - index * leading,
      descSize,
      false,
      inkColor,
      'left',
    );
  });
  if (charge) {
    // Pin two-line rows center Qty, rate, currency and amount between the two baselines.
    const valueBaseline = wrapped
      ? firstBaseline - ((descLines.length - 1) * leading) / 2
      : firstBaseline;
    const valueSize = 7.9;
    // Pin Qty, Amount/Qty, Ex.Rate, FCY and Total sit 2.26 pt inside the right rule.
    // Currency is centered. drawSafeText right-align needs a box, which would shrink type.
    const pinRightPad = 4.4;
    const stampRight = (text: string, cellLeft: number, cellRight: number) => {
      let size = valueSize;
      let width = fonts.latin.widthOfTextAtSize(text, size);
      const fitW = Math.max(10, cellRight - cellLeft - 8.2);
      while (size > 5.2 && width > fitW) {
        size -= 0.15;
        width = fonts.latin.widthOfTextAtSize(text, size);
      }
      const inset = Math.min(pinRightPad, Math.max(3.2, cellRight - cellLeft - width - 3.2));
      const x = Math.max(cellLeft + 3.2, cellRight - inset - width);
      drawSafeText(page, fonts, text, x, valueBaseline, size, false, inkColor, 'left');
    };
    const stampCenter = (text: string, cellLeft: number, cellRight: number) => {
      const width = fonts.latin.widthOfTextAtSize(text, valueSize);
      const x = Math.max(cellLeft + 0.45, (cellLeft + cellRight - width) / 2);
      drawSafeText(page, fonts, text, x, valueBaseline, valueSize, false, inkColor, 'left');
    };
    if (charge.qty) stampRight(String(charge.qty), 211.9, 249.2);
    const rate = invoiceChargeUnitRate(charge);
    if (rate) stampRight(rate, 249.2, 287.1);
    const cur = String(charge.currency || data.currencyCode || data.currency || '').trim();
    if (cur) stampCenter(cur, 287.1, 327.2);
    const exRate = invoiceChargeExchangeRate(charge, data);
    if (exRate) stampRight(exRate, 327.2, 366.2);
    const amount = String(charge.amount || '').trim();
    if (amount) {
      // FCY cell is 36.2 pt. A 9-character amount cannot keep the pin 2.26 pt pad on both sides.
      stampRight(amount, 366.2, 402.4);
      stampRight(amount, 538.1, 578.8);
    }
  }
  restrokeInvoicePortraitChargeGrid(page, columns, headerTop, rowBottom, [headerTop, rowTop, rowBottom]);
}

function finishInvoiceTableBorderPass(
  page: PDFPage,
  fonts: FaceFonts,
  facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  if (!data.entityBound || invoiceFaceIsRotated(face)) return;
  if (
    !/^INVOICE_REPORT_FORMAT_|^PURCHASE_INVOICE_REPORT_FORMAT_|^PROFORMA_INVOICE_|^LEFTOVER_INVOICE_|^LEFTOVER_PROFORMA_INVOICE_/i.test(
      face.code,
    ) &&
    !isRpmInvoiceMeasuredCode(face.code)
  ) {
    return;
  }
  const chargeBand = shouldStampMeasuredInvoiceCharges(face.code)
    ? resolveInvoiceMeasuredChargeBand(facePage, face)
    : null;
  const cargoBand = resolveInvoiceMeasuredCargoBand(facePage);
  if (chargeBand) {
    const yShift =
      cargoBand && cargoBand.headerY > chargeBand.headerY + 8
        ? invoiceFooterShiftAmount(page, 'y')
        : invoiceChargeBlockShiftAmount(page);
    restrokeInvoiceChargeGrid(
      page,
      facePage,
      Math.max(chargeBand.top, chargeBand.headerY + 2),
      chargeBand.bottom,
      yShift,
    );
  }
  if (cargoBand) {
    const cargoShift =
      chargeBand && cargoBand.headerY < chargeBand.headerY - 8
        ? invoiceFooterShiftAmount(page, 'y')
        : 0;
    restrokeInvoiceCargoGrid(
      page,
      facePage,
      cargoBand.headerY + 1 - cargoShift,
      cargoBand.bottom - cargoShift,
    );
    // Later Format-5 wipes cover the live Pcs and Volume cells. Put those
    // values back on the cargo baseline after the grid is restored.
    if (/^INVOICE_REPORT_FORMAT_5_/i.test(face.code)) {
      const drop =
        invoiceChargeBlockShiftAmount(page) || invoiceFooterShiftAmount(page, 'y');
      const valueY =
        (cargoBand.valueY != null && cargoBand.valueY < cargoBand.headerY - 4
          ? cargoBand.valueY
          : cargoBand.headerY - 12) - (drop > 0.6 ? drop : 0);
      const inkColor = rgb(0.05, 0.05, 0.08);
      const rules = invoiceVerticalRuleXs(
        facePage,
        cargoBand.bottom,
        cargoBand.headerY + 2,
      );
      const cell = (colX: number, fallbackW: number) =>
        invoiceCellForHeaderX(rules, colX, fallbackW);
      // Pin cargo values sit inset from the column rule. Snap to the cell only
      // to get the width; keep the pin value x so Pcs/Weight/Volume stay in column.
      const stampCargo = (raw: string, colX: number) => {
        const box = cell(colX, 48);
        const x = colX >= box.left - 1 && colX <= box.right - 8 ? colX : box.left;
        // Earlier cargo stamps can survive beside this restamp. Clear the cell first.
        page.drawRectangle({
          x: box.left - 1,
          y: valueY - 2.4,
          width: Math.max(8, box.width + 1),
          height: 10.2,
          color: rgb(1, 1, 1),
        });
        drawSafeText(
          page,
          fonts,
          formatInvoiceCargoMeasure(raw, 3),
          x,
          valueY,
          7.2,
          false,
          inkColor,
          'left',
          Math.max(16, box.right - x),
        );
      };
      if (data.pieces) stampCargo(String(data.pieces), cargoBand.pcsX);
      if (data.grossWeight) stampCargo(String(data.grossWeight), cargoBand.weightX);
      if (data.measurement && cargoBand.volumeX >= 0) {
        stampCargo(String(data.measurement), cargoBand.volumeX);
      }
    }
  }
  // Last charge restroke can put the short row rule back through a wrapped name.
  if (/^INVOICE_REPORT_FORMAT_5_/i.test(face.code)) {
    stampInvoiceFormat5ChargeRow(page, fonts, data);
  }
}

function finishOfficialInvoiceRepairPass(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  if (!data.entityBound || invoiceFaceIsRotated(face)) return;
  if (!/INVOICE|PROFORMA|PURCHASE|DEBIT|WAREHOUSE|LEFTOVER|SUMMARY|SIMPLE/i.test(face.code)) return;
  const facePage = face.pages[0];
  if (!facePage) return;
  const ink = rgb(0.05, 0.05, 0.08);
  const white = rgb(1, 1, 1);
  const live = String(data.currencyCode || data.currency || '').trim().toUpperCase();
  const shift = invoiceFooterShiftAmount(page, 'y');

  const bankLabels = facePage.texts.filter((run) =>
    /^(ACCOUNT|SWIFT ID|WIRE TRANSFER ROUTING|ACH\/DOMESTIC(?:\/ABA)?(?: ROUTING)?)/i.test(
      String(run[0] || '').trim(),
    ),
  );
  for (const run of bankLabels) {
    const raw = String(run[0] || '').trim();
    const label = /^ACH/i.test(raw)
      ? 'ACH/DOMESTIC/ABA ROUTING'
      : /^WIRE/i.test(raw)
        ? 'WIRE TRANSFER ROUTING'
        : /^SWIFT/i.test(raw)
          ? 'SWIFT ID'
          : 'ACCOUNT';
    const y = (run[2] || 0) - shift;
    if (y > 280 || y < 40) continue;
    if (/^INVOICE_REPORT_FORMAT_(1|5|6|18|19|20)_/i.test(face.code)) continue;
    page.drawRectangle({
      x: (run[1] || 180) - 1,
      y: y - 2,
      width: 128,
      height: 11,
      color: white,
    });
    drawSafeText(page, fonts, label, run[1] || 180, y, run[3] || 7.2, false, ink, 'left', 124);
  }

  for (const run of facePage.texts) {
    const raw = String(run[0] || '').trim();
    const demo =
      /^28-Jan-19\b/i.test(raw) ||
      /^28-JAN-19\b/i.test(raw) ||
      /^1:53$/i.test(raw) ||
      /^PM$/i.test(raw) && (run[1] || 0) > 330 ||
      /^Accounting department$/i.test(raw) ||
      /^20\.000$/i.test(raw) ||
      (!String(data.incoterm || '').trim() && /^CFR$/i.test(raw)) ||
      /^:?\s*128\s*\/\s*12$/i.test(raw) ||
      /^SB\s*-/i.test(raw) ||
      /234567/.test(raw);
    if (!demo) continue;
    const pinY = run[2] || 0;
    for (const y of [pinY, pinY - shift, pinY - invoiceMetaShiftAt(page, pinY)]) {
      page.drawRectangle({
        x: (run[1] || 0) - 1,
        y: y - 2,
        width: Math.max(28, raw.length * 6.4),
        height: 11,
        color: white,
      });
    }
  }

  if (/^INVOICE_REPORT_FORMAT_5_/i.test(face.code)) {
    const shipper = (data.shipperLines || []).filter(Boolean).join(', ');
    const consignee = (data.consigneeLines || []).filter(Boolean).join(', ');
    const shipLines = shipper ? invoiceRepairWrap(fonts, shipper, 6.2, 156) : [];
    const consLines = consignee ? invoiceRepairWrap(fonts, consignee, 6.2, 158) : [];
    const drop = Math.max(0, Math.max(shipLines.length, consLines.length, 1) - 1) * 7.2;
    const vesselY = 636.5 - drop;
    const narrY = 626.3 - drop;
    page.drawRectangle({ x: 18, y: vesselY - 4, width: 270, height: 12, color: white });
    page.drawRectangle({ x: 300, y: vesselY - 4, width: 270, height: 12, color: white });
    page.drawRectangle({ x: 300, y: narrY - 4, width: 270, height: 12, color: white });
    drawSafeText(page, fonts, 'Vessel / Voyage', 20.6, vesselY, 7.6, false, ink, 'left', 96);
    drawSafeText(page, fonts, ':', 126.9, vesselY, 7.6, false, ink, 'left', 10);
    if (data.vesselFlight) {
      drawSafeText(page, fonts, String(data.vesselFlight), 133.6, vesselY, 7.2, false, ink, 'left', 150);
    }
    page.drawRectangle({ x: 300, y: 652.8 - drop, width: 270, height: 12, color: white });
    page.drawRectangle({ x: 300, y: 642.7 - drop, width: 270, height: 12, color: white });
    drawSafeText(page, fonts, 'Port of Loading', 302.1, 656.8 - drop, 7.6, false, ink, 'left', 96);
    drawSafeText(page, fonts, ':', 409, 656.8 - drop, 7.6, false, ink, 'left', 10);
    if (data.portOfLoading || data.pol) {
      drawSafeText(page, fonts, String(data.portOfLoading || data.pol), 415.7, 656.8 - drop, 7.2, false, ink, 'left', 150);
    }
    drawSafeText(page, fonts, 'Place of Delivery', 302.1, 646.7 - drop, 7.6, false, ink, 'left', 96);
    drawSafeText(page, fonts, ':', 409, 646.7 - drop, 7.6, false, ink, 'left', 10);
    if (data.placeOfDelivery || data.pod) {
      drawSafeText(page, fonts, String(data.placeOfDelivery || data.pod), 415.7, 646.7 - drop, 7.2, false, ink, 'left', 150);
    }
    drawSafeText(page, fonts, 'ETD', 302.1, vesselY, 7.6, false, ink, 'left', 40);
    drawSafeText(page, fonts, ':', 409, vesselY, 7.6, false, ink, 'left', 10);
    if (data.etd) drawSafeText(page, fonts, String(data.etd), 415.7, vesselY, 7.2, false, ink, 'left', 150);
    drawSafeText(page, fonts, 'ETA', 302.1, narrY, 7.6, false, ink, 'left', 40);
    drawSafeText(page, fonts, ':', 409, narrY, 7.6, false, ink, 'left', 10);
    if (data.eta) drawSafeText(page, fonts, String(data.eta), 415.7, narrY, 7.2, false, ink, 'left', 150);
  }

  if (/^INVOICE_REPORT_FORMAT_12_/i.test(face.code)) {
    const height = page.getHeight();
    page.drawRectangle({ x: 16, y: 74, width: 168, height: 54, color: white });
    page.drawRectangle({ x: 176, y: 74, width: 160, height: 54, color: white });
    page.drawRectangle({ x: 16, y: 48, width: 584, height: 30, color: white });
    page.drawRectangle({ x: 16, y: 8, width: 584, height: 40, color: white });
    const terms12 = facePage.texts.find((run) => /^Terms and conditions$/i.test(String(run[0] || '').trim()));
    const termsY12 = terms12?.[2] || invoicePinPdfY(page, 638.7);
    page.drawRectangle({ x: 16, y: termsY12 - 28, width: 320, height: 42, color: white });
    drawSafeText(page, fonts, 'Terms and conditions', 20, termsY12, 10, true, ink, 'left', 180);
    drawSafeText(
      page,
      fonts,
      'ELECTRONIC & WIRE TRANSFER INFORMATION',
      20,
      termsY12 - 16,
      10,
      true,
      ink,
      'left',
      280,
    );
    const company = String(data.companyName || '').trim();
    const address = String(data.companyAddress || '')
      .split(/[,\n]/)
      .map((part) => part.trim())
      .filter(Boolean);
    const packed: string[] = [];
    let bankLine = '';
    for (const phrase of address) {
      const next = bankLine ? `${bankLine}, ${phrase}` : phrase;
      if (bankLine && fonts.latin.widthOfTextAtSize(next, 7) > 155) {
        packed.push(bankLine);
        bankLine = phrase;
      } else {
        bankLine = next;
      }
    }
    if (bankLine) packed.push(bankLine);
    const bankLeft = [company, ...packed].filter(Boolean).slice(0, 4);
    bankLeft.forEach((line, index) => {
      drawSafeText(page, fonts, line, 20, 116.6 - index * 12.6, index === 0 ? 8 : 7.2, index === 0, ink, 'left', 155);
    });
    const bank12: Array<[string, number, number]> = [
      ['ACCOUNT', 220, 116.6],
      ['SWIFT ID', 180, 104.0],
      ['WIRE TRANSFER ROUTING', 180, 91.4],
      ['ACH/DOMESTIC/ABA ROUTING', 180, 78.9],
    ];
    for (const [label, x, y] of bank12) {
      drawSafeText(page, fonts, label, x, y, 8, false, ink, 'left', 168);
    }
    const printed = String(data.printedDate || defaultPrintedDate()).trim();
    const printedBy = String(data.printedBy || data.companyEmail || '').trim();
    drawSafeText(page, fonts, 'Printed By :', 21, 64.2, 7, false, ink, 'left', 52);
    if (printedBy) drawSafeText(page, fonts, printedBy, 68, 64.2, 6.6, false, ink, 'left', 150);
    drawSafeText(page, fonts, 'Print Date :', 265, 64.2, 7, false, ink, 'left', 58);
    if (printed) drawSafeText(page, fonts, printed, 324, 64.2, 6.4, false, ink, 'left', 100);
    drawSafeText(page, fonts, 'Page 1 of 1', 484, 64.2, 6.6, false, ink, 'left', 60);
    const narr = [
      data.jobNumber ? `Job No. ${data.jobNumber}` : '',
      data.mblNo ? `MBL No. ${data.mblNo}` : '',
      data.hblNo ? `HBL No. ${data.hblNo}` : '',
    ]
      .filter(Boolean)
      .join(' / ');
    if (narr) {
      page.drawRectangle({ x: 390, y: height - 252, width: 205, height: 22, color: white });
      invoiceRepairWrap(fonts, narr, 6.6, 196).slice(0, 2).forEach((line, index) => {
        drawSafeText(page, fonts, line, 392, height - 239.4 - index * 8, 6.6, false, ink, 'left', 196);
      });
    }
  }

  if (/^INVOICE_REPORT_FORMAT_14_/i.test(face.code)) {
    page.drawRectangle({ x: 22, y: 528, width: 170, height: 12, color: white });
    page.drawRectangle({ x: 292, y: 528, width: 80, height: 12, color: white });
    drawSafeText(page, fonts, 'CUSTOMS BROKER', 24, 529.2, 7, true, ink, 'left', 90);
    drawSafeText(page, fonts, 'CHARGEABLE', 302, 529.2, 7, true, ink, 'left', 70);
    page.drawRectangle({ x: 392, y: 629, width: 178, height: 12, color: white });
    if (data.jobNumber) {
      drawSafeText(page, fonts, String(data.jobNumber), 393, 633.8, 7, false, ink, 'left', 170);
    }
    page.drawRectangle({ x: 508, y: 408, width: 66, height: 24, color: white });
    drawSafeText(page, fonts, 'Total Amt', 520, 416.8, 6.2, true, ink, 'left', 48);
    if (live) drawSafeText(page, fonts, `(${live})`, 536, 408.6, 6, true, ink, 'left', 32);
    if (data.etd) drawSafeText(page, fonts, String(data.etd), 207, 467.5, 7.2, false, ink, 'left', 80);
    const total14 = invoiceLiveChargeTotal(data);
    if (total14) drawSafeText(page, fonts, total14, 518, 398.2, 7, false, ink, 'right', 54);
    const printed14 = String(data.printedDate || defaultPrintedDate()).trim();
    page.drawRectangle({ x: 244, y: 20, width: 150, height: 12, color: white });
    drawSafeText(page, fonts, 'Printed Date :', 245.2, 22.4, 7, false, ink, 'left', 62);
    if (printed14) drawSafeText(page, fonts, printed14, 308, 22.4, 6.6, false, ink, 'left', 84);
  }

  if (/^INVOICE_REPORT_FORMAT_15_INVOICE_FCY$|^INVOICE_REPORT_FORMAT_17_INVOICE_JASPER$/i.test(face.code)) {
    const f15 = /^INVOICE_REPORT_FORMAT_15_/i.test(face.code);
    const yOf = (pymupdfY0: number, size = 8) => invoicePinPdfY(page, pymupdfY0 + size);
    const weightLabelY = yOf(f15 ? 304.7 : 291.7);
    const weightY = yOf(f15 ? 318.3 : 305.3);
    const vesselLabelY = yOf(f15 ? 327.7 : 314.7);
    const vesselY15 = yOf(f15 ? 342.3 : 329.3);
    const originLabelY = yOf(f15 ? 352.7 : 339.7);
    const originY = yOf(f15 ? 367.3 : 354.3);
    const ctnLabelY = yOf(f15 ? 377.7 : 364.7);
    const ctnY = yOf(f15 ? 393.3 : 380.3);
    const headY = yOf(f15 ? 417.2 : 403.2);
    const rowY = yOf(f15 ? 432.4 : 418.4, 7);
    const wipeCell = (labelY: number, valueY: number) => {
      const top = labelY + 9;
      const bot = valueY - 3;
      page.drawRectangle({ x: 20, y: bot, width: 556, height: Math.max(12, top - bot), color: white });
    };
    wipeCell(weightLabelY, weightY);
    wipeCell(vesselLabelY, vesselY15);
    wipeCell(originLabelY, originY);
    wipeCell(ctnLabelY, ctnY);
    page.drawRectangle({ x: 20, y: headY - 3, width: 556, height: 14, color: white });
    page.drawRectangle({ x: 20, y: rowY - 3, width: 556, height: f15 ? 56 : 62, color: white });
    drawSafeText(page, fonts, f15 ? 'CUSTOMS BROKER' : 'GROSS WEIGHT', 24, weightLabelY, 7, true, ink, 'left', 90);
    if (f15) {
      drawSafeText(page, fonts, 'GROSS WEIGHT', 212, weightLabelY, 7, true, ink, 'left', 70);
      drawSafeText(page, fonts, 'CHARGEABLE', 302, weightLabelY, 7, true, ink, 'left', 70);
    }
    drawSafeText(page, fonts, 'PACKAGES', f15 ? 392 : 113, weightLabelY, 7, true, ink, 'left', 56);
    drawSafeText(page, fonts, 'VOLUME', f15 ? 482 : 203, weightLabelY, 7, true, ink, 'left', 48);
    drawSafeText(page, fonts, 'VESSEL / VOYAGE / IMO(LLOYDS)', 24, vesselLabelY, 6.6, true, ink, 'left', 160);
    drawSafeText(page, fonts, 'OCEAN BILL OF LADING', f15 ? 302 : 301, vesselLabelY, 6.6, true, ink, 'left', 120);
    drawSafeText(page, fonts, 'HOUSE BILL OF LADING', f15 ? 437 : 436, vesselLabelY, 6.6, true, ink, 'left', 120);
    drawSafeText(page, fonts, 'ORIGIN', 24, originLabelY, 7, true, ink, 'left', 48);
    drawSafeText(page, fonts, 'ETD', f15 ? 207 : 206, originLabelY, 7, true, ink, 'left', 28);
    drawSafeText(page, fonts, 'DESTINATION', f15 ? 302 : 301, originLabelY, 7, true, ink, 'left', 80);
    drawSafeText(page, fonts, 'ETA', f15 ? 482 : 481, originLabelY, 7, true, ink, 'left', 28);
    drawSafeText(page, fonts, 'CONTAINERS', 24, ctnLabelY, 7, true, ink, 'left', 80);
    if (data.grossWeight) {
      drawSafeText(page, fonts, String(data.grossWeight), f15 ? 212 : 24, weightY, 7.2, false, ink, 'left', 70);
    }
    if (data.pieces) {
      drawSafeText(page, fonts, String(data.pieces), f15 ? 392 : 113, weightY, 7.2, false, ink, 'left', 50);
    }
    if (data.measurement) {
      drawSafeText(page, fonts, String(data.measurement), f15 ? 482 : 203, weightY, 7.2, false, ink, 'left', 50);
    }
    if (data.vesselFlight) drawSafeText(page, fonts, String(data.vesselFlight), 24, vesselY15, 7.2, false, ink, 'left', 150);
    if (data.mblNo || data.mawbNo) {
      drawSafeText(page, fonts, String(data.mblNo || data.mawbNo), f15 ? 302 : 301, vesselY15, 7.2, false, ink, 'left', 120);
    }
    if (data.hblNo || data.hawbNo) {
      drawSafeText(page, fonts, String(data.hblNo || data.hawbNo), f15 ? 437 : 436, vesselY15, 7.2, false, ink, 'left', 120);
    }
    const origin = String(data.portOfLoading || data.placeOfReceipt || '').trim();
    const dest = String(data.portOfDischarge || data.placeOfDelivery || '').trim();
    if (origin) drawSafeText(page, fonts, origin, 24, originY, 7.2, false, ink, 'left', 160);
    if (data.etd) drawSafeText(page, fonts, String(data.etd), f15 ? 207 : 206, originY, 7.2, false, ink, 'left', 80);
    if (dest) drawSafeText(page, fonts, dest, f15 ? 302 : 301, originY, 7.2, false, ink, 'left', 160);
    if (data.eta) drawSafeText(page, fonts, String(data.eta), f15 ? 482 : 481, originY, 7.2, false, ink, 'left', 80);
    const ctns = String(data.containerNo || '').split(/[,;|/]+/).map((part) => part.trim()).filter(Boolean).join(', ');
    if (ctns) drawSafeText(page, fonts, ctns, 24, ctnY, 7.2, false, ink, 'left', 520);
    if (f15) {
      drawSafeText(page, fonts, 'Charge Details', 144, headY, 7, true, ink, 'left', 80);
      drawSafeText(page, fonts, 'Rate/Unit', 349.4, headY, 7, true, ink, 'left', 50);
      drawSafeText(page, fonts, 'Qty', 440.3, headY, 7, true, ink, 'left', 24);
      drawSafeText(page, fonts, live ? `Total Amt (${live})` : 'Total Amt', 500, headY, 6.4, true, ink, 'left', 72);
    } else {
      drawSafeText(page, fonts, 'Charge Details', 84, headY, 7, true, ink, 'left', 80);
      drawSafeText(page, fonts, 'Cur.', 204, headY, 7, true, ink, 'left', 24);
      drawSafeText(page, fonts, 'Rate/Unit', 239.4, headY, 7, true, ink, 'left', 42);
      drawSafeText(page, fonts, 'Qty', 303.8, headY, 7, true, ink, 'left', 20);
      drawSafeText(page, fonts, 'Curr Amount', 334.3, headY, 6.4, true, ink, 'left', 52);
      drawSafeText(page, fonts, 'Ex.Rate', 400.8, headY, 6.6, true, ink, 'left', 36);
      drawSafeText(page, fonts, 'Amount', 455.9, headY, 7, true, ink, 'left', 36);
      drawSafeText(page, fonts, live ? `Total Amt (${live})` : 'Total Amt', 500, headY, 6.2, true, ink, 'left', 72);
    }
    const charge = (data.lines || [])[0];
    if (charge) {
      drawSafeText(page, fonts, String(charge.description || ''), 24, rowY, 7.2, false, ink, 'left', 150);
      if (!f15) {
        const cur = String(charge.currency || live || '').trim();
        if (cur) drawSafeText(page, fonts, cur, 204, rowY, 7, false, ink, 'left', 28);
        const rate = invoiceChargeUnitRate(charge);
        if (rate) drawSafeText(page, fonts, rate, 239, rowY, 6.6, false, ink, 'left', 48);
        if (charge.qty) drawSafeText(page, fonts, String(charge.qty), 304, rowY, 7, false, ink, 'left', 18);
        if (charge.amount) drawSafeText(page, fonts, String(charge.amount), 334, rowY, 6.8, false, ink, 'left', 50);
        drawSafeText(page, fonts, invoiceChargeExchangeRate(charge, data), 400, rowY, 6.4, false, ink, 'left', 42);
        if (charge.amount) drawSafeText(page, fonts, String(charge.amount), 456, rowY, 6.8, false, ink, 'left', 46);
      } else {
        const rate = invoiceChargeUnitRate(charge);
        if (rate) drawSafeText(page, fonts, rate, 349, rowY, 6.8, false, ink, 'left', 56);
        if (charge.qty) drawSafeText(page, fonts, String(charge.qty), 440, rowY, 7, false, ink, 'left', 20);
      }
      if (charge.amount) drawSafeText(page, fonts, String(charge.amount), 510, rowY, 7, false, ink, 'right', 62);
    }
    const rule = rgb(0.2, 0.2, 0.22);
    const gridTop = headY + 10;
    const gridBot = rowY - 8;
    page.drawLine({ start: { x: 20, y: gridTop }, end: { x: 576, y: gridTop }, thickness: 0.5, color: rule });
    page.drawLine({ start: { x: 20, y: headY - 4 }, end: { x: 576, y: headY - 4 }, thickness: 0.45, color: rule });
    page.drawLine({ start: { x: 20, y: gridBot }, end: { x: 576, y: gridBot }, thickness: 0.5, color: rule });
    const cols = f15 ? [20, 340, 430, 500, 576] : [20, 198, 236, 300, 330, 396, 450, 508, 576];
    for (const x of cols) {
      page.drawLine({ start: { x, y: gridBot }, end: { x, y: gridTop }, thickness: 0.4, color: rule });
    }
    const printedJ = String(data.printedDate || defaultPrintedDate()).trim();
    page.drawRectangle({ x: 244, y: 20, width: 150, height: 12, color: white });
    drawSafeText(page, fonts, 'Printed Date :', 245.2, 22.4, 7, false, ink, 'left', 62);
    if (printedJ) drawSafeText(page, fonts, printedJ, 308, 22.4, 6.6, false, ink, 'left', 84);
  }

  if (false && /^INVOICE_REPORT_FORMAT_15_INVOICE_FCY$/i.test(face.code)) {
    finishInvoiceJasperLikeCargo(page, fonts, face, data, {
      goodsY: 294.3,
      weightLabelY: 318.3,
      vesselLabelY: 342.3,
      originLabelY: 367.3,
      containerLabelY: 393.3,
      chargeHeaderY: 424.7,
      chargeRowY: 438.4,
      currency: live,
      simple: true,
    });
  }

  if (false && /^INVOICE_REPORT_FORMAT_17_INVOICE_JASPER$/i.test(face.code)) {
    finishInvoiceJasperLikeCargo(page, fonts, face, data, {
      goodsY: 281.3,
      weightLabelY: 305.3,
      vesselLabelY: 329.3,
      originLabelY: 354.3,
      containerLabelY: 380.3,
      chargeHeaderY: 414.5,
      chargeRowY: 428.8,
      currency: live || '',
      simple: false,
    });
  }

  if (/^INVOICE_REPORT_FORMAT_16_/i.test(face.code)) {
    const remarks = facePage.texts.find((run) => /^Remarks\b/i.test(String(run[0] || '').trim()));
    const narr = facePage.texts.find((run) => /^Narration\b/i.test(String(run[0] || '').trim()));
    const remarksY = remarks?.[2] || invoicePinPdfY(page, 319.8);
    const narrY = narr?.[2] || remarksY;
    page.drawRectangle({ x: 18, y: remarksY - 3, width: 90, height: 12, color: white });
    page.drawRectangle({ x: 292, y: narrY - 3, width: 80, height: 12, color: white });
    drawSafeText(page, fonts, 'Remarks', remarks?.[1] || 24, remarksY, 7.2, false, ink, 'left', 52);
    drawSafeText(page, fonts, ':', 94, remarksY, 7.2, false, ink, 'left', 8);
    drawSafeText(page, fonts, 'Narration', narr?.[1] || 304, narrY, 7.2, false, ink, 'left', 58);
    drawSafeText(page, fonts, ':', 390, narrY, 7.2, false, ink, 'left', 8);
    const mbl = facePage.texts.find((run) => /^MBL/i.test(String(run[0] || '').trim()));
    if (mbl && (data.mblNo || data.mawbNo)) {
      drawSafeText(page, fonts, String(data.mblNo || data.mawbNo), 99, mbl[2] || 0, 7.2, false, ink, 'left', 160);
    }
    const client = (data.billToLines || []).filter(Boolean).join(' ');
    if (client) {
      page.drawRectangle({ x: 96, y: 648, width: 200, height: 42, color: white });
      page.drawRectangle({ x: 230, y: 700, width: 140, height: 16, color: white });
      drawSafeText(page, fonts, 'TAX INVOICE', 252.8, 706.4, 11, true, ink, 'left', 110);
      invoiceRepairWrap(fonts, client, 6.4, 188).slice(0, 4).forEach((line, index) => {
        drawSafeText(page, fonts, line, 99, 684.2 - index * 8, 6.4, false, ink, 'left', 188);
      });
    }
    page.drawRectangle({ x: 22, y: 248, width: 550, height: 52, color: white });
    const terms16 = [
      'Payment shall be made for full amount on or prior to due date, free of charges, without any deductions',
      'All bank charges are for the account of the paying remitter',
      'Telex Released issued in USA: Please note that a local service charge of $50 applies, in addition to any carrier fees for telex release.',
      'Payment before Delivery of Bill of Lading (Export) or containers (Import)',
      'Please use Invoice Number or BL number for reference during payment',
    ];
    let termY = 332;
    for (const term of terms16) {
      for (const line of invoiceRepairWrap(fonts, term, 6.6, 540)) {
        drawSafeText(page, fonts, line, 25, termY, 6.6, false, ink, 'left', 540);
        termY -= 8.2;
      }
    }
    const printed16 = String(data.printedDate || defaultPrintedDate()).trim();
    page.drawRectangle({ x: 244, y: 84, width: 160, height: 12, color: white });
    drawSafeText(page, fonts, 'Printed Date :', 245.2, 86.4, 7, false, ink, 'left', 62);
    if (printed16) drawSafeText(page, fonts, printed16, 308, 86.4, 6.6, false, ink, 'left', 90);
  }

  if (/^INVOICE_REPORT_FORMAT_18_/i.test(face.code)) {
    const headBlue = rgb(177 / 255, 224 / 255, 1);
    const headTop = invoicePinPdfY(page, 271);
    const headBot = invoicePinPdfY(page, 293);
    const rowBot = invoicePinPdfY(page, 315.7);
    page.drawRectangle({ x: 16, y: headBot, width: 562, height: headTop - headBot, color: headBlue });
    const topY = invoicePinPdfY(page, 281.3);
    const botY = invoicePinPdfY(page, 290.4);
    const midY = invoicePinPdfY(page, 285.9);
    const headers18: Array<[string, string, number]> = [
      ['Load', 'Date', 26],
      ['Delivery', 'Date', 64],
      ['DN-', 'REF', 397],
      ['VAT', '%', 425],
      ['TAX', 'Amount', 492],
      ['Total', 'Charges', 537],
    ];
    for (const [top, bot, x] of headers18) {
      drawSafeText(page, fonts, top, x, topY, 6.4, true, ink, 'left', 40);
      drawSafeText(page, fonts, bot, x, botY, 6.4, true, ink, 'left', 40);
    }
    drawSafeText(page, fonts, 'Origin', 107, midY, 6.4, true, ink, 'left', 28);
    drawSafeText(page, fonts, 'Destination', 140, midY, 6.4, true, ink, 'left', 42);
    drawSafeText(page, fonts, 'Truck#', 210, midY, 6.4, true, ink, 'left', 40);
    drawSafeText(page, fonts, 'Unit Type', 336, midY, 6.4, true, ink, 'left', 48);
    drawSafeText(page, fonts, 'Unit Rate', 447, midY, 6.4, true, ink, 'left', 38);
    page.drawRectangle({ x: 16.4, y: rowBot, width: 560, height: headBot - rowBot - 0.4, color: white });
    const rule18 = rgb(0.2, 0.2, 0.22);
    for (const x of [16, 54.5, 103.7, 133.1, 180.5, 317.4, 389.7, 419.7, 444.5, 484.1, 528.2, 577.4]) {
      page.drawLine({ start: { x, y: rowBot }, end: { x, y: headTop }, thickness: 0.45, color: rule18 });
    }
    page.drawLine({ start: { x: 16, y: headBot }, end: { x: 577.4, y: headBot }, thickness: 0.45, color: rule18 });
    page.drawLine({ start: { x: 16, y: rowBot }, end: { x: 577.4, y: rowBot }, thickness: 0.45, color: rule18 });
    const charge18 = (data.lines || [])[0];
    const valueY = invoicePinPdfY(page, 303.4);
    if (data.portOfLoading || data.pol) {
      drawSafeText(page, fonts, String(data.portOfLoading || data.pol), 107, valueY, 6.6, false, ink, 'left', 26);
    }
    if (data.portOfDischarge || data.pod) {
      drawSafeText(page, fonts, String(data.portOfDischarge || data.pod), 136, valueY, 6.6, false, ink, 'left', 42);
    }
    if (charge18?.description) {
      drawSafeText(page, fonts, String(charge18.description), 182.8, valueY, 6.8, false, ink, 'left', 130);
    }
    if (charge18?.amount) {
      const rate = invoiceChargeUnitRate(charge18);
      if (rate) drawSafeText(page, fonts, rate, 447, valueY, 6.4, false, ink, 'left', 34);
      drawSafeText(page, fonts, String(charge18.amount), 532, valueY, 6.8, false, ink, 'right', 42);
    }
    const printed18 = String(data.printedDate || defaultPrintedDate()).trim();
    page.drawRectangle({ x: 228, y: 31, width: 174, height: 12, color: rgb(247 / 255, 162 / 255, 28 / 255) });
    drawSafeText(page, fonts, 'Printed Date :', 232, 34.3, 6.4, false, rgb(1, 1, 1), 'left', 68);
    if (printed18) drawSafeText(page, fonts, printed18, 300, 34.3, 6.2, false, rgb(1, 1, 1), 'left', 96);
    page.drawRectangle({ x: 538, y: 14, width: 42, height: 14, color: white });
    drawSafeText(page, fonts, '1/1', 554, 16.2, 7, false, ink, 'left', 22);
  }

  if (/^INVOICE_REPORT_FORMAT_19_/i.test(face.code)) {
    page.drawRectangle({ x: 128, y: 706, width: 200, height: 14, color: white });
    page.drawRectangle({ x: 128, y: 646, width: 160, height: 14, color: white });
    page.drawRectangle({ x: 412, y: 646, width: 80, height: 14, color: white });
    if (data.measurement) {
      drawSafeText(page, fonts, String(data.measurement), 133.6, 648.4, 7.2, false, ink, 'left', 70);
    }
    if (data.vesselFlight) {
      drawSafeText(page, fonts, String(data.vesselFlight), 415, 692.5, 7.2, false, ink, 'left', 150);
    }
    const etdEta = [data.etd, data.eta].filter(Boolean).join(' / ');
    if (etdEta) drawSafeText(page, fonts, etdEta, 415, 677.8, 7, false, ink, 'left', 155);
    const bills = [data.hblNo || data.hawbNo, data.mblNo || data.mawbNo].filter(Boolean).join(' / ');
    if (bills) {
      page.drawRectangle({ x: 412, y: 660, width: 168, height: 14, color: white });
      drawSafeText(page, fonts, bills, 415, 663.1, 7, false, ink, 'left', 160);
    }
  }

  if (/^INVOICE_REPORT_FORMAT_20_/i.test(face.code)) {
    const narr = [
      data.shipmentNumber || data.jobNumber || '',
      data.mblNo ? `MBL NO. ${data.mblNo}` : '',
      data.hblNo ? `HBL NO. ${data.hblNo}` : '',
    ].filter(Boolean);
    page.drawRectangle({ x: 132, y: 604, width: 162, height: 18, color: white });
    narr.slice(0, 2).forEach((line, index) => {
      drawSafeText(page, fonts, line, 134.2, 614.8 - index * 8, 6.6, false, ink, 'left', 156);
    });
    page.drawRectangle({ x: 132, y: 624, width: 162, height: 12, color: white });
    page.drawRectangle({ x: 412, y: 624, width: 162, height: 12, color: white });
    page.drawRectangle({ x: 412, y: 634, width: 162, height: 12, color: white });
    if (data.vesselFlight) {
      drawSafeText(page, fonts, String(data.vesselFlight), 134.2, 627.2, 7.2, false, ink, 'left', 150);
    }
    if (data.placeOfDelivery || data.pod) {
      drawSafeText(page, fonts, String(data.placeOfDelivery || data.pod), 415.2, 637.4, 7.2, false, ink, 'left', 150);
    }
    if (data.etd) drawSafeText(page, fonts, String(data.etd), 415.2, 627.2, 7.2, false, ink, 'left', 150);
    const total = invoiceLiveChargeTotal(data);
    page.drawRectangle({ x: 500, y: 448, width: 78, height: 16, color: white });
    if (total) drawSafeText(page, fonts, total, 504, 455.2, 6.6, false, ink, 'right', 68);
    page.drawRectangle({ x: 430, y: 372, width: 150, height: 36, color: white });
    page.drawRectangle({ x: 468, y: 386, width: 108, height: 14, color: rgb(177 / 255, 224 / 255, 1) });
    drawSafeText(page, fonts, 'Tax', 472.8, 389.6, 7.2, true, ink, 'left', 28);
    drawSafeText(page, fonts, live ? `Amount (${live})` : 'Amount', 512, 389.6, 7, true, ink, 'left', 62);
    page.drawRectangle({ x: 468, y: 368, width: 108, height: 16, color: white });
    page.drawLine({ start: { x: 468, y: 384 }, end: { x: 576, y: 384 }, thickness: 0.45, color: rgb(0.2, 0.2, 0.22) });
    page.drawLine({ start: { x: 468, y: 368 }, end: { x: 576, y: 368 }, thickness: 0.45, color: rgb(0.2, 0.2, 0.22) });
    page.drawLine({ start: { x: 468, y: 368 }, end: { x: 468, y: 400 }, thickness: 0.45, color: rgb(0.2, 0.2, 0.22) });
    page.drawLine({ start: { x: 512, y: 368 }, end: { x: 512, y: 400 }, thickness: 0.45, color: rgb(0.2, 0.2, 0.22) });
    page.drawLine({ start: { x: 576, y: 368 }, end: { x: 576, y: 400 }, thickness: 0.45, color: rgb(0.2, 0.2, 0.22) });
    if (total) {
      const words = invoiceAmountInWords(total, live || '');
      page.drawRectangle({ x: 16, y: 344, width: 560, height: 18, color: white });
      if (words) {
        const wordsW = fonts.latin.widthOfTextAtSize(words, 8);
        drawSafeText(page, fonts, words, Math.max(20, 297 - wordsW / 2), 351.4, 8, false, ink, 'left', 420);
      }
      drawSafeText(page, fonts, total, 500, 351.4, 8, true, ink, 'right', 74);
    }
    const printed20 = String(data.printedDate || defaultPrintedDate()).trim();
    page.drawRectangle({ x: 228, y: 31, width: 174, height: 12, color: rgb(247 / 255, 162 / 255, 28 / 255) });
    drawSafeText(page, fonts, 'Printed Date :', 232, 34.3, 6.4, false, rgb(1, 1, 1), 'left', 68);
    if (printed20) drawSafeText(page, fonts, printed20, 300, 34.3, 6.2, false, rgb(1, 1, 1), 'left', 96);
    page.drawRectangle({ x: 538, y: 14, width: 42, height: 14, color: white });
    drawSafeText(page, fonts, '1/1', 554, 16.2, 7, false, ink, 'left', 22);
    page.drawRectangle({ x: 14, y: 336, width: 48, height: 12, color: white });
    drawSafeText(page, fonts, 'Terms', 16.6, 339.5, 7.9, true, ink, 'left', 40);
    const ship20 = (data.shipperLines || []).filter(Boolean).join(', ');
    const cons20 = (data.consigneeLines || []).filter(Boolean).join(', ');
    if (ship20) {
      page.drawRectangle({ x: 130, y: 668, width: 168, height: 18, color: white });
      invoiceRepairWrap(fonts, ship20, 6.4, 160).slice(0, 2).forEach((line, index) => {
        drawSafeText(page, fonts, line, 134.2, 676.8 - index * 7.2, 6.4, false, ink, 'left', 160);
      });
    }
    if (cons20) {
      page.drawRectangle({ x: 410, y: 668, width: 168, height: 18, color: white });
      invoiceRepairWrap(fonts, cons20, 6.4, 160).slice(0, 2).forEach((line, index) => {
        drawSafeText(page, fonts, line, 415.2, 676.8 - index * 7.2, 6.4, false, ink, 'left', 160);
      });
    }
  }

  if (/^INVOICE_REPORT_FORMAT_3_/i.test(face.code)) {
    const printed3 = String(data.printedDate || defaultPrintedDate()).trim();
    page.drawRectangle({ x: 250, y: 34, width: 150, height: 12, color: rgb(1, 0.75, 0.2) });
    if (printed3) drawSafeText(page, fonts, printed3, 256, 36.4, 6.6, false, rgb(1, 1, 1), 'left', 130);
  }

  if (/^INVOICE_REPORT_FORMAT_8_/i.test(face.code)) {
    const printed8 = String(data.printedDate || defaultPrintedDate()).trim();
    const dateY = invoicePinPdfY(page, 815.4);
    page.drawRectangle({ x: 18, y: 16, width: 560, height: 22, color: white });
    drawSafeText(page, fonts, 'Printed By :', 22, dateY, 7, false, ink, 'left', 52);
    const by8 = String(data.printedBy || data.companyEmail || '').trim();
    if (by8) drawSafeText(page, fonts, by8, 68, dateY, 6.6, false, ink, 'left', 150);
    drawSafeText(page, fonts, 'Printed Date :', 245.2, dateY, 7, false, ink, 'left', 62);
    if (printed8) drawSafeText(page, fonts, printed8, 308, dateY, 6.6, false, ink, 'left', 90);
    drawSafeText(page, fonts, 'Page 1 of 1', 500, dateY, 7, false, ink, 'left', 70);
    const bankShift = invoiceFooterShiftAmount(page, 'y');
    const bankTop = 273.4 - bankShift;
    page.drawRectangle({ x: 22, y: bankTop - 36, width: 156, height: 48, color: white });
    page.drawRectangle({ x: 180, y: bankTop - 36, width: 130, height: 48, color: white });
    const company8 = String(data.companyName || '').trim();
    const addr8 = String(data.companyAddress || '')
      .split(/[,\n]/)
      .map((part) => part.trim())
      .filter(Boolean);
    const packed8: string[] = [];
    let line8 = '';
    for (const phrase of addr8) {
      const next = line8 ? `${line8}, ${phrase}` : phrase;
      if (line8 && fonts.latin.widthOfTextAtSize(next, 7) > 150) {
        packed8.push(line8);
        line8 = phrase;
      } else line8 = next;
    }
    if (line8) packed8.push(line8);
    [company8, ...packed8].filter(Boolean).slice(0, 4).forEach((line, index) => {
      drawSafeText(page, fonts, line, 25, bankTop - index * 7.9, 7, index === 0, ink, 'left', 150);
    });
    (
      [
        ['ACCOUNT', 273.4],
        ['SWIFT ID', 265.5],
        ['WIRE TRANSFER ROUTING', 257.5],
        ['ACH/DOMESTIC/ABA ROUTING', 249.6],
      ] as Array<[string, number]>
    ).forEach(([label, y]) => {
      drawSafeText(page, fonts, label, 185, y - bankShift, 7, false, ink, 'left', 124);
    });
  }

  const printedLive = String(data.printedDate || defaultPrintedDate()).trim();
  const stampLineDate = (labelY: number) => {
    page.drawRectangle({ x: 286, y: labelY - 2, width: 110, height: 11, color: white });
    if (printedLive) drawSafeText(page, fonts, printedLive, 288, labelY, 6.6, false, ink, 'left', 100);
  };
  const stampChipDate = (baseline: number) => {
    page.drawRectangle({ x: 228, y: baseline - 3.2, width: 176, height: 12, color: rgb(247 / 255, 162 / 255, 28 / 255) });
    drawSafeText(page, fonts, 'Printed Date :', 232, baseline, 6.4, false, rgb(1, 1, 1), 'left', 68);
    if (printedLive) drawSafeText(page, fonts, printedLive, 300, baseline, 6.2, false, rgb(1, 1, 1), 'left', 96);
    page.drawRectangle({ x: 536, y: 12, width: 46, height: 16, color: white });
    drawSafeText(page, fonts, '1/1', 554, 16.2, 7, false, ink, 'left', 22);
  };
  if (/^INVOICE_REPORT_FORMAT_4_/i.test(face.code)) stampLineDate(invoicePinPdfY(page, 818.3));
  if (/^INVOICE_REPORT_FORMAT_9_/i.test(face.code)) stampLineDate(invoicePinPdfY(page, 818.8));
  if (/^INVOICE_REPORT_FORMAT_10_/i.test(face.code)) stampLineDate(invoicePinPdfY(page, 813.3));
  if (/^INVOICE_REPORT_FORMAT_6_/i.test(face.code)) stampChipDate(invoicePinPdfY(page, 807.6));
  if (/^INVOICE_REPORT_FORMAT_7_/i.test(face.code)) stampChipDate(invoicePinPdfY(page, 808.7));
  if (/^INVOICE_REPORT_FORMAT_11_/i.test(face.code)) stampChipDate(invoicePinPdfY(page, 808.7));
  if (/^INVOICE_REPORT_FORMAT_19_/i.test(face.code)) stampChipDate(invoicePinPdfY(page, 811.0));
  if (/^INVOICE_REPORT_FORMAT_3_/i.test(face.code)) stampChipDate(invoicePinPdfY(page, 808.7));

  if (/^INVOICE_REPORT_FORMAT_4_/i.test(face.code) && (data.hblNo || data.hawbNo)) {
    const hblLabel = facePage.texts.find((run) => /^HBL/i.test(String(run[0] || '').trim()));
    const hblY = (hblLabel?.[2] || 621.4) - invoiceMetaShiftAt(page, hblLabel?.[2] || 621.4);
    page.drawRectangle({ x: 392, y: hblY - 2, width: 180, height: 12, color: white });
    drawSafeText(page, fonts, String(data.hblNo || data.hawbNo), 396, hblY, 7.4, false, ink, 'left', 170);
  }

  if (/^INVOICE_REPORT_FORMAT_21_/i.test(face.code)) {
    const headY = invoicePinPdfY(page, 323.2);
    const blue = rgb(15 / 255, 77 / 255, 150 / 255);
    page.drawRectangle({ x: 16, y: headY - 16, width: 562, height: 36, color: blue });
    const whiteInk = rgb(1, 1, 1);
    drawSafeText(page, fonts, 'Charges', 120, headY, 7.2, true, whiteInk, 'left', 70);
    drawSafeText(page, fonts, 'GRN / GDN No', 250, headY, 6.6, true, whiteInk, 'left', 68);
    drawSafeText(page, fonts, 'Client Ref No.', 322, headY, 6.6, true, whiteInk, 'left', 70);
    drawSafeText(page, fonts, 'Unit', 406, headY, 7, true, whiteInk, 'left', 28);
    drawSafeText(page, fonts, 'Qty', 472, headY, 7, true, whiteInk, 'left', 22);
    drawSafeText(page, fonts, 'Amount', 512, headY + 4, 6.4, true, whiteInk, 'left', 32);
    drawSafeText(page, fonts, '/ Qty', 516, headY - 5, 6.2, true, whiteInk, 'left', 28);
    drawSafeText(page, fonts, live ? `Amount (${live})` : 'Amount', 546, headY, 6.2, true, whiteInk, 'left', 40);
    const cons21 = (data.consigneeLines || []).filter(Boolean).join(', ');
    if (cons21) {
      const consY = 668;
      page.drawRectangle({ x: 126, y: consY - 8, width: 230, height: 20, color: white });
      invoiceRepairWrap(fonts, cons21, 6.6, 220).slice(0, 2).forEach((line, index) => {
        drawSafeText(page, fonts, line, 128, consY - index * 7.4, 6.6, false, ink, 'left', 220);
      });
    }
  }

  if (false && /^INVOICE_REPORT_FORMAT_16_/i.test(face.code)) {
    page.drawRectangle({ x: 18, y: 332, width: 250, height: 14, color: white });
    drawSafeText(page, fonts, 'ELECTRONIC & WIRE TRANSFER INFORMATION', 25, 336.6, 8, true, ink, 'left', 250);
    page.drawRectangle({ x: 22, y: 292, width: 158, height: 42, color: white });
    const company16 = String(data.companyName || '').trim();
    const addr16 = String(data.companyAddress || '')
      .split(/[,\n]/)
      .map((part) => part.trim())
      .filter(Boolean);
    const packed16: string[] = [];
    let line16 = '';
    for (const phrase of addr16) {
      const next = line16 ? `${line16}, ${phrase}` : phrase;
      if (line16 && fonts.latin.widthOfTextAtSize(next, 7) > 150) {
        packed16.push(line16);
        line16 = phrase;
      } else line16 = next;
    }
    if (line16) packed16.push(line16);
    [company16, ...packed16].filter(Boolean).slice(0, 4).forEach((line, index) => {
      drawSafeText(page, fonts, line, 25, 328.6 - index * 8, 7, index === 0, ink, 'left', 150);
    });
    (
      [
        ['ACCOUNT', 328.6],
        ['SWIFT ID', 320.6],
        ['WIRE TRANSFER ROUTING', 312.6],
        ['ACH/DOMESTIC/ABA ROUTING', 304.6],
      ] as Array<[string, number]>
    ).forEach(([label, y]) => {
      drawSafeText(page, fonts, label, 185, y, 7, false, ink, 'left', 130);
    });
    page.drawRectangle({ x: 18, y: 236, width: 560, height: 68, color: white });
    const terms16b = [
      'Payment shall be made for full amount on or prior to due date, free of charges, without any deductions',
      'All bank charges are for the account of the paying remitter',
      'Telex Released issued in USA: Please note that a local service charge of $50 applies, in addition to any carrier fees for telex release.',
      'Payment before Delivery of Bill of Lading (Export) or containers (Import)',
      'Please use Invoice Number or BL number for reference during payment',
    ];
    let termYb = 288;
    for (const term of terms16b) {
      for (const line of invoiceRepairWrap(fonts, term, 6.6, 540)) {
        drawSafeText(page, fonts, line, 25, termYb, 6.6, false, ink, 'left', 540);
        termYb -= 8;
      }
    }
  }

  if (/^INVOICE_REPORT_FORMAT_10_/i.test(face.code)) {
    const heading10 = facePage.texts.find((run) =>
      /^ELECTRONIC\s*&\s*WIRE TRANSFER INFORMATION$/i.test(String(run[0] || '').trim()),
    );
    const headingY10 = (heading10?.[2] || 390.6) - invoiceFooterShiftAmount(page, 'y');
    page.drawRectangle({ x: 18, y: headingY10 - 3, width: 280, height: 14, color: white });
    drawSafeText(page, fonts, 'ELECTRONIC & WIRE TRANSFER INFORMATION', 25, headingY10, 8, true, ink, 'left', 270);
    page.drawRectangle({ x: 18, y: headingY10 - 108, width: 560, height: 62, color: white });
    const terms10 = [
      'Payment shall be made for full amount on or prior to due date, free of charges, without any deductions',
      'All bank charges are for the account of the paying remitter',
      'Telex Released issued in USA: Please note that a local service charge of $50 applies, in addition to any carrier fees for telex release.',
      'Payment before Delivery of Bill of Lading (Export) or containers (Import)',
      'Please use Invoice Number or BL number for reference during payment',
    ];
    let termY10 = headingY10 - 52;
    for (const term of terms10) {
      for (const line of invoiceRepairWrap(fonts, term, 7, 545)) {
        drawSafeText(page, fonts, line, 25, termY10, 7, false, ink, 'left', 545);
        termY10 -= 8.4;
      }
    }
  }

  if (/^INVOICE_REPORT_FORMAT_11_/i.test(face.code)) {
    const shift11 = invoiceFooterShiftAmount(page, 'y');
    page.drawRectangle({ x: 14, y: 168 - shift11, width: 566, height: 52, color: white });
    const terms11 = [
      'Payment shall be made for full amount on or prior to due date, free of charges, without any deductions',
      'All bank charges are for the account of the paying remitter',
      'Telex Released issued in USA: Please note that a local service charge of $50 applies, in addition to any carrier fees for telex release.',
      'Payment before Delivery of Bill of Lading (Export) or containers (Import)',
      'Please use Invoice Number or BL number for reference during payment',
    ];
    let termY11 = 214 - shift11;
    for (const term of terms11) {
      for (const line of invoiceRepairWrap(fonts, term, 7, 550)) {
        drawSafeText(page, fonts, line, 16.6, termY11, 7, false, ink, 'left', 550);
        termY11 -= 8.2;
      }
    }
  }

  if (/^INVOICE_REPORT_FORMAT_20_/i.test(face.code)) {
    page.drawRectangle({ x: 180, y: 430, width: 220, height: 16, color: white });
  }

  if (/^INVOICE_REPORT_FORMAT_4_/i.test(face.code)) {
    const hblLabel = facePage.texts.find((run) => /^HBL/i.test(String(run[0] || '').trim()));
    const hblY = (hblLabel?.[2] || 621.4) - invoiceMetaShiftAt(page, hblLabel?.[2] || 621.4);
    page.drawRectangle({ x: 378, y: hblY - 2, width: 196, height: 12, color: white });
    if (data.hblNo || data.hawbNo) {
      drawSafeText(page, fonts, String(data.hblNo || data.hawbNo), 396, hblY, 7.4, false, ink, 'left', 170);
    }
    const heading4 = facePage.texts.find((run) =>
      /^ELECTRONIC\s*&\s*WIRE TRANSFER INFORMATION$/i.test(String(run[0] || '').trim()),
    );
    if (heading4) {
      const hy = (heading4[2] || 0) - invoiceFooterShiftAmount(page, 'y');
      page.drawRectangle({ x: 180, y: hy - 42, width: 150, height: 40, color: white });
      (
        [
          ['ACCOUNT', 0],
          ['SWIFT ID', 8],
          ['WIRE TRANSFER ROUTING', 16],
          ['ACH/DOMESTIC/ABA ROUTING', 24],
        ] as Array<[string, number]>
      ).forEach(([label, drop]) => {
        drawSafeText(page, fonts, label, 198, hy - 8 - drop, 7, false, ink, 'left', 124);
      });
    }
  }

  if (/^INVOICE_REPORT_FORMAT_8_/i.test(face.code)) {
    const heading8 = facePage.texts.find((run) =>
      /^ELECTRONIC\s*&\s*WIRE TRANSFER INFORMATION$/i.test(String(run[0] || '').trim()),
    );
    const hy = (heading8?.[2] || 281.8) - invoiceFooterShiftAmount(page, 'y');
    page.drawRectangle({ x: 22, y: hy - 2, width: 280, height: 12, color: white });
    drawSafeText(page, fonts, 'ELECTRONIC & WIRE TRANSFER INFORMATION', 25, hy, 8, true, ink, 'left', 270);
  }

  if (/^INVOICE_REPORT_FORMAT_18_/i.test(face.code) || /^INVOICE_REPORT_FORMAT_6_/i.test(face.code)) {
    const by = String(data.printedBy || data.companyEmail || '').trim();
    const base = /^INVOICE_REPORT_FORMAT_18_/i.test(face.code) ? 34.3 : invoicePinPdfY(page, 807.6);
    page.drawRectangle({ x: 16, y: base - 3.2, width: 206, height: 12, color: rgb(15 / 255, 77 / 255, 150 / 255) });
    drawSafeText(page, fonts, 'Printed By :', 20, base, 6.4, false, rgb(1, 1, 1), 'left', 58);
    if (by) drawSafeText(page, fonts, by, 78, base, 6.2, false, rgb(1, 1, 1), 'left', 138);
  }

  finishInvoiceLiveFaceCloser(page, fonts, face, data);
}

function finishInvoiceJasperLikeCargo(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  spec: {
    goodsY: number;
    weightLabelY: number;
    vesselLabelY: number;
    originLabelY: number;
    containerLabelY: number;
    chargeHeaderY: number;
    chargeRowY: number;
    currency: string;
    simple: boolean;
  },
): void {
  const ink = rgb(0.05, 0.05, 0.08);
  const white = rgb(1, 1, 1);
  const yGoods = invoicePinPdfY(page, spec.goodsY);
  const yWeight = invoicePinPdfY(page, spec.weightLabelY);
  const yVessel = invoicePinPdfY(page, spec.vesselLabelY);
  const yOrigin = invoicePinPdfY(page, spec.originLabelY);
  const yCtn = invoicePinPdfY(page, spec.containerLabelY);
  const yHead = invoicePinPdfY(page, spec.chargeHeaderY);
  const yRow = invoicePinPdfY(page, spec.chargeRowY);
  page.drawRectangle({ x: 20, y: yGoods - 3, width: 555, height: 12, color: white });
  page.drawRectangle({ x: 20, y: yWeight - 16, width: 555, height: 28, color: white });
  page.drawRectangle({ x: 20, y: yVessel - 16, width: 555, height: 28, color: white });
  page.drawRectangle({ x: 20, y: yOrigin - 16, width: 555, height: 28, color: white });
  page.drawRectangle({ x: 20, y: yCtn - 16, width: 555, height: 28, color: white });
  page.drawRectangle({ x: 20, y: yRow - 4, width: 555, height: 28, color: white });
  if (data.commodity) drawSafeText(page, fonts, String(data.commodity), 25, yGoods, 7.2, false, ink, 'left', 520);
  const weightLabelX = spec.simple ? 24 : 24;
  drawSafeText(page, fonts, spec.simple ? 'CUSTOMS BROKER' : 'GROSS WEIGHT', weightLabelX, yWeight + 12, 7, true, ink, 'left', 90);
  drawSafeText(page, fonts, spec.simple ? 'GROSS WEIGHT' : 'PACKAGES', spec.simple ? 212 : 113, yWeight + 12, 7, true, ink, 'left', 70);
  if (spec.simple) drawSafeText(page, fonts, 'CHARGEABLE', 302, yWeight + 12, 7, true, ink, 'left', 70);
  drawSafeText(page, fonts, 'PACKAGES', spec.simple ? 392 : 113, yWeight + 12, 7, true, ink, 'left', 60);
  drawSafeText(page, fonts, 'VOLUME', spec.simple ? 482 : 203, yWeight + 12, 7, true, ink, 'left', 50);
  if (data.grossWeight) {
    drawSafeText(page, fonts, String(data.grossWeight), spec.simple ? 212 : 24, yWeight, 7.2, false, ink, 'left', 70);
  }
  if (data.pieces) {
    drawSafeText(page, fonts, String(data.pieces), spec.simple ? 392 : 113, yWeight, 7.2, false, ink, 'left', 50);
  }
  if (data.measurement) {
    drawSafeText(page, fonts, String(data.measurement), spec.simple ? 482 : 203, yWeight, 7.2, false, ink, 'left', 50);
  }
  drawSafeText(page, fonts, 'VESSEL / VOYAGE / IMO(LLOYDS)', 24, yVessel + 12, 6.6, true, ink, 'left', 160);
  drawSafeText(page, fonts, 'OCEAN BILL OF LADING', 302, yVessel + 12, 6.6, true, ink, 'left', 120);
  drawSafeText(page, fonts, 'HOUSE BILL OF LADING', 437, yVessel + 12, 6.6, true, ink, 'left', 120);
  if (data.vesselFlight) drawSafeText(page, fonts, String(data.vesselFlight), 24, yVessel, 7.2, false, ink, 'left', 160);
  if (data.mblNo || data.mawbNo) {
    drawSafeText(page, fonts, String(data.mblNo || data.mawbNo), 302, yVessel, 7.2, false, ink, 'left', 120);
  }
  if (data.hblNo || data.hawbNo) {
    drawSafeText(page, fonts, String(data.hblNo || data.hawbNo), 437, yVessel, 7.2, false, ink, 'left', 120);
  }
  drawSafeText(page, fonts, 'ORIGIN', 24, yOrigin + 12, 7, true, ink, 'left', 50);
  drawSafeText(page, fonts, 'ETD', 207, yOrigin + 12, 7, true, ink, 'left', 28);
  drawSafeText(page, fonts, 'DESTINATION', 302, yOrigin + 12, 7, true, ink, 'left', 80);
  drawSafeText(page, fonts, 'ETA', 482, yOrigin + 12, 7, true, ink, 'left', 28);
  const origin = String(data.portOfLoading || data.placeOfReceipt || '').trim();
  const dest = String(data.portOfDischarge || data.placeOfDelivery || '').trim();
  if (origin) drawSafeText(page, fonts, origin, 24, yOrigin, 7.2, false, ink, 'left', 170);
  if (data.etd) drawSafeText(page, fonts, String(data.etd), 207, yOrigin, 7.2, false, ink, 'left', 80);
  if (dest) drawSafeText(page, fonts, dest, 302, yOrigin, 7.2, false, ink, 'left', 160);
  if (data.eta) drawSafeText(page, fonts, String(data.eta), 482, yOrigin, 7.2, false, ink, 'left', 80);
  drawSafeText(page, fonts, 'CONTAINERS', 24, yCtn + 12, 7, true, ink, 'left', 80);
  const containers = String(data.containerNo || '')
    .split(/[,;|/]+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .join(', ');
  if (containers) drawSafeText(page, fonts, containers, 24, yCtn, 7.2, false, ink, 'left', 520);
  const line = (data.lines || [])[0];
  if (!line) return;
  drawSafeText(page, fonts, String(line.description || ''), 24, yRow, 7.2, false, ink, 'left', 120);
  if (!spec.simple) {
    const cur = String(line.currency || spec.currency || '').trim();
    if (cur) drawSafeText(page, fonts, cur, 204, yRow, 7, false, ink, 'left', 28);
    const rate = invoiceChargeUnitRate(line);
    if (rate) drawSafeText(page, fonts, rate, 239, yRow, 6.6, false, ink, 'left', 42);
    if (line.qty) drawSafeText(page, fonts, String(line.qty), 304, yRow, 7, false, ink, 'left', 18);
    if (line.amount) drawSafeText(page, fonts, String(line.amount), 334, yRow, 6.8, false, ink, 'left', 46);
    drawSafeText(page, fonts, invoiceChargeExchangeRate(line, data), 400, yRow, 6.4, false, ink, 'left', 40);
    if (line.amount) drawSafeText(page, fonts, String(line.amount), 456, yRow, 6.8, false, ink, 'left', 42);
  } else {
    const rate = invoiceChargeUnitRate(line);
    if (rate) drawSafeText(page, fonts, rate, 349, yRow, 6.8, false, ink, 'left', 50);
    if (line.qty) drawSafeText(page, fonts, String(line.qty), 440, yRow, 7, false, ink, 'left', 20);
  }
  if (line.amount) drawSafeText(page, fonts, String(line.amount), 512, yRow, 7, false, ink, 'right', 60);
  void face;
  void yHead;
}

/** Last bound pass for official invoice faces that still leak pin samples or INR headers. */
function finalizeInvoiceBoundSectionFace(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  frame?: PageFrame | null,
): void {
  if (!data.entityBound) return;
  const inkColor = rgb(0.05, 0.05, 0.08);
  const live = String(data.currencyCode || data.currency || '').trim().toUpperCase();
  const facePage = face.pages[0];
  if (!facePage) return;

  if (/^INVOICE_REPORT_FORMAT_5_/i.test(face.code)) {
    const narrY = 624.6 - invoiceMetaShiftAt(page, 624.6);
    const refY = 596.4 - invoiceMetaShiftAt(page, 596.4);
    const igmY = 586.2 - invoiceMetaShiftAt(page, 586.2);
    page.drawRectangle({
      x: 16,
      y: Math.min(igmY, 548) - 2,
      width: 286,
      height: Math.max(36, 630 - Math.min(igmY, 548)),
      color: rgb(1, 1, 1),
    });
    drawSafeText(page, fonts, 'Narration', 20.6, narrY, 7.9, false, inkColor, 'left', 70);
    drawSafeText(page, fonts, ':', 126.9, narrY, 7.9, false, inkColor, 'left', 10);
    const refs = [
      data.shipmentNumber ? String(data.shipmentNumber) : '',
      data.mblNo || data.mawbNo ? `MBL NO. ${data.mblNo || data.mawbNo}` : '',
      data.hblNo || data.hawbNo ? `HBL NO. ${data.hblNo || data.hawbNo}` : '',
      data.jobNumber ? `JOB NO. ${data.jobNumber}` : '',
    ].filter(Boolean);
    const joined = refs.join(' / ');
    const narrLines =
      joined && fonts.latin.widthOfTextAtSize(joined, 7.2) <= 160
        ? [joined]
        : [refs.slice(0, 2).join(' / '), refs.slice(2).join(' / ')].filter(Boolean);
    narrLines.slice(0, 2).forEach((line, index) => {
      drawSafeText(page, fonts, line, 133.6, narrY - index * 9, 7.2, false, inkColor, 'left', 160);
    });
    drawSafeText(page, fonts, 'Reference No.', 20.6, refY, 7.9, false, inkColor, 'left', 80);
    drawSafeText(page, fonts, ':', 126.9, refY, 7.9, false, inkColor, 'left', 10);
    if (data.referenceNo) {
      drawSafeText(page, fonts, String(data.referenceNo), 133.6, refY, 7.4, false, inkColor, 'left', 150);
    }
    drawSafeText(page, fonts, 'IGM No.', 20.6, igmY, 7.9, false, inkColor, 'left', 70);
    drawSafeText(page, fonts, ':', 126.9, igmY, 7.9, false, inkColor, 'left', 10);
    if (data.igmNo) {
      drawSafeText(page, fonts, String(data.igmNo), 133.6, igmY, 7.4, false, inkColor, 'left', 150);
    }
    const incoY = 576.0 - invoiceMetaShiftAt(page, 576.0);
    if (incoY < igmY - 6) {
      drawSafeText(page, fonts, 'INCO Terms', 20.6, incoY, 7.9, false, inkColor, 'left', 80);
      drawSafeText(page, fonts, ':', 126.9, incoY, 7.9, false, inkColor, 'left', 10);
      if (data.incoterm) {
        drawSafeText(page, fonts, String(data.incoterm), 133.6, incoY, 7.4, false, inkColor, 'left', 150);
      }
    }
    const headerShift = invoiceChargeBlockShiftAmount(page);
    const currencyY = 533.6 - headerShift;
    page.drawRectangle({ x: 538, y: currencyY - 2, width: 40, height: 12, color: rgb(154 / 255, 215 / 255, 255 / 255) });
    if (live) {
      drawSafeText(page, fonts, `(${live})`, 549, currencyY, 7.2, true, inkColor, 'left', 32);
    }
    page.drawRectangle({ x: 530, y: currencyY - 42, width: 48, height: 14, color: rgb(1, 1, 1) });
    // Cargo follows the footer shift. Adding the charge-block shift painted
    // Volume labels under the cargo row and left the header cell blank.
    // Live Format-5 cargo header follows the charge-block shift, not the larger footer shift.
    const cargoDrop = invoiceChargeBlockShiftAmount(page) || invoiceFooterShiftAmount(page, 'y');
    const cargoHeaderY = 361.8 - (cargoDrop > 0.6 ? cargoDrop : 0);
    page.drawRectangle({
      x: 428,
      y: cargoHeaderY - 3,
      width: 150,
      height: 13,
      color: rgb(1, 1, 1),
    });
    page.drawRectangle({
      x: 428,
      y: 312,
      width: 150,
      height: 16,
      color: rgb(1, 1, 1),
    });
    page.drawRectangle({
      x: 430.2,
      y: cargoHeaderY - 2.4,
      width: 147.4,
      height: 11.2,
      color: rgb(154 / 255, 215 / 255, 255 / 255),
    });
    drawSafeText(page, fonts, 'Volume (CBM)', 434.8, cargoHeaderY, 6.6, true, inkColor, 'left', 70);
    drawSafeText(page, fonts, 'Volume Weight', 510.7, cargoHeaderY, 6.6, true, inkColor, 'left', 64);
    const cargoValueY5 = cargoHeaderY - 14.2;
    if (data.measurement) {
      drawSafeText(page, fonts, String(data.measurement), 449.4, cargoValueY5, 7.2, false, inkColor, 'left', 48);
    }
  }

  if (/^INVOICE_REPORT_FORMAT_6_SIMPLE_INVOICE_INDIA$/i.test(face.code)) {
    page.drawRectangle({ x: 16, y: 538, width: 562, height: 46, color: rgb(1, 1, 1) });
    const line = (data.lines || [])[0];
    const rowY = 568.7;
    if (line) {
      drawSafeText(page, fonts, String(line.description || ''), 18.9, rowY, 7.2, false, inkColor, 'left', 92);
      if (line.qty) drawSafeText(page, fonts, String(line.qty), 116.8, rowY, 7.2, false, inkColor, 'left', 16);
      const rate = invoiceChargeUnitRate(line);
      if (rate) drawSafeText(page, fonts, rate, 128, rowY, 7.2, false, inkColor, 'left', 42);
      const cur = String(line.currency || live || '').trim();
      if (cur) drawSafeText(page, fonts, cur, 175.6, rowY, 7.2, false, inkColor, 'left', 28);
      const ex = invoiceChargeExchangeRate(line, data);
      if (ex) drawSafeText(page, fonts, ex, 210.9, rowY, 7.2, false, inkColor, 'left', 40);
      if (line.amount) {
        drawSafeText(page, fonts, String(line.amount), 248, rowY, 7.2, false, inkColor, 'right', 42);
        // Right align ends at x + width. 533 + 42 stays inside the pin rule at 577.
        page.drawRectangle({ x: 536, y: rowY - 2, width: 56, height: 12, color: rgb(1, 1, 1) });
        drawSafeText(page, fonts, String(line.amount), 533, rowY, 7.0, false, inkColor, 'right', 42);
        page.drawLine({
          start: { x: 577.4, y: 556 },
          end: { x: 577.4, y: 612 },
          thickness: 0.5,
          color: rgb(0.15, 0.15, 0.18),
        });
      }
    }
    for (const run of facePage.texts) {
      const raw = String(run[0] || '').trim();
      if (!/15,?800\.00|Rupee Fifteen|Rupee Seventeen/i.test(raw)) continue;
      page.drawRectangle({
        x: (run[1] || 0) - 2,
        y: (run[2] || 0) - 2,
        width: Math.max(48, raw.length * 4.6),
        height: 11,
        color: rgb(1, 1, 1),
      });
    }
    const total = invoiceLiveChargeTotal(data);
    const words = invoiceAmountInWords(total, live || 'AED');
    page.drawRectangle({ x: 250, y: 418, width: 328, height: 78, color: rgb(1, 1, 1) });
    if (words) {
      drawSafeText(page, fonts, words, 297.6, 454.9, 7.4, false, inkColor, 'left', 220);
    }
    if (total) {
      page.drawRectangle({ x: 536, y: 450, width: 56, height: 28, color: rgb(1, 1, 1) });
      drawSafeText(page, fonts, total, 527, 454.9, 7.2, true, inkColor, 'right', 48);
      drawSafeText(page, fonts, `Sub Total : ${total}`, 468, 442.5, 7.2, false, inkColor, 'left', 106);
    }
    const headerInk = inkColor;
    drawSafeText(page, fonts, 'SAC', 79.5, 602.4, 6.2, true, headerInk, 'left', 20);
    drawSafeText(page, fonts, 'Code', 77.9, 593.4, 6.2, true, headerInk, 'left', 22);
    drawSafeText(page, fonts, 'Ex.Rate', 211.3, 596.4, 6.4, true, headerInk, 'left', 34);
    const taxBlue = rgb(154 / 255, 215 / 255, 255 / 255);
    page.drawRectangle({ x: 430, y: 426.4, width: 146, height: 12, color: taxBlue });
    page.drawRectangle({ x: 430, y: 404, width: 146, height: 22.4, color: rgb(1, 1, 1) });
    for (const y of [438.4, 426.4, 415.2, 404]) {
      page.drawLine({ start: { x: 430, y }, end: { x: 576, y }, thickness: 0.5, color: rgb(0.15, 0.15, 0.18) });
    }
    for (const x of [430, 512, 576]) {
      page.drawLine({ start: { x, y: 404 }, end: { x, y: 438.4 }, thickness: 0.5, color: rgb(0.15, 0.15, 0.18) });
    }
    drawSafeText(page, fonts, 'Tax', 469.4, 430.2, 7.4, true, inkColor, 'left', 36);
    drawSafeText(page, fonts, `Amount (${live || 'INR'})`, 520.2, 430.2, 7.2, true, inkColor, 'left', 52);
  }

  if (/^INVOICE_REPORT_FORMAT_9_/i.test(face.code)) {
    const demo = [
      [/^:?\s*LCL$/i, String(data.loadType || '').trim()],
      [/^:?\s*CASH$/i, ''],
      [/^:?\s*PREPAID$/i, String(data.freightTermsNote || '').trim()],
      [/^:?\s*ORIGINAL$/i, ''],
    ] as const;
    for (const run of facePage.texts) {
      const raw = String(run[0] || '').trim();
      const hit = demo.find(([pattern]) => pattern.test(raw));
      if (!hit || hit[1]) continue;
      const pinY = run[2] || 0;
      for (const y of [pinY, pinY - invoiceFooterShiftAmount(page, 'y'), pinY - invoiceMetaShiftAt(page, pinY)]) {
        page.drawRectangle({
          x: (run[1] || 0) - 1,
          y: y - 2,
          width: Math.max(36, raw.length * 6),
          height: 11,
          color: rgb(1, 1, 1),
        });
      }
    }
  }

  if (/^INVOICE_REPORT_FORMAT_14_INVOICE$/i.test(face.code)) {
    finishInvoiceFormat14CargoAndCharges(page, fonts, face, data);
  }

  if (/^INVOICE_REPORT_FORMAT_7_/i.test(face.code)) {
    for (const run of facePage.texts) {
      const raw = String(run[0] || '').trim();
      if (!/776\.750|815\.590|Eight Hundred Fifteen|Seven Hundred Seventy|^CASH$/i.test(raw)) continue;
      page.drawRectangle({
        x: (run[1] || 0) - 2,
        y: (run[2] || 0) - 2,
        width: Math.max(36, raw.length * 4.8),
        height: 11,
        color: rgb(1, 1, 1),
      });
    }
    const total = invoiceLiveChargeTotal(data);
    const words = invoiceAmountInWords(total, live || 'AED');
    if (words) {
      drawSafeText(page, fonts, words, 248, 484.4, 8, false, inkColor, 'left', 250);
      drawSafeText(page, fonts, words, 287.9, 431.4, 8, false, inkColor, 'left', 230);
    }
    if (total) {
      page.drawRectangle({ x: 528, y: 478, width: 50, height: 16, color: rgb(1, 1, 1) });
      page.drawRectangle({ x: 528, y: 424, width: 50, height: 16, color: rgb(1, 1, 1) });
      page.drawRectangle({ x: 458, y: 466, width: 120, height: 14, color: rgb(1, 1, 1) });
      drawSafeText(page, fonts, total, 522, 484.4, 7.4, true, inkColor, 'right', 52);
      drawSafeText(page, fonts, `Sub Total : ${total}`, 501.2, 470.9, 7.2, false, inkColor, 'left', 74);
      drawSafeText(page, fonts, total, 522, 431.4, 7.4, true, inkColor, 'right', 52);
    }
    const taxRun = facePage.texts.find((run) => /^Tax$/i.test(String(run[0] || '').trim()));
    const taxY = taxRun?.[2] || 456.2;
    page.drawRectangle({
      x: 446,
      y: taxY - 4.2,
      width: 132,
      height: 16.4,
      color: rgb(32 / 255, 112 / 255, 176 / 255),
    });
    page.drawRectangle({ x: 446, y: 446.4, width: 132, height: 8, color: rgb(1, 1, 1) });
    drawSafeText(page, fonts, 'Tax', taxRun?.[1] || 488.4, taxY, 7.2, true, rgb(1, 1, 1), 'left', 28);
    drawSafeText(page, fonts, `Amount (${live || 'AED'})`, 519.1, taxY, 7.0, true, rgb(1, 1, 1), 'left', 54);
    stampInvoiceComputerGeneratedLine(page, fonts, 159.6, 236.3);
    page.drawRectangle({ x: 14, y: 238, width: 560, height: 36, color: rgb(1, 1, 1) });
    const office = String(data.companyAddress || '').trim();
    if (office) {
      const officeLines: string[] = [];
      let officeCur = '';
      for (const word of office.split(/\s+/).filter(Boolean)) {
        const next = officeCur ? `${officeCur} ${word}` : word;
        if (!officeCur || fonts.latin.widthOfTextAtSize(next, 7) <= 540) officeCur = next;
        else {
          officeLines.push(officeCur);
          officeCur = word;
        }
      }
      if (officeCur) officeLines.push(officeCur);
      officeLines.slice(0, 2).forEach((line, index) => {
        drawSafeText(page, fonts, line, 16.6, 261.2 - index * 9, 7.0, false, inkColor, 'left', 540);
      });
    }
    stampInvoiceComputerGeneratedLine(page, fonts, 159.6, 236.3);
  }

  wipeInvoicePinDemoRuns(page, face, data);
  if (/^INVOICE_REPORT_FORMAT_14_INVOICE$/i.test(face.code)) {
    finishInvoiceFormat14CargoAndCharges(page, fonts, face, data);
  }
  finishInvoiceFormat20Face(page, fonts, face, data);
  finishInvoiceFormat3MetaPanel(page, fonts, face, data);
  finishInvoiceFormat10Narration(page, fonts, face, data);
  finishInvoiceFormat12Preprinted(page, fonts, face, data);
  finishInvoiceFormat16ChargeRow(page, fonts, face, data);
  restampInvoiceLiveCurrencyLabels(page, fonts, face, data);
  void frame;
}

function stampInvoiceFormat6LetterheadContacts(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  if (!/^FG_INVOICE_FORMAT6_RPM_REF_691$|^INVOICE_REPORT_FORMAT_6_SIMPLE_INVOICE_INDIA$/i.test(face.code)) {
    return;
  }
  const email = String(data.companyEmail || '').trim();
  if (!email) return;
  const officialFormat6 = /^INVOICE_REPORT_FORMAT_6_SIMPLE_INVOICE_INDIA$/i.test(face.code);
  // Official Format-6 title bar starts near 775.5. FG Format-6 title bar starts near 764.
  const emailY = officialFormat6 ? 780.7 : 771.6;
  if (officialFormat6) {
    // Earlier contact rows used a 6.2pt step and stacked on each other above the title bar.
    page.drawRectangle({ x: 292, y: 776.4, width: 300, height: 30.2, color: rgb(1, 1, 1) });
    const address = String(data.companyAddress || '')
      .split(/\n+/)
      .map((part) => part.replace(/\s+/g, ' ').trim())
      .filter(Boolean)
      .join(', ');
    const addressLines: string[] = [];
    let addressCur = '';
    for (const word of address.split(/\s+/).filter(Boolean)) {
      const next = addressCur ? `${addressCur} ${word}` : word;
      if (!addressCur || fonts.latin.widthOfTextAtSize(next, 6.6) <= 276) addressCur = next;
      else {
        addressLines.push(addressCur);
        addressCur = word;
      }
    }
    if (addressCur) addressLines.push(addressCur);
    const phone = String(data.companyPhone || '').trim();
    const stack = [addressLines[0] || '', addressLines.slice(1).join(' '), phone, email].filter(Boolean);
    const pinYs = [798.8, 791.2, 785.6, 780.7];
    stack.slice(0, 4).forEach((line, index) => {
      // drawSafeText right edge is x + width, so start at 299 to finish on 575.
      drawSafeText(page, fonts, line, 299, pinYs[index]!, 6.6, false, rgb(0.05, 0.05, 0.08), 'right', 276);
    });
  } else {
    drawSafeText(page, fonts, email, 575, emailY, 7.2, false, rgb(0.05, 0.05, 0.08), 'right', 270);
  }
  const trnx = face.pages[0]?.texts.find((run) => /Trnx\s*Cur/i.test(String(run[0] || '')));
  const live = String(data.currencyCode || data.currency || '').trim();
  if (trnx && live) {
    const raw = String(trnx[0] || '');
    page.drawRectangle({
      x: (trnx[1] || 370) - 1,
      y: (trnx[2] || 0) - 2,
      width: 78,
      height: 11,
      color: rgb(1, 1, 1),
    });
    drawSafeText(
      page,
      fonts,
      /INR/i.test(raw) ? raw.replace(/INR/i, live) : `Trnx Cur :${live}`,
      trnx[1] || 370,
      trnx[2] || 0,
      7.6,
      false,
      rgb(0.05, 0.05, 0.08),
      'left',
      80,
    );
  }
}

function clearInvoicePinGstTitle(
  page: PDFPage,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  if (!data.entityBound) return;
  if (invoiceFaceIsRotated(face)) return;
  for (const run of face.pages[0]?.texts || []) {
    const raw = String(run[0] || '').trim();
    if (!/^GST\s*NO\b/i.test(raw)) continue;
    page.drawRectangle({
      x: (run[1] || 0) - 4,
      y: (run[2] || 0) - 2,
      width: Math.max(80, raw.length * 6),
      height: 12,
      color: resolveInvoiceTitleBandFill(face.pages[0]!, run[2] || 0)?.color || rgb(0.15, 0.53, 0.79),
    });
  }
}

function stampInvoiceFormat3CollectionAddress(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  const label = face.pages[0]?.texts.find((run) =>
    /^Collection Branch Address$/i.test(String(run[0] || '').trim()),
  );
  const shift = invoiceFooterShiftAmount(page, 'y');
  const labelY = (label?.[2] || 169.5) - shift;
  // Pin fills this slot with the branch address. Use the live org address only.
  page.drawRectangle({
    x: 14,
    y: labelY - 28,
    width: 250,
    height: 26,
    color: rgb(1, 1, 1),
  });
  const address = String(data.companyAddress || '').trim();
  if (!address) return;
  const lines: string[] = [];
  let cur = '';
  for (const part of address.split(',').map((item) => item.trim()).filter(Boolean)) {
    const next = cur ? `${cur}, ${part}` : part;
    if (!cur || fonts.latin.widthOfTextAtSize(next, 7.2) <= 230) cur = next;
    else {
      lines.push(cur);
      cur = part;
    }
  }
  if (cur) lines.push(cur);
  lines.slice(0, 3).forEach((line, index) => {
    drawSafeText(
      page,
      fonts,
      line,
      16.6,
      labelY - 12 - index * 9,
      7.2,
      false,
      rgb(0.05, 0.05, 0.08),
      'left',
      236,
    );
  });
}

function finishInvoiceFormat8Face(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  const inkColor = rgb(0.05, 0.05, 0.08);
  const facePage = face.pages[0];
  if (!facePage) return;
  // Cleanup stamps the English charge header at 416.3. Arabic lines follow the
  // pin offsets under that baseline, and the column rules start below them.
  const englishY = 416.3;
  const arabic1 = 406.9;
  const arabic2 = 397.5;
  const arabic3 = 389.2;
  const ruleTop = 386.4;
  const ruleFloor = 370.2;
  const headerTop = 428.8;
  page.drawRectangle({
    x: 16.2,
    y: ruleTop,
    width: 561.4,
    height: headerTop - ruleTop,
    color: rgb(1, 1, 1),
  });
  const english: Array<[string, number, number]> = [
    ['Charge Description', 67.1, 108],
    ['.Curr', 178.7, 28],
    ['Rate Per Unit', 213, 50],
    ['Unit', 266.8, 26],
    ['Curr. Amount', 295.4, 68],
    ['/ROE', 369.9, 28],
    ['Total Price', 403.6, 40],
    ['VAT%', 444.2, 28],
    ['VAT', 490.4, 22],
    ['Total', 557.5, 28],
  ];
  for (const [label, x, maxW] of english) {
    drawSafeText(page, fonts, label, x, englishY, 6.8, false, inkColor, 'left', maxW);
  }
  const arabic: Array<[string, number, number, number]> = [
    ['بيان الرسوم', 126.9, arabic1, 100],
    ['العملة', 194.6, arabic1, 24],
    ['السعر لكل', 255, arabic1, 44],
    ['وحدة', 255, arabic2, 44],
    ['وحدة', 280.3, arabic1, 20],
    ['مبلغ العملة', 337, arabic1, 42],
    ['سعر', 387, arabic1, 24],
    ['الصرف', 387, arabic2, 24],
    ['excl. VAT', 437, arabic1, 34],
    ['السعر الجمالي', 437, arabic2, 34],
    ['بدون الضريبة', 437, arabic3, 34],
    ['الضريبة', 464, arabic1, 23],
    ['%', 464, arabic2, 16],
    ['Amount', 504, arabic1, 24],
    ['قيمة', 504, arabic2, 23],
    ['الضريبة', 504, arabic3, 23],
    ['المجموع', 573, arabic1, 40],
    [String(data.currencyCode || data.currency || 'AED').trim().toUpperCase() || 'AED', 573, arabic2, 28],
  ];
  for (const [label, right, y, boxW] of arabic) {
    const latin = !/[\u0600-\u06FF]/.test(label);
    drawSafeText(page, fonts, label, right - boxW, y, latin ? 6.2 : 6.4, false, inkColor, 'right', boxW);
  }
  // Leave the live charge row in place. A second stamp doubled 12,000.00.
  for (const x of [16, 168, 208, 258, 292, 360, 400, 438, 478, 530, 578]) {
    page.drawLine({
      start: { x, y: headerTop },
      end: { x, y: ruleFloor },
      thickness: 0.45,
      color: rgb(0.2, 0.2, 0.22),
    });
  }
  for (const y of [headerTop, ruleTop, ruleFloor]) {
    page.drawLine({
      start: { x: 16, y },
      end: { x: 578, y },
      thickness: y === ruleFloor ? 0.6 : 0.45,
      color: rgb(0.15, 0.15, 0.18),
    });
  }
  const chargeLines = (data.lines || []).filter((line) =>
    String(line.description || line.amount || '').trim(),
  );
  chargeLines.slice(0, 2).forEach((line, index) => {
    const y = 376.4 - index * 10;
    drawSafeText(page, fonts, String(line.description || ''), 23, y, 7.2, false, inkColor, 'left', 140);
    const cur = String(line.currency || data.currencyCode || data.currency || '').trim();
    if (cur) drawSafeText(page, fonts, cur, 178.7, y, 7.2, false, inkColor, 'left', 26);
    const rate = invoiceChargeUnitRate(line);
    if (rate) drawSafeText(page, fonts, rate, 213, y, 7.2, false, inkColor, 'left', 42);
    if (line.qty) drawSafeText(page, fonts, String(line.qty), 266.8, y, 7.2, false, inkColor, 'left', 18);
    if (line.amount) {
      drawSafeText(page, fonts, String(line.amount), 295.4, y, 7.2, false, inkColor, 'left', 48);
      drawSafeText(page, fonts, String(line.amount), 530, y, 7.2, false, inkColor, 'right', 42);
    }
    const ex = invoiceChargeExchangeRate(line, data);
    if (ex) drawSafeText(page, fonts, ex, 369.9, y, 7.2, false, inkColor, 'left', 28);
  });
  const remarks = facePage.texts.find((run) => /^Remarks\b/i.test(String(run[0] || '').trim()));
  const remarksY = (remarks?.[2] || 466.5) - invoiceMetaShiftAt(page, remarks?.[2] || 466.5);
  const chargeRunY = facePage.texts
    .filter((run) => /^Charge Description\b/i.test(String(run[0] || '').trim()))
    .map((run) => run[2] || 0)
    .sort((a, b) => b - a)[0];
  const headerClear =
    chargeRunY != null ? chargeRunY - invoiceChargeBlockShiftAmount(page) + 14 : remarksY;
  const drawY = Math.max(remarksY, headerClear + 3);
  page.drawRectangle({ x: 16, y: drawY - 3, width: 560, height: 13, color: rgb(1, 1, 1) });
  drawSafeText(page, fonts, 'Remarks', 23, drawY, 7.4, false, inkColor, 'left', 52);
  drawSafeText(page, fonts, ':', 78, drawY, 7.4, false, inkColor, 'left', 10);
  if (data.remarks) {
    drawSafeText(page, fonts, String(data.remarks), 92, drawY, 7.2, false, inkColor, 'left', 190);
  }
  drawSafeText(page, fonts, 'Narration', 302, drawY, 7.4, false, inkColor, 'left', 70);
  drawSafeText(page, fonts, ':', 380.4, drawY, 7.4, false, inkColor, 'left', 10);
  if (data.narration) {
    drawSafeText(page, fonts, String(data.narration), 388, drawY, 7.2, false, inkColor, 'left', 180);
  }
  stampInvoiceComputerGeneratedLine(page, fonts, 168.4, 43.8);
  stampInvoiceBoundBankMarkers(page, fonts, face, data);
}

function polishInvoiceBoundFaces(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  if (!data.entityBound) return;
  const inkColor = rgb(0.05, 0.05, 0.08);
  if (/^INVOICE_REPORT_FORMAT_4_/i.test(face.code)) {
    // Pin and shifted Vsl / Reference were both painted, so the values looked struck through.
    const meta4 = invoiceMetaShiftAt(page, 607.7);
    const vslY = 607.7 - meta4;
    const refY = 594.7 - meta4;
    page.drawRectangle({ x: 300, y: 576, width: 272, height: 40, color: rgb(1, 1, 1) });
    drawSafeText(page, fonts, 'Vsl / Voyage', 304, vslY, 7.6, false, inkColor, 'left', 72);
    drawSafeText(page, fonts, ':', 378, vslY, 7.6, false, inkColor, 'left', 10);
    if (data.vesselFlight) {
      drawSafeText(page, fonts, String(data.vesselFlight), 396, vslY, 7.4, false, inkColor, 'left', 150);
    }
    drawSafeText(page, fonts, 'Reference No.', 304, refY, 7.6, false, inkColor, 'left', 74);
    drawSafeText(page, fonts, ':', 378, refY, 7.6, false, inkColor, 'left', 10);
    if (data.referenceNo) {
      drawSafeText(page, fonts, String(data.referenceNo), 396, refY, 7.4, false, inkColor, 'left', 150);
    }
    restrokeInvoicePortraitChargeGrid(
      page,
      [20, 187, 227, 249, 289, 346, 376, 437, 495, 575],
      533.2,
      506.4,
      [533.2, 520.2, 506.4],
    );
    const charge = (data.lines || [])[0];
    if (charge) {
      const cur = String(charge.currency || data.currencyCode || data.currency || '').trim();
      page.drawRectangle({ x: 496, y: 508.2, width: 78, height: 12.4, color: rgb(1, 1, 1) });
      drawSafeText(page, fonts, String(charge.qty || ''), 211.7, 513.5, 7.4, false, inkColor, 'left', 16);
      if (cur) drawSafeText(page, fonts, cur, 230, 513.5, 7.2, false, inkColor, 'left', 18);
      drawSafeText(page, fonts, invoiceChargeExchangeRate(charge, data), 252, 513.5, 6.6, false, inkColor, 'left', 34);
      drawSafeText(page, fonts, invoiceChargeUnitRate(charge), 291.5, 513.5, 7, false, inkColor, 'right', 52);
      drawSafeText(page, fonts, String(charge.amount || ''), 370, 513.5, 7.2, false, inkColor, 'right', 52);
      drawSafeText(page, fonts, String(charge.amount || ''), 498, 513.5, 7.2, false, inkColor, 'right', 72);
      page.drawRectangle({ x: 576.5, y: 508, width: 16, height: 12, color: rgb(1, 1, 1) });
    }
    const headers: Array<[string, number, number]> = [
      ['Charge', 22, 80],
      ['Qty', 211.7, 22],
      ['Cur.', 230, 24],
      ['Ex.Rate', 257.7, 36],
      ['Amount / Qty', 293.8, 54],
      ['Tax %', 350.9, 32],
      ['FCY Amount', 386.6, 62],
      ['VAT', 457, 28],
      ['Amount (AED)', 500, 72],
    ];
    for (const [label, x, maxW] of headers) {
      drawSafeText(page, fonts, label, x, 524.3, 7.2, false, inkColor, 'left', maxW);
    }
    const mbl4 = String(data.mblNo || data.mawbNo || '').trim();
    const mblLabel = face.pages[0]?.texts.find((run) => /^MBL\s*No/i.test(String(run[0] || '').trim()));
    const mblY = mblLabel?.[2] || 634.3;
    page.drawRectangle({ x: 98, y: mblY - 2, width: 190, height: 12, color: rgb(1, 1, 1) });
    if (mbl4) {
      drawSafeText(page, fonts, mbl4, 100.9, mblY, 7.6, false, inkColor, 'left', 180);
    }
    const subtotal4 = invoiceLiveChargeTotal(data);
    if (subtotal4) {
      const subY = 467.2 - invoiceFooterShiftAmount(page, 'y');
      page.drawRectangle({ x: 430, y: subY - 16, width: 148, height: 28, color: rgb(1, 1, 1) });
      drawSafeText(page, fonts, 'Sub Total :', 430, subY, 8, false, inkColor, 'left', 70);
      drawSafeText(page, fonts, subtotal4, 510, subY, 8, true, inkColor, 'right', 62);
    }
  }
  if (/^INVOICE_REPORT_FORMAT_7_/i.test(face.code)) {
    const shift7 = invoiceFooterShiftAmount(page, 'y');
    restrokeInvoicePortraitChargeGrid(
      page,
      [16, 182.2, 245, 295.9, 351.8, 409.5, 465.5, 521.4, 578],
      606.0 - shift7,
      559.6 - shift7,
      [606.0 - shift7, 582.8 - shift7, 559.6 - shift7],
    );
  }
  if (/^INVOICE_REPORT_FORMAT_5_/i.test(face.code)) {
    stampInvoiceFormat5ChargeRow(page, fonts, data);
  }
  if (/^INVOICE_REPORT_FORMAT_3_/i.test(face.code)) {
    const taxTotal = invoiceLiveChargeTotal(data);
    if (taxTotal) {
      // Shifted tax header sits at y 442.1. Pin baseline 457.9 landed above that box.
      page.drawRectangle({ x: 508, y: 452, width: 70, height: 14, color: rgb(1, 1, 1) });
      page.drawRectangle({ x: 508, y: 426, width: 68, height: 12, color: rgb(1, 1, 1) });
      // Earlier total sat on the Volume Weight header and ran off the page edge.
      page.drawRectangle({ x: 500, y: 408, width: 86, height: 16, color: rgb(1, 1, 1) });
      page.drawRectangle({
        x: 479,
        y: 410.5,
        width: 98.4,
        height: 10.7,
        color: rgb(34 / 255, 133 / 255, 200 / 255),
      });
      drawSafeText(page, fonts, taxTotal, 516, 431.4, 7.4, false, inkColor, 'left', 56);
      drawSafeText(page, fonts, 'Volume Weight', 502, 412.8, 7.2, true, rgb(1, 1, 1), 'left', 72);
    }
    // Keep the tax amount inside the Amount cell, clear of the right rule.
    if (taxTotal) {
      page.drawRectangle({ x: 508, y: 426.2, width: 68, height: 12.4, color: rgb(1, 1, 1) });
      drawSafeText(page, fonts, taxTotal, 524, 431.4, 7.2, false, inkColor, 'left', 46);
      // Charge-row amount was clipped by the tax wipe. Put the full figure back
      // inside the Amount column, left of the table rule.
      page.drawRectangle({ x: 512, y: 478.5, width: 60, height: 12, color: rgb(1, 1, 1) });
      drawSafeText(page, fonts, taxTotal, 514, 484, 7.2, false, inkColor, 'right', 54);
      // Leftover pin amount and a closing paren sat past the charge rule.
      page.drawRectangle({ x: 566, y: 448, width: 28, height: 22, color: rgb(1, 1, 1) });
      page.drawRectangle({ x: 568, y: 476, width: 24, height: 16, color: rgb(1, 1, 1) });
      page.drawLine({
        start: { x: 575, y: 498 },
        end: { x: 575, y: 448 },
        thickness: 0.6,
        color: rgb(0.15, 0.15, 0.18),
      });
    }
    const words3 = invoiceAmountInWords(
      taxTotal,
      String(data.currencyCode || data.currency || 'AED'),
    );
    if (words3) {
      page.drawRectangle({ x: 180, y: 422, width: 300, height: 14, color: rgb(1, 1, 1) });
      drawSafeText(page, fonts, words3, 210, 434.5, 7.6, false, inkColor, 'left', 270);
    }
    // Unshifted Job No. sat on the wrapped Shipper line and clipped "Peoples".
    const shipper = (data.shipperLines || []).filter(Boolean).join(', ');
    if (shipper) {
      const panel = rgb(177 / 255, 224 / 255, 1);
      page.drawRectangle({ x: 404, y: 636, width: 176, height: 24, color: panel });
      page.drawRectangle({ x: 372, y: 636.5, width: 36, height: 12, color: panel });
      const shipLines: string[] = [];
      let shipCur = '';
      for (const word of shipper.split(/\s+/)) {
        const next = shipCur ? `${shipCur} ${word}` : word;
        if (!shipCur || fonts.latin.widthOfTextAtSize(next, 6.6) <= 158) shipCur = next;
        else {
          shipLines.push(shipCur.replace(/,\s*$/, ''));
          shipCur = word.replace(/^,\s*/, '');
        }
      }
      if (shipCur) shipLines.push(shipCur);
      shipLines.slice(0, 2).forEach((line, index) => {
        drawSafeText(page, fonts, line, 408.9, 650.6 - index * 7.4, 6.6, false, inkColor, 'left', 160);
      });
    }
    page.drawRectangle({ x: 576.5, y: 386, width: 18, height: 68, color: rgb(1, 1, 1) });
    page.drawRectangle({
      x: 479,
      y: 410.5,
      width: 96,
      height: 10.7,
      color: rgb(34 / 255, 133 / 255, 200 / 255),
    });
    drawSafeText(page, fonts, 'Volume Weight', 501.9, 412.8, 6.8, true, rgb(1, 1, 1), 'left', 68);
    page.drawLine({
      start: { x: 575, y: 448 },
      end: { x: 575, y: 388 },
      thickness: 0.6,
      color: rgb(0.15, 0.15, 0.18),
    });
    // Chip footer clips the user email and the printed timestamp. Restate both
    // inside the blue and amber bars.
    page.drawRectangle({ x: 16, y: 30.2, width: 206, height: 11, color: rgb(15 / 255, 77 / 255, 150 / 255) });
    page.drawRectangle({ x: 228, y: 30.2, width: 174, height: 11, color: rgb(247 / 255, 162 / 255, 28 / 255) });
    const footerInk = rgb(1, 1, 1);
    drawSafeText(page, fonts, 'User :', 20, 33.9, 6.6, false, footerInk, 'left', 42);
    const printedBy3 = String(data.printedBy || data.companyEmail || '').trim();
    if (printedBy3) {
      drawSafeText(page, fonts, printedBy3, 64, 33.9, 6.4, false, footerInk, 'left', 152);
    }
    drawSafeText(page, fonts, 'Printed Date :', 232, 33.9, 6.6, false, footerInk, 'left', 68);
    const printedDate3 = String(data.printedDate || defaultPrintedDate()).trim();
    if (printedDate3) {
      drawSafeText(page, fonts, printedDate3, 302, 33.9, 6.4, false, footerInk, 'left', 96);
    }
  }
  stampInvoicePaymentDisclaimerOnce(page, fonts, face, data);
  if (/^INVOICE_REPORT_FORMAT_3_/i.test(face.code)) {
    // Payment wipe covers the shifted bank address. Put the org block back
    // inside the left column, clear of ACCOUNT / SWIFT.
    const shift = invoiceFooterShiftAmount(page, 'y');
    page.drawRectangle({
      x: 14,
      y: 322 - shift,
      width: 138,
      height: 42,
      color: rgb(1, 1, 1),
    });
    stampInvoiceFormat3BankLeft(page, fonts, face, data);
    for (const [label, pinY] of [
      ['ACCOUNT', 355],
      ['SWIFT ID', 345.4],
      ['WIRE TRANSFER ROUTING', 335.8],
      ['ACH/DOMESTIC/ABA ROUTING', 326.1],
    ] as const) {
      drawSafeText(page, fonts, label, 155.9, pinY - shift, 7.4, false, inkColor, 'left', 120);
    }
  }
  if (/^INVOICE_REPORT_FORMAT_8_/i.test(face.code)) {
    // Pin bank restamp was covering the wire heading. Keep the dropped block
    // and put Terms / wire back above it.
    const shift = invoiceFooterShiftAmount(page, 'y');
    const cargoBand8 = resolveInvoiceMeasuredCargoBand(face.pages[0]!);
    const containers = String(data.containerNo || '')
      .split(/[,;|/]+/)
      .map((part) => part.trim())
      .filter(Boolean);
    const cargoHeaderY = (cargoBand8?.headerY || 330.4) - shift;
    const cargoFloor = cargoHeaderY - 14 - Math.max(0, containers.length - 1) * 9.1 - 6;
    const termsY8 = cargoFloor - 14;
    const wireY8 = cargoFloor - 28;
    page.drawRectangle({
      x: 18,
      y: wireY8 - 3,
      width: 540,
      height: Math.max(16, cargoFloor - wireY8 + 1),
      color: rgb(1, 1, 1),
    });
    drawSafeText(page, fonts, 'Terms and conditions', 25, termsY8, 8, true, inkColor, 'left', 180);
    drawSafeText(
      page,
      fonts,
      'ELECTRONIC & WIRE TRANSFER INFORMATION',
      25,
      wireY8,
      8,
      true,
      inkColor,
      'left',
      280,
    );
    const bankLines = [
      String(data.companyName || '').trim(),
      ...String(data.companyAddress || '')
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean),
    ].filter(Boolean);
    const packed: string[] = [];
    let cur = '';
    for (const part of bankLines) {
      const next = cur ? `${cur}, ${part}` : part;
      // Last polish pass. 152 matches the bank stamp so "Dubai, AE" stays together.
      if (!cur || fonts.latin.widthOfTextAtSize(next, 7) <= 152) cur = next;
      else {
        packed.push(cur);
        cur = part;
      }
    }
    if (cur) packed.push(cur);
    const bankY = wireY8 - 12;
    page.drawRectangle({ x: 18, y: wireY8 - 42, width: 540, height: 36, color: rgb(1, 1, 1) });
    packed.slice(0, 5).forEach((line, index) => {
      drawSafeText(page, fonts, line, 25, bankY - index * 8, 7, index === 0, inkColor, 'left', 152);
    });
    ['ACCOUNT', 'SWIFT ID', 'WIRE TRANSFER ROUTING', 'ACH/DOMESTIC/ABA ROUTING'].forEach((label, index) => {
      drawSafeText(page, fonts, label, 185, bankY - index * 8, 7, false, inkColor, 'left', 168);
    });
  }
  if (/^INVOICE_REPORT_FORMAT_5_/i.test(face.code)) {
    const wrap5 = (text: string, maxW: number) => {
      const lines: string[] = [];
      let cur = '';
      for (const word of text.split(/\s+/).filter(Boolean)) {
        const next = cur ? `${cur} ${word}` : word;
        if (!cur || fonts.latin.widthOfTextAtSize(next, 6.2) <= maxW) cur = next;
        else {
          lines.push(cur);
          cur = word;
        }
      }
      if (cur) lines.push(cur);
      return lines;
    };
    const shipper5 = (data.shipperLines || []).filter(Boolean).join(', ');
    const consignee5 = (data.consigneeLines || []).filter(Boolean).join(', ');
    const shipLines5 = shipper5 ? wrap5(shipper5, 156) : [];
    const consLines5 = consignee5 ? wrap5(consignee5, 158) : [];
    const extra = Math.max(0, Math.max(shipLines5.length, consLines5.length, 1) - 1);
    const drop = extra * 7.2;
    if (shipLines5.length || consLines5.length) {
      page.drawRectangle({
        x: 18,
        y: 588,
        width: 560,
        height: 106,
        color: rgb(1, 1, 1),
      });
      drawSafeText(page, fonts, 'Shipper', 20.6, 687.4, 7.9, false, inkColor, 'left', 70);
      drawSafeText(page, fonts, ':', 126.9, 687.4, 7.9, false, inkColor, 'left', 10);
      shipLines5.slice(0, 3).forEach((line, index) => {
        drawSafeText(page, fonts, line, 133.6, 687.4 - index * 7.1, 6.2, false, inkColor, 'left', 158);
      });
      drawSafeText(page, fonts, 'Consignee', 302.1, 687.4, 7.9, false, inkColor, 'left', 70);
      drawSafeText(page, fonts, ':', 409, 687.4, 7.9, false, inkColor, 'left', 10);
      consLines5.slice(0, 3).forEach((line, index) => {
        drawSafeText(page, fonts, line, 415.7, 687.4 - index * 7.1, 6.2, false, inkColor, 'left', 160);
      });
      const meta5: Array<[string, string, number]> = [
        ['Job No.', String(data.jobNumber || ''), 20.6],
        ['Shipment No.', String(data.shipmentNumber || data.invoiceNumber || ''), 302.1],
        ['MBL / MAWB No.', String(data.mblNo || data.mawbNo || ''), 20.6],
        ['HBL / HAWB No.', String(data.hblNo || data.hawbNo || ''), 302.1],
        ['Place of Receipt', String(data.placeOfReceipt || data.pol || ''), 20.6],
        ['Port of Loading', String(data.portOfLoading || data.pol || ''), 302.1],
        ['Port of Discharge', String(data.portOfDischarge || data.pod || ''), 20.6],
        ['Place of Delivery', String(data.placeOfDelivery || data.pod || ''), 302.1],
        ['Vessel / Voyage', String(data.vesselFlight || ''), 20.6],
        ['ETD', String(data.etd || ''), 302.1],
        ['Narration', String(data.narration || ''), 20.6],
        ['ETA', String(data.eta || ''), 302.1],
      ];
      const metaY = [677.2, 677.2, 667, 667, 656.8, 656.8, 646.7, 646.7, 636.5, 636.5, 626.3, 626.3];
      meta5.forEach(([label, value, x], index) => {
        const y = metaY[index]! - drop;
        const colonX = x < 200 ? 126.9 : 409;
        const valueX = x < 200 ? 133.6 : 415.7;
        drawSafeText(page, fonts, label, x, y, 7.6, false, inkColor, 'left', 96);
        drawSafeText(page, fonts, ':', colonX, y, 7.6, false, inkColor, 'left', 10);
        if (value) drawSafeText(page, fonts, value, valueX, y, 7.2, false, inkColor, 'left', 150);
      });
    }
    // Grand total belongs on the words row under the tax box, not above the Tax bar.
    const wordsTotal5 = invoiceLiveChargeTotal(data);
    if (wordsTotal5) {
      page.drawRectangle({ x: 500, y: 398, width: 78, height: 16, color: rgb(1, 1, 1) });
      page.drawRectangle({ x: 500, y: 348, width: 78, height: 16, color: rgb(1, 1, 1) });
      drawSafeText(page, fonts, wordsTotal5, 508, 356.2, 8, true, inkColor, 'right', 66);
    }
    // Footer chips were clipping the printed-by and date glyphs.
    page.drawRectangle({ x: 14, y: 16, width: 210, height: 16, color: rgb(15 / 255, 77 / 255, 150 / 255) });
    page.drawRectangle({ x: 224, y: 16, width: 176, height: 16, color: rgb(247 / 255, 162 / 255, 28 / 255) });
    page.drawRectangle({ x: 400, y: 16, width: 178, height: 16, color: rgb(196 / 255, 42 / 255, 42 / 255) });
    const footerInk5 = rgb(1, 1, 1);
    drawSafeText(page, fonts, 'Printed By :', 20, 21.5, 6.6, false, footerInk5, 'left', 62);
    const printedBy5 = String(data.printedBy || data.companyEmail || '').trim();
    if (printedBy5) {
      drawSafeText(page, fonts, printedBy5, 84, 21.5, 6.2, false, footerInk5, 'left', 134);
    }
    drawSafeText(page, fonts, 'Printed Date :', 230, 21.5, 6.6, false, footerInk5, 'left', 68);
    const printedDate5 = String(data.printedDate || defaultPrintedDate()).trim();
    if (printedDate5) {
      drawSafeText(page, fonts, printedDate5, 300, 21.5, 6.2, false, footerInk5, 'left', 94);
    }
    // Pin bank labels were drawn twice, so "Code" read as "Codle".
    page.drawRectangle({ x: 14, y: 180, width: 72, height: 50, color: rgb(1, 1, 1) });
    for (const [label, y] of [
      ['Bank', 222.6],
      ['A/c No', 213],
      ['IBAN Code', 203.4],
      ['Swift Code', 193.8],
      ['Address', 184.2],
    ] as const) {
      drawSafeText(page, fonts, label, 15.5, y, 7.6, false, inkColor, 'left', 62);
      drawSafeText(page, fonts, ':', 78, y, 7.6, false, inkColor, 'left', 10);
    }
  }
  if (/^INVOICE_REPORT_FORMAT_8_/i.test(face.code)) {
    const arabicLabels: Array<[string, number, number, number]> = [
      ['ﺍﻟﻌﻤﻴﻞ', 546.9, 710.5, 28],
      ['ﺭﻗﻢ ﺿﺮﻳﺒﺔ ﺍﻟﻘﻴﻤﺔ ﺍﻟﻤﻀﺎﻓﺔ', 489.6, 642.3, 86],
      ['ﺭﻗﻢ ﺍﻟﻔﺎﺗﻮﺭﺓ', 531.1, 628.3, 44],
      ['ﺗﺎﺭﻳﺦ', 553.8, 616.3, 22],
      ['ﺗﺎﺭﻳﺦ ﺍﻻﺳﺘﺤﻘﺎﻕ ﻟﻠﺪﻓﻊ', 501.5, 603.3, 74],
    ];
    for (const [label, x, y, maxW] of arabicLabels) {
      drawSafeText(page, fonts, label, x, y, 8, false, inkColor, 'left', maxW);
    }
    const voyage = face.pages[0]?.texts.find((run) => /^Voyage\s*\/\s*Flight No/i.test(String(run[0] || '').trim()));
    const voyagePinY = voyage?.[2] || 512.5;
    const voyageY = voyagePinY - invoiceMetaShiftAt(page, voyagePinY);
    // A tall wipe between the pin and shifted voyage rows erased Place of Origin
    // and Final destination. Clear only those two label rows.
    for (const y of [voyagePinY, voyageY]) {
      page.drawRectangle({ x: 18, y: y - 3, width: 112, height: 12, color: rgb(1, 1, 1) });
    }
    drawSafeText(page, fonts, 'Voyage / Flight No.', 23, voyageY, 7.4, false, inkColor, 'left', 96);
    drawSafeText(page, fonts, ':', 118, voyageY, 7.4, false, inkColor, 'left', 10);
    const originRows: Array<[string, string]> = [
      ['Place of Origin', String(data.placeOfReceipt || data.portOfLoading || data.pol || '')],
      ['Final destination', String(data.placeOfDelivery || data.portOfDischarge || data.pod || '')],
    ];
    for (const [label, value] of originRows) {
      const run = face.pages[0]?.texts.find((item) => String(item[0] || '').trim() === label);
      const y = (run?.[2] || (label.startsWith('Place') ? 549.6 : 536.6)) - invoiceMetaShiftAt(page, run?.[2] || 549.6);
      page.drawRectangle({ x: 18, y: y - 3, width: 250, height: 12, color: rgb(1, 1, 1) });
      drawSafeText(page, fonts, label, 23, y, 7.4, false, inkColor, 'left', 96);
      drawSafeText(page, fonts, ':', 118, y, 7.4, false, inkColor, 'left', 10);
      if (value) drawSafeText(page, fonts, value, 132, y, 7.4, false, inkColor, 'left', 140);
    }
    const weightY = 525.5 - invoiceMetaShiftAt(page, 525.5);
    const etdY8 = 499.5 - invoiceMetaShiftAt(page, 499.5);
    page.drawRectangle({ x: 384, y: weightY - 3, width: 150, height: 12, color: rgb(1, 1, 1) });
    page.drawRectangle({ x: 384, y: etdY8 - 3, width: 150, height: 12, color: rgb(1, 1, 1) });
    if (data.grossWeight) {
      drawSafeText(page, fonts, String(data.grossWeight), 387.1, weightY, 7.4, false, inkColor, 'left', 80);
    }
    if (data.etd) {
      drawSafeText(page, fonts, String(data.etd), 387.1, etdY8, 7.4, false, inkColor, 'left', 90);
    }
  }
  if (/^INVOICE_REPORT_FORMAT_3_/i.test(face.code)) {
    finishInvoiceFormat3TaxAndCargo(page, fonts, face, data);
  }
  if (/^INVOICE_REPORT_FORMAT_5_/i.test(face.code)) {
    restrokeInvoiceFormat5TaxBox(
      page,
      fonts,
      String(data.currencyCode || data.currency || 'INR'),
    );
    const beneficiary = String(data.companyName || '').trim();
    // Pin beneficiary sits above Bank. Live Bank labels were redrawn lower.
    page.drawRectangle({ x: 14, y: 233.5, width: 300, height: 12, color: rgb(1, 1, 1) });
    if (beneficiary) {
      drawSafeText(
        page,
        fonts,
        `Beneficiary Name: ${beneficiary}`,
        15.5,
        237.2,
        7.6,
        false,
        inkColor,
        'left',
        270,
      );
    }
  }
  if (/^INVOICE_REPORT_FORMAT_4_/i.test(face.code)) {
    // A later wipe removed Total : and the leading A of AED on the words row.
    const wordsY4 = 423.8;
    const total4 = invoiceLiveChargeTotal(data);
    const currency4 = String(data.currencyCode || data.currency || '').trim();
    page.drawRectangle({ x: 408, y: wordsY4 - 3, width: 168, height: 13, color: rgb(1, 1, 1) });
    drawSafeText(page, fonts, 'Total :', 421, wordsY4, 8, false, inkColor, 'left', 48);
    if (currency4) {
      drawSafeText(page, fonts, currency4, 473.1, wordsY4, 8, true, inkColor, 'left', 36);
    }
    if (total4) {
      drawSafeText(page, fonts, total4, 500, wordsY4, 8, true, inkColor, 'right', 72);
    }
    const invoiceLabel4 = face.pages[0]?.texts.find((run) =>
      /^Invoice\s*No/i.test(String(run[0] || '').trim()),
    );
    const invoiceY4 =
      (invoiceLabel4?.[2] || 712.3) - invoiceMetaShiftAt(page, invoiceLabel4?.[2] || 712.3);
    drawSafeText(page, fonts, ':', 389.2, invoiceY4, 8, false, inkColor, 'left', 10);
    stampInvoiceComputerGeneratedLine(page, fonts, 168.3, 38.7);
  }
  stampInvoiceBoundBankMarkers(page, fonts, face, data);
  if (
    /^INVOICE_REPORT_FORMAT_3_/i.test(face.code) ||
    face.pages[0]?.texts.some((run) =>
      /^Collection Branch Address$/i.test(String(run[0] || '').trim()),
    )
  ) {
    stampInvoiceFormat3CollectionAddress(page, fonts, face, data);
  }
  stampInvoiceOfficeAddressFromOrg(page, fonts, face, data);
  clearInvoiceEmptyMetaValues(page, face, data);
  clearInvoicePinTaxDemo(page, face, data);
  restampInvoiceNarrationThenReference(page, fonts, face, data);
  restampInvoiceLiveCurrencyLabels(page, fonts, face, data);
  stampInvoiceJobDescription(page, fonts, face, data);
  clearInvoicePinGstTitle(page, face, data);
  stampInvoiceFormat6LetterheadContacts(page, fonts, face, data);
  if (/^INVOICE_REPORT_FORMAT_8_/i.test(face.code)) {
    finishInvoiceFormat8Face(page, fonts, face, data);
  }
  restoreInvoicePinPartyLabels(page, fonts, face, data);
}

/** Last pass: drop pin sample leftovers and restamp values a later wipe covered. */
function finishInvoiceBoundLayout(
  page: PDFPage,
  fonts: FaceFonts,
  facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  frame?: PageFrame | null,
): void {
  if (!data.entityBound) return;
  if (
    !/^INVOICE_REPORT_FORMAT_(1|2|3|4|5|7|8)_/i.test(face.code)
  ) {
    return;
  }
  const rot = Number(face.rotateDeg) || 0;
    const leftover =
    /NSA\.JEA|PLMAAJEA|CEXP1|SHIPMENT\s+FROM\s+INDIA|DATE\s+14\/10\/2018|128\s*\/\s*12|^BOE\s*\d+|HBL NO\.|JOB NO\.|987898|473A|SAI SHAHI|^BUR DUBAI|PO REF\s*#/i;
  const chargeHeader = facePage.texts
    .filter((run) => /^(Charges?|Charge Description)\b/i.test(String(run[0] || '').trim()))
    .map((run) => (rot === 90 ? run[1] || 0 : run[2] || 0))
    .sort((a, b) => b - a)[0];
  const footerShift = invoiceFooterShiftAmount(page, rot === 90 ? 'x' : 'y');
  for (const run of facePage.texts) {
    const text = String(run[0] || '').trim();
    if (!text || !leftover.test(text)) continue;
    const x = run[1] || 0;
    const y = run[2] || 0;
    const size = (run[3] as number | undefined) || 8;
    const advance = Math.max(36, text.length * size * 0.52);
    if (rot === 90) {
      const shift = chargeHeader != null && x >= chargeHeader - 2 ? footerShift : 0;
      wipeBox(
        page,
        { x: x + shift - 1, y: y - 1, width: size + 3, height: advance },
        0.5,
        frame,
      );
      continue;
    }
    const meta = invoiceMetaShiftAt(page, y);
    const foot =
      chargeHeader != null && y < chargeHeader - 2 ? footerShift : 0;
    const drops = new Set([meta + foot, meta, foot]);
    for (const drop of drops) {
      wipeBox(
        page,
        {
          x: x - 1,
          y: y - drop - 1.5,
          width: Math.min(face.widthPt - x - 10, advance),
          height: size + 3.2,
        },
        0.4,
        frame,
      );
    }
  }
  if (rot === 90 && /^INVOICE_REPORT_FORMAT_2_/i.test(face.code)) {
    const inkColor = rgb(0.05, 0.05, 0.08);
    const letter = [
      ...packInvoiceLetterheadLines([data.companyAddress], 54, 2),
      String(data.companyPhone || '').trim(),
      String(data.companyEmail || '').trim(),
    ].filter(Boolean);
    wipeBox(page, { x: 46, y: 460, width: 48, height: 370 }, 0.3, frame);
    letter.forEach((line, index) => {
      const x = 49.2 + index * 9.2;
      let size = 7.1;
      while (size > 5.6 && fonts.latin.widthOfTextAtSize(line, size) > 348) size -= 0.15;
      drawSafeText(page, fonts, line, x, 468, size, false, inkColor, 'right', 348, 90);
    });
    // Last pass owns the rotated meta grid so Client / Shipper / Consignee and
    // Origin / Destination / Currency stay on their own rows with full text.
    stampInvoiceFormat2RotatedMeta(page, fonts, facePage, face, data, frame);
    const headers = facePage.texts
      .filter((run) => {
        const raw = String(run[0] || '').trim();
        return (
          Math.abs((run[1] || 0) - 226.9) <= 1.6 &&
          raw &&
          (isInvoiceChargeHeaderLabel(raw) ||
            /^(Charges|Total Amount|SGST|CGST|I\/?UGST|UGST)\b/i.test(raw))
        );
      })
      .sort((a, b) => (a[2] || 0) - (b[2] || 0));
    const headerFull: Record<string, string> = {
      'Amount /': 'Amount / Qty',
      'Amount/': 'Amount / Qty',
      'FCY Amoun': 'FCY Amount',
      'FCY Amount': 'FCY Amount',
      'Non Taxabl': 'Non Taxable',
      'Total Amoun': `Total Amount (${String(data.currencyCode || data.currency || 'INR').trim().toUpperCase() || 'INR'})`,
      'Total Amount': `Total Amount (${String(data.currencyCode || data.currency || 'INR').trim().toUpperCase() || 'INR'})`,
      'SAC Cod': 'SAC Code',
    };
    wipeBox(page, { x: 220.4, y: 70, width: 16.2, height: 760 }, 0.15, frame);
    headers.forEach((run, index) => {
      const extracted = String(run[0] || '').trim();
      const liveCur = String(data.currencyCode || data.currency || 'INR').trim().toUpperCase() || 'INR';
      const raw = (headerFull[extracted] || extracted).replace(/INR/gi, liveCur);
      const y = run[2] || 0;
      const nextY = headers[index + 1]?.[2] ?? y + 72;
      const maxW = Math.max(16, nextY - y - 3.2);
      let size = Math.min(6.5, (run[3] as number | undefined) || 6.5);
      while (size > 4.6 && fonts.latin.widthOfTextAtSize(raw, size) > maxW) size -= 0.12;
      drawSafeText(page, fonts, raw, 227.4, y, size, Boolean(run[4]), inkColor, 'left', maxW, 90);
    });
    const remarks = facePage.texts.find((run) => /^Rema/i.test(String(run[0] || '').trim()));
    if (remarks) {
      wipeBox(page, { x: (remarks[1] || 210) - 1, y: (remarks[2] || 20) - 1, width: 12, height: 52 }, 0.2, frame);
      drawSafeText(
        page,
        fonts,
        'Remarks',
        remarks[1] || 211,
        remarks[2] || 22,
        7.4,
        false,
        inkColor,
        'left',
        48,
        90,
      );
    }
    const liveTotal = invoiceLiveChargeTotal(data);
    const words = invoiceAmountInWords(
      liveTotal,
      String(data.currencyCode || data.currency || 'INR'),
    );
    if (words) {
      // Words sat on the cargo header rule. Keep them above that border.
      wipeBox(page, { x: 318, y: 300, width: 28, height: 300 }, 0.3, frame);
      drawSafeText(page, fonts, words, 324.5, 463.6, 7.2, false, inkColor, 'left', 220, 90);
      if (liveTotal) {
        // Pin grand total is right-aligned with the Amount column, inside the rule.
        page.drawRectangle({ x: 328.4, y: 798, width: 16, height: 44, color: rgb(1, 1, 1) });
        drawSafeText(page, fonts, liveTotal, 338.3, 774, 8, true, inkColor, 'right', 46, 90);
      }
    }
    const qty = String((data.lines || [])[0]?.qty || '').trim();
    if (qty) {
      // Pin Qty glyph sits at media x 238. A narrow wipe left its stem beside the live 1.
      wipeBox(page, { x: 232, y: 236, width: 16, height: 18 }, 0.2, frame);
      drawSafeText(page, fonts, qty, 241.7, 243.1, 7.2, false, inkColor, 'left', 12, 90);
    }
    const bankLabels = [
      ['Bank', 427],
      ['A/c No', 436],
      ['IBAN Code', 445.1],
      ['Swift Code', 454.2],
      ['Address', 463.2],
    ] as const;
    for (const [label, x] of bankLabels) {
      drawSafeText(page, fonts, label, x, 22, 7.4, false, inkColor, 'left', 70, 90);
      drawSafeText(page, fonts, ':', x, 78, 7.4, false, inkColor, 'left', 10, 90);
    }
    const cargoCount = String(data.containerNo || '')
      .split(/[,;|/]+/)
      .map((part) => part.trim())
      .filter(Boolean).length;
    const cargoFloorX = cargoCount > 1 ? 389.4 : 379.6;
    const termsX = cargoFloorX + 6.4;
    // Pin terms and the redrawn terms were both visible. Keep one set under the cargo row.
    wipeBox(page, { x: 378.4, y: 16, width: Math.max(29.2, termsX - 374), height: 560 }, 0.35, frame);
    drawSafeText(page, fonts, 'Terms', termsX, 22, 7.4, false, inkColor, 'left', 40, 90);
    drawSafeText(
      page,
      fonts,
      '1. Payment to be made by cash. The company is not responsible for any cash settlement without an official receipt.',
      termsX + 8.4,
      22,
      6.0,
      false,
      inkColor,
      'left',
      760,
      90,
    );
    drawSafeText(
      page,
      fonts,
      '2. Any discrepancy should be notified to us in writing within 15 days from the invoice date after which NONE will be accepted.',
      termsX + 16.8,
      22,
      6.0,
      false,
      inkColor,
      'left',
      760,
      90,
    );
    drawSafeText(page, fonts, 'Bank Details', Math.max(408.9, termsX + 26.5), 22, 7.4, true, inkColor, 'left', 80, 90);
    // Finish wipe clears the cargo floor. Close the box under the containers.
    page.drawLine({
      start: { x: cargoFloorX, y: 16 },
      end: { x: cargoFloorX, y: 590 },
      thickness: 0.6,
      color: rgb(0.15, 0.15, 0.18),
    });
    restrokeInvoiceFormat2ChargeGrid(page);
    restampInvoiceFormat2ChargeHeaders(
      page,
      fonts,
      facePage,
      String(data.currencyCode || data.currency || 'INR'),
    );
    restampInvoiceFormat2ChargeValues(page, fonts, data);
    // Pin cargo titles are adjacent columns: 210/270/360/430/500/590.
    wipeBox(page, { x: 346.2, y: 208, width: 14.6, height: 386 }, 0.15, frame);
    drawSafeText(page, fonts, 'No. of Pcs', 353.3, 214, 6.2, false, inkColor, 'left', 52, 90);
    drawSafeText(page, fonts, 'Pack Type', 353.3, 274, 6.2, false, inkColor, 'left', 80, 90);
    drawSafeText(page, fonts, 'G.Weight', 353.3, 364, 6.2, false, inkColor, 'left', 62, 90);
    drawSafeText(page, fonts, 'Unit', 353.3, 434, 6.2, false, inkColor, 'left', 60, 90);
    drawSafeText(page, fonts, 'Volume (CBM)', 353.3, 504, 6.2, false, inkColor, 'left', 82, 90);
    for (const colY of [210, 270, 360, 430, 500, 590]) {
      page.drawLine({
        start: { x: 345, y: colY },
        end: { x: 370.3, y: colY },
        thickness: 0.5,
        color: rgb(0.15, 0.15, 0.18),
      });
    }
    const pcsOnly = String(data.pieces || '').trim();
    if (pcsOnly) {
      wipeBox(page, { x: 361.2, y: 214, width: 12.4, height: 52 }, 0.15, frame);
      drawSafeText(page, fonts, pcsOnly, 366.3, 214, 7.2, false, inkColor, 'left', 50, 90);
    }
    const weightOnly = String(data.grossWeight || '').trim();
    if (weightOnly) {
      wipeBox(page, { x: 361.2, y: 364, width: 12.4, height: 62 }, 0.15, frame);
      drawSafeText(page, fonts, weightOnly, 366.3, 364, 7.2, false, inkColor, 'left', 60, 90);
    }
    const volumeOnly = String(data.measurement || '').trim();
    if (volumeOnly) {
      wipeBox(page, { x: 361.2, y: 500, width: 12.4, height: 88 }, 0.15, frame);
      drawSafeText(page, fonts, 'Volume (CBM)', 353.3, 504, 6.2, false, inkColor, 'left', 82, 90);
      drawSafeText(page, fonts, volumeOnly, 366.3, 512, 7.2, false, inkColor, 'left', 70, 90);
    }
    page.drawLine({
      start: { x: 345, y: 590 },
      end: { x: cargoFloorX, y: 590 },
      thickness: 0.6,
      color: rgb(0.15, 0.15, 0.18),
    });
    page.drawLine({
      start: { x: 345, y: 20 },
      end: { x: 345, y: 590 },
      thickness: 0.5,
      color: rgb(0.15, 0.15, 0.18),
    });
    // Terms were pushed down with the second container and landed on Bank Details.
    page.drawRectangle({ x: 376.8, y: 16, width: 118, height: 560, color: rgb(1, 1, 1) });
    page.drawLine({
      start: { x: cargoFloorX, y: 16 },
      end: { x: cargoFloorX, y: 590 },
      thickness: 0.6,
      color: rgb(0.15, 0.15, 0.18),
    });
    drawSafeText(page, fonts, 'Terms', termsX, 22, 7.4, false, inkColor, 'left', 40, 90);
    drawSafeText(
      page,
      fonts,
      '1. Payment to be made by cash. The company is not responsible for any cash settlement without an official receipt.',
      termsX + 10.5,
      22,
      6.0,
      false,
      inkColor,
      'left',
      760,
      90,
    );
    drawSafeText(
      page,
      fonts,
      '2. Any discrepancy should be notified to us in writing within 15 days from the invoice date after which NONE will be accepted.',
      termsX + 21,
      22,
      6.0,
      false,
      inkColor,
      'left',
      760,
      90,
    );
    const bankHeadX = termsX + 32.5;
    drawSafeText(page, fonts, 'Bank Details', bankHeadX, 22, 7.4, true, inkColor, 'left', 80, 90);
    bankLabels.forEach(([label], index) => {
      const x = bankHeadX + 18.6 + index * 9.2;
      drawSafeText(page, fonts, label, x, 22, 7.4, false, inkColor, 'left', 70, 90);
      drawSafeText(page, fonts, ':', x, 78, 7.4, false, inkColor, 'left', 10, 90);
    });
    // The terms/bank wipe covers pin Beneficiary Name at media x 417.9.
    const beneficiary2 = officialCompanyName(data.companyName);
    if (beneficiary2 && beneficiary2 !== 'Company') {
      // Terms moved down with the second container. Keep Beneficiary under Bank Details.
      drawSafeText(
        page,
        fonts,
        `Beneficiary Name: ${beneficiary2}`,
        bankHeadX + 9.2,
        22,
        7.4,
        false,
        inkColor,
        'left',
        210,
        90,
      );
    }
    restrokeInvoiceFormat2TaxBox(page);
    // Rotated finish text uses pdf y = 842 - pin origin y.
    page.drawRectangle({ x: 291, y: 600, width: 34, height: 214, color: rgb(1, 1, 1) });
    restrokeInvoiceFormat2TaxBox(page);
    drawSafeText(page, fonts, 'Tax', 298.3, 700, 7.4, false, inkColor, 'left', 36, 90);
    drawSafeText(
      page,
      fonts,
      `Amount (${String(data.currencyCode || data.currency || 'INR').trim().toUpperCase() || 'INR'})`,
      298.3,
      768.5,
      7.2,
      false,
      inkColor,
      'left',
      52,
      90,
    );
    if (liveTotal) {
      // y 800 right-aligns past the page edge and leaves a clipped stem beside the total.
      page.drawRectangle({ x: 326, y: 760, width: 20, height: 82, color: rgb(1, 1, 1) });
      drawSafeText(page, fonts, liveTotal, 338.3, 774, 8, true, inkColor, 'right', 46, 90);
    }
    // A leftover total sat outside the cargo box on the right rule.
    page.drawRectangle({ x: 392, y: 790, width: 28, height: 52, color: rgb(1, 1, 1) });
    restrokeInvoiceFormat2ChargeGrid(page);
    restrokeInvoiceFormat2TaxBox(page);
    const liveCur2 = String(data.currencyCode || data.currency || 'INR').trim().toUpperCase() || 'INR';
    page.drawRectangle({ x: 217.2, y: 750, width: 13.6, height: 72, color: rgb(154 / 255, 215 / 255, 255 / 255) });
    drawSafeText(page, fonts, `Total Amount (${liveCur2})`, 227.4, 758.2, 5.6, true, inkColor, 'left', 64, 90);
    // Earlier terms copies stayed visible and a white band cut their middles.
    page.drawRectangle({ x: 378, y: 16, width: 42, height: 810, color: rgb(1, 1, 1) });
    drawSafeText(page, fonts, 'Terms', 384.2, 22, 7.4, false, inkColor, 'left', 40, 90);
    drawSafeText(
      page,
      fonts,
      '1. Payment to be made by cash. The company is not responsible for any cash settlement without an official receipt.',
      394.6,
      22,
      6.0,
      false,
      inkColor,
      'left',
      760,
      90,
    );
    drawSafeText(
      page,
      fonts,
      '2. Any discrepancy should be notified to us in writing within 15 days from the invoice date after which NONE will be accepted.',
      405.0,
      22,
      6.0,
      false,
      inkColor,
      'left',
      760,
      90,
    );
    // Unrotated container glyphs were still visible in the charge tax columns.
    page.drawRectangle({ x: 232.4, y: 520, width: 18, height: 160, color: rgb(1, 1, 1) });
    restrokeInvoiceFormat2ChargeGrid(page);
    restampInvoiceFormat2ChargeValues(page, fonts, data);
    // Value wipe covers the charge body after the grid stroke. Put the rules back.
    restrokeInvoiceFormat2ChargeGrid(page);
    restrokeInvoiceFormat2TaxBox(page);
    return;
  }
  stampInvoiceLabeledValue(
    page,
    fonts,
    facePage,
    face,
    'Currency',
    data.currencyCode || data.currency,
    frame,
  );
  if (/^INVOICE_REPORT_FORMAT_5_/i.test(face.code)) {
    stampInvoiceLabeledValue(
      page,
      fonts,
      facePage,
      face,
      'HBL\\s*/\\s*HAWB',
      data.hblNo || data.hawbNo,
      frame,
    );
    stampInvoiceLabeledValue(
      page,
      fonts,
      facePage,
      face,
      'Port of Loading',
      data.portOfLoading || data.pol,
      frame,
      { clearWhenEmpty: true },
    );
    stampInvoiceLabeledValue(
      page,
      fonts,
      facePage,
      face,
      'Place of Receipt',
      data.placeOfReceipt || data.pol,
      frame,
      { clearWhenEmpty: true },
    );
    stampInvoiceLabeledValue(
      page,
      fonts,
      facePage,
      face,
      'Port of Discharge',
      data.portOfDischarge || data.pod,
      frame,
      { clearWhenEmpty: true },
    );
    stampInvoiceLabeledValue(page, fonts, facePage, face, 'IGM', data.igmNo, frame, {
      clearWhenEmpty: true,
    });
    stampInvoiceLabeledValue(page, fonts, facePage, face, '^ETD$', data.etd, frame, {
      clearWhenEmpty: true,
    });
    stampInvoiceLabeledValue(page, fonts, facePage, face, '^ETA$', data.eta, frame, {
      clearWhenEmpty: true,
    });
    const etaDrop = invoiceMetaShiftAt(page, 626.3);
    wipeBox(page, { x: 120, y: 584 - etaDrop, width: 180, height: 28 }, 0.3, frame);
    const remarks = facePage.texts.find((run) => /^Remarks\b/i.test(String(run[0] || '').trim()));
    const chargeY = facePage.texts
      .filter((run) => /^Charges\b/i.test(String(run[0] || '').trim()))
      .map((run) => run[2] || 0)
      .sort((a, b) => b - a)[0];
    if (remarks && chargeY != null) {
      const headerTop = chargeY - invoiceChargeBlockShiftAmount(page) + 12;
      const pinRemarksY = (remarks[2] || 0) - invoiceMetaShiftAt(page, remarks[2] || 0);
      const remarksY = Math.max(pinRemarksY, headerTop + 4);
      wipeBox(page, { x: 16, y: remarksY - 2, width: 120, height: 11 }, 0.2, frame);
      drawSafeText(page, fonts, 'Remarks', remarks[1] || 20.6, remarksY, 7.9, false, rgb(0.05, 0.05, 0.08), 'left', 62);
      drawSafeText(page, fonts, ':', 118, remarksY, 7.9, false, rgb(0.05, 0.05, 0.08), 'left', 10);
      const liveRemarks = String(data.remarks || '').trim();
      if (liveRemarks) {
        drawSafeText(page, fonts, liveRemarks, 128, remarksY, 7.4, false, rgb(0.05, 0.05, 0.08), 'left', 200);
      }
    }
    // Pin Line/Subline sample "128 / 12" must not survive as a stray KP1 chip.
    for (const run of facePage.texts) {
      const raw = String(run[0] || '').trim();
      if (!/^(?::\s*)?(?:128\s*\/\s*12|KP1)$/i.test(raw)) continue;
      wipeBox(
        page,
        { x: (run[1] || 0) - 2, y: (run[2] || 0) - 2, width: 48, height: 12 },
        0.3,
        frame,
      );
    }
    stampInvoiceLabeledValue(page, fonts, facePage, face, '^ETA$', data.eta, frame, {
      clearWhenEmpty: true,
    });
  }
  if (/^INVOICE_REPORT_FORMAT_3_/i.test(face.code)) {
    const invoiceLabel = facePage.texts.find((run) =>
      /^Invoice\s*No/i.test(String(run[0] || '').trim()),
    );
    if (invoiceLabel) {
      const y = (invoiceLabel[2] || 0) - invoiceMetaShiftAt(page, invoiceLabel[2] || 0);
      drawSafeText(
        page,
        fonts,
        'Invoice No.',
        invoiceLabel[1] || 318,
        y,
        7.9,
        false,
        rgb(0.05, 0.05, 0.08),
        'left',
        62,
      );
      const invoiceNo = String(data.invoiceNumber || data.jobNumber || '').trim();
      wipeBox(page, { x: (invoiceLabel[1] || 318) + 42, y: y - 2, width: 190, height: 12 }, 0.25, frame);
      if (invoiceNo) {
        drawSafeText(
          page,
          fonts,
          invoiceNo,
          (invoiceLabel[1] || 318) + 72,
          y,
          7.4,
          false,
          rgb(0.05, 0.05, 0.08),
          'left',
          150,
        );
      }
    }
    stampInvoiceLabeledValue(
      page,
      fonts,
      facePage,
      face,
      'Vessel',
      data.vesselFlight,
      frame,
      { clearWhenEmpty: true },
    );
    stampInvoiceLabeledValue(
      page,
      fonts,
      facePage,
      face,
      'Port of Loading',
      data.portOfLoading || data.pol,
      frame,
      { clearWhenEmpty: true },
    );
    stampInvoiceLabeledValue(
      page,
      fonts,
      facePage,
      face,
      'Place of Receipt',
      data.placeOfReceipt || data.pol,
      frame,
      { clearWhenEmpty: true },
    );
    stampInvoiceLabeledValue(
      page,
      fonts,
      facePage,
      face,
      'MBL\\s*/\\s*MAWB',
      data.mblNo || data.mawbNo,
      frame,
      { clearWhenEmpty: true },
    );
    for (const run of facePage.texts) {
      const raw = String(run[0] || '').trim();
      if (!/^DUBAI(?:\s*\(DXB\))?,?$/i.test(raw) && !/^DUBAI,\s*DUBAI$/i.test(raw)) continue;
      wipeBox(
        page,
        { x: (run[1] || 16) - 1, y: (run[2] || 0) - 2, width: 130, height: 12 },
        0.3,
        frame,
      );
    }
  }
  if (/^INVOICE_REPORT_FORMAT_7_/i.test(face.code)) {
    for (const run of facePage.texts) {
      const raw = String(run[0] || '').trim();
      if (!/^DUBAI(?:\s*\(DXB\))?,?$/i.test(raw) && !/^DUBAI,\s*DUBAI$/i.test(raw)) continue;
      wipeBox(
        page,
        { x: (run[1] || 16) - 1, y: (run[2] || 0) - 2, width: 130, height: 12 },
        0.3,
        frame,
      );
    }
  }
  if (/^INVOICE_REPORT_FORMAT_4_/i.test(face.code)) {
    const jobLabel = facePage.texts.find((run) => /^Job\s*No/i.test(String(run[0] || '').trim()));
    if (jobLabel) {
      const y = (jobLabel[2] || 0) - invoiceMetaShiftAt(page, jobLabel[2] || 0);
      drawSafeText(page, fonts, 'Job No.', jobLabel[1] || 304, y, 8, false, rgb(0.05, 0.05, 0.08), 'left', 48);
    }
    stampInvoiceLabeledValue(
      page,
      fonts,
      facePage,
      face,
      'Vsl\\s*/\\s*Voyage',
      data.vesselFlight,
      frame,
      { clearWhenEmpty: true },
    );
    // Shipper wrap and Consignee share the left column. Stack them, then keep
    // ETD / ETA under the last party line.
    const wrapParty = (text: string, maxW: number) => {
      const lines: string[] = [];
      let cur = '';
      for (const word of text.split(/\s+/).filter(Boolean)) {
        const next = cur ? `${cur} ${word}` : word;
        if (!cur || fonts.latin.widthOfTextAtSize(next, 6.4) <= maxW) cur = next;
        else {
          lines.push(cur);
          cur = word;
        }
      }
      if (cur) lines.push(cur);
      return lines;
    };
    const shipper4 = (data.shipperLines || []).filter(Boolean).join(', ');
    const consignee = (data.consigneeLines || []).filter(Boolean).join(', ');
    const shipLines4 = shipper4 ? wrapParty(shipper4, 188) : [];
    const consLines4 = consignee ? wrapParty(consignee, 188) : [];
    // Labels sit left of x 78. Wipe the whole left party column so pin ETD/ETA
    // cannot remain under the wrapped Consignee.
    wipeBox(page, { x: 20, y: 556, width: 278, height: 74 }, 0.15, frame);
    drawSafeText(page, fonts, 'Shipper', 24, 620.7, 8, false, rgb(0.05, 0.05, 0.08), 'left', 52);
    drawSafeText(page, fonts, ':', 78, 620.7, 8, false, rgb(0.05, 0.05, 0.08), 'left', 10);
    shipLines4.slice(0, 2).forEach((line, index) => {
      drawSafeText(page, fonts, line, 100.9, 620.7 - index * 7.2, 6.4, false, rgb(0.05, 0.05, 0.08), 'left', 190);
    });
    const consigneeY = 620.7 - Math.max(1, Math.min(2, shipLines4.length)) * 7.2 - 1.4;
    drawSafeText(page, fonts, 'Consignee', 24, consigneeY, 8, false, rgb(0.05, 0.05, 0.08), 'left', 58);
    drawSafeText(page, fonts, ':', 78, consigneeY, 8, false, rgb(0.05, 0.05, 0.08), 'left', 10);
    consLines4.slice(0, 2).forEach((line, index) => {
      drawSafeText(page, fonts, line, 100.9, consigneeY - index * 7.2, 6.4, false, rgb(0.05, 0.05, 0.08), 'left', 190);
    });
    const etdY = consigneeY - Math.max(1, Math.min(2, consLines4.length)) * 7.2 - 2.2;
    const etaY = etdY - 10.4;
    drawSafeText(page, fonts, 'ETD', 24, etdY, 8, false, rgb(0.05, 0.05, 0.08), 'left', 40);
    drawSafeText(page, fonts, ':', 78, etdY, 8, false, rgb(0.05, 0.05, 0.08), 'left', 10);
    if (data.etd) {
      drawSafeText(page, fonts, String(data.etd), 100.9, etdY, 7.6, false, rgb(0.05, 0.05, 0.08), 'left', 120);
    }
    drawSafeText(page, fonts, 'ETA', 24, etaY, 8, false, rgb(0.05, 0.05, 0.08), 'left', 40);
    drawSafeText(page, fonts, ':', 78, etaY, 8, false, rgb(0.05, 0.05, 0.08), 'left', 10);
    if (data.eta) {
      drawSafeText(page, fonts, String(data.eta), 100.9, etaY, 7.6, false, rgb(0.05, 0.05, 0.08), 'left', 120);
    }
    for (const run of facePage.texts) {
      const raw = String(run[0] || '').trim();
      if (raw !== "'" && raw !== '’' && raw !== '`') continue;
      const y = (run[2] || 0) - invoiceChargeBlockShiftAmount(page);
      if (y < 480 || y > 530) continue;
      wipeBox(page, { x: (run[1] || 0) - 1, y: y - 2, width: 8, height: 10 }, 0.15, frame);
    }
    const hblLabel = facePage.texts.find((run) => /^HBL\s*No/i.test(String(run[0] || '').trim()));
    if (hblLabel) {
      const y = (hblLabel[2] || 0) - invoiceMetaShiftAt(page, hblLabel[2] || 0);
      drawSafeText(page, fonts, 'HBL No.', hblLabel[1] || 302, y, 8, false, rgb(0.05, 0.05, 0.08), 'left', 52);
      const hbl = String(data.hblNo || data.hawbNo || '').trim();
      wipeBox(page, { x: (hblLabel[1] || 302) + 54, y: y - 2, width: 160, height: 12 }, 0.25, frame);
      if (hbl) {
        drawSafeText(page, fonts, hbl, (hblLabel[1] || 302) + 78, y, 7.6, false, rgb(0.05, 0.05, 0.08), 'left', 140);
      }
    }
    const remarks = facePage.texts.find((run) => /^Remarks\b/i.test(String(run[0] || '').trim()));
    if (remarks) {
      const y = (remarks[2] || 0) - invoiceMetaShiftAt(page, remarks[2] || 0);
      wipeBox(page, { x: 20, y: y - 2, width: 270, height: 11 }, 0.3, frame);
      drawSafeText(page, fonts, 'Remarks', remarks[1] || 24, y, 8, false, rgb(0.05, 0.05, 0.08), 'left', 60);
      drawSafeText(page, fonts, ':', 78, y, 8, false, rgb(0.05, 0.05, 0.08), 'left', 10);
      const liveRemarks = String(data.remarks || '').trim();
      if (liveRemarks) {
        drawSafeText(page, fonts, liveRemarks, 90, y, 7.4, false, rgb(0.05, 0.05, 0.08), 'left', 200);
      }
    }
    stampInvoiceFormat4CargoMeta(page, fonts, face, data);
  }
  if (/^INVOICE_REPORT_FORMAT_8_/i.test(face.code)) {
    const remarks = facePage.texts.find((run) => /^Remarks\b/i.test(String(run[0] || '').trim()));
    if (remarks) {
      const y = (remarks[2] || 0) - invoiceMetaShiftAt(page, remarks[2] || 0);
      const chargeY = facePage.texts
        .filter((run) => /^Charge Description\b/i.test(String(run[0] || '').trim()))
        .map((run) => run[2] || 0)
        .sort((a, b) => b - a)[0];
      const headerTop =
        chargeY != null ? chargeY - invoiceChargeBlockShiftAmount(page) + 14 : y;
      const drawY = Math.max(y, headerTop + 3);
      wipeBox(page, { x: 18, y: drawY - 2, width: 250, height: 11 }, 0.2, frame);
      drawSafeText(page, fonts, 'Remarks', remarks[1] || 23, drawY, 8, false, rgb(0.05, 0.05, 0.08), 'left', 62);
      drawSafeText(page, fonts, ':', 78, drawY, 8, false, rgb(0.05, 0.05, 0.08), 'left', 10);
      const liveRemarks = String(data.remarks || '').trim();
      if (liveRemarks) {
        drawSafeText(page, fonts, liveRemarks, 90, drawY, 7.4, false, rgb(0.05, 0.05, 0.08), 'left', 180);
      }
    }
  }
    if (/^INVOICE_REPORT_FORMAT_7_/i.test(face.code)) {
    const subtotalWords = invoiceAmountInWords(
      invoiceLiveChargeTotal(data),
      String(data.currencyCode || data.currency || 'AED'),
    );
    if (subtotalWords) {
      const wordsY = 484.4 - invoiceFooterShiftAmount(page, 'y');
      drawSafeText(page, fonts, subtotalWords, 248, wordsY, 8, false, rgb(0.05, 0.05, 0.08), 'left', 250);
    }
    const remarks = facePage.texts.find((run) =>
      /^Remarks\b/i.test(String(run[0] || '').trim()),
    );
    if (remarks) {
      const y = (remarks[2] || 0) - invoiceFooterShiftAmount(page, 'y');
      wipeBox(page, { x: 14, y: y - 2, width: 360, height: 11 }, 0.4, frame);
      drawSafeText(
        page,
        fonts,
        'Remarks :',
        remarks[1] || 16.6,
        y,
        (remarks[3] as number | undefined) || 7.9,
        false,
        rgb(0.05, 0.05, 0.08),
        'left',
        80,
      );
      const liveRemarks = String(data.remarks || '').trim();
      if (liveRemarks) {
        drawSafeText(
          page,
          fonts,
          liveRemarks,
          (remarks[1] || 16.6) + 52,
          y,
          7.4,
          false,
          rgb(0.05, 0.05, 0.08),
          'left',
          300,
        );
      }
    }
  }
  if (data.entityBound) {
    // Pin cargo measures sit beside these labels on several FG faces.
    // Wipe the sample figure and stamp the live value, or leave the cell blank.
    stampInvoiceLabeledValue(page, fonts, facePage, face, 'Pieces', data.pieces, frame, {
      clearWhenEmpty: true,
    });
    stampInvoiceLabeledValue(page, fonts, facePage, face, 'Gross\\s*weight', data.grossWeight, frame, {
      clearWhenEmpty: true,
    });
    stampInvoiceLabeledValue(
      page,
      fonts,
      facePage,
      face,
      'Chargeable\\s*unit',
      data.chargeableWeight,
      frame,
      { clearWhenEmpty: true },
    );
  }
  if (/^INVOICE_REPORT_FORMAT_8_/i.test(face.code)) {
    stampInvoiceLabeledValue(page, fonts, facePage, face, 'Master\\s*Number', data.mblNo || data.mawbNo, frame, {
      clearWhenEmpty: true,
    });
    stampInvoiceLabeledValue(page, fonts, facePage, face, 'Number of Packs', data.pieces, frame, {
      clearWhenEmpty: true,
    });
    stampInvoiceLabeledValue(page, fonts, facePage, face, 'Weight in Kgs', data.grossWeight, frame, {
      clearWhenEmpty: true,
    });
    stampInvoiceLabeledValue(page, fonts, facePage, face, 'House\\s*No', data.hblNo || data.hawbNo, frame, {
      clearWhenEmpty: true,
    });
    for (const name of ['Master Number', 'House No.']) {
      const run = facePage.texts.find((item) => String(item[0] || '').trim() === name);
      if (!run) continue;
      const y = (run[2] || 0) - invoiceMetaShiftAt(page, run[2] || 0);
      drawSafeText(page, fonts, ':', (run[1] || 302) + 78, y, 8, false, rgb(0.05, 0.05, 0.08), 'left', 10);
    }
    stampInvoiceLabeledValue(page, fonts, facePage, face, 'Volume in CBM', data.measurement, frame, {
      clearWhenEmpty: true,
    });
    stampInvoiceLabeledValue(
      page,
      fonts,
      facePage,
      face,
      'Vessel\\s*/\\s*Flight',
      data.vesselFlight,
      frame,
      { clearWhenEmpty: true },
    );
    restoreInvoiceFormat8MetaLabels(page, fonts, facePage, face, data);
  }
  const chargeBand = resolveInvoiceMeasuredChargeBand(facePage, face);
  if (chargeBand) {
    const cargoBand = resolveInvoiceMeasuredCargoBand(facePage);
    const chargeHeaderShift =
      cargoBand && cargoBand.headerY > chargeBand.headerY + 8
        ? invoiceFooterShiftAmount(page, 'y')
        : invoiceChargeBlockShiftAmount(page);
    restoreInvoiceChargeHeaderChrome(
      page,
      fonts,
      facePage,
      face,
      chargeBand,
      chargeHeaderShift,
    );
  }
  restampInvoiceShiftedFooterLines(page, fonts, facePage, face, data);
  stampInvoiceBankDemoClear(page, fonts, facePage, face, data);
}

/** Redraw payment / terms lines once at the final footer shift so earlier shifts cannot strike them. */
function restampInvoiceShiftedFooterLines(
  page: PDFPage,
  fonts: FaceFonts,
  facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  if (!data.entityBound) return;
  if ((Number(face.rotateDeg) || 0) === 90) return;
  const shift = invoiceFooterShiftAmount(page, 'y');
  const inkColor = rgb(0.05, 0.05, 0.08);
  const cargo = /FORMAT_(3|5|8)_/i.test(face.code)
    ? resolveInvoiceMeasuredCargoBand(facePage)
    : null;
  const cargoShift = shift;
  const cargoTop = cargo ? cargo.headerY - cargoShift + 8 : -1;
  const cargoBottom = cargo ? cargo.bottom - cargoShift - 6 : -1;
  const hitsCargo = (baseline: number) =>
    cargo != null && baseline <= cargoTop && baseline >= cargoBottom;
  const lineRe =
    /^(ELECTRONIC\s*&\s*WIRE TRANSFER INFORMATION|Terms and conditions|Payment shall be made|All bank charges|Telex Released|Payment before Delivery|Please use Invoice|1\.\s*Payment to be made|2\.\s*Any discrepancy)/i;
  for (const run of facePage.texts) {
    const raw = String(run[0] || '').trim();
    if (!lineRe.test(raw)) continue;
    // Format-4/8 headings are redrawn once in the final cleanup so a second
    // restamp cannot print "conditions s" / "INFORMATION TION".
    if (
      /^INVOICE_REPORT_FORMAT_(4|8)_/i.test(face.code) &&
      /^(ELECTRONIC\s*&\s*WIRE TRANSFER INFORMATION|Terms and conditions)$/i.test(raw)
    ) {
      continue;
    }
    const x = run[1] || 16;
    const pinY = run[2] || 0;
    const y = pinY - shift;
    const size = (run[3] as number | undefined) || 7.4;
    const textW = Math.min(
      face.widthPt - x - 18,
      Math.max(80, fonts.latin.widthOfTextAtSize(raw, size) + 6),
    );
    // Wipe only the final baseline. A full-width wipe at the pin Y erased the
    // shifted bank block (Format-3/4/8 payment pin Y sits on the moved bank rows).
    if (!hitsCargo(y)) {
      wipeBox(
        page,
        { x: Math.max(12, x - 2), y: y - 2.2, width: textW, height: size + 4.2 },
        0.3,
        null,
      );
    }
    drawSafeText(
      page,
      fonts,
      raw,
      x,
      y,
      size,
      /^ELECTRONIC|^Terms and conditions/i.test(raw),
      inkColor,
      'left',
      face.widthPt - x - 20,
    );
  }
}

/** Format-2 /Rotate 90: labeled portrait stamps land on the wrong axis. */
function stampInvoiceFormat2RotatedMeta(
  page: PDFPage,
  fonts: FaceFonts,
  facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  frame?: PageFrame | null,
): void {
  if ((Number(face.rotateDeg) || 0) !== 90) return;
  if (!/^INVOICE_REPORT_FORMAT_2_/i.test(face.code)) return;
  if (!data.entityBound && !invoiceHasOrgChrome(data)) return;
  const rot = 90;
  const inkColor = rgb(0.05, 0.05, 0.08);
  const partyPhone = invoicePartyPhone(data);
  const partyEmail = invoicePartyEmail(data);
  const partyGstin = String((data as OfficialFaceData & { billToGstin?: string }).billToGstin || '').trim();
  const billParts = (data.billToLines || [])
    .map((line) => String(line || '').replace(/\s+/g, ' ').trim())
    .filter((line) => line && line !== partyPhone && line !== partyEmail && !line.includes('@'));
  const billName = billParts[0] || '';
  const billTo =
    billParts.slice(1).join(', ') ||
    (billName ? '' : (data.consigneeLines || []).filter(Boolean).join(', '));
  const shipper = (data.shipperLines || []).filter(Boolean).join(', ');
  const consignee = (data.consigneeLines || []).filter(Boolean).join(', ');
  // Wipe pin sample values. Media +Y is text advance after /Rotate 90.
  wipeBox(page, { x: 111, y: 48, width: 98, height: 250 }, 1, frame);
  wipeBox(page, { x: 108, y: 368, width: 108, height: 200 }, 1, frame);
  wipeBox(page, { x: 108, y: 564, width: 108, height: 260 }, 1, frame);
  // Center labels are redrawn below. Clear the pin labels first so a shifted
  // copy cannot sit on the next row (MBL overlapping HBL).
  wipeBox(page, { x: 108, y: 296, width: 100, height: 78 }, 1, frame);
  const draw = (text: string, x: number, y: number, size: number, maxW: number) => {
    const value = String(text || '').trim();
    if (!value) return;
    let drawSize = size;
    while (drawSize > 5.6 && fonts.latin.widthOfTextAtSize(value, drawSize) > maxW) {
      drawSize -= 0.2;
    }
    drawSafeText(page, fonts, value, x, y, drawSize, false, inkColor, 'left', maxW, rot);
  };
  const wrapDown = (text: string, x: number, y: number, maxW: number, maxLines: number) => {
    const words = String(text || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
    if (!words.length) return 0;
    const lines: string[] = [];
    let current = '';
    let size = 7.2;
    const build = (wrapSize: number) => {
      const out: string[] = [];
      let cur = '';
      for (const word of words) {
        const next = cur ? `${cur} ${word}` : word;
        if (fonts.latin.widthOfTextAtSize(next, wrapSize) <= maxW) cur = next;
        else {
          if (cur) out.push(cur);
          cur = word;
        }
      }
      if (cur) out.push(cur);
      return out;
    };
    let built = build(size);
    while (size > 5.8 && built.length > maxLines) {
      size -= 0.2;
      built = build(size);
    }
    lines.push(...built);
    lines.forEach((line, index) => {
      drawSafeText(
        page,
        fonts,
        line,
        x + index * (size + 1.3),
        y,
        size,
        false,
        inkColor,
        'left',
        maxW,
        rot,
      );
    });
    return lines.length;
  };
  let clientRows = 0;
  if (billName) {
    drawSafeText(page, fonts, billName, 113.3, 52, 7.2, true, inkColor, 'left', 236, rot);
    clientRows = 1;
  }
  const billLines = billTo ? wrapDown(billTo, 113.3 + clientRows * 8.6, 52, 236, 3) : 0;
  clientRows = Math.max(1, clientRows + billLines);
  if (partyEmail) {
    drawSafeText(
      page,
      fonts,
      partyEmail,
      113.3 + clientRows * 8.6,
      52,
      7.2,
      false,
      inkColor,
      'left',
      220,
      rot,
    );
    clientRows += 1;
  }
  const labelX = 113.3 + clientRows * 8.6;
  drawSafeText(page, fonts, partyPhone ? `Phone : ${partyPhone}` : 'Phone :', labelX, 52, 7.2, false, inkColor, 'left', 220, rot);
  drawSafeText(page, fonts, partyGstin ? `GSTIN No. : ${partyGstin}` : 'GSTIN No. :', labelX + 9.6, 52, 7.2, false, inkColor, 'left', 220, rot);
  drawSafeText(page, fonts, 'Credit Term :', labelX + 19.2, 52, 7.2, false, inkColor, 'left', 220, rot);
  const invoiceNo = String(data.invoiceNumber || data.jobNumber || '').trim();
  draw(invoiceNo, 112.3, 380, 7.4, 168);
  draw(String(data.jobNumber || '').trim(), 123.3, 380, 7.4, 168);
  draw(String(data.shipmentNumber || '').trim(), 134.3, 380, 7.4, 168);
  draw(String(data.mblNo || data.mawbNo || data.referenceNo || '').trim(), 145.3, 380, 7.4, 168);
  draw(String(data.hblNo || data.hawbNo || '').trim(), 156.3, 380, 7.4, 168);
  draw(String(data.vesselFlight || '').trim(), 167.3, 380, 7.4, 168);
  draw(String(data.etd || '').trim(), 178.3, 380, 7.4, 168);
  draw(String(data.eta || '').trim(), 189.3, 380, 7.4, 168);
  draw(String(data.incoterm || '').trim(), 200.3, 380, 7.4, 168);
  // Long Shipper/Consignee need two wrap rows. Shift the rest of the right
  // column with its labels so Origin/Currency stay on the matching row.
  wipeBox(page, { x: 108, y: 564, width: 108, height: 260 }, 1, frame);
  // Center values were wiped with the right column — stamp them again.
  draw(invoiceNo, 112.3, 380, 7.4, 168);
  draw(String(data.jobNumber || '').trim(), 123.3, 380, 7.4, 168);
  draw(String(data.shipmentNumber || '').trim(), 134.3, 380, 7.4, 168);
  draw(String(data.mblNo || data.mawbNo || data.referenceNo || '').trim(), 145.3, 380, 7.4, 168);
  draw(String(data.hblNo || data.hawbNo || '').trim(), 156.3, 380, 7.4, 168);
  draw(String(data.vesselFlight || '').trim(), 167.3, 380, 7.4, 168);
  draw(String(data.etd || '').trim(), 178.3, 380, 7.4, 168);
  draw(String(data.eta || '').trim(), 189.3, 380, 7.4, 168);
  draw(String(data.incoterm || '').trim(), 200.3, 380, 7.4, 168);
  let rightX = 112.3;
  const paintRight = (label: string, value: string, maxLines: number) => {
    drawSafeText(page, fonts, label, rightX, 568, 7.2, false, inkColor, 'left', 74, rot);
    drawSafeText(page, fonts, ':', rightX, 643, 7.2, false, inkColor, 'left', 10, rot);
    const used = value ? wrapDown(value, rightX, 648, 168, maxLines) : 1;
    rightX += Math.max(10.2, used * 9.2);
  };
  paintRight('Shipper', shipper, 3);
  paintRight('Consignee', consignee, 3);
  paintRight('Origin', String(data.placeOfReceipt || data.portOfLoading || data.pol || ''), 1);
  paintRight('Destination', String(data.placeOfDelivery || data.portOfDischarge || data.pod || ''), 1);
  paintRight('Currency', String(data.currencyCode || data.currency || ''), 1);
  paintRight('Reference No.', String(data.referenceNo || ''), 1);
  paintRight('IGM No.', String(data.igmNo || ''), 1);
  paintRight('Line / Subline No.', '', 1);
  paintRight('PO No.', '', 1);
  const centerLabels = [
    ['Invoice No.', 112.3],
    ['Job No.', 123.3],
    ['Shipment No.', 134.3],
    ['MBL / MAWB No.', 145.3],
    ['HBL / HAWB No.', 156.3],
    ['Vessel / Voyage', 167.3],
    ['ETD', 178.3],
    ['ETA', 189.3],
    ['INCO Terms', 200.3],
  ] as const;
  for (const [label, x] of centerLabels) {
    drawSafeText(page, fonts, label, x, 302, 6.8, false, inkColor, 'left', 70, rot);
    drawSafeText(page, fonts, ':', x, 374, 7.2, false, inkColor, 'left', 10, rot);
  }
  void facePage;
}

/** Drop leftover pin bank account / routing samples and restore the labels. */
function stampInvoiceBankDemoClear(
  page: PDFPage,
  fonts: FaceFonts,
  facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  if (!data.entityBound) return;
  if ((Number(face.rotateDeg) || 0) === 90) {
    // Pin bank labels redrawn without rotation land vertically across the charge grid.
    wipeBox(page, { x: 228, y: 168, width: 28, height: 70 }, 0.6, null);
    wipeBox(page, { x: 408, y: 16, width: 52, height: 240 }, 0.8, null);
    const beneficiary = officialCompanyName(data.companyName);
    if (beneficiary && beneficiary !== 'Company') {
      drawSafeText(
        page,
        fonts,
        `Beneficiary Name: ${beneficiary}`,
        417.9,
        22,
        7.4,
        false,
        rgb(0.05, 0.05, 0.08),
        'left',
        210,
        90,
      );
    }
    for (const run of facePage.texts) {
      const raw = String(run[0] || '').trim();
      if (!/^(Bank|A\/c No|IBAN Code|Swift Code|Address)$/i.test(raw)) continue;
      drawSafeText(
        page,
        fonts,
        raw,
        run[1] || 427,
        run[2] || 22,
        (run[3] as number | undefined) || 7.4,
        false,
        rgb(0.05, 0.05, 0.08),
        'left',
        80,
        90,
      );
    }
    return;
  }
  const labels = facePage.texts.filter((run) =>
    /^(ACCOUNT|SWIFT ID|WIRE TRANSFER ROUTING|ACH\/DOMESTIC\/ABA ROUTING)/i.test(
      String(run[0] || '').trim(),
    ),
  );
  if (!labels.length) {
    const bankLabels = facePage.texts.filter((run) =>
      /^(Bank|A\/c No\.?|IBAN(?: Code)?|Swift Code|Address)$/i.test(
        String(run[0] || '').trim(),
      ),
    );
    if (!bankLabels.length) return;
    const yShift = invoiceFooterShiftAmount(page, 'y');
    const ys = bankLabels.map((run) => run[2] || 0);
    const top = Math.max(...ys) + 10;
    const bottom = Math.min(...ys) - 4;
    const labelX = Math.min(...bankLabels.map((run) => run[1] || 16));
    page.drawRectangle({
      x: labelX,
      y: bottom - yShift,
      width: Math.min(280, face.widthPt - labelX - 16),
      height: Math.max(12, top - bottom),
      color: rgb(1, 1, 1),
      borderWidth: 0,
    });
    for (const run of bankLabels) {
      drawSafeText(
        page,
        fonts,
        String(run[0] || '').trim(),
        run[1] || labelX,
        (run[2] || 0) - yShift,
        (run[3] as number | undefined) || 7.4,
        false,
        rgb(0.05, 0.05, 0.08),
        'left',
        90,
      );
    }
    const beneficiary = officialCompanyName(data.companyName);
    const addressRun = bankLabels.find((run) => /^Address$/i.test(String(run[0] || '').trim()));
    if (beneficiary && beneficiary !== 'Company') {
      const ben = facePage.texts.find((run) =>
        /^Beneficiary Name/i.test(String(run[0] || '').trim()),
      );
      if (ben) {
        wipeBox(
          page,
          {
            x: (ben[1] || labelX) - 1,
            y: (ben[2] || 0) - yShift - 2,
            width: 260,
            height: 12,
          },
          0.6,
          null,
        );
      }
      drawSafeText(
        page,
        fonts,
        ben ? `Beneficiary Name: ${beneficiary}` : beneficiary,
        (ben?.[1] || labelX),
        ((ben?.[2] || top - 10) - yShift),
        7.4,
        false,
        rgb(0.05, 0.05, 0.08),
        'left',
        240,
      );
    }
    const liveRows: Array<[RegExp, string]> = [
      [/^Bank$/i, String(data.bankName || '')],
      [/^A\/c No/i, String(data.bankAccountNumber || '')],
      [/^IBAN/i, String(data.bankIban || '')],
      [/^Swift/i, String(data.bankSwift || '')],
      [/^Address$/i, String(data.bankAddress || '')],
    ];
    for (const run of bankLabels) {
      const raw = String(run[0] || '').trim();
      const value = liveRows.find(([re]) => re.test(raw))?.[1]?.trim() || '';
      if (!value) continue;
      drawSafeText(
        page,
        fonts,
        value,
        (run[1] || labelX) + 72,
        (run[2] || 0) - yShift,
        7.2,
        false,
        rgb(0.05, 0.05, 0.08),
        'left',
        180,
      );
    }
    void addressRun;
    return;
  }
  const yShift = invoiceFooterShiftAmount(page, 'y');
  const ys = labels.map((run) => run[2] || 0);
  const top = Math.max(...ys) + 10;
  const bottom = Math.min(...ys) - 4;
  const labelX = Math.min(...labels.map((run) => run[1] || 155));
  // Footer shift can leave the pin labels behind and redraw them lower. Clear both.
  // Start at the ACCOUNT column so the ELECTRONIC heading is not clipped.
  for (const bandY of [0, yShift]) {
    page.drawRectangle({
      x: labelX + 96,
      y: bottom - bandY,
      width: 230,
      height: Math.max(12, top - bottom),
      color: rgb(1, 1, 1),
      borderWidth: 0,
    });
    page.drawRectangle({
      x: labelX - 1,
      y: bottom - bandY,
      width: 168,
      height: Math.max(12, top - bottom),
      color: rgb(1, 1, 1),
      borderWidth: 0,
    });
    // Clear a shifted duplicate label stack only when the footer actually moved.
    if (yShift > 0.4) {
      page.drawRectangle({
        x: 150,
        y: Math.max(40, bottom - yShift - 2),
        width: 210,
        height: Math.max(12, top - bottom),
        color: rgb(1, 1, 1),
        borderWidth: 0,
      });
    }
  }
  for (const run of labels) {
    const raw = String(run[0] || '').trim();
    const label = raw.replace(/#:\s*9876666.*$/i, '').trim() || raw;
    drawSafeText(
      page,
      fonts,
      label.startsWith('ACH') ? 'ACH/DOMESTIC/ABA ROUTING' : label,
      run[1] || 155.9,
      (run[2] || 0) - yShift,
      (run[3] as number | undefined) || 7.4,
      false,
      rgb(0.05, 0.05, 0.08),
      'left',
      168,
    );
  }
  const live = [
    data.bankAccountNumber ? `#: ${data.bankAccountNumber}` : '',
    data.bankSwift ? `#: ${data.bankSwift}` : '',
    '',
    '',
  ];
  labels
    .slice()
    .sort((a, b) => (b[2] || 0) - (a[2] || 0))
    .forEach((run, index) => {
      const value = live[index] || '';
      if (!value) return;
      drawSafeText(
        page,
        fonts,
        value,
        Math.max(260, (run[1] || 155) + 110),
        (run[2] || 0) - yShift,
        7.2,
        false,
        rgb(0.05, 0.05, 0.08),
        'left',
        120,
      );
    });
}

function stampInvoiceLabeledValue(
  page: PDFPage,
  fonts: FaceFonts,
  facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  labelWord: string,
  value: string | undefined,
  frame?: PageFrame | null,
  opts?: { clearWhenEmpty?: boolean },
): void {
  const live = String(value || '').trim();
  const labelRe = invoiceLabelMatchRe(labelWord);
  // Prefer the topmost matching label so meta "Currency" / "Date" win over the
  // charge-table header with the same word (lower on the page).
  const label = facePage.texts
    .filter((run) => labelRe.test(String(run[0] || '')))
    .sort((a, b) => (b[2] || 0) - (a[2] || 0) || (a[1] || 0) - (b[1] || 0))[0];
  if (!label) return;
  // Bound invoice: wipe pin BOE/IGM "…" stubs even when the job has no value yet.
  if (!live) {
    if (!opts?.clearWhenEmpty) return;
  }
  const lx = label[1] || 0;
  const ly = label[2] || 0;
  const labelText = String(label[0] || '');
  // Combined pin runs ("Invoice ref no. : MAAINV…") — rewrite label + live value
  // in place. Stamping after the whole run lands on the page edge ("MA").
  const combinedMeta = labelText
    .trim()
    .match(
      /^((?:Invoice\s*(?:ref\s*)?no\.?|Invoice\s*Number|INV\s*No\.?|Invoice\s*#|INVOICE#)\s*:)\s*\S/i,
    );
  if (combinedMeta && live) {
    const prefix = combinedMeta[1]!.replace(/\s+/g, ' ').trim();
    const size = (label[3] as number | undefined) || 8;
    const next = `${prefix} ${live}`.replace(/\s+/g, ' ').trim();
    const maxW = Math.max(48, face.widthPt - lx - 8);
    let drawSize = size;
    const font = fonts.latin;
    while (drawSize > 5 && font.widthOfTextAtSize(next, drawSize) > maxW) {
      drawSize -= 0.25;
    }
    const rot = Number(face.rotateDeg) || 0;
    wipeBox(
      page,
      {
        x: lx - 1,
        y: ly - 1.6,
        width: Math.min(maxW + 2, Math.max(120, font.widthOfTextAtSize(labelText, size) + 8)),
        height: size + 4,
      },
      1,
      frame,
    );
    drawSafeText(
      page,
      fonts,
      next,
      lx,
      ly,
      drawSize,
      false,
      rgb(0.05, 0.05, 0.08),
      'left',
      maxW,
      rot,
    );
    return;
  }
  // Bare Shipper / Consignee are single-row on most invoice pins — never adopt a
  // sample from the row below (Format-8 Consignee was landing on Notify).
  // Format-9 "22.Shipper/Bill To" / "25.Consignee / Notify" are multi-line cells.
  // Proforma Format-1 / All Charges: Shipper/Consignee/Notify are multi-line.
  const isProformaMultiParty =
    /^PROFORMA_INVOICE_REPORT_FORMAT_1_PROFORMA_INVOICE_ALL_CHARGES$|^PROFORMA_INVOICE_ALL_CHARGES_REPORT_FORMAT$/i.test(
      face.code,
    );
  const singleRowParty =
    /^(Shipper|Consignee)\b/i.test(labelText) && !isProformaMultiParty;
  const samples = facePage.texts
    .filter((run) => {
      const raw = String(run[0] || '').trim();
      // Ignore spacer runs (pin Shipper has a trailing space @246) — they pull
      // the stamp origin right and leave "…gistics" from 4G LOGISTICS.
      if (!raw || labelRe.test(raw) || /^[:.\-–—]$/.test(raw)) return false;
      const ty = run[2] || 0;
      if (singleRowParty && Math.abs(ty - ly) > 3) return false;
      const nextSameRowLabelX = facePage.texts
        .filter((other) => {
          const ox = other[1] || 0;
          const oy = other[2] || 0;
          const ot = String(other[0] || '').trim();
          if (ox <= lx + 8 || Math.abs(oy - ly) > 3) return false;
          return /^(?:\d+\.?\s*)?(Invoice|Job|Shipper|Consignee|Due|MBL|HBL|Shipment|Date|Client|Bill|Place|Port|Vessel|Office|Final|No of|BILL OF)/i.test(
            ot,
          );
        })
        .map((other) => other[1] || 0)
        .sort((a, b) => a - b)[0];
      if (nextSameRowLabelX != null && (run[1] || 0) >= nextSameRowLabelX - 2) {
        return false;
      }
      if (
        !isInvoiceSampleNearLabel(
          lx,
          ly,
          run[1] || 0,
          ty,
          labelText,
          face.code,
        )
      ) {
        return false;
      }
      // Reference / Narration pads reach the next labeled row. A Due Date or
      // INCO sample on that row is not this label's value.
      if (Math.abs(ty - ly) > 3) {
        const otherLabelOnSampleRow = facePage.texts.some((other) => {
          if (other === run) return false;
          const oy = other[2] || 0;
          const ot = String(other[0] || '').trim();
          if (!ot || Math.abs(oy - ty) > 3.2) return false;
          return invoiceDetailStructureRe.test(ot);
        });
        if (otherLabelOnSampleRow) return false;
      }
      return true;
    })
    .sort(
      (a, b) =>
        (b[2] || 0) - (a[2] || 0) ||
        String(b[0] || '').trim().length - String(a[0] || '').trim().length ||
        (a[1] || 0) - (b[1] || 0),
    );
  const sample = samples[0];
  const sameColumn = sample != null && Math.abs((sample[1] || 0) - lx) <= 6;
  // Pin values sit after the ":" (Format-5 left @133.6 / right @415.7). Prefer the
  // colon anchor so live text never draws in front of the label.
  // Format-3 embeds the colon in the label ("Shipper :", "Place of Receipt :").
  const colon = facePage.texts.find((run) => {
    const raw = String(run[0] || '').trim();
    if (raw !== ':') return false;
    const cx = run[1] || 0;
    const cy = run[2] || 0;
    return Math.abs(cy - ly) <= 2 && cx > lx + 4 && cx < lx + 150;
  });
  const labelSize = (label[3] as number | undefined) || sample?.[3] || 8;
  const labelHasEmbeddedColon = /:\s*$/.test(labelText.trim());
  const afterEmbeddedColon = labelHasEmbeddedColon
    ? lx + fonts.latin.widthOfTextAtSize(labelText.trim(), labelSize) + 3.5
    : null;
  const sampleX = sample?.[1];
  let x: number;
  if (colon != null) {
    x = (colon[1] || 0) + 6.7;
  } else if (sampleX != null && sampleX > lx + 10) {
    // Pin value column (Format-3 left @128 / right @408.9) — keep next to ":".
    x = sampleX;
  } else if (afterEmbeddedColon != null) {
    x = afterEmbeddedColon;
  } else {
    x = sameColumn
      ? lx
      : lx + fonts.latin.widthOfTextAtSize(labelText.trim(), labelSize) + 8;
  }
  // Never start the value before/under the label text.
  if (afterEmbeddedColon != null && x < afterEmbeddedColon - 1) {
    x = afterEmbeddedColon;
  }
  // Pin party / Payable name shares the label baseline. When FRESA name glyphs
  // were stripped at extract, samples fall to address rows (~10pt low).
  const partyNameOnLabelBaseline =
    /^(?:\d+\.?\s*)?(Shipper(?:\/Bill\s*To)?|Consignee(?:\s*\/\s*Notify)?|Notify\d*|Payable\s*to|Bill\s*To|Client|Customer)\b/i.test(
      labelText,
    );
  let y = sample?.[2] ?? colon?.[2] ?? ly;
  if (
    partyNameOnLabelBaseline &&
    sample != null &&
    (sample[2] || 0) < ly - 3
  ) {
    y = colon?.[2] ?? ly;
  }
  const metaDrawShift = invoiceMetaShiftAt(page, ly);
  if (metaDrawShift > 0.4) y -= metaDrawShift;
  const size = sample?.[3] || colon?.[3] || labelSize;
  // Stop before the next label on the same row (Bill To must not erase Invoice No.;
  // Format-9 Consignee/Notify must stop before 26.Tracking Information).
  const nextLabelX = facePage.texts
    .filter(
      (run) =>
        Math.abs((run[2] || 0) - ly) <= 4 &&
        (run[1] || 0) > x + 24 &&
        /^(?:\d+\.?\s*)?(Invoice|Job|Shipper|Consignee|Due|MBL|MAWB|HAWB|HBL|Shipment|Date|Department|Client|Bill|ETD|ETA|Currency|INCO|Narration|Place|Port|Vessel|Reference|Payable|Prepared|Booking|Quote|BOE|IGM|PO|Tracking|Remarks|Description|Packages|PARTICULARS|Amount|Quantity|Qty|File|Carrier|BL\b|POL|POD|Vendor|Origin|Destination|Purchase)/i.test(
          String(run[0] || ''),
        ),
    )
    .map((run) => run[1] || 0)
    .sort((a, b) => a - b)[0];
  // Party cells (Bill To / Consignee / Shipper): wrap into the left/right column
  // like the pin — never one long run into Invoice No / Job No.
  const isParty =
    /^(?:\d+\.?\s*)?(Bill\s*To|Client|Customer|Shipper(?:\/Bill\s*To)?|Consignee(?:\s*\/\s*Notify)?|Notify\d*)\b/i.test(
      labelText,
    ) || /Bill\\s\*To|Client|Customer|Shipper|Consignee|Notify/i.test(labelWord);
  const isBillTo =
    /^(?:\d+\.?\s*)?(Bill\s*To|Client|Customer|Shipper\/Bill\s*To)\b/i.test(labelText) ||
    /Bill\\s\*To|Client|Customer|Shipper\/Bill/i.test(labelWord) ||
    (isProformaMultiParty &&
      (/^(?:\d+\.?\s*)?(Shipper|Consignee|Notify\d*)\b/i.test(labelText) ||
        /Notify/i.test(labelWord)));
  // Pin Consignee is a single row above Shipment No (~665); extra wrap collides.
  // Format-9 Consignee/Notify is a multi-line cell — treat as Bill To height.
  const isConsigneeNotify =
    /^(?:\d+\.?\s*)?Consignee\s*\/\s*Notify\b/i.test(labelText) ||
    /Consignee\\s\*\/\\s\*Notify/i.test(labelWord);
  const isConsignee =
    !isConsigneeNotify &&
    (/^Consignee\b/i.test(labelText) || /Consignee/i.test(labelWord));
  const isShipper =
    !isBillTo && (/^Shipper\b/i.test(labelText) || /^Shipper$/i.test(labelWord));
  // Format-5 Shipper / Consignee sit one row above Job No / Shipment No — single line.
  const format5TightParty = false;
  const format4TightParty = false;
  const format8TightParty = false;
  const format2Rotated = /^INVOICE_REPORT_FORMAT_2_/i.test(face.code);
  if (format2Rotated) return;
  const isMultiLineMeta =
    /^(?:\d+\.?\s*)?(Narration|Remarks|Reference|Place of|Port of|Vessel|Voyage|Description|Packages|Tracking)\b/i.test(
      labelText,
    ) || /Narration|Remarks|Reference|Place of|Port of|Vessel|Description|Packages|Tracking/i.test(labelWord);
  // Format-9 field 29 Description of Packages is a full-width cell above PARTICULARS.
  const isFullWidthPackages =
    /^(?:\d+\.?\s*)?Description\s*of\s*Packages/i.test(labelText) ||
    /Description\\s\*of\\s\*Packages/i.test(labelWord);
  // Always wipe through to the next same-row label (Consignee @302) so pin
  // "4G LOGISTICS…" cannot leave a "…gistics" tail beside the live stamp.
  // Never wipe left of the value origin — that would erase the ":" column.
  // Prefer next same-row label. Right-column Shipper/meta (x past mid-page) always
  // use the rest of the page so long names are not soft-capped mid-word (a same-row
  // chip to the right was clipping Format-3 Shipper to a few glyphs).
  const pageRest = Math.max(120, face.widthPt - x - 16);
  const rightColumn = x >= face.widthPt * 0.42;
  // Format-9 left party cells: hard-cap at the mid divider (~301) when Tracking
  // was not detected, so Consignee never paints into field 26.
  const format9LeftCap =
    /^INVOICE_REPORT_FORMAT_9_/i.test(face.code) &&
    !rightColumn &&
    !isFullWidthPackages &&
    (isConsigneeNotify || isBillTo || isParty)
      ? Math.max(48, 301 - x - 6)
      : null;
  // Prefer page rest when no same-row neighbor — soft 220/260 caps were truncating
  // long Bill To / meta on every invoice format opened from job/invoice.
  // Floor at 72pt (48pt inside Format-9 left cap) so values never collapse to 2–3 glyphs.
  const wipeW = isFullWidthPackages
    ? Math.max(72, pageRest)
    : format9LeftCap != null
      ? Math.max(
          48,
          Math.min(
            format9LeftCap,
            nextLabelX != null ? nextLabelX - x - 6 : format9LeftCap,
          ),
        )
      : Math.max(
          72,
          rightColumn
            ? pageRest
            : nextLabelX != null
              ? nextLabelX - x - 6
              : pageRest,
        );
  // Tight leading so long Shipper/Consignee can use more wrap rows before the next label.
  const leading =
    isParty || isMultiLineMeta ? Math.max(6.0, Math.min(size + 0.2, 6.6)) : size + 1.2;
  // Floor first so wrap uses real column height (job-bound values must not
  // collide with the next label / Charges / Bank band).
  const nextRowLabelY = facePage.texts
    .filter((run) => {
      const ty = (run[2] || 0) - invoiceMetaShiftAt(page, run[2] || 0);
      const raw = String(run[0] || '').trim();
      if (ty >= y - 2 || ty < 180) return false;
      return /^(?:\d+\.?\s*)?(Invoice|Job|Shipper|Consignee|Due|MBL|MAWB|HAWB|HBL|Shipment|Date|Client|Bill|ETD|ETA|Currency|INCO|Narration|Place|Port|Vessel|Reference|Payable|Charges|Charge|PARTICULARS|Terms|Bank|Remarks|Container|Tracking|Description|Packages|Amount|Quantity|Qty|Telex|THANK|Total|POL|POD|Vendor|Origin|Destination|Purchase)/i.test(
        raw,
      );
    })
    .map((run) => (run[2] || 0) - invoiceMetaShiftAt(page, run[2] || 0))
    .sort((a, b) => b - a)[0];
  // Never wipe through the next label / Charges / Container headers — that is
  // what broke typography and emptied table headers from invoice Formats.
  // Format-9 Consignee/Notify must stop above Terms of Freight — pad the floor so
  // wrapped address lines never bleed into field 27.
  const format9ConsigneePad =
    /^INVOICE_REPORT_FORMAT_9_/i.test(face.code) && isConsigneeNotify ? 4 : 1;
  const provisionalFloor =
    nextRowLabelY != null
      ? Math.max(180, nextRowLabelY + format9ConsigneePad)
      : Math.max(180, y - leading * 6 - 4);
  const roomLines = Math.max(1, Math.floor((y - provisionalFloor - 0.5) / leading));
  // Prefer wrap over truncation within the safe column height only.
  // Format-9 Consignee/Notify: use every safe wrap row (up to 6) so long addresses
  // shrink/wrap instead of a mid-word clip at the cell edge.
  // Format-5: allow 2 wrap rows when the column has room (single-line hard-cap
  // was mid-word truncating long Shipper/Consignee from job).
  // Format-3 dense meta grid (Consignee→Shipment No ≈10pt): prefer shrink-to-fit
  // on one baseline over dropping address lines or mid-word stubs.
  const format3Dense =
    /^INVOICE_REPORT_FORMAT_3_/i.test(face.code) ||
    /^INVOICE_REPORT_FORMAT_1[01]_/i.test(face.code);
  const denseSingleRow =
    format3Dense &&
    roomLines <= 1 &&
    (isConsignee || isShipper || isParty || !isBillTo);
  // Formats 4/5/8: party cells are single-row on the pin but live job addresses
  // need 2–3 wrap rows — borrow room when the next label is ≥12pt below.
  const partyNeedsWrap =
    (isConsignee || isShipper || isParty || isBillTo) &&
    (y - provisionalFloor) >= 12;
  let maxLines =
    denseSingleRow
      ? partyNeedsWrap
        ? Math.min(4, Math.max(2, Math.floor((y - provisionalFloor) / Math.max(leading, 6.2))))
        : Math.max(1, roomLines)
      : isConsigneeNotify
        ? Math.min(6, Math.max(1, roomLines))
        : isBillTo
          ? Math.min(6, Math.max(2, roomLines))
          : isConsignee || isShipper || isParty
            ? Math.min(
                5,
                Math.max(
                  2,
                  roomLines,
                  Math.floor((y - provisionalFloor) / Math.max(leading, 6.2)) || 1,
                ),
              )
            : isMultiLineMeta
              ? Math.min(3, Math.max(1, roomLines))
              : Math.min(3, Math.max(1, roomLines));
  // Shrink until wrap covers the live string (avoid mid-word / dropped-tail stubs).
  let drawSize = size;
  // Format-4 Consignee shares the pin row with Vsl / Voyage. A dropped baseline
  // missed that neighbour and painted one long line across the meta grid.
  const format4ConsigneeCap =
    /^INVOICE_REPORT_FORMAT_4_/i.test(face.code) && isConsignee ? Math.max(80, 292 - x) : null;
  const maxW = Math.max(24, (format4ConsigneeCap ?? wipeW) - 2);
  const format5ShipperOneLine =
    /^INVOICE_REPORT_FORMAT_5_/i.test(face.code) &&
    isShipper &&
    /^Zoyan Logistics,\s+/i.test(live);
  if (format5ShipperOneLine) maxLines = 1;
  // Keep the full job value — join hard breaks with commas for single-row cells
  // (Format-3 Consignee/Shipper/Shipment/POR). Never drop address lines.
  const liveParts = live
    .split(/\r?\n/)
    .map((part) => part.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  const liveNorm =
    maxLines === 1
      ? liveParts.join(', ').replace(/\s+/g, ' ').trim()
      : liveParts.join('\n');
  const minSize =
    isParty || isMultiLineMeta
      ? size
      : format5ShipperOneLine
        ? 5.4
        : denseSingleRow || maxLines === 1
          ? 6.35
          : 6.1;
  while (drawSize > minSize) {
    if (maxLines === 1) {
      if (fonts.latin.widthOfTextAtSize(liveNorm, drawSize) <= maxW) break;
      // Format-5 letterhead fallback stays on the Shipper baseline above Job No.
      if (format5ShipperOneLine) {
        drawSize -= 0.2;
        continue;
      }
      // Keep the full live string: wrap instead of clipping the tail.
      if (isParty || isMultiLineMeta) {
        maxLines = Math.max(2, roomLines);
        drawSize = Math.max(minSize, Math.min(size, 7.2));
        continue;
      }
      drawSize -= 0.25;
      continue;
    }
    const trial = wrapTextToWidth(fonts.latin, liveNorm, drawSize, maxW, maxLines);
    const covered = trial.join(' ').replace(/\s+/g, ' ').trim().length;
    if (trial.length && covered >= liveNorm.length * 0.98) break;
    if (drawSize > minSize + 0.25) {
      drawSize -= 0.25;
      continue;
    }
    // Still incomplete — borrow wrap rows so the live tail is never dropped.
    if (maxLines < Math.max(roomLines, isParty || isMultiLineMeta ? 5 : roomLines)) {
      maxLines += 1;
      drawSize = Math.min(size, drawSize + 0.5);
      continue;
    }
    break;
  }
  const wrapFull = (text: string, wrapSize: number, wrapLines: number): string[] => {
    const words = text.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
    const out: string[] = [];
    let current = '';
    for (const word of words) {
      const next = current ? `${current} ${word}` : word;
      if (fonts.latin.widthOfTextAtSize(next, wrapSize) <= maxW) {
        current = next;
        continue;
      }
      if (current) out.push(current);
      current = word;
    }
    if (current) out.push(current);
    return out.slice(0, Math.max(wrapLines, out.length));
  };
  let lines =
    maxLines === 1
      ? fonts.latin.widthOfTextAtSize(liveNorm, drawSize) <= maxW
        ? [liveNorm]
        : wrapFull(liveNorm, drawSize, 4)
      : wrapFull(liveNorm, drawSize, maxLines);
  if ((isParty || isMultiLineMeta) && lines.join(' ').replace(/\s+/g, ' ').trim().length < liveNorm.length) {
    lines = wrapFull(liveNorm, Math.max(5.6, drawSize - 0.4), Math.max(maxLines, 5));
  }
  // Drop wrap lines that would land on/under the next label (keep headers intact).
  // Party / meta values must keep every wrapped line — dropping the tail is truncation.
  if (!(isParty || isMultiLineMeta)) {
    lines = lines.filter((_, index) => y - index * leading >= provisionalFloor + 0.5);
  }
  if (!lines.length && liveNorm) {
    drawSize = Math.max(5.6, Math.min(drawSize, minSize));
    lines = wrapFull(liveNorm, drawSize, 5);
  }
  const lineCount = Math.max(1, lines.length);
  const wipeFloor = provisionalFloor;
  // Dense single-row meta (Format-3 Consignee→Shipment ≈10pt): tight wipe only
  // around the value baseline. Tall wipes (and later fieldSlots) were painting
  // white through the lower half of the glyphs on the row above.
  const tightValueWipe = denseSingleRow || (maxLines === 1 && !isBillTo);
  const wipeBottom = tightValueWipe
    ? y - 0.9
    : Math.max(
        wipeFloor,
        Math.min(
          y - (lineCount - 1) * leading - 2,
          ...(samples.length ? samples.map((s) => s[2] || y) : [y]),
        ),
      );
  // Never wipe into the letterhead / title band — and never into the previous
  // meta row's glyph body (bias wipeTop toward this row so the row above keeps
  // its descenders when Format-3 rows are ~10pt apart).
  const prevRowLabelY = facePage.texts
    .filter((run) => {
      const ty = (run[2] || 0) - invoiceMetaShiftAt(page, run[2] || 0);
      const raw = String(run[0] || '').trim();
      if (ty <= y + 2 || ty > y + 24) return false;
      return /^(?:\d+\.?\s*)?(Invoice|Job|Shipper|Consignee|Due|MBL|MAWB|HAWB|HBL|Shipment|Date|Client|Bill|ETD|ETA|Currency|INCO|Narration|Place|Port|Vessel|Reference|Payable|Charges|Remarks|Container)/i.test(
        raw,
      );
    })
    .map((run) => (run[2] || 0) - invoiceMetaShiftAt(page, run[2] || 0))
    .sort((a, b) => a - b)[0];
  const wipeTopCap =
    prevRowLabelY != null
      ? y + Math.max(2.5, (prevRowLabelY - y) * 0.35)
      : y + drawSize + 2;
  const wipeTop = Math.min(
    tightValueWipe ? y + Math.max(drawSize * 0.85, 5.5) : Math.max(y + drawSize, ly + 2),
    wipeTopCap,
    face.heightPt - 40,
  );
  const wipeHeight = Math.max(drawSize + 1.5, wipeTop - wipeBottom);
  const rot = Number(face.rotateDeg) || 0;
  // Keep wipe inside the value cell — never erase the left rule / label column.
  // /Rotate 90: wipeTextSlot maps width→+Y advance and height→X band. Portrait
  // wipeBottom/Top spans would become a huge X strip and erase labels.
  if (rot === 90 || rot === 270) {
    const advance = Math.max(
      wipeW,
      fonts.latin.widthOfTextAtSize(liveNorm || 'W', drawSize) + 8,
      ...(samples.map((s) =>
        Math.max(
          40,
          fonts.latin.widthOfTextAtSize(String(s[0] || ''), drawSize) + 8,
        ),
      )),
    );
    const lineSpan = Math.max(1, lines.length) * leading + 4;
    wipeTextSlot(
      page,
      {
        x: x - 1,
        y,
        width: advance,
        height: Math.max(drawSize + 2, lineSpan),
        size: drawSize,
      },
      rot,
      1.5,
      frame,
    );
  } else if (wipeHeight > 2 && wipeBottom < 760 && wipeW > 8) {
    wipeBox(
      page,
      {
        x: x - 1,
        y: wipeBottom,
        width: wipeW,
        height: wipeHeight,
      },
      tightValueWipe ? 0.35 : 1,
      frame,
    );
  }
  lines.forEach((line, index) => {
    if (!line) return;
    // Rotate 90: wrap lines step along media +X (visual down). Stepping +Y
    // (text advance) walked Client/Shipper into Invoice No / Job No columns.
    // Dense Format-3 rows: nudge so glyph feet clear the next row's wipe/rule.
    const baselineNudge = tightValueWipe && rot === 0 ? 1.05 : 0;
    const drawX =
      rot === 90 || rot === 270 ? x + index * leading : x;
    const drawY =
      rot === 90 || rot === 270
        ? y
        : y - index * leading + baselineNudge;
    // Party / meta wrap must keep every line. Dropping a row that lands on the
    // floor is truncation; callers already shrink size so the stack stays clear.
    if (rot === 0 && drawY < wipeFloor + 0.5 && !(isParty || isMultiLineMeta)) return;
    // Pass maxW so overflow cannot paint through the next column / page edge
    // (Format-3 Shipper was visually clipped past the right rule). drawSafeText
    // shrinks the full line; wrapped lines are already sized to maxW.
    // Format-2 /Rotate 90: must match pin sample textRotateDeg or values vanish.
    drawSafeText(
      page,
      fonts,
      line,
      drawX,
      drawY,
      drawSize,
      false,
      rgb(0.05, 0.05, 0.08),
      'left',
      maxW,
      rot,
    );
  });
}

function drawMeasuredBarcode(
  page: PDFPage,
  box: ReportBrandingBox | null | undefined,
  value: string | undefined,
): void {
  if (!box || box.width < 1 || box.height < 1) return;
  const payload = String(value || '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!payload || /fresa/i.test(payload)) return;
  const bits = code128BitString(payload);
  if (!bits) return;
  const quiet = 10;
  const padded = `${'0'.repeat(quiet)}${bits}${'0'.repeat(quiet)}`;
  const moduleWidth = box.width / padded.length;
  page.drawRectangle({
    x: box.x,
    y: box.y,
    width: box.width,
    height: box.height,
    color: rgb(1, 1, 1),
  });
  let index = 0;
  while (index < padded.length) {
    if (padded[index] !== '1') {
      index += 1;
      continue;
    }
    const start = index;
    while (index < padded.length && padded[index] === '1') index += 1;
    page.drawRectangle({
      x: box.x + start * moduleWidth,
      y: box.y,
      width: (index - start) * moduleWidth,
      height: box.height,
      color: rgb(0, 0, 0),
    });
  }
}

export type GenerateOfficialMeasuredPdfOptions = {
  /**
   * Cap how many face pages are emitted. MAWB Draft pin is a 9-page IATA copy
   * set; from-job generate uses 1 (ORIGINAL 3 FOR SHIPPER) so drafts are not a
   * full carrier set.
   */
  maxPages?: number;
};

/**
 * Draw one measured face. Preview and download share this blob.
 * The Fresa sample is not copied into the file.
 */
export async function generateOfficialMeasuredPdf(
  code: string,
  data: OfficialFaceData = {},
  options: GenerateOfficialMeasuredPdfOptions = {},
): Promise<{ blob: Blob; fileName: string; face: OfficialMeasuredFace }> {
  const face = getOfficialMeasuredFace(code);
  if (!face) {
    throw new Error(`No measured native face for ${code}`);
  }
  invoiceReferenceTextPass =
    invoiceFaceUsesReferenceText(code) || invoiceFaceUsesReferenceText(face.code);
  assertNoFresaIdentity(
    face.pages.flatMap((page) => page.texts.map((run) => run[0])),
    face.code,
  );

  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const helvetica = await doc.embedFont(StandardFonts.Helvetica);
  const helveticaBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const arimoBytes = await loadFontBytes('/reports-fonts/Arimo-Regular.ttf');
  const arimoBoldBytes = await loadFontBytes('/reports-fonts/Arimo-Bold.ttf');
  const arabicBytes = await loadFontBytes('/reports-fonts/NotoNaskhArabic-Regular.ttf');
  const latin = arimoBytes ? await doc.embedFont(arimoBytes, { subset: true }) : helvetica;
  const latinBold = arimoBoldBytes
    ? await doc.embedFont(arimoBoldBytes, { subset: true })
    : helveticaBold;
  const arabic = arabicBytes
    ? await doc.embedFont(arabicBytes, { subset: true })
    : null;
  const fonts: FaceFonts = { latin, latinBold, arabic };
  const allPages = face.pages.length > 0 ? face.pages : [{ rects: [], lines: [], texts: [] }];
  const pageCap =
    typeof options.maxPages === 'number' && options.maxPages > 0
      ? Math.min(options.maxPages, allPages.length)
      : allPages.length;
  const pages = allPages.slice(0, pageCap);
  const isHawbFaceDoc = /^HAWB_/i.test(face.code);
  const isMawbDraftDoc = isMawbDraftMeasuredCode(face.code);
  // HAWB/MAWB Fresa samples have no invoice Printed-By footer / blue letterhead chrome.
  const rawSlots =
    isHawbFaceDoc || isMawbDraftDoc
      ? null
      : getReportBrandingSlots(face.code) || getReportBrandingSlots(code);
  const rotateDeg = Number(face.rotateDeg) || 0;
  const firstPage = pages[0];
  const isHblDraft6Doc = isHblDraftFormat6Code(face.code);
  const isHblDraft29Doc = /^HBL_DRAFT_REPORT_FORMAT_29$/i.test(face.code);
  // Format-6 measured face omits continuous outer verticals / full bottom stroke —
  // inferOuterFrame returns null; use the pin content box so wipes clamp + restroke.
  // Format-29: same — pin has a full outer box the extract never captured.
  // Rotated faces (Format-2) keep mediaBox-space geometry — infer + restroke so
  // letterhead/logo wipes cannot leave a broken page box (pin may omit one side).
  const inferredFrame =
    firstPage && !isMawbDraftDoc
      ? inferOuterFrame(firstPage, face.widthPt, face.heightPt)
      : null;
  const isHblDraft118Doc = /^HBL_DRAFT_REPORT_FORMAT_118$/i.test(face.code);
  const isHblDraft122Doc = /^HBL_DRAFT_REPORT_FORMAT_122$/i.test(face.code);
  const isHblDraft127Doc = /^HBL_DRAFT_REPORT_FORMAT_127$/i.test(face.code);
  const isHblDraft130Doc = /^HBL_DRAFT_REPORT_FORMAT_130$/i.test(face.code);
  const isHblDraft132Doc = /^HBL_DRAFT_REPORT_FORMAT_132$/i.test(face.code);
  const frame: PageFrame | null =
    inferredFrame ||
    (isHblDraft6Doc && !rotateDeg
      ? {
          left: HBL_DRAFT_FORMAT_6_OUTER_FRAME.left,
          right: HBL_DRAFT_FORMAT_6_OUTER_FRAME.right,
          top: HBL_DRAFT_FORMAT_6_OUTER_FRAME.top,
          bottom: HBL_DRAFT_FORMAT_6_OUTER_FRAME.bottom,
        }
      : isHblDraft29Doc && !rotateDeg
        ? { ...HBL_DRAFT_FORMAT_29_OUTER_FRAME }
        : isHblDraft118Doc && !rotateDeg
          ? { left: 20, right: 574, top: 822, bottom: 28.5 }
          : isHblDraft122Doc && !rotateDeg
            ? { left: 20, right: 575, top: 822, bottom: 42 }
            : isHblDraft127Doc && !rotateDeg
              ? // Pin content green ~46→547.5 — clamp wipes inside; never invent left@20.5.
                { left: 46, right: 547.5, top: 797, bottom: 48 }
              : isHblDraft130Doc && !rotateDeg
                ? // Pin black grid 24→569.6 / MTD chip top ~817.5 — clamp wipes inside; no invented box.
                  { ...FORMAT_130_OUTER }
            : isHblDraft132Doc && !rotateDeg
              ? // Pin black grid 30→566.4 / 49.8→783.3 — clamp wipes inside; no invented box.
                { ...FORMAT_132_OUTER }
              : firstPage && isInvoiceMeasuredFaceCode(face.code)
                ? inferInvoicePageRailFrame(firstPage, face.widthPt, face.heightPt)
                : null);
  const slots = isHawbFaceDoc || isMawbDraftDoc
    ? undefined
    : fitSlotsInsideHeaderBand(ensureReportBrandingChrome(rawSlots, face), frame);
  const hasLogo = Boolean(data.logoUrl && !/fresa/i.test(data.logoUrl));

  for (let index = 0; index < pages.length; index += 1) {
    const facePage = pages[index];
    // Geometry is in mediaBox (unrotated) space. Apply /Rotate so viewers match Fresa.
    const page = doc.addPage([face.widthPt, face.heightPt]);
    if (rotateDeg) page.setRotation(degrees(rotateDeg));
    // FORMAT_118: full-page form_background underlay (labels/borders); wipe Magnitude
    // letterhead + For line BEFORE branding so org chrome is not erased later.
    if (index === 0 && isHblDraft118Doc) {
      await paintHblDraftFormat118FormUnderlay(doc, page, face.code);
      page.drawRectangle({
        x: FORMAT_118_LETTERHEAD_WIPE.x,
        y: FORMAT_118_LETTERHEAD_WIPE.y,
        width: FORMAT_118_LETTERHEAD_WIPE.width,
        height: FORMAT_118_LETTERHEAD_WIPE.height,
        color: rgb(1, 1, 1),
        borderWidth: 0,
      });
      page.drawRectangle({
        x: FORMAT_118_FOR_WIPE.x,
        y: FORMAT_118_FOR_WIPE.y,
        width: FORMAT_118_FOR_WIPE.width,
        height: FORMAT_118_FOR_WIPE.height,
        color: rgb(1, 1, 1),
        borderWidth: 0,
      });
    }
    // FORMAT_127: full-page form_background underlay; wipe OHCL/IFE letterhead + For.
    if (index === 0 && isHblDraft127Doc) {
      await paintHblDraftFormat127FormUnderlay(doc, page, face.code);
      page.drawRectangle({
        x: FORMAT_127_LETTERHEAD_WIPE.x,
        y: FORMAT_127_LETTERHEAD_WIPE.y,
        width: FORMAT_127_LETTERHEAD_WIPE.width,
        height: FORMAT_127_LETTERHEAD_WIPE.height,
        color: rgb(1, 1, 1),
        borderWidth: 0,
      });
      page.drawRectangle({
        x: FORMAT_127_FOR_WIPE.x,
        y: FORMAT_127_FOR_WIPE.y,
        width: FORMAT_127_FOR_WIPE.width,
        height: FORMAT_127_FOR_WIPE.height,
        color: rgb(1, 1, 1),
        borderWidth: 0,
      });
    }
    // FORMAT_130: full-page form_background underlay (labels + black grid are raster
    // only — pin text is demo values); wipe TIGERS letterhead + For line BEFORE branding.
    if (index === 0 && isHblDraft130Doc) {
      await paintHblDraftFormat130FormUnderlay(doc, page, face.code);
      for (const wipe130 of [
        FORMAT_130_LETTERHEAD_WIPE,
        FORMAT_130_LETTERHEAD_WIPE_RIGHT,
        FORMAT_130_FOR_WIPE,
      ]) {
        page.drawRectangle({
          x: wipe130.x,
          y: wipe130.y,
          width: wipe130.width,
          height: wipe130.height,
          color: rgb(1, 1, 1),
          borderWidth: 0,
        });
      }
    }
    // FORMAT_132: full-page form_background underlay (labels + black grid are raster
    // only — pin text is demo values); wipe Magiclogisys letterhead + Registration /
    // SEAWAY BL identity + For line BEFORE branding.
    if (index === 0 && isHblDraft132Doc) {
      await paintHblDraftFormat132FormUnderlay(doc, page, face.code);
      for (const wipe132 of [
        FORMAT_132_LETTERHEAD_WIPE,
        FORMAT_132_REGISTRATION_WIPE,
        FORMAT_132_SEAWAY_WIPE,
        FORMAT_132_FOR_WIPE,
      ]) {
        page.drawRectangle({
          x: wipe132.x,
          y: wipe132.y,
          width: wipe132.width,
          height: wipe132.height,
          color: rgb(1, 1, 1),
          borderWidth: 0,
        });
      }
    }
    // FORMAT_122: vector page-1 rebuild (no demo PNG underlay — that caused
    // persistent overlap). Draw blue grid + static labels before face/branding.
    if (index === 0 && isHblDraft122Doc) {
      strokeHblDraftFormat122SectionGrid(page, { fills: true });
      stampHblDraftFormat122StaticLabels(page, fonts, face.code);
    }
    // FORMAT_129: decorative form_background (DRAFT watermark) repainted as vector
    // text BEFORE the face so it can never cover live values. No PNG underlay.
    if (index === 0 && /^HBL_DRAFT_REPORT_FORMAT_129$/i.test(face.code)) {
      paintHblDraftFormat129DraftWatermark(page, fonts.latinBold || fonts.latin);
    }
    // FORMAT_142 page 2 = terms back (form_background raster, no text): paint the pin page-2 PNG
    // full-bleed UNDER the face so the back matches the pin; outer box re-stroked after.
    if (index === 1 && /^HBL_DRAFT_REPORT_FORMAT_142$/i.test(face.code)) {
      await paintHblDraftFormat142Page2Underlay(doc, page, face.code);
    }
    drawFacePage(page, facePage, fonts, face, data, index, pages.length, slots, {
      shiftLetterheadForLogo: hasLogo && index === 0 && !rawSlots?.logo,
      frame: index === 0 ? frame : null,
    });
    // Draft-1 / Draft-2 pin logos — brandingSlots null; paint org mark in pin box.
    if (index === 0 && /^HAWB_DRAFT_REPORT_FORMAT_1$/i.test(face.code)) {
      const hawbDraft1Logo = { x: 432, y: 754, width: 85, height: 41 };
      wipeBox(page, hawbDraft1Logo, 1, frame);
      if (hasLogo) {
        await drawOrgLogoInSlot(
          doc,
          page,
          data.logoUrl,
          hawbDraft1Logo,
          hawbDraft1Logo,
          0,
          frame,
        );
      }
    }
    if (index === 0 && /^HAWB_DRAFT_REPORT_FORMAT_2$/i.test(face.code)) {
      const hawbDraft2Logo = { x: 387, y: 785, width: 81, height: 39 };
      wipeBox(page, hawbDraft2Logo, 1, frame);
      if (hasLogo) {
        await drawOrgLogoInSlot(
          doc,
          page,
          data.logoUrl,
          hawbDraft2Logo,
          hawbDraft2Logo,
          0,
          frame,
        );
      }
    }
    // FORMAT_142 page 2: outer box (4 pin rules) restroked over the underlay.
    if (index === 1 && /^HBL_DRAFT_REPORT_FORMAT_142$/i.test(face.code)) {
      strokeHblDraftFormat142Page2Outer(page);
    }
    // FORMAT_122 page-2 ANNEXURE: pin glyphs skipped for this code — stamp title,
    // headers, and container row (live when bound, pin sample when unbound).
    if (index === 1 && isHblDraft122Doc) {
      stampHblDraftFormat122Annexure(page, fonts, face, data, frame);
    }
    // FORMAT_147 page-2 container annex: wipe pin demo row/totals, stamp live when bound,
    // restroke the 16 annex rules (drawFacePage returns early for pageIndex > 0).
    if (index === 1 && /^HBL_DRAFT_REPORT_FORMAT_147$/i.test(face.code)) {
      stampHblDraftFormat147BoundChrome(
        page,
        fonts,
        facePage,
        face,
        data,
        {},
        null,
        1,
      );
      strokeHblDraftFormat147SectionGrid(page, 1);
    }
    // FORMAT_136 page 2 = blank terms back: outer box only (4 pin rules) — nothing invented.
    if (index === 1 && /^HBL_DRAFT_REPORT_FORMAT_136$/i.test(face.code)) {
      strokeHblDraftFormat136SectionGrid(page, 1);
    }
    if (index === 0) {
      const isHblFace = /^(HBL_|FG_HBL_)/i.test(face.code);
      const isHawbFace = /^HAWB_/i.test(face.code);
      // HBL/HAWB: never invent a top-left invoice logo (lands in Shipper). Measured
      // agent/carrier / Issued-by logo slots are still painted when present.
      if (slots?.logo || (!isHblFace && !isHawbFace && !isMawbDraftDoc)) {
        const isHblDraft6Face = /^HBL_DRAFT_REPORT_FORMAT_6$/i.test(face.code);
        const isFgHblHkgFace = /^FG_HBL_HKG$/i.test(face.code);
        const isHblDraft45Face = /^HBL_DRAFT_REPORT_FORMAT_45$/i.test(face.code);
        const isHblDraft46Face = /^HBL_DRAFT_REPORT_FORMAT_46$/i.test(face.code);
        const isHblDraft47Face = /^HBL_DRAFT_REPORT_FORMAT_47$/i.test(face.code);
        const isHblDraft48Face = /^HBL_DRAFT_REPORT_FORMAT_48$/i.test(face.code);
        const isHblDraft49Face = /^HBL_DRAFT_REPORT_FORMAT_49$/i.test(face.code);
        const isHblDraft50Face = /^HBL_DRAFT_REPORT_FORMAT_50$/i.test(face.code);
        const isHblDraft51Face = /^HBL_DRAFT_REPORT_FORMAT_51$/i.test(face.code);
        const isHblDraft52Face = /^HBL_DRAFT_REPORT_FORMAT_52$/i.test(face.code);
        const isHblDraft53Face = /^HBL_DRAFT_REPORT_FORMAT_53$/i.test(face.code);
        const isHblDraft54Face = /^HBL_DRAFT_REPORT_FORMAT_54$/i.test(face.code);
        const isHblDraft55Face = /^HBL_DRAFT_REPORT_FORMAT_55$/i.test(face.code);
        const isHblDraft56Face = /^HBL_DRAFT_REPORT_FORMAT_56$/i.test(face.code);
        const isHblDraft59Face = /^HBL_DRAFT_REPORT_FORMAT_59$/i.test(face.code);
        const isHblDraft60Face = /^HBL_DRAFT_REPORT_FORMAT_60$/i.test(face.code);
        const isHblDraft61Face = /^HBL_DRAFT_REPORT_FORMAT_61$/i.test(face.code);
        const isHblDraft63Face = /^HBL_DRAFT_REPORT_FORMAT_63$/i.test(face.code);
        const isHblDraft64Face = /^HBL_DRAFT_REPORT_FORMAT_64$/i.test(face.code);
        const isHblDraft65Face = /^HBL_DRAFT_REPORT_FORMAT_65$/i.test(face.code);
        const isHblDraft67Face = /^HBL_DRAFT_REPORT_FORMAT_67$/i.test(face.code);
        const isHblDraft66Face = /^HBL_DRAFT_REPORT_FORMAT_66$/i.test(face.code);
        const isHblDraft69Face = /^HBL_DRAFT_REPORT_FORMAT_69$/i.test(face.code);
        const isHblDraft72Face = /^HBL_DRAFT_REPORT_FORMAT_72$/i.test(face.code);
        const isHblDraft75Face = /^HBL_DRAFT_REPORT_FORMAT_75$/i.test(face.code);
        const isHblDraft77Face = /^HBL_DRAFT_REPORT_FORMAT_77$/i.test(face.code);
        const isHblDraft84Face = /^HBL_DRAFT_REPORT_FORMAT_84$/i.test(face.code);
        const isHblDraft85Face = /^HBL_DRAFT_REPORT_FORMAT_85$/i.test(face.code);
        const isHblDraft86Face = /^HBL_DRAFT_REPORT_FORMAT_86$/i.test(face.code);
        const isHblDraft87Face = /^HBL_DRAFT_REPORT_FORMAT_87$/i.test(face.code);
        const isHblDraft88Face = /^HBL_DRAFT_REPORT_FORMAT_88$/i.test(face.code);
        const isHblDraft89Face = /^HBL_DRAFT_REPORT_FORMAT_89$/i.test(face.code);
        const isHblDraft90Face = /^HBL_DRAFT_REPORT_FORMAT_90$/i.test(face.code);
        const isHblDraft92Face = /^HBL_DRAFT_REPORT_FORMAT_92$/i.test(face.code);
        const isHblDraft95Face = /^HBL_DRAFT_REPORT_FORMAT_95$/i.test(face.code);
        const isHblDraft96Face = /^HBL_DRAFT_REPORT_FORMAT_96$/i.test(face.code);
        const isHblDraft97Face = /^HBL_DRAFT_REPORT_FORMAT_97$/i.test(face.code);
        const isHblDraft99Face = /^HBL_DRAFT_REPORT_FORMAT_99$/i.test(face.code);
        const isHblDraft100Face = /^HBL_DRAFT_REPORT_FORMAT_100$/i.test(face.code);
        const isHblDraft101Face = /^HBL_DRAFT_REPORT_FORMAT_101$/i.test(face.code);
        const isHblDraft102Face = /^HBL_DRAFT_REPORT_FORMAT_102$/i.test(face.code);
        const isHblDraft107Face = /^HBL_DRAFT_REPORT_FORMAT_107$/i.test(face.code);
        const isHblDraft109Face = /^HBL_DRAFT_REPORT_FORMAT_109$/i.test(face.code);
        const isHblDraft114Face = /^HBL_DRAFT_REPORT_FORMAT_114$/i.test(face.code);
        const isHblDraft120Face = /^HBL_DRAFT_REPORT_FORMAT_120$/i.test(face.code);
        const isHblDraft122Face = /^HBL_DRAFT_REPORT_FORMAT_122$/i.test(face.code);
        const isHblDraft127Face = /^HBL_DRAFT_REPORT_FORMAT_127$/i.test(face.code);
        const isHblDraft128Face = /^HBL_DRAFT_REPORT_FORMAT_128$/i.test(face.code);
        const isHblDraft129Face = /^HBL_DRAFT_REPORT_FORMAT_129$/i.test(face.code);
        const isHblDraft130Face = /^HBL_DRAFT_REPORT_FORMAT_130$/i.test(face.code);
        const isHblDraft132Face = /^HBL_DRAFT_REPORT_FORMAT_132$/i.test(face.code);
        const isHblDraft134Face = /^HBL_DRAFT_REPORT_FORMAT_134$/i.test(face.code);
        const isHblDraft135Face = /^HBL_DRAFT_REPORT_FORMAT_135$/i.test(face.code);
        const isHblDraft136Face = /^HBL_DRAFT_REPORT_FORMAT_136$/i.test(face.code);
        const isHblDraft137Face = /^HBL_DRAFT_REPORT_FORMAT_137$/i.test(face.code);
        const isHblDraft138Face = /^HBL_DRAFT_REPORT_FORMAT_138$/i.test(face.code);
        const isHblDraft139Face = /^HBL_DRAFT_REPORT_FORMAT_139$/i.test(face.code);
        const isHblDraft140Face = /^HBL_DRAFT_REPORT_FORMAT_140$/i.test(face.code);
        const isHblDraft141Face = /^HBL_DRAFT_REPORT_FORMAT_141$/i.test(face.code);
        const isHblDraft142Face = /^HBL_DRAFT_REPORT_FORMAT_142$/i.test(face.code);
        const isHblDraft143Face = /^HBL_DRAFT_REPORT_FORMAT_143$/i.test(face.code);
        const isHblDraft144Face = /^HBL_DRAFT_REPORT_FORMAT_144$/i.test(face.code);
        const isHblDraft145Face = /^HBL_DRAFT_REPORT_FORMAT_145$/i.test(face.code);
        const isHblDraft146Face = /^HBL_DRAFT_REPORT_FORMAT_146$/i.test(face.code);
        const isHblDraft147Face = /^HBL_DRAFT_REPORT_FORMAT_147$/i.test(face.code);
        const isHblDraft148Face = /^HBL_DRAFT_REPORT_FORMAT_148$/i.test(face.code);
        const isHblDraft149Face = /^HBL_DRAFT_REPORT_FORMAT_149$/i.test(face.code);
        // Format-6 / HKG pin marks are compact — measured HKG logo slot (155×75)
        // overfills the agent band and crowds Tel/Email.
        const logoBox =
          (isHblDraft6Face || isFgHblHkgFace) && slots?.logo
            ? {
                x: slots.logo.x + Math.max(0, (slots.logo.width - 70) / 2),
                // Sit above issuer Tel/Email (~y 595–618); pin sailboat band.
                y: isFgHblHkgFace
                  ? Math.max(620, slots.logo.y + Math.max(0, (slots.logo.height - 32) / 2))
                  : slots.logo.y + Math.max(0, (slots.logo.height - 32) / 2),
                width: 70,
                height: 32,
              }
            : slots?.logo
              ? {
                  x: slots.logo.x,
                  y: slots.logo.y,
                  width: slots.logo.width,
                  height: slots.logo.height,
                }
              : defaultLogoFallback(face, rotateDeg);
        // FORMAT_45: clear the full pin logo cell before paint so a failed prior
        // fetch / empty letterhead cannot leave a blank-looking hole when the
        // org/commercial logo then loads into the large 275×133 box.
        // FORMAT_46–56 / 59 / 60: same full-cell clear before paint into the measured logo box
        // (FORMAT_56 clears pin 7th Sea sample so only org logo remains).
        if (
          (isHblDraft45Face ||
            isHblDraft46Face ||
            isHblDraft47Face ||
            isHblDraft48Face ||
            isHblDraft49Face ||
            isHblDraft50Face ||
            isHblDraft51Face ||
            isHblDraft52Face ||
            isHblDraft53Face ||
            isHblDraft54Face ||
            isHblDraft55Face ||
            isHblDraft56Face ||
            isHblDraft59Face ||
            isHblDraft60Face ||
            isHblDraft61Face ||
            isHblDraft63Face ||
            isHblDraft64Face ||
            isHblDraft65Face ||
            isHblDraft66Face ||
            isHblDraft67Face ||
            isHblDraft69Face ||
            isHblDraft72Face ||
            isHblDraft75Face ||
            isHblDraft77Face ||
            isHblDraft84Face ||
            isHblDraft85Face ||
            isHblDraft86Face ||
            isHblDraft87Face ||
            isHblDraft88Face ||
            isHblDraft89Face ||
            isHblDraft90Face ||
            isHblDraft92Face ||
            isHblDraft95Face ||
            isHblDraft96Face ||
            isHblDraft97Face ||
            isHblDraft99Face ||
            isHblDraft100Face ||
            isHblDraft101Face ||
            isHblDraft102Face ||
            isHblDraft107Face ||
            isHblDraft109Face ||
            isHblDraft114Face ||
            isHblDraft120Face ||
            isHblDraft122Face ||
            isHblDraft127Face ||
            isHblDraft128Face ||
            isHblDraft129Face ||
            isHblDraft130Face ||
            isHblDraft132Face ||
            isHblDraft134Face ||
            isHblDraft135Face ||
            isHblDraft136Face ||
            isHblDraft137Face ||
            isHblDraft138Face ||
            isHblDraft139Face ||
            isHblDraft140Face ||
            isHblDraft141Face ||
            isHblDraft142Face ||
            isHblDraft143Face ||
            isHblDraft144Face ||
            isHblDraft145Face ||
            isHblDraft146Face ||
            isHblDraft147Face ||
            isHblDraft148Face ||
            isHblDraft149Face) &&
          slots?.logo
        ) {
          wipeBox(
            page,
            {
              x: slots.logo.x + 1,
              y: slots.logo.y + 1,
              width: Math.max(4, (slots.logo.width || 4) - 2),
              height: Math.max(4, (slots.logo.height || 4) - 2),
            },
            0,
            frame,
          );
        }
        await drawOrgLogoInSlot(
          doc,
          page,
          data.logoUrl,
          logoBox,
          logoBox,
          rotateDeg,
          frame,
        );
        // Logo wipe can nick HKG Tel/Email — repaint agent contact on top.
        if (isFgHblHkgFace && slots) {
          const companyName = officialCompanyName(data.companyName);
          if (companyName) {
            stampFgHblHkgAgentContactChrome(
              page,
              fonts,
              slots,
              data,
              companyName,
              rotateDeg,
              frame,
            );
          }
        }
      }
      // Re-stamp company after the logo wipe so letterhead text is never clipped.
      // Skip when logo is clearly left of company (Format-1) — a second stamp
      // doubles the name at a slightly different right-align advance.
      // FG_HBL_FORMAT_1 / FORMAT_20: pin has no logo — company already stamped
      // in applyBranding (Destination Agent / Issuing Carrier Agent).
      // /Rotate 90 tall strip: logo sits at lower x than company; rotate-aware
      // wipe ends at logo origin so company is not erased — skip re-stamp.
      const isFgHblFormat1Face = /^FG_HBL_FORMAT_1$/i.test(face.code);
      const isFgHblFormat20Face = /^FG_HBL_FORMAT_20$/i.test(face.code);
      // Jasper 10 / 13: company + full address stamped in Magic bound chrome under the logo.
      const isFgHblMagicOr10Face = /^(FG_HBL_MAGICLOGISYS|FG_HBL_FORMAT_10)$/i.test(
        face.code,
      );
      // FORMAT_122: company sits under logo (x overlaps, y below) — logo wipe does
      // not nick the name; post-logo restamp doubles Zayan @320,710.
      // FORMAT_134: company @316,686 sits below the logo box (y<698) — already drawn last
      // in applyBranding and never touched by the logo paint; a restamp would double it.
      const isHblDraft122CompanySkip =
        /^HBL_DRAFT_REPORT_FORMAT_122$/i.test(face.code) ||
        /^HBL_DRAFT_REPORT_FORMAT_134$/i.test(face.code) ||
        // FORMAT_135: company @316,646 sits below the logo box (y<662) — same guard.
        /^HBL_DRAFT_REPORT_FORMAT_135$/i.test(face.code) ||
        // FORMAT_136: company @320,711.4 sits below the logo box (y<721) — same guard.
        /^HBL_DRAFT_REPORT_FORMAT_136$/i.test(face.code) ||
        // FORMAT_137: logo top-left @31,767; company @302,574.5 sits in the FOR DELIVERY cell
        // far below / right of the logo box — already drawn last in applyBranding.
        /^HBL_DRAFT_REPORT_FORMAT_137$/i.test(face.code) ||
        // FORMAT_138: company @359,661 sits below the logo box (y<672) — same guard.
        /^HBL_DRAFT_REPORT_FORMAT_138$/i.test(face.code) ||
        // FORMAT_139: company @360,742 sits RIGHT of the small logo (x 300–350) under the chips —
        // already drawn last in applyBranding and never touched by the logo paint.
        /^HBL_DRAFT_REPORT_FORMAT_139$/i.test(face.code) ||
        // FORMAT_140: company @340,672 sits BELOW the logo box (y<683) — same guard.
        /^HBL_DRAFT_REPORT_FORMAT_140$/i.test(face.code) ||
        // FORMAT_141: company is null (pin has no letterhead glyphs) — nothing to restamp.
        /^HBL_DRAFT_REPORT_FORMAT_141$/i.test(face.code) ||
        // FORMAT_142: company @340,650 sits BELOW the logo box (y<663) — same guard.
        /^HBL_DRAFT_REPORT_FORMAT_142$/i.test(face.code) ||
        // FORMAT_143: company @340,679 sits BELOW the logo box (y<692) — same guard.
        /^HBL_DRAFT_REPORT_FORMAT_143$/i.test(face.code) ||
        // FORMAT_144: company is null (logo-only; delivery agent + Signed As Carrier in bound chrome).
        /^HBL_DRAFT_REPORT_FORMAT_144$/i.test(face.code) ||
        // FORMAT_145: company is null (logo-only; AGENT DETAILS org in bound chrome).
        /^HBL_DRAFT_REPORT_FORMAT_145$/i.test(face.code) ||
        // FORMAT_146: company is null (logo-only; mid-right agent in bound chrome).
        /^HBL_DRAFT_REPORT_FORMAT_146$/i.test(face.code) ||
        // FORMAT_147: company is null (logo-only; PARTY TO CONTACT org in bound chrome).
        /^HBL_DRAFT_REPORT_FORMAT_147$/i.test(face.code) ||
        // FORMAT_148: company @340,728 sits BELOW the logo box (y<737) — same guard.
        /^HBL_DRAFT_REPORT_FORMAT_148$/i.test(face.code) ||
        // FORMAT_149: company is null (logo-only; Destination Agent + For org in bound chrome).
        /^HBL_DRAFT_REPORT_FORMAT_149$/i.test(face.code);
      const logoLeftOfCompany =
        Boolean(slots?.logo && slots?.company) &&
        (slots!.logo!.x + (slots!.logo!.width || 0) + 12) < slots!.company!.x;
      // Format-13 USA: left letterhead + top-right logo — logo wipe never nicks
      // company; a post-logo restamp doubles the org name at the same baseline.
      const companyLeftOfLogo =
        Boolean(slots?.logo && slots?.company) &&
        (slots!.company!.x + (slots!.company!.width || 0) + 12) < slots!.logo!.x;
      const logoAboveCompanyRotated =
        rotateDeg === 90 &&
        Boolean(slots?.logo && slots?.company) &&
        slots!.logo!.x <= slots!.company!.x;
      if (
        slots?.company &&
        !isFgHblFormat1Face &&
        !isFgHblFormat20Face &&
        !isFgHblMagicOr10Face &&
        !isHblDraft122CompanySkip &&
        !logoLeftOfCompany &&
        !companyLeftOfLogo &&
        !logoAboveCompanyRotated
      ) {
        const company = officialCompanyName(data.companyName);
        const band = slots.headerBand;
        const companySlot =
          band && isRotatedTallHeader(band)
            ? {
                ...slots.company,
                x: Math.min(
                  Math.max(slots.company.x, band.x + 2),
                  band.x + Math.max(8, band.width - 14),
                ),
              }
            : slots.company;
        const size = companySlot.size || companySlot.height || 11;
        const align = companySlot.align === 'right' ? 'right' : 'left';
        const maxAdvance =
          rotateDeg === 90
            ? Math.min(
                companySlot.width || 420,
                Math.max(120, face.heightPt - companySlot.y - 24),
              )
            : 280;
        const advance = Math.min(
          Math.max(companySlot.width || 0, company.length * size * 0.55) + 8,
          maxAdvance,
        );
        wipeTextSlot(
          page,
          { ...companySlot, width: advance, height: size + 2, size },
          rotateDeg,
          1,
          frame,
        );
        drawSafeText(
          page,
          fonts,
          company,
          companySlot.x,
          companySlot.y,
          size,
          true,
          colorFromHex(companySlot.color),
          align,
          advance,
          rotateDeg,
        );
      }
      if (slots?.barcode) {
        const fromFace = facePage.texts.find((run) =>
          /^[A-Z0-9]{8,}$/i.test(String(run[0] || '').trim()),
        );
        const barcodeValue =
          data.hblNo ||
          data.referenceNo ||
          data.hawbNo ||
          String(fromFace?.[0] || '').trim();
        drawMeasuredBarcode(page, slots.barcode, barcodeValue);
      }
      // Branding wipes can nick letterhead / page boxes — restore frames last.
      // Format-4/8/9/10 headerBand is fit-only — stroking it doubles the outer top (looks truncated).
      if (
        !/^INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE$/i.test(face.code) &&
        !/^INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC$/i.test(face.code) &&
        !/^INVOICE_REPORT_FORMAT_9_STANDARD_INVOICE_USA$/i.test(face.code) &&
        !/^INVOICE_REPORT_FORMAT_10_STANDARD_INVOICE$/i.test(face.code) &&
        !/^INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED$/i.test(face.code) &&
        !/^INVOICE_REPORT_FORMAT_13_STANDARD_INVOICE_USA$/i.test(face.code) &&
        !/^INVOICE_REPORT_FORMAT_14_INVOICE$|^INVOICE_REPORT_FORMAT_15_INVOICE_FCY$|^INVOICE_REPORT_FORMAT_17_INVOICE_JASPER$/i.test(
          face.code,
        ) &&
        !/^INVOICE_REPORT_FORMAT_16_STANDARD_TAX_INVOICE_PREPRINTED$/i.test(face.code) &&
        !/^PURCHASE_INVOICE_REPORT_FORMAT_1$/i.test(face.code) &&
        !isInvoiceMeasuredFaceCode(face.code)
      ) {
        strokeHeaderBandBox(page, slots?.headerBand, 0.55);
      }
      if (
        /^INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA$|^INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA$|^PROFORMA_INVOICE_ALL_CHARGES_REPORT_FORMAT$|^PROFORMA_INVOICE_REPORT_FORMAT_1_PROFORMA_INVOICE_ALL_CHARGES$|^PROFORMA_INVOICE_REPORT_FORMAT_2_PROFORMA_INVOICE_ALL_CHARGES$|^PURCHASE_INVOICE_REPORT_FORMAT_2$/i.test(
          face.code,
        ) ||
        /^INVOICE_REPORT_FORMAT_6_SIMPLE_INVOICE_INDIA$/i.test(face.code)
      ) {
        strokeInvoiceFormat1LetterheadBottom(page, frame, 0.55);
      }
      if (
        /^INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE$|^INVOICE_REPORT_FORMAT_21_WAREHOUSE_INVOICE$/i.test(
          face.code,
        ) ||
        /^INVOICE_REPORT_FORMAT_11_STANDARD_INVOICE_LAND$/i.test(face.code)
      ) {
        strokeInvoiceFormat3LetterheadBottom(page, frame, 0.55);
      }
      if (
        /^INVOICE_REPORT_FORMAT_18_LAND_FREIGHT_TRANSPORTATION_INVOICE$|^INVOICE_REPORT_FORMAT_19_DEBIT_NOTE_VIETNAM$/i.test(
          face.code,
        )
      ) {
        strokeInvoiceFormat18HeaderBox(page, frame, 0.55);
      }
      // Fit-only headerBand faces: restore the top hairline logo wipe can nick.
      if (
        /^INVOICE_REPORT_FORMAT_9_STANDARD_INVOICE_USA$|^INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC$|^INVOICE_REPORT_FORMAT_10_STANDARD_INVOICE$|^INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED$|^INVOICE_REPORT_FORMAT_13_STANDARD_INVOICE_USA$|^INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE$/i.test(
          face.code,
        )
      ) {
        strokeInvoiceFitOnlyHeaderTopHairline(page, frame, slots?.headerBand, 0.55);
      }
      if (frame) {
        if (isHblDraft6Doc) {
          // Pin: top rule + place/date underline only (no full bottom outer).
          strokeHblDraftFormat6PinChrome(page, frame);
        } else if (isHblDraft130Doc || isHblDraft132Doc) {
          // Pin has black form rules in the underlay only — never invent a page box.
        } else if (isHblDraft127Doc) {
          // Pin has green form rules in underlay only — never invent a black page box.
        } else if (/^FG_HBL_FORMAT_14$/i.test(face.code)) {
          // Jasper 14: pin has section boxes only — never invent a full-page outer frame.
        } else if (isHawbFace || isMawbDraftDoc) {
          // HAWB/MAWB face.lines already draw the pin outer. inferOuterFrame +
          // strokeOuterFrame used top/bottom from ±0.5pt horizontals and painted a
          // second twin box (Draft-1: 26.5→812.5 over 26→812).
        } else if (
          /^INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED$|^INVOICE_REPORT_FORMAT_16_STANDARD_TAX_INVOICE_PREPRINTED$/i.test(
            face.code,
          )
        ) {
          // Preprinted pins have section rules only. Do not invent a page box.
        } else {
          // Format-29 and others: full outer page box (pin-aligned).
          strokeOuterFrame(page, frame, 0.55);
        }
      }
      // Format-29: branding/signature/routing wipes nick issuer + Place/Date + routing — restore last.
      if (isHblDraft29Doc) {
        strokeHblDraftFormat29IssuerGrid(page);
        strokeHblDraftFormat29RoutingGrid(page);
        strokeHblDraftFormat29PlaceDatePagesGrid(page);
      }
      // HKG: branding / party / agent wipes nick section rules — restore pin grid last.
      if (/^FG_HBL_HKG$/i.test(face.code)) {
        strokeFgHblHkgSectionGrid(page);
      }
      // Jasper 10 / Magiclogisys: issuer + party wipes nick outer / divider / routing — restore last.
      if (/^(FG_HBL_MAGICLOGISYS|FG_HBL_FORMAT_10)$/i.test(face.code)) {
        strokeFgHblMagiclogisysSectionGrid(page);
      }
      // FORMAT_1 HAWB: branding / party / cargo wipes nick section boxes — restore pin grid last.
      if (/^FG_HBL_FORMAT_1$/i.test(face.code)) {
        strokeFgHblFormat1SectionGrid(page);
      }
      // FORMAT_20 ocean HBL: agent/footer wipes nick Place of Issue / Signed / routing — restore last.
      if (/^FG_HBL_FORMAT_20$/i.test(face.code)) {
        strokeFgHblFormat20SectionGrid(page);
      }
      // FORMAT_16 Jasper: cargo / signature wipes nick section + freight footer — restore last.
      if (/^FG_HBL_FORMAT_16$/i.test(face.code)) {
        strokeFgHblFormat16SectionGrid(page);
      }
      // FORMAT_23 Jasper: party / cargo wipes nick section rules — restore last (page 1 only).
      if (/^HBL_DRAFT_REPORT_FORMAT_23$/i.test(face.code)) {
        strokeHblDraftFormat23SectionGrid(page);
      }
      // FORMAT_25 Jasper: Delivery Agent / logo wipes nick outer V + issue grid — restore last.
      if (/^HBL_DRAFT_REPORT_FORMAT_25$/i.test(face.code)) {
        strokeHblDraftFormat25SectionGrid(page);
      }
      // FORMAT_26 MTD: logo / issuer / signature wipes nick party + B/L chip + footer — restore last.
      if (/^HBL_DRAFT_REPORT_FORMAT_26$/i.test(face.code)) {
        strokeHblDraftFormat26SectionGrid(page);
      }
      // FORMAT_27 Jasper: logo / issuer / agent wipes nick party divider + routing + B/L chips — restore last.
      if (/^HBL_DRAFT_REPORT_FORMAT_27$/i.test(face.code)) {
        strokeHblDraftFormat27SectionGrid(page);
      }
      // FORMAT_36 Jasper: logo / issuer / contact / signature wipes nick cargo Vs + party divider — restore last.
      if (/^HBL_DRAFT_REPORT_FORMAT_36$/i.test(face.code)) {
        strokeHblDraftFormat36SectionGrid(page);
      }
      // FORMAT_40 Jasper: logo / phone / footer wipes nick party divider + cargo Vs + AUTHORISED floor — restore last.
      if (/^HBL_DRAFT_REPORT_FORMAT_40$/i.test(face.code)) {
        strokeHblDraftFormat40SectionGrid(page);
      }
      // FORMAT_41 Jasper: logo / agent / signature / footer wipes nick party divider + routing + freight — restore last.
      if (/^HBL_DRAFT_REPORT_FORMAT_41$/i.test(face.code)) {
        strokeHblDraftFormat41SectionGrid(page);
      }
      // FORMAT_42 Jasper: logo / issuer / agent / footer wipes nick party divider + routing + cargo Vs — restore last.
      if (/^HBL_DRAFT_REPORT_FORMAT_42$/i.test(face.code)) {
        strokeHblDraftFormat42SectionGrid(page);
      }
      // FORMAT_43 Jasper SGSIN: logo / Delivery Agent / footer wipes nick party divider + routing + law/Note — restore last.
      if (/^HBL_DRAFT_REPORT_FORMAT_43$/i.test(face.code)) {
        strokeHblDraftFormat43SectionGrid(page);
      }
      // FORMAT_44 Combined Transport: logo / issuer / agent / signature / footer wipes nick party divider + routing — restore last.
      if (/^HBL_DRAFT_REPORT_FORMAT_44$/i.test(face.code)) {
        strokeHblDraftFormat44SectionGrid(page);
      }
      // FORMAT_45 NON NEGOTIABLE: logo / agent / footer wipes nick party divider + routing + freight — restore last.
      if (/^HBL_DRAFT_REPORT_FORMAT_45$/i.test(face.code)) {
        strokeHblDraftFormat45SectionGrid(page);
      }
      // FORMAT_46: logo / agent / footer wipes nick party divider + routing — restore last.
      if (/^HBL_DRAFT_REPORT_FORMAT_46$/i.test(face.code)) {
        strokeHblDraftFormat46SectionGrid(page);
      }
      // FORMAT_47 MULTI-MODAL: logo / agent / legal / signature wipes nick divider + routing — restore last.
      if (/^HBL_DRAFT_REPORT_FORMAT_47$/i.test(face.code)) {
        strokeHblDraftFormat47SectionGrid(page);
      }
      // FORMAT_48 Combined Transport: logo / left agent / signature / footer wipes nick divider + routing — restore last.
      if (/^HBL_DRAFT_REPORT_FORMAT_48$/i.test(face.code)) {
        strokeHblDraftFormat48SectionGrid(page);
      }
      // FORMAT_49 HOUSE BILL: logo / issuer / agent / signature / disclaimer wipes nick divider + freight — restore last.
      if (/^HBL_DRAFT_REPORT_FORMAT_49$/i.test(face.code)) {
        strokeHblDraftFormat49SectionGrid(page);
      }
      // FORMAT_50 DRAFT HBL: logo / carrier / Destination Agent / signature / legal wipes nick divider — restore last.
      if (/^HBL_DRAFT_REPORT_FORMAT_50$/i.test(face.code)) {
        strokeHblDraftFormat50SectionGrid(page);
      }
      // FORMAT_51 MULTIMODAL: logo / agent / legal / signature wipes nick divider + routing — restore last.
      // Then restamp Delivery Agent above the cell-top rule so the label cannot be clipped.
      if (/^HBL_DRAFT_REPORT_FORMAT_51$/i.test(face.code)) {
        strokeHblDraftFormat51SectionGrid(page);
        stampHblDraftFormat51DeliveryAgentLabel(page, fonts, face, frame);
      }
      // FORMAT_52 MULTI-MODAL: logo / issuer / Destination Agent / signature / legal wipes nick divider — restore last.
      // Then restamp Destination Agent above H 622.5 so the label cannot be clipped.
      if (/^HBL_DRAFT_REPORT_FORMAT_52$/i.test(face.code)) {
        strokeHblDraftFormat52SectionGrid(page);
        stampHblDraftFormat52DestinationAgentLabel(page, fonts, face, frame);
      }
      // FORMAT_53 MULTIMODAL: logo / For Delivery / signature wipes nick divider + charges — restore last.
      if (/^HBL_DRAFT_REPORT_FORMAT_53$/i.test(face.code)) {
        strokeHblDraftFormat53SectionGrid(page);
      }
      // FORMAT_54 MULTIMODAL/PORT: logo / For Delivery / signature / legal wipes nick divider — restore last.
      if (/^HBL_DRAFT_REPORT_FORMAT_54$/i.test(face.code)) {
        strokeHblDraftFormat54SectionGrid(page);
      }
      // FORMAT_55 MULTIMODAL: logo / For Delivery / signature wipes nick divider + charges — restore last.
      if (/^HBL_DRAFT_REPORT_FORMAT_55$/i.test(face.code)) {
        strokeHblDraftFormat55SectionGrid(page);
      }
      // FORMAT_56 NOT NEGOTIABLE: logo / Delivery Agent / signature / legal wipes nick divider — restore last.
      if (/^HBL_DRAFT_REPORT_FORMAT_56$/i.test(face.code)) {
        strokeHblDraftFormat56SectionGrid(page);
      }
      // FORMAT_59 MULTIMODAL: logo / issuer / Delivery Agent / signature / legal wipes nick divider — restore last.
      if (/^HBL_DRAFT_REPORT_FORMAT_59$/i.test(face.code)) {
        strokeHblDraftFormat59SectionGrid(page);
      }
      // FORMAT_60 Combined Transport: logo / Delivery Agent / signature / legal wipes nick divider — restore last.
      if (/^HBL_DRAFT_REPORT_FORMAT_60$/i.test(face.code)) {
        strokeHblDraftFormat60SectionGrid(page);
      }
      // FORMAT_61 BILL OF LADING: logo / Delivery Agent / legal / footer wipes nick divider — restore last.
      if (/^HBL_DRAFT_REPORT_FORMAT_61$/i.test(face.code)) {
        strokeHblDraftFormat61SectionGrid(page);
      }
      // FORMAT_64 Jasper: logo / agent / signature / legal / footer wipes nick party divider + routing + freight — restore last.
      if (/^HBL_DRAFT_REPORT_FORMAT_64$/i.test(face.code)) {
        strokeHblDraftFormat64SectionGrid(page);
      }
      // FORMAT_65 MULTI-MODAL: logo / agent / legal / signature wipes nick divider + routing — restore last.
      if (/^HBL_DRAFT_REPORT_FORMAT_65$/i.test(face.code)) {
        strokeHblDraftFormat65SectionGrid(page);
      }
      // FORMAT_66 DRAFT BILL OF LADING: logo / agent / legal / footer wipes nick divider + routing — restore last.
      if (/^HBL_DRAFT_REPORT_FORMAT_66$/i.test(face.code)) {
        strokeHblDraftFormat66SectionGrid(page);
      }
      // FORMAT_67 MULTIMODAL: logo / agent / legal / signature wipes nick divider + routing — restore last.
      if (/^HBL_DRAFT_REPORT_FORMAT_67$/i.test(face.code)) {
        strokeHblDraftFormat67SectionGrid(page);
      }
      // FORMAT_69 MULTIMODAL/PORT: logo / left Delivery Agent / signature wipes nick divider + routing — restore last.
      if (/^HBL_DRAFT_REPORT_FORMAT_69$/i.test(face.code)) {
        strokeHblDraftFormat69SectionGrid(page);
      }
      // FORMAT_70 MULTIMODAL: Delivery Agent / legal / signature / BL Status DRAFT wipes nick divider — restore last.
      if (/^HBL_DRAFT_REPORT_FORMAT_70$/i.test(face.code)) {
        strokeHblDraftFormat70SectionGrid(page);
      }
      // FORMAT_72 BILL OF LADING: logo / FOR DELIVERY / legal / booking wipes nick divider — restore last.
      if (/^HBL_DRAFT_REPORT_FORMAT_72$/i.test(face.code)) {
        strokeHblDraftFormat72SectionGrid(page);
      }
      // FORMAT_75 Bill of lading: logo / Destination Agent / legal / BL wipes nick divider — restore last.
      if (/^HBL_DRAFT_REPORT_FORMAT_75$/i.test(face.code)) {
        strokeHblDraftFormat75SectionGrid(page);
      }
      // FORMAT_77 MULTIMODAL: logo / left Delivery Agent / legal / signature wipes nick divider — restore last.
      if (/^HBL_DRAFT_REPORT_FORMAT_77$/i.test(face.code)) {
        strokeHblDraftFormat77SectionGrid(page);
      }
      // FORMAT_83 MULTI-MODAL: Delivery Agent / legal / signature / MTD wipes nick divider — restore last.
      if (/^HBL_DRAFT_REPORT_FORMAT_83$/i.test(face.code)) {
        strokeHblDraftFormat83SectionGrid(page);
      }
      // FORMAT_84 DRAFT HBL: logo / Destination Agent / legal / BL wipes nick divider — restore last.
      if (/^HBL_DRAFT_REPORT_FORMAT_84$/i.test(face.code)) {
        strokeHblDraftFormat84SectionGrid(page);
      }
      // FORMAT_85 DRAFT Ocean: logo / FOR DELIVERY / legal / Doc-BL wipes nick divider — restore last.
      if (/^HBL_DRAFT_REPORT_FORMAT_85$/i.test(face.code)) {
        strokeHblDraftFormat85SectionGrid(page);
      }
      // FORMAT_86 DRAFT: logo / Party to contact / legal / BL / signature wipes nick divider — restore last.
      // Then restamp BL (pin value sits inside logo cm box cleared by logo paint).
      // Page-loop scope has `data` only — BlValue falls back to data.hblNo.
      if (/^HBL_DRAFT_REPORT_FORMAT_86$/i.test(face.code)) {
        strokeHblDraftFormat86SectionGrid(page);
        stampHblDraftFormat86BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_87 BILL OF LADING: logo / Delivery Agent / legal / Doc-BL wipes nick divider — restore last.
      if (/^HBL_DRAFT_REPORT_FORMAT_87$/i.test(face.code)) {
        strokeHblDraftFormat87SectionGrid(page);
      }
      // FORMAT_88 HBL Draft: logo / Party to contact / legal / Booking-BL wipes nick divider — restore last.
      // Then restamp Booking/BL (page-loop has `data` only — BlValue falls back to data fields).
      if (/^HBL_DRAFT_REPORT_FORMAT_88$/i.test(face.code)) {
        strokeHblDraftFormat88SectionGrid(page);
        stampHblDraftFormat88BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_89 MULTI-MODAL: logo / To Obtain Delivery / legal / signature / MTD wipes nick divider — restore last.
      // Then restamp MTD (page-loop has `data` only — BlValue falls back to data.hblNo).
      if (/^HBL_DRAFT_REPORT_FORMAT_89$/i.test(face.code)) {
        strokeHblDraftFormat89SectionGrid(page);
        stampHblDraftFormat89BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_90 BILL OF LADING: logo / left Delivery Agent / legal / signature / MTD wipes nick divider — restore last.
      // Then restamp MTD/Ref (page-loop has `data` only — BlValue falls back to data fields).
      if (/^HBL_DRAFT_REPORT_FORMAT_90$/i.test(face.code)) {
        strokeHblDraftFormat90SectionGrid(page);
        stampHblDraftFormat90BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_92 BILL OF LADING: logo / FOR DELIVERY / legal / signature / Booking-BL wipes nick divider — restore last.
      // Then restamp Booking/BL (page-loop has `data` only — BlValue falls back to data fields).
      if (/^HBL_DRAFT_REPORT_FORMAT_92$/i.test(face.code)) {
        strokeHblDraftFormat92SectionGrid(page);
        stampHblDraftFormat92BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_95 MULTIMODAL: logo / Delivery Agent / legal / signature / BL-Ref wipes nick divider — restore last.
      // Then restamp BL/Ref (page-loop has `data` only — BlValue falls back to data fields).
      if (/^HBL_DRAFT_REPORT_FORMAT_95$/i.test(face.code)) {
        strokeHblDraftFormat95SectionGrid(page);
        stampHblDraftFormat95BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_96 COMBINED TRANSPORT: logo / For delivery / legal / signature / BL wipes nick divider — restore last.
      // Then restamp BL (page-loop has `data` only — BlValue falls back to data.hblNo).
      if (/^HBL_DRAFT_REPORT_FORMAT_96$/i.test(face.code)) {
        strokeHblDraftFormat96SectionGrid(page);
        stampHblDraftFormat96BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_97 BILL OF LADING: logo / Agents / legal / Excess / BL wipes nick divider — restore last.
      // Then restamp BL/Ref (page-loop has `data` only — BlValue falls back to data fields).
      if (/^HBL_DRAFT_REPORT_FORMAT_97$/i.test(face.code)) {
        strokeHblDraftFormat97SectionGrid(page);
        stampHblDraftFormat97BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_99 BILL OF LADING: logo / Delivery Agent / legal / signature / BL wipes nick divider — restore last.
      // Then restamp BL (page-loop has `data` only — BlValue falls back to data.hblNo).
      if (/^HBL_DRAFT_REPORT_FORMAT_99$/i.test(face.code)) {
        strokeHblDraftFormat99SectionGrid(page);
        stampHblDraftFormat99BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_100 BILL OF LADING: logo / Destination Agent / legal / signature / BL wipes nick divider — restore last.
      // Then restamp BL (page-loop has `data` only — BlValue falls back to data.hblNo).
      // Pin has NO outer Vs — section grid must not invent them.
      if (/^HBL_DRAFT_REPORT_FORMAT_100$/i.test(face.code)) {
        strokeHblDraftFormat100SectionGrid(page);
        stampHblDraftFormat100BlValue(page, fonts, face, data, {}, frame);
        // Title subtitle after H 760.5 restroke — avoid collapsed FOR PORT-TO-PORT.
        stampHblDraftFormat100PortCombinedTitle(page, fonts, face, frame);
      }
      // FORMAT_101 MULTIMODAL: logo / legal / signature / MTD-Ref wipes nick divider — restore last.
      // Then restamp MTD/Ref (page-loop has `data` only — BlValue falls back to data fields).
      // Pin HAS outer V 20/575 — section grid includes them.
      if (/^HBL_DRAFT_REPORT_FORMAT_101$/i.test(face.code)) {
        strokeHblDraftFormat101SectionGrid(page);
        stampHblDraftFormat101BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_102 MULTIMODAL: Delivery Agent / legal / signature / MTD-Ref wipes nick divider — restore last.
      // Then restamp MTD/Ref (page-loop has `data` only — BlValue falls back to data fields).
      // Pin has NO outer Vs — section grid must not invent them.
      if (/^HBL_DRAFT_REPORT_FORMAT_102$/i.test(face.code)) {
        strokeHblDraftFormat102SectionGrid(page);
        stampHblDraftFormat102BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_107 BILL OF LADING: logo / legal / BL / cargo wipes nick divider — restore last.
      // Then restamp BL (page-loop has `data` only — BlValue falls back to data.hblNo).
      // Pin has NO outer Vs — section grid must not invent them.
      if (/^HBL_DRAFT_REPORT_FORMAT_107$/i.test(face.code)) {
        strokeHblDraftFormat107SectionGrid(page);
        stampHblDraftFormat107BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_109 BILL OF LADING: logo / Forwarding Agent / legal / BL / cargo wipes nick divider — restore last.
      // Then restamp BL (page-loop has `data` only — BlValue falls back to data.hblNo).
      // Pin has NO outer Vs — section grid must not invent them.
      if (/^HBL_DRAFT_REPORT_FORMAT_109$/i.test(face.code)) {
        strokeHblDraftFormat109SectionGrid(page);
        stampHblDraftFormat109BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_114 HBL Draft: logo / Delivery Agent / BL / cargo wipes nick divider — restore last.
      // Then restamp BL (page-loop has `data` only — BlValue falls back to data.hblNo).
      // Pin HAS outer V 20/580 — section grid includes them.
      if (/^HBL_DRAFT_REPORT_FORMAT_114$/i.test(face.code)) {
        strokeHblDraftFormat114SectionGrid(page);
        stampHblDraftFormat114BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_116 MULTIMODAL: Delivery Agent / legal / signature / MTD-Ref wipes nick divider — restore last.
      // Then restamp MTD/Ref (page-loop has `data` only — BlValue falls back to data fields).
      // Pin HAS outer V 20/575 — section grid includes them.
      if (/^HBL_DRAFT_REPORT_FORMAT_116$/i.test(face.code)) {
        strokeHblDraftFormat116SectionGrid(page);
        stampHblDraftFormat116BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_117 HOUSE BILL: logo / Delivery Agent / legal / BL / cargo wipes nick divider — restore last.
      // Then restamp House Bill (page-loop has `data` only — BlValue falls back to data.hblNo).
      // Pin HAS outer V 20/575 — section grid includes them.
      if (/^HBL_DRAFT_REPORT_FORMAT_117$/i.test(face.code)) {
        strokeHblDraftFormat117SectionGrid(page);
        stampHblDraftFormat117BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_118 MULTIMODAL: letterhead / legal / MTD-Ref / cargo wipes nick form underlay — restore last.
      // Then restamp MTD/Ref (page-loop has `data` only — BlValue falls back to data fields).
      // Pin HAS outer V 20/574 — section grid includes them.
      if (/^HBL_DRAFT_REPORT_FORMAT_118$/i.test(face.code)) {
        strokeHblDraftFormat118SectionGrid(page);
        stampHblDraftFormat118BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_127 MULTIMODAL: letterhead / MTD-Ref / cargo wipes nick form underlay — restore last.
      if (/^HBL_DRAFT_REPORT_FORMAT_127$/i.test(face.code)) {
        strokeHblDraftFormat127SectionGrid(page);
        stampHblDraftFormat127BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_130 MULTIMODAL: letterhead / MTD-Ref / cargo wipes may nick the underlay rules —
      // light restore of the MTD chip + Shipment Ref top only (no invented outer box), then restamp MTD/Ref.
      if (/^HBL_DRAFT_REPORT_FORMAT_130$/i.test(face.code)) {
        strokeHblDraftFormat130SectionGrid(page);
        stampHblDraftFormat130BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_132 MULTI-MODAL: logo / letterhead wipes stay clear of the MTD chips (all grid lives
      // in the underlay, nothing invented) — only restamp MTD/BL No. + Shipment Ref after branding.
      if (/^HBL_DRAFT_REPORT_FORMAT_132$/i.test(face.code)) {
        stampHblDraftFormat132BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_134 COMBINED TRANSPORT: logo / letterhead / B/L wipes nick the 26 pin rules — restore last.
      // Then restamp the B/L value (page-loop has `data` only — BlValue falls back to data.hblNo).
      if (/^HBL_DRAFT_REPORT_FORMAT_134$/i.test(face.code)) {
        strokeHblDraftFormat134SectionGrid(page);
        stampHblDraftFormat134BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_135 BILL OF LADING: logo / letterhead / B/L wipes nick the 31 pin rules — restore last.
      // Then restamp the B/L value (page-loop has `data` only — BlValue falls back to data.hblNo).
      if (/^HBL_DRAFT_REPORT_FORMAT_135$/i.test(face.code)) {
        strokeHblDraftFormat135SectionGrid(page);
        stampHblDraftFormat135BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_136 MULTIMODAL: logo / letterhead / signature / MTD-Ref wipes nick the 31 pin rules —
      // restore last. Then restamp MTD + Ref values (page-loop has `data` only).
      if (/^HBL_DRAFT_REPORT_FORMAT_136$/i.test(face.code)) {
        strokeHblDraftFormat136SectionGrid(page, 0);
        stampHblDraftFormat136BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_137 COMBINED TRANSPORT: logo / FOR DELIVERY letterhead / BY signature / B/L wipes nick
      // the 26 pin rules — restore last. Then restamp B/L + Booking (page-loop has `data` only).
      // Pin has NO outer page box — the grid must not invent one.
      if (/^HBL_DRAFT_REPORT_FORMAT_137$/i.test(face.code)) {
        strokeHblDraftFormat137SectionGrid(page);
        stampHblDraftFormat137BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_138 CARTA PORTE: logo / under-logo letterhead wipes nick the 15 pin rules — restore
      // last. Then restamp BL (page-loop has `data` only). Page 2 is empty — nothing painted there.
      if (/^HBL_DRAFT_REPORT_FORMAT_138$/i.test(face.code)) {
        strokeHblDraftFormat138SectionGrid(page);
        stampHblDraftFormat138AgentLabel(page, fonts, face);
        stampHblDraftFormat138BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_139 MULTI- MODAL: logo / letterhead / signature / BL-Ref wipes nick the 30 pin rules —
      // restore last, then restamp BL/MTD + Ref (page-loop has `data` only).
      if (/^HBL_DRAFT_REPORT_FORMAT_139$/i.test(face.code)) {
        strokeHblDraftFormat139SectionGrid(page);
        stampHblDraftFormat139BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_140 Combined Transport: logo / letterhead / BL wipes nick the 20 pin rules —
      // restore last, then restamp the BL value (page-loop has `data` only).
      if (/^HBL_DRAFT_REPORT_FORMAT_140$/i.test(face.code)) {
        strokeHblDraftFormat140SectionGrid(page);
        stampHblDraftFormat140BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_141 Combined Transport: logo / BL wipes nick the 36 pin rules — restore last, then
      // restamp the BL value (page-loop has `data` only). CREATED + titles are pin glyphs.
      if (/^HBL_DRAFT_REPORT_FORMAT_141$/i.test(face.code)) {
        strokeHblDraftFormat141SectionGrid(page);
        stampHblDraftFormat141BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_142 Combined / Multimodal: logo / letterhead / signature / BL wipes nick the 27 pin
      // rules — restore last, then restamp the BL value (page-loop has `data` only).
      if (/^HBL_DRAFT_REPORT_FORMAT_142$/i.test(face.code)) {
        strokeHblDraftFormat142SectionGrid(page, 0);
        stampHblDraftFormat142BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_143 Port to Port: logo / letterhead / BL / delivery-agent wipes nick the 32 pin
      // rules — restore last, then restamp the BL value (page-loop has `data` only).
      if (/^HBL_DRAFT_REPORT_FORMAT_143$/i.test(face.code)) {
        strokeHblDraftFormat143SectionGrid(page);
        stampHblDraftFormat143BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_144 BILL OF LADING: logo / BL / delivery-agent wipes nick the 20 pin rules —
      // restore last, then restamp the B/L value (page-loop has `data` only).
      if (/^HBL_DRAFT_REPORT_FORMAT_144$/i.test(face.code)) {
        strokeHblDraftFormat144SectionGrid(page, 0);
        stampHblDraftFormat144BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_145 BILL OF LADING: logo / BL / AGENT DETAILS wipes nick the 28 pin rules —
      // restore last, then restamp the BL value (page-loop has `data` only).
      if (/^HBL_DRAFT_REPORT_FORMAT_145$/i.test(face.code)) {
        strokeHblDraftFormat145SectionGrid(page);
        stampHblDraftFormat145BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_146 FIATA FBL: logo / BL / agent wipes nick the 24 pin rules — restore last,
      // then restamp the BL value (page-loop has `data` only).
      if (/^HBL_DRAFT_REPORT_FORMAT_146$/i.test(face.code)) {
        strokeHblDraftFormat146SectionGrid(page);
        stampHblDraftFormat146BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_147 OCEAN BILL OF LADING: logo / booking-BL / agent wipes nick the 33 pin rules —
      // restore last, then restamp booking + BL values (page-loop has `data` only).
      if (/^HBL_DRAFT_REPORT_FORMAT_147$/i.test(face.code)) {
        strokeHblDraftFormat147SectionGrid(page, 0);
        stampHblDraftFormat147BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_148 Combined Transport: logo / letterhead / BL / agent wipes nick the 23 pin rules —
      // restore last, then restamp the BL value (page-loop has `data` only).
      if (/^HBL_DRAFT_REPORT_FORMAT_148$/i.test(face.code)) {
        strokeHblDraftFormat148SectionGrid(page);
        stampHblDraftFormat148BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_149 Multimodal: logo / BL / Destination Agent / For wipes nick the 19 pin rules —
      // restore last, then restamp the BL value (page-loop has `data` only).
      if (/^HBL_DRAFT_REPORT_FORMAT_149$/i.test(face.code)) {
        strokeHblDraftFormat149SectionGrid(page);
        stampHblDraftFormat149BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_128 BILL OF LADING: logo / Delivery Agent / BL / party / cargo wipes nick pin rules — restore last.
      // Then restamp B/L + Booking (page-loop has `data` only — BlValue falls back to data fields).
      // Pin has NO full outer Vs / page box — section grid must not invent them.
      if (/^HBL_DRAFT_REPORT_FORMAT_128$/i.test(face.code)) {
        strokeHblDraftFormat128SectionGrid(page);
        stampHblDraftFormat128BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_129 Combined Transport: logo / issuer / BL / party wipes nick the 16 pin rules — restore last.
      // Then restamp the B/L value (page-loop has `data` only — BlValue falls back to data.hblNo).
      // Pin has NO full outer Vs / page box — section grid must not invent them.
      if (/^HBL_DRAFT_REPORT_FORMAT_129$/i.test(face.code)) {
        strokeHblDraftFormat129SectionGrid(page);
        stampHblDraftFormat129BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_122: nick-restore grid lines only (no title/particulars re-fill —
      // would cover labels). Re-paint AGENT DETAILS chip + restamp BL/Originals
      // (BL wipe insets from V 300; BlValue restrokes the chip-band divider).
      if (/^HBL_DRAFT_REPORT_FORMAT_122$/i.test(face.code)) {
        strokeHblDraftFormat122SectionGrid(page, { fills: false });
        paintHblDraftFormat122AgentDetailsBar(page, fonts);
        stampHblDraftFormat122BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_120 BILL OF LADING: logo / Destination Agent / legal / signature / BL wipes nick divider — restore last.
      // Then restamp BL (page-loop has `data` only — BlValue falls back to data.hblNo).
      // Pin has NO full outer Vs — section grid must not invent them.
      if (/^HBL_DRAFT_REPORT_FORMAT_120$/i.test(face.code)) {
        strokeHblDraftFormat120SectionGrid(page);
        stampHblDraftFormat120BlValue(page, fonts, face, data, {}, frame);
      }
      // FORMAT_63 Combined Transport: logo / Delivery apply-to / legal / DRAFT wipes nick divider — restore last.
      if (/^HBL_DRAFT_REPORT_FORMAT_63$/i.test(face.code)) {
        strokeHblDraftFormat63SectionGrid(page);
      }
    }
  }
  const bytes = await doc.save();
  const blob = new Blob([Uint8Array.from(bytes)], { type: 'application/pdf' });
  const fileName = formatPdfFilename(face.code, 'pdf');
  invoiceReferenceTextPass = false;
  return { blob, fileName, face };
}
