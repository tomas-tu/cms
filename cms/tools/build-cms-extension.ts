import { spawnSync } from 'node:child_process';
import path from 'node:path';

const root = path.resolve(__dirname, '../..');
const extension = path.join(
  root,
  'cms/extensions/directus-extension-module-product-content',
);
const volumeArg = `${extension.replace(/\\/g, '/')}:/app`;
const result = spawnSync(
  'docker',
  [
    'run',
    '--rm',
    '-v',
    volumeArg,
    '-v',
    'directus_product_content_node_modules:/app/node_modules',
    '-w',
    '/app',
    'node:22-alpine',
    'sh',
    '-lc',
    'npm ci && npm run build',
  ],
  { stdio: 'inherit', shell: false },
);
if (result.error) throw result.error;
process.exit(result.status ?? 1);
