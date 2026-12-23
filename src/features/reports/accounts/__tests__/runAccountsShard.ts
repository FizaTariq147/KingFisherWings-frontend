import { it } from 'vitest';
import kinds from '../accountsFinanceKinds.json';
import routes from '../accountsFaceRoutes.json';
import { generateAccountsFacePdf } from '../generateAccountsFacePdf';
import { ACCOUNTS_CASES } from './accountsCases';
import { checkAccountsPdf } from './checkAccountsPdf';
import { financeCases, type FinanceKind } from './financeCases';

/** Every routed face against all eight cases, split over several files so they run in parallel. */
export function runAccountsShard(shard: number, shards: number): void {
  const faces = [...new Set(Object.values(routes))].sort().filter((_, i) => i % shards === shard);
  it.each(faces)('%s', async (face) => {
    const found: string[] = [];
    const finance = (kinds as Record<string, FinanceKind>)[face];
    for (const c of finance ? financeCases(face, finance) : ACCOUNTS_CASES) {
      const blob = await generateAccountsFacePdf(face, c.data);
      for (const issue of checkAccountsPdf(new Uint8Array(await blob.arrayBuffer()), c)) found.push(`${c.name}: ${issue}`);
    }
    // Thrown in full: an assertion message would cut the list short.
    if (found.length) throw new Error(found.join('\n'));
  }, 60_000);
}
