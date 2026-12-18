/**
 * Strip mid-value .slice(0,N) from HBL BoundChrome put args and upgrade put() to hblFitWholeWords.
 * Usage: node scripts/_strip-bound-slices.mjs 40 41 42 ...
 */
import fs from "fs";

const PUT_BODY = `function put(
  page: PDFPage,
  fonts: FaceFonts,
  frame: PageFrame | null | undefined,
  slot: { x: number; y: number; size: number; maxW: number },
  text: string,
  bold = false,
): void {
  const cleaned = printable(text);
  if (!cleaned) return;
  let size = slot.size;
  let line = hblFitWholeWords(fonts.latin, cleaned, size, slot.maxW);
  while (size > 5.5 && fonts.latin.widthOfTextAtSize(line, size) > slot.maxW) {
    size -= 0.25;
    line = hblFitWholeWords(fonts.latin, cleaned, size, slot.maxW);
  }
  if (!line) return;
  wipe(page, slot.x - 1, slot.y - 1, slot.maxW + 2, slot.size + 3, frame);
  page.drawText(line, {
    x: slot.x,
    y: slot.y,
    size: Math.max(5.5, size),
    font: bold && fonts.latinBold ? fonts.latinBold : fonts.latin,
    color: INK,
  });
}`;

const putRe =
  /function put\(\r?\n(?:.*\r?\n)*?\): void \{\r?\n(?:.*\r?\n)*?\}\r?\n/;

const nums = process.argv.slice(2).map(Number).filter((n) => n > 0);
if (!nums.length) {
  console.error("Pass format numbers");
  process.exit(1);
}

for (const n of nums) {
  const path = `src/features/reports/templates/official/hblDraftFormat${n}/stampHblDraftFormat${n}BoundChrome.ts`;
  if (!fs.existsSync(path)) {
    console.log("skip missing", n);
    continue;
  }
  let t = fs.readFileSync(path, "utf8");
  if (t.includes("stampHblRpmRefMarksContainerBand") && t.includes("hblFitWholeWords")) {
    console.log("already done", n);
    continue;
  }

  if (!t.includes("hblFitWholeWords")) {
    if (t.includes("from '../hblShared/hblBoundText'")) {
      t = t.replace(
        /from '\.\.\/hblShared\/hblBoundText';/,
        "from '../hblShared/hblBoundText';\n// hblFitWholeWords imported below",
      );
    }
    t = t.replace(
      /import type \{ OfficialFaceData, OfficialMeasuredFace \} from '\.\.\/officialFace\.types';\r?\n/,
      `import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';\nimport { hblFitWholeWords, hblPrintable } from '../hblShared/hblBoundText';\n`,
    );
  }

  // Prefer shared printable
  t = t.replace(
    /function printable\(text: string\): string \{\r?\n(?:.*\r?\n)*?\}\r?\n\r?\n/,
    "const printable = hblPrintable;\n\n",
  );

  // Two-arg put (page, fonts, slot) pattern used by high formats — leave if no frame
  const hasFramePut = /function put\(\r?\n\s*page: PDFPage,\r?\n\s*fonts: FaceFonts,\r?\n\s*frame:/.test(
    t,
  );
  if (hasFramePut && putRe.test(t) && t.includes("slice(0,")) {
    putRe.lastIndex = 0;
    t = t.replace(putRe, PUT_BODY + "\n");
  } else if (t.includes("printable(text).slice(0,")) {
    t = t.replace(
      /const cleaned = printable\(text\)\.slice\(0,\s*\d+\);/,
      "const cleaned = printable(text);",
    );
    // If still char-chop while loop, replace with whole-word shrink
    if (
      t.includes("widthOfTextAtSize(cleaned, size)") &&
      !t.includes("hblFitWholeWords(fonts.latin")
    ) {
      t = t.replace(
        /wipe\(page, slot\.x - 1, slot\.y - 1, slot\.maxW \+ 2, slot\.size \+ 3, frame\);\r?\n\s*let size = slot\.size;\r?\n\s*while \(size > 5 && fonts\.latin\.widthOfTextAtSize\(cleaned, size\) > slot\.maxW\) \{\r?\n\s*size -= 0\.25;\r?\n\s*\}\r?\n\s*page\.drawText\(cleaned,/,
        `let size = slot.size;
  let line = hblFitWholeWords(fonts.latin, cleaned, size, slot.maxW);
  while (size > 5.5 && fonts.latin.widthOfTextAtSize(line, size) > slot.maxW) {
    size -= 0.25;
    line = hblFitWholeWords(fonts.latin, cleaned, size, slot.maxW);
  }
  if (!line) return;
  wipe(page, slot.x - 1, slot.y - 1, slot.maxW + 2, slot.size + 3, frame);
  page.drawText(line,`,
      );
    }
  }

  // Strip .slice(0,N) on common put text args (keep structural slices)
  t = t.replace(
    /(put\(page, fonts(?:, frame)?, [A-Z0-9_]+, )([^,\n)]+)\.slice\(0,\s*\d+\)/g,
    "$1$2",
  );
  t = t.replace(/\.trim\(\)\.slice\(0,\s*\d+\)/g, ".trim()");

  // Ensure hblFitWholeWords is imported if used
  if (t.includes("hblFitWholeWords") && !t.includes("hblFitWholeWords,")) {
    if (!/import \{[^}]*hblFitWholeWords/.test(t)) {
      t = t.replace(
        /import type \{ OfficialFaceData, OfficialMeasuredFace \} from '\.\.\/officialFace\.types';\n/,
        `import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';\nimport { hblFitWholeWords, hblPrintable } from '../hblShared/hblBoundText';\n`,
      );
    }
  }

  // Clean botched comment import
  t = t.replace(/\n\/\/ hblFitWholeWords imported below\n/g, "\n");

  fs.writeFileSync(path, t);
  const left = (t.match(/printable\(text\)\.slice\(0,/g) || []).length;
  console.log("patched", n, "put-slice left", left);
}
