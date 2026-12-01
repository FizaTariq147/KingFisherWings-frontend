import fs from 'node:fs';

const face = JSON.parse(
  fs.readFileSync('tools/tmp-hbl-queue/FG_HBL_FORMAT_20.face.json', 'utf8'),
);
const texts = face.pages[0].texts.filter((t) => t[2] >= 100 && t[2] <= 230);
console.log('face texts y 100-230:');
for (const t of texts.sort((a, b) => b[2] - a[2] || a[1] - b[1])) {
  console.log(t[2], t[1], JSON.stringify(t[0]));
}

const hblDemoLeftover =
  /BABU|AL NASER|FRESA\s*DEMO|4G\s*LOGISTICS|GLOBAL EXPORT|GULF IMPORT|MAKTHOOM|NUNGAMBAKKAM|DBS CENTRE|CHENNAI FREIGHT FORWARDING|SHANMUGAM|MBL\|INMAA|MBL-COPY|COPY87667888|MBLCOPY|TAMILNADU\s*600084|CHENNAI\s*\(EX MADRAS\)|JEBEL ALI|EVERGREEN MARINE|CMA CGM|STC:\s*VALVE|VALVE MATERIALS|ALL DESTINATION CHARGES|AS ARRANGED|^N\.V\.D\.?$|^AS PER INV$|^NIL$|^INR$|^NIL MARKS$|TOTAL\s*:\s*\(\s*125\s*\)|PACKAGES ONLY|^125$|^18,?000\.00$|^24\.00$|Job ref:\s*CEXP|CEXP190150|ABCU9877666|SL345566|125\s*PACKAGES|18,?000\.000|24\.000\s*CBM|1\s*\(\s*ONE\s*\)|^FCL$|20'\s*DC|ONE\s*\(\s*1X|Prepared By\s*:|RAM@FRESA|USER@FRESADEMO|demo@fresatechnologies|16-JAN-19|28-JAN-19|CHENNAI\s+28-JAN|PAYABLE AT\s*:\s*CHENNAI|^FREIGHT PREPAID$|DEMO-SHIPPER|DEMO\s*STEEL|NSAJED85630124277|BOM\/EXP\/23|CAP\s*SAN\s*JUAN|^310W$|TTNU0712894|INMAA-?CHENNAI|NHAVA\s*SHEVA|JEDDAH,?\s*SAUDI|JEDDAH\s*SAUDI|^JEDDAH$|22,?700|GENERAL\s*CARGO|^3\s*PACKAGES$|3\s*\(\s*THREE\s*\)|3\(THREE\)|^COLLECT$|FREIGHT\s*COLLECT|MUMBAI--1111|FOR\s*FRESA|SAID\s*TO\s*CONTAIN|40'\s*FLAT|GRACE\s*WORLDWIDE|Shiv\s*Shakthi|Support@graceworld|U63011MH2008|~?BL_SERVICE_TYPE~?|--BL_SERVICE_TYPE--|B\/EXP\/19\/0254|18,?000\.00\s*KGS|^24\s*CBM$|17,?000\.000/i;

console.log('\ndemo leftover hits:');
for (const t of texts) {
  if (hblDemoLeftover.test(String(t[0]))) console.log(' HIT', t[2], JSON.stringify(t[0]));
}
