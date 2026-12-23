import { createServer } from 'vite';

const server = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
});
try {
  const mod = await server.ssrLoadModule('/src/features/reports/utils/generateCatalogLayoutPdf.ts');
  const data = {
    entityBound: true,
    companyName: 'Zoyan Logistics',
    companyAddress: 'QuickParcel hub - Dubai Airport Free Zone, Recipient - Khalifa City A, Abu Dhabi, Dubai, AE',
    companyPhone: '+971541266616',
    companyEmail: 'oliviacontentmarketing@gmail.com',
    invoiceNumber: 'JOB/FE/11/26/00029',
    jobNumber: 'JOB/FE/11/26/00029',
    currencyCode: 'AED',
    lines: [{ description: 'Ocean Freight', qty: '1', amount: '12,000.00', currency: 'AED' }],
    total: '12,000.00',
  };
  const generated = await mod.generateCatalogLayoutPdf('LEFTOVER_VIETNAM_INVOICE', data, { purpose: 'generate' });
  console.log('ok', generated?.blob?.size || 'no blob');
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await server.close();
}
