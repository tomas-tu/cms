#!/usr/bin/env tsx
import { loadCmsEnv, waitForDirectus, login } from './client';
import { localizeAdminMenus } from './localize-admin';

async function main() {
  const env = loadCmsEnv();
  await waitForDirectus(env.url);
  const token = await login(env.url, env.email, env.password);
  await localizeAdminMenus(token);
  console.log('[cms-localize] done — 刷新 Directus 页面查看中文菜单');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
