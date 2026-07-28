import { loadCmsEnv } from './client';

const env = loadCmsEnv();
console.log(`Directus Studio: ${env.url}`);
console.log(`Login: ${env.email} / ${env.password}`);
console.log('Content → Product Pages  编辑或 Create Item 新增');
