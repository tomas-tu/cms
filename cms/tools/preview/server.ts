/**
 * Local CMS preview server for Directus item preview drawer.
 *
 * yarn cms:preview
 * Directus preview_url: http://localhost:3099/preview/{{id}}
 */
import http from 'http';
import fs from 'fs';
import path from 'path';
import { loadCmsEnv } from '../bootstrap/client';
import type {
  LocaleCode,
  ProductPage,
  ProductPageTranslation,
} from '../codegen/types';
import { renderPreviewHtml } from './render-html';
import { scanWikiDocPages } from '../bootstrap/scan-docs';
import { WIKI_DOCS } from '../paths';

const PORT = Number(process.env.CMS_PREVIEW_PORT || 3099);
const WIKI_BASE = process.env.WIKI_PREVIEW_BASE || 'http://localhost:3000';
/** SSR shell fallback when local `wiki:start` only returns a client SPA stub. */
const WIKI_SHELL_FALLBACK =
  process.env.WIKI_SHELL_FALLBACK || 'https://neo.bttwiki.com';
const WIKI_DOC_PATHS = scanWikiDocPages().map((page) => page.wiki_doc);

function closestWikiShell(
  wikiDoc: string,
  locale: LocaleCode,
): string | undefined {
  const target = wikiDoc.split('/').filter(Boolean);
  let bestPath = '';
  let bestScore = -1;
  for (const candidate of WIKI_DOC_PATHS) {
    if (candidate === wikiDoc) continue;
    const parts = candidate.split('/').filter(Boolean);
    let shared = 0;
    while (
      shared < target.length &&
      shared < parts.length &&
      target[shared] === parts[shared]
    )
      shared++;
    if (shared > bestScore) {
      bestScore = shared;
      bestPath = candidate;
    }
  }
  if (!bestPath || bestScore < 1) return undefined;
  return `${WIKI_BASE.replace(/\/$/, '')}/${locale === 'en' ? 'en' : 'zh'}/docs/${bestPath}/`;
}

function mapTranslation(row: Record<string, unknown>): ProductPageTranslation {
  return {
    locale: (row.languages_code as LocaleCode) || 'zh-Hans',
    title: String(row.title ?? ''),
    description: String(row.description ?? ''),
    editor_html: row.editor_html ? String(row.editor_html) : undefined,
    hero_image: (row.hero_image_name as string) || undefined,
    download_label: row.download_label ? String(row.download_label) : undefined,
    download_url: row.download_url ? String(row.download_url) : undefined,
    introduction: String(row.introduction ?? ''),
    specs: Array.isArray(row.specs)
      ? (row.specs as ProductPageTranslation['specs'])
      : [],
    features: Array.isArray(row.features) ? (row.features as string[]) : [],
    package_image: (row.package_image_name as string) || undefined,
    package_warning: row.package_warning
      ? String(row.package_warning)
      : undefined,
    dimension_image: (row.dimension_image_name as string) || undefined,
    install_steps: Array.isArray(row.install_steps)
      ? (row.install_steps as ProductPageTranslation['install_steps'])
      : [],
  };
}

async function fetchPage(
  id: string,
  token: string,
  baseUrl: string,
): Promise<ProductPage & { id: string }> {
  const fields = [
    'id',
    'slug',
    'category_path',
    'wiki_doc',
    'sidebar_position',
    'status',
    'asset_slug',
    'translations.*',
  ].join(',');
  const url = `${baseUrl}/items/product_pages/${id}?fields=${fields}`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error(`Directus ${res.status}: ${await res.text()}`);
  }
  const body = (await res.json()) as { data: Record<string, unknown> };
  const item = body.data;

  let slug = item.slug ? String(item.slug) : '';
  let category_path = item.category_path ? String(item.category_path) : '';
  const wikiDoc = item.wiki_doc ? String(item.wiki_doc) : '';
  if (wikiDoc) {
    const parts = wikiDoc.split('/').filter(Boolean);
    if (parts.length >= 2) {
      slug = parts[parts.length - 1];
      category_path = parts.slice(0, -1).join('/');
    }
  }

  return {
    id: String(item.id),
    slug,
    category_path,
    sidebar_position: Number(item.sidebar_position ?? 1),
    status: item.status as ProductPage['status'],
    asset_slug: item.asset_slug ? String(item.asset_slug) : undefined,
    translations: Array.isArray(item.translations)
      ? (item.translations as Record<string, unknown>[]).map(mapTranslation)
      : [],
  };
}

