import fs from 'fs';
const j = JSON.parse(
  fs.readFileSync(
    'C:/Users/fizat/.cursor/projects/d-KingFisherWings-frontend/agent-tools/openapi-fresh2.json',
    'utf8',
  ),
);
console.log('CreateOpsLinkDto', JSON.stringify(j.components.schemas.CreateOpsLinkDto, null, 2));
for (const [p, item] of Object.entries(j.paths)) {
  if (/unmark|mark-unpaid|mark_unpaid|charges.*paid|payment.status/i.test(p)) {
    console.log(p, Object.keys(item));
  }
}
const raw = JSON.stringify(j);
for (const n of ['payment_status', 'paid_amount', 'outstanding_amount', 'amount_paid']) {
  let i = 0;
  let c = 0;
  while ((i = raw.indexOf(`"${n}"`, i)) >= 0 && c < 8) {
    console.log(n, raw.slice(Math.max(0, i - 100), i + 120).replace(/\s+/g, ' '));
    i += 1;
    c += 1;
  }
}
