import fs from 'fs';
import path from 'path';
import type {
  LocaleCode,
  ProductPage,
  ProductPageStatus,
  ProductPageTranslation,
} from './types';
import {
  ROOT,
  CMS_FIXTURES,
  CMS_OUT,
  WIKI_DOCS,
  WIKI_I18N_EN_DOCS,
} from '../paths';

const FIXTURES_DIR = CMS_FIXTURES;

export type CodegenEnv = 'staging' | 'prod';

const STATUS_FILTER: Record<CodegenEnv, ProductPageStatus[]> = {
  staging: ['draft', 'ready', 'published'],
  // Parent `ready` pages may contain translation records approved for release.
  prod: ['ready', 'published'],
};

function parseArgs(argv: string[]) {
  const opts = {
    env: 'staging' as CodegenEnv,
    source: (process.env.CMS_SOURCE || 'fixture') as 'fixture' | 'directus',
    apply: false,
    outDir: CMS_OUT,
    slug: undefined as string | undefined,
  };

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--env' && argv[i + 1]) {
      opts.env = argv[++i] as CodegenEnv;
    } else if (a.startsWith('--env=')) {
      opts.env = a.slice('--env='.length) as CodegenEnv;
    } else if (a === '--source' && argv[i + 1]) {
      opts.source = argv[++i] as 'fixture' | 'directus';
    } else if (a.startsWith('--source=')) {
      opts.source = a.slice('--source='.length) as 'fixture' | 'directus';
    } else if (a === '--apply') {
      opts.apply = true;
    } else if (a === '--out' && argv[i + 1]) {
      opts.outDir = path.resolve(argv[++i]);
    } else if (a === '--slug' && argv[i + 1]) {
      opts.slug = argv[++i];
    }
  }

  if (opts.env !== 'staging' && opts.env !== 'prod') {
    throw new Error(`Invalid --env ${opts.env}, use staging|prod`);
  }
  return opts;
}

async function loadFromFixtures(slugFilter?: string): Promise<ProductPage[]> {
  if (!fs.existsSync(FIXTURES_DIR)) {
    return [];
  }
  const files = fs.readdirSync(FIXTURES_DIR).filter((f) => f.endsWith('.json'));
  const pages: ProductPage[] = [];
  for (const file of files) {
    const raw = JSON.parse(
      fs.readFileSync(path.join(FIXTURES_DIR, file), 'utf8'),
    ) as ProductPage;
    if (slugFilter && raw.slug !== slugFilter) {
      continue;
    }
    pages.push(raw);
  }
  return pages;
}

function mapDirectusTranslation(
  row: Record<string, unknown>,
): ProductPageTranslation {
  const locale = (row.languages_code as LocaleCode) || 'zh-Hans';
  const hero = row.hero_image as { filename_download?: string } | string | null;
  const packageImg = row.package_image as
    { filename_download?: string } | string | null;
  const dimImg = row.dimension_image as
    { filename_download?: string } | string | null;

  const fileName = (v: typeof hero): string | undefined => {
    if (!v) return undefined;
    if (typeof v === 'string') return v;
    return v.filename_download;
  };

  // Prefer explicit *_name string fields (local Directus bootstrap), fall back to file M2O
  const heroName =
    (row.hero_image_name as string | undefined) || fileName(hero) || undefined;
  const packageName =
    (row.package_image_name as string | undefined) ||
    fileName(packageImg) ||
    undefined;
  const dimName =
    (row.dimension_image_name as string | undefined) ||
    fileName(dimImg) ||
    undefined;

  return {
    locale,
    title: String(row.title ?? ''),
    description: String(row.description ?? ''),
    editor_html: row.editor_html ? String(row.editor_html) : undefined,
    workflow_status:
      row.workflow_status as ProductPageTranslation['workflow_status'],
    hero_image: heroName,
    download_label: row.download_label ? String(row.download_label) : undefined,
    download_url: row.download_url ? String(row.download_url) : undefined,
    introduction: String(row.introduction ?? ''),
    specs: Array.isArray(row.specs)
      ? (row.specs as ProductPageTranslation['specs'])
      : [],
    features: Array.isArray(row.features) ? (row.features as string[]) : [],
    package_image: packageName,
    package_warning: row.package_warning
      ? String(row.package_warning)
      : undefined,
    dimension_image: dimName,
    install_steps: Array.isArray(row.install_steps)
      ? (row.install_steps as ProductPageTranslation['install_steps'])
      : [],
  };
}