async function fetchMenuLabel(
  path: string,
  token: string,
  baseUrl: string,
): Promise<string | undefined> {
  const url = `${baseUrl}/items/product_menu_nodes?filter[path][_eq]=${encodeURIComponent(path)}&fields=label&limit=1`;
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) return undefined;
  const body = (await response.json()) as {
    data?: Array<{ label?: string }>;
  };
  return body.data?.[0]?.label;
}

function contentType(filePath: string): string {
  if (filePath.endsWith('.webp')) return 'image/webp';
  if (filePath.endsWith('.png')) return 'image/png';
  if (filePath.endsWith('.jpg') || filePath.endsWith('.jpeg'))
    return 'image/jpeg';
  if (filePath.endsWith('.gif')) return 'image/gif';
  if (filePath.endsWith('.svg')) return 'image/svg+xml';
  return 'application/octet-stream';
}

function frameHeaders(extra: Record<string, string> = {}) {
  return {
    'Cache-Control': 'no-store',
    // Local preview: allow embedding from Directus Studio
    'Content-Security-Policy': 'frame-ancestors *',
    ...extra,
  };
}

function send(
  res: http.ServerResponse,
  status: number,
  body: string,
  type = 'text/html; charset=utf-8',
) {
  res.writeHead(status, frameHeaders({ 'Content-Type': type }));
  res.end(body);
}

async function main() {
  const env = loadCmsEnv();
  const server = http.createServer(async (req, res) => {
    try {
      const rawUrl = req.url || '/';
      const u = new URL(rawUrl, `http://127.0.0.1:${PORT}`);

      if (u.pathname.startsWith('/docs-assets/')) {
        const rel = decodeURIComponent(
          u.pathname.slice('/docs-assets/'.length),
        );
        const filePath = path.normalize(path.join(WIKI_DOCS, rel));
        const docsRoot = WIKI_DOCS;
        if (
          !filePath.startsWith(docsRoot) ||
          !fs.existsSync(filePath) ||
          !fs.statSync(filePath).isFile()
        ) {
          send(res, 404, 'Not found', 'text/plain');
          return;
        }
        res.writeHead(
          200,
          frameHeaders({
            'Content-Type': contentType(filePath),
          }),
        );
        fs.createReadStream(filePath).pipe(res);
        return;
      }

      const previewMatch = u.pathname.match(/^\/preview\/([^/]+)\/?$/);
      if (previewMatch) {
        const id = decodeURIComponent(previewMatch[1]);
        const localeParam = (u.searchParams.get('locale') ||
          'zh-Hans') as LocaleCode;
        const page = await fetchPage(id, env.token, env.url);
        let translation =
          page.translations.find((t) => t.locale === localeParam) ||
          page.translations.find((t) => t.locale === 'zh-Hans') ||
          page.translations[0];

        if (!translation) {
          send(
            res,
            200,
            `<!DOCTYPE html><html><body style="font-family:sans-serif;padding:24px">
              <h1>暂无译文</h1>
              <p>请先在 Translations 中添加 zh-Hans 或 en，并填写简介等字段后刷新预览。</p>
              <p>Item ID: ${id}</p>
            </body></html>`,
          );
          return;
        }

        const menuLabel = await fetchMenuLabel(
          page.category_path,
          env.token,
          env.url,
        );

        const html = await renderPreviewHtml({
          page,
          translation,
          itemId: id,
          wikiBaseUrl: WIKI_BASE,
          shellWikiUrl: closestWikiShell(
            `${page.category_path}/${page.slug}`,
            translation.locale,
          ),
          shellMenuLabel: menuLabel,
        });
        send(res, 200, html);
        return;
      }

      if (u.pathname === '/' || u.pathname === '/health') {
        send(res, 200, 'cms-preview ok', 'text/plain');
        return;
      }

      send(res, 404, 'Not found', 'text/plain');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      send(
        res,
        500,
        `<!DOCTYPE html><html><body style="font-family:sans-serif;padding:24px">
          <h1>预览失败</h1>
          <pre>${msg.replace(/</g, '&lt;')}</pre>
          <p>请确认 Directus 已启动，且 cms/.env 中 DIRECTUS_TOKEN 有效。</p>
        </body></html>`,
      );
    }
  });

  server.listen(PORT, () => {
    console.log(`[cms-preview] http://localhost:${PORT}`);
    console.log(
      `[cms-preview] Directus preview_url = http://localhost:${PORT}/preview/{{id}}`,
    );
    console.log(`[cms-preview] Wiki link base = ${WIKI_BASE}`);
    console.log(
      `[cms-preview] Wiki SSR shell fallback = ${WIKI_SHELL_FALLBACK}`,
    );
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
