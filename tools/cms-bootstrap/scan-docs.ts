import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(__dirname, '../..');
const DOCS_ROOT = path.join(ROOT, 'docs');

export interface WikiDocPage {
  /** e.g. panda-series/module/panda-sense-pro */
  wiki_doc: string;
  /** e.g. panda-sense-pro */
  slug: string;
  /** e.g. panda-series/module */
  category_path: string;
}

/**
 * Scan docs/ for selectable Wiki pages.
 *
 * Docusaurus uses two common layouts in this repository:
 * - product/index page: foo/foo.mdx -> /foo
 * - regular page: foo/bar.mdx -> /foo/bar
 *
 * Both must be included so the CMS cascade mirrors the actual Wiki sidebar.
 */
export function scanWikiDocPages(): WikiDocPage[] {
  const pages: WikiDocPage[] = [];

  function walk(dir: string, rel = '') {
    if (!fs.existsSync(dir)) return;
    for (const name of fs.readdirSync(dir)) {
      if (name.startsWith('.') || name === 'img') continue;
      const full = path.join(dir, name);
      const relPath = rel ? `${rel}/${name}` : name;
      const stat = fs.statSync(full);
      if (stat.isDirectory()) {
        walk(full, relPath);
        continue;
      }
      if (!/\.(md|mdx)$/i.test(name)) continue;
      const base = name.replace(/\.(md|mdx)$/i, '');
      const posixRel = relPath.replace(/\\/g, '/');
      const parent = path.basename(path.dirname(full));
      const wikiDoc = parent === base
        ? path.posix.dirname(posixRel)
        : posixRel.replace(/\.(md|mdx)$/i, '');
      const slug = path.posix.basename(wikiDoc);
      const category_path = path.posix.dirname(wikiDoc);
      if (!category_path || category_path === '.') continue;

      pages.push({ wiki_doc: wikiDoc, slug, category_path });
    }
  }

  walk(DOCS_ROOT);
  pages.sort((a, b) => a.wiki_doc.localeCompare(b.wiki_doc));
  return pages;
}

export function parseWikiDoc(wikiDoc: string): { slug: string; category_path: string } {
  const normalized = wikiDoc.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
  const parts = normalized.split('/');
  if (parts.length < 2) {
    throw new Error(`Invalid wiki_doc: ${wikiDoc}`);
  }
  const slug = parts[parts.length - 1];
  const category_path = parts.slice(0, -1).join('/');
  return { slug, category_path };
}

export function toDirectusChoices(pages: WikiDocPage[]) {
  return pages.map((p) => ({
    text: `${p.category_path} / ${p.slug}`,
    value: p.wiki_doc,
  }));
}