async function loadFromDirectus(slugFilter?: string): Promise<ProductPage[]> {
  // Load cms/.env for local Directus defaults
  try {
    const { loadCmsEnv } = await import('../cms-bootstrap/client');
    loadCmsEnv();
  } catch {
    // optional
  }

  const url = process.env.DIRECTUS_URL;
  const token = process.env.DIRECTUS_TOKEN;
  if (!url || !token) {
    throw new Error(
      'DIRECTUS_URL and DIRECTUS_TOKEN are required for --source=directus',
    );
  }

  const fields = [
    'id',
    'slug',
    'category_path',
    'wiki_doc',
    'sidebar_position',
    'status',
    'asset_slug',
    'translations.id',
    'translations.languages_code',
    'translations.title',
    'translations.description',
    'translations.editor_html',
    'translations.workflow_status',
    'translations.hero_image_name',
    'translations.hero_image.filename_download',
    'translations.hero_image.id',
    'translations.download_label',
    'translations.download_url',
    'translations.introduction',
    'translations.specs',
    'translations.features',
    'translations.package_image_name',
    'translations.package_image.filename_download',
    'translations.package_image.id',
    'translations.package_warning',
    'translations.dimension_image_name',
    'translations.dimension_image.filename_download',
    'translations.dimension_image.id',
    'translations.install_steps',
  ].join(',');

  const endpoint = new URL('/items/product_pages', url);
  endpoint.searchParams.set('fields', fields);
  endpoint.searchParams.set('limit', '-1');

  const res = await fetch(endpoint, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error(`Directus API error ${res.status}: ${await res.text()}`);
  }
  const body = (await res.json()) as { data: Record<string, unknown>[] };

  return body.data
    .filter(
      (item) =>
        !slugFilter ||
        item.slug === slugFilter ||
        String(item.wiki_doc || '').endsWith(`/${slugFilter}`),
    )
    .map((item) => {
      const translations = Array.isArray(item.translations)
        ? (item.translations as Record<string, unknown>[]).map(
            mapDirectusTranslation,
          )
        : [];

      let slug = item.slug ? String(item.slug) : '';
      let category_path = item.category_path ? String(item.category_path) : '';
      const wikiDoc = item.wiki_doc ? String(item.wiki_doc) : '';
      if (wikiDoc) {
        const parts = wikiDoc.replace(/\\/g, '/').split('/').filter(Boolean);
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
        status: item.status as ProductPageStatus,
        asset_slug: item.asset_slug ? String(item.asset_slug) : undefined,
        translations,
      } satisfies ProductPage;
    });
}

function filterByEnv(pages: ProductPage[], env: CodegenEnv): ProductPage[] {
  const allowed = new Set(STATUS_FILTER[env]);
  return pages.filter((p) => allowed.has(p.status));
}

function ensureDir(dir: string) {
  fs.mkdirSync(dir, { recursive: true });
}

