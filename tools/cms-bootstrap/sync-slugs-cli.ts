#!/usr/bin/env tsx
import { loadCmsEnv, waitForDirectus, login } from './client';
import { syncWikiDocField } from './sync-slugs';

async function main() {
  const env = loadCmsEnv();
  await waitForDirectus(env.url);
  const token = await login(env.url, env.email, env.password);
  const { pages } = await syncWikiDocField(token);
  console.log('[cms-sync-slugs] done. Example choices:');
  for (const p of pages.slice(0, 8)) {
    console.log(`  - ${p.wiki_doc}`);
  }
  if (pages.length > 8) console.log(`  ... +${pages.length - 8} more`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
