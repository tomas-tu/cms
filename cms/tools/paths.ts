import path from 'path';

/** Monorepo root (contains cms/ and wiki/). */
export const ROOT = path.resolve(__dirname, '../..');

/** Local Docusaurus preview site (not the public wiki truth source). */
export const WIKI_ROOT = path.join(ROOT, 'wiki');

export const WIKI_DOCS = path.join(WIKI_ROOT, 'docs');

export const WIKI_I18N_EN_DOCS = path.join(
  WIKI_ROOT,
  'i18n',
  'en',
  'docusaurus-plugin-content-docs',
  'current',
);

export const CMS_ROOT = path.join(ROOT, 'cms');
export const CMS_FIXTURES = path.join(CMS_ROOT, 'fixtures');
export const CMS_OUT = path.join(CMS_ROOT, 'out');