function copySharedImages(page: ProductPage, imgDir: string) {
  ensureDir(imgDir);
  const assetSlug = page.asset_slug || page.slug;
  const assetDir = path.join(FIXTURES_DIR, 'assets', assetSlug);
  const names = new Set<string>(page.shared_images ?? []);

  for (const t of page.translations) {
    if (t.hero_image) names.add(t.hero_image);
    if (t.package_image) names.add(t.package_image);
    if (t.dimension_image) names.add(t.dimension_image);
    for (const step of t.install_steps ?? []) {
      if (step.image) names.add(step.image);
    }
  }

  for (const name of names) {
    if (name.includes('://') || /^[0-9a-f-]{36}$/i.test(name)) {
      continue;
    }
    const fromFixture = path.join(assetDir, name);
    const fromDocs = path.join(
      WIKI_DOCS,
      page.category_path,
      assetSlug,
      'img',
      name,
    );
    const dest = path.join(imgDir, name);
    if (fs.existsSync(fromFixture)) {
      fs.copyFileSync(fromFixture, dest);
    } else if (fs.existsSync(fromDocs)) {
      fs.copyFileSync(fromDocs, dest);
    } else {
      console.warn(`[cms-codegen] image not found for ${page.slug}: ${name}`);
    }
  }
}

async function downloadDirectusAssets(page: ProductPage, imgDir: string) {
  const url = process.env.DIRECTUS_URL;
  const token = process.env.DIRECTUS_TOKEN;
  if (!url || !token) {
    return;
  }
  // Install step images may be file UUIDs; fixtures use filenames — skip UUID download unless configured.
  ensureDir(imgDir);
  // Prefer local docs / fixture assets when present (pilot path).
  copySharedImages(page, imgDir);
}

export async function runCodegen(argv = process.argv.slice(2)) {
  const { renderProductPageMdx } = await import('./render');
  const opts = parseArgs(argv);

  console.log(
    `[cms-codegen] env=${opts.env} source=${opts.source} apply=${opts.apply}`,
  );

  const loaded =
    opts.source === 'directus'
      ? await loadFromDirectus(opts.slug)
      : await loadFromFixtures(opts.slug);

  const pages = filterByEnv(loaded, opts.env);
  console.log(`[cms-codegen] ${pages.length} page(s) after status filter`);

  const written: string[] = [];

  for (const page of pages) {
    const zhRoot = opts.apply
      ? path.join(WIKI_DOCS, page.category_path, page.slug)
      : path.join(opts.outDir, opts.env, 'docs', page.category_path, page.slug);
    const enRoot = opts.apply
      ? path.join(WIKI_I18N_EN_DOCS, page.category_path, page.slug)
      : path.join(
          opts.outDir,
          opts.env,
          'i18n/en/docusaurus-plugin-content-docs/current',
          page.category_path,
          page.slug,
        );

    const imgDir = path.join(zhRoot, 'img');
    if (opts.source === 'directus') {
      await downloadDirectusAssets(page, imgDir);
    } else {
      copySharedImages(page, imgDir);
    }

    for (const translation of page.translations) {
      if (
        opts.env === 'prod' &&
        !['approved', 'published'].includes(translation.workflow_status || '')
      ) {
        console.log(
          `[cms-codegen] skip ${page.slug}/${translation.locale}: workflow=${translation.workflow_status || 'unset'}`,
        );
        continue;
      }
      const mdx = renderProductPageMdx(page, translation);
      const targetDir = translation.locale === 'en' ? enRoot : zhRoot;
      ensureDir(targetDir);
      const outFile = path.join(targetDir, `${page.slug}.mdx`);
      fs.writeFileSync(outFile, mdx, 'utf8');
      written.push(path.relative(ROOT, outFile));
      console.log(`[cms-codegen] wrote ${path.relative(ROOT, outFile)}`);
    }
  }

  const manifestPath = path.join(
    opts.apply ? ROOT : opts.outDir,
    opts.apply ? 'cms' : '',
    opts.apply
      ? `last-run-${opts.env}.json`
      : path.join(opts.env, 'manifest.json'),
  );
  ensureDir(path.dirname(manifestPath));
  fs.writeFileSync(
    manifestPath,
    JSON.stringify(
      {
        env: opts.env,
        source: opts.source,
        apply: opts.apply,
        generatedAt: new Date().toISOString(),
        pages: pages.map((p) => ({ slug: p.slug, status: p.status })),
        files: written,
      },
      null,
      2,
    ),
    'utf8',
  );

  return { pages, written };
}
