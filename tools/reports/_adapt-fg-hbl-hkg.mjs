import fs from 'node:fs';

const stamp = 'src/features/reports/templates/official/fgHblHkg/stampFgHblHkgBoundChrome.ts';
let s = fs.readFileSync(stamp, 'utf8');
s = s.replaceAll("from './hblDraftFormat6.types'", "from './fgHblHkg.types'");
s = s.replaceAll('HBL_DRAFT_FORMAT_6_CODE', 'FG_HBL_HKG_CODE');
s = s.replaceAll('HblDraftFormat6ContainerRow', 'FgHblHkgContainerRow');
s = s.replaceAll('stampHblDraftFormat6BoundChrome', 'stampFgHblHkgBoundChrome');
s = s.replace(
  /HBL Draft Report Format-6[\s\S]*?reference layout\)\./,
  'FG_HBL_HKG (rpm_ref_245): stamp live job fields at pin anchors.',
);
s = s.replace(
  'if (face.code.toUpperCase() !== FG_HBL_HKG_CODE || !data.entityBound) return;',
  'if (!/^FG_HBL_HKG$/i.test(face.code) || !data.entityBound) return;',
);
s = s.replace(
  'if (docNo) stamp(302, 770, docNo, 9, 200);',
  'if (docNo) stamp(385, 779.9, docNo, 9, 180);',
);
fs.writeFileSync(stamp, s);

const map = 'src/features/reports/templates/official/fgHblHkg/mapFgHblHkgFaceData.ts';
let m = fs.readFileSync(map, 'utf8');
m = m.replaceAll("from './hblDraftFormat6.types'", "from './fgHblHkg.types'");
m = m.replaceAll('HblDraftFormat6ContainerRow', 'FgHblHkgContainerRow');
m = m.replaceAll('mapHblDraftFormat6FaceData', 'mapFgHblHkgFaceData');
m = m.replaceAll('HBL_DRAFT_REPORT_FORMAT_6', 'FG_HBL_HKG');
m = m.replace(
  'Face is page 1; Forwarder reverse append makes the document 2 pages.',
  'Single-page HKG face.',
);
m = m.replace(
  "pageLabel: data.pageLabel || (data.entityBound ? 'Page 1 of 2' : undefined),",
  'pageLabel: data.pageLabel,',
);
fs.writeFileSync(map, m);
console.log('adapted');
