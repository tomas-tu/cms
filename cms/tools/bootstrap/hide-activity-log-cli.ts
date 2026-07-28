import { loadCmsEnv, waitForDirectus, login } from './client';
import { hideActivityLogSidebar } from './hide-activity-log';

async function main() {
  const env = loadCmsEnv();
  await waitForDirectus(env.url);
  const token = await login(env.url, env.email, env.password);
  await hideActivityLogSidebar(token);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
